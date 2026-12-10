import html
import json
import re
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

VOICES = {
    "en": {
        "locale": "en-US",
        "name": "en-US-Aria:DragonHDLatestNeural",
        "label": "Aria Dragon HD Latest",
        "output_format": "audio-48khz-96kbitrate-mono-mp3",
    },
    "ru": {
        "locale": "ru-RU",
        "name": "ru-RU-DariyaNeural",
        "label": "Dariya",
        "output_format": "audio-24khz-48kbitrate-mono-mp3",
    },
}


class LearnTtsRequest(BaseModel):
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
        for username in settings.learn_azure_tts_allowed_usernames.split(",")
        if username.strip()
    }


def _require_configuration(language: Literal["en", "ru"]) -> tuple[str, str]:
    if not settings.learn_azure_tts_enabled:
        raise HTTPException(status_code=503, detail="A voz Azure Speech ainda não está habilitada neste ambiente.")
    voice_enabled = (
        settings.learn_azure_tts_aria_hd_enabled if language == "en" else settings.learn_azure_tts_dariya_enabled
    )
    if not voice_enabled:
        raise HTTPException(status_code=503, detail=f"A voz {VOICES[language]['label']} está desativada neste ambiente.")
    if settings.azure_speech_key is None or not settings.azure_speech_key.get_secret_value():
        raise HTTPException(status_code=503, detail="Azure Speech ainda não está configurado neste ambiente.")
    region = settings.azure_speech_region.strip().casefold()
    if not region or not re.fullmatch(r"[a-z0-9]+", region):
        raise HTTPException(status_code=503, detail="A região do recurso Azure Speech não está configurada.")
    if not _enabled_usernames():
        raise HTTPException(status_code=503, detail="A voz Azure Speech ainda não está liberada para nenhuma conta.")
    if not settings.mind_cloud_enabled or not settings.mind_supabase_url or not settings.mind_supabase_publishable_key:
        raise HTTPException(status_code=503, detail="A autenticação do Learn não está disponível neste ambiente.")
    return settings.azure_speech_key.get_secret_value(), region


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
                detail="Limite temporário de áudio Azure atingido. Tente novamente em instantes.",
                headers={"Retry-After": str(retry_after)},
            )
        window.append(current)


@router.post("/api/learn/tts", response_class=Response)
def speak_with_azure(
    data: LearnTtsRequest,
    authorization: str | None = Header(default=None),
) -> Response:
    api_key, region = _require_configuration(data.language)
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Entre na sua conta do Learn para usar a voz.")

    user = _authenticated_learn_user(authorization[7:].strip())
    app_metadata = user.get("app_metadata") if isinstance(user.get("app_metadata"), dict) else {}
    user_metadata = user.get("user_metadata") if isinstance(user.get("user_metadata"), dict) else {}
    username = str(app_metadata.get("learn_username") or user_metadata.get("learn_username") or "").strip().casefold()
    if not username or username not in _enabled_usernames():
        raise HTTPException(status_code=403, detail="Esta conta ainda não está liberada para a voz Azure Speech.")

    _check_rate_limit(user["id"])
    voice = VOICES[data.language]
    ssml = (
        f'<speak version="1.0" xml:lang="{voice["locale"]}">'
        f'<voice xml:lang="{voice["locale"]}" name="{voice["name"]}">{html.escape(data.text)}</voice>'
        "</speak>"
    ).encode("utf-8")
    request = urllib.request.Request(
        f"https://{region}.tts.speech.microsoft.com/cognitiveservices/v1",
        data=ssml,
        headers={
            "Ocp-Apim-Subscription-Key": api_key,
            "Content-Type": "application/ssml+xml",
            "X-Microsoft-OutputFormat": voice["output_format"],
            "User-Agent": "2T-Learn",
            "Accept": "audio/mpeg",
        },
        method="POST",
    )
    status, audio, content_type = _read_response(request, MAX_AUDIO_BYTES)
    if status == 429:
        raise HTTPException(
            status_code=429,
            detail="A voz Azure Speech está temporariamente ocupada. Tente novamente em instantes.",
            headers={"Retry-After": "30"},
        )
    if status != 200 or not content_type.lower().startswith("audio/") or not audio or len(audio) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=502, detail="Não foi possível gerar o áudio Azure Speech agora.")

    return Response(
        content=audio,
        media_type="audio/mpeg",
        headers={"Cache-Control": "no-store", "X-Learn-Audio-Validated": "false"},
    )
