import json
import threading
import time
import urllib.error
import urllib.request
from collections import defaultdict, deque
from typing import Literal

from fastapi import APIRouter, Header, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field, field_validator

from .config import settings

router = APIRouter()
MAX_TEXT_CHARS = 3000
MAX_AUDIO_BYTES = 8 * 1024 * 1024
RATE_LIMIT = 12
RATE_WINDOW_SECONDS = 60
_rate_lock = threading.Lock()
_rate_windows: dict[str, deque[float]] = defaultdict(deque)


class LearnGrokTtsRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    text: str = Field(min_length=1, max_length=MAX_TEXT_CHARS)
    language: Literal["en", "ru"]

    @field_validator("text")
    @classmethod
    def require_nonblank_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("O texto não pode ficar vazio.")
        return value


def _enabled_usernames() -> set[str]:
    return {
        username.strip().casefold()
        for username in settings.learn_grok_tts_allowed_usernames.split(",")
        if username.strip()
    }


def _require_configuration() -> str:
    if not settings.learn_grok_tts_enabled:
        raise HTTPException(status_code=503, detail="A voz Grok ainda não está habilitada neste ambiente.")
    if settings.xai_api_key is None or not settings.xai_api_key.get_secret_value():
        raise HTTPException(status_code=503, detail="A voz Grok ainda não está configurada neste ambiente.")
    if not _enabled_usernames():
        raise HTTPException(status_code=503, detail="A voz Grok ainda não está liberada para nenhuma conta.")
    if not settings.mind_cloud_enabled or not settings.mind_supabase_url or not settings.mind_supabase_publishable_key:
        raise HTTPException(status_code=503, detail="A autenticação do Learn não está disponível neste ambiente.")
    return settings.xai_api_key.get_secret_value()


def _read_response(request: urllib.request.Request, limit: int) -> tuple[int, bytes, str]:
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            return (
                int(getattr(response, "status", 200)),
                response.read(limit + 1),
                response.headers.get("Content-Type", ""),
            )
    except urllib.error.HTTPError as error:
        return error.code, error.read(limit + 1), error.headers.get("Content-Type", "")
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        raise HTTPException(status_code=503, detail="O serviço de voz está temporariamente indisponível.") from error


def _authenticated_learn_user(token: str) -> dict:
    api_key = settings.mind_supabase_publishable_key.get_secret_value()
    url = settings.mind_supabase_url.rstrip("/") + "/auth/v1/user"
    request = urllib.request.Request(
        url,
        headers={"apikey": api_key, "Authorization": "Bearer " + token, "Accept": "application/json"},
        method="GET",
    )
    status, payload, _ = _read_response(request, 256_000)
    if status in (401, 403):
        raise HTTPException(status_code=401, detail="Sua sessão do Learn expirou. Entre novamente.")
    if status != 200 or len(payload) > 256_000:
        raise HTTPException(status_code=503, detail="Não foi possível confirmar a conta do Learn.")
    try:
        user = json.loads(payload)
    except (TypeError, ValueError) as error:
        raise HTTPException(status_code=503, detail="Não foi possível confirmar a conta do Learn.") from error
    if not isinstance(user, dict) or not isinstance(user.get("id"), str):
        raise HTTPException(status_code=401, detail="Sua sessão do Learn não é válida.")
    return user


def _check_rate_limit(user_id: str, now: float | None = None) -> None:
    current = time.monotonic() if now is None else now
    with _rate_lock:
        window = _rate_windows[user_id]
        while window and current - window[0] >= RATE_WINDOW_SECONDS:
            window.popleft()
        if len(window) >= RATE_LIMIT:
            retry_after = max(1, int(RATE_WINDOW_SECONDS - (current - window[0]) + 1))
            raise HTTPException(
                status_code=429,
                detail="Limite temporário de áudio Grok atingido. Tente novamente em instantes.",
                headers={"Retry-After": str(retry_after)},
            )
        window.append(current)


@router.post("/api/learn/tts", response_class=Response)
def speak_with_grok(
    data: LearnGrokTtsRequest,
    authorization: str | None = Header(default=None),
) -> Response:
    api_key = _require_configuration()
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Entre no Learn para usar a voz Grok.")

    user = _authenticated_learn_user(authorization[7:].strip())
    app_metadata = user.get("app_metadata") if isinstance(user.get("app_metadata"), dict) else {}
    user_metadata = user.get("user_metadata") if isinstance(user.get("user_metadata"), dict) else {}
    username = str(app_metadata.get("learn_username") or user_metadata.get("learn_username") or "").strip().casefold()
    if not username or username not in _enabled_usernames():
        raise HTTPException(status_code=403, detail="Esta conta ainda não está liberada para a voz Grok.")

    _check_rate_limit(user["id"])
    payload = json.dumps(
        {
            "text": data.text,
            "voice_id": settings.learn_grok_tts_voice_id,
            "language": data.language,
            "output_format": {"codec": "mp3", "sample_rate": 24000, "bit_rate": 128000},
        }
    ).encode("utf-8")
    request = urllib.request.Request(
        "https://api.x.ai/v1/tts",
        data=payload,
        headers={
            "Authorization": "Bearer " + api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        },
        method="POST",
    )
    status, audio, content_type = _read_response(request, MAX_AUDIO_BYTES)
    if status == 429:
        raise HTTPException(
            status_code=429,
            detail="A voz Grok está temporariamente ocupada. Tente novamente em instantes.",
            headers={"Retry-After": "30"},
        )
    if status != 200 or not content_type.lower().startswith("audio/") or not audio or len(audio) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=502, detail="Não foi possível gerar o áudio Grok agora.")

    return Response(
        content=audio,
        media_type="audio/mpeg",
        headers={"Cache-Control": "no-store", "X-Learn-Audio-Validated": "false"},
    )
