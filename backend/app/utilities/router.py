import asyncio
import json
import logging
import os
import re
import threading
import time
from ipaddress import ip_address
from urllib.parse import urlsplit

import httpx
from fastapi import APIRouter, HTTPException, Request
from pydantic import ValidationError

from ..config import settings
from .link_resolver import resolve_link
from .schemas import LinkResolveRequest, LinkResolveResponse, UtilityCapabilities

router = APIRouter(prefix="/api/utilities", tags=["utilities"])
logger = logging.getLogger(__name__)
_RESOLVER_SLOTS = threading.BoundedSemaphore(4)
_MAX_REQUEST_BODY_BYTES = 4096
_REQUEST_BODY_TIMEOUT_SECONDS = 3.0
_MAX_ADMIN_TOKEN_CHARS = 8192
_SUPABASE_PROJECT_HOST = re.compile(r"^[a-z0-9-]+\.supabase\.co$")


def _vercel_runtime() -> bool:
    return os.getenv("VERCEL") == "1"


def _loopback_host(host: str | None) -> bool:
    if not host:
        return False
    normalized = host.strip().lower().rstrip(".")
    if normalized == "localhost" or normalized.endswith(".localhost"):
        return True
    try:
        return ip_address(normalized.split("%", maxsplit=1)[0]).is_loopback
    except ValueError:
        return False


def _is_loopback_request(request: Request) -> bool:
    if request.client is None or not _loopback_host(request.client.host):
        return False
    origin = request.headers.get("origin")
    if origin is None:
        return True
    try:
        return _loopback_host(urlsplit(origin).hostname)
    except ValueError:
        return False


def _mind_supabase_credentials() -> tuple[str, str] | None:
    """Return only a validated Supabase project origin and its public API key."""
    raw_url = (settings.mind_supabase_url or "").strip()
    secret = settings.mind_supabase_publishable_key
    if not raw_url or secret is None:
        return None
    try:
        parsed = urlsplit(raw_url)
        hostname = (parsed.hostname or "").lower()
        port = parsed.port
    except ValueError:
        return None
    if (
        parsed.scheme != "https"
        or not _SUPABASE_PROJECT_HOST.fullmatch(hostname)
        or parsed.username is not None
        or parsed.password is not None
        or port not in (None, 443)
        or parsed.path not in ("", "/")
        or parsed.query
        or parsed.fragment
    ):
        return None
    key = secret.get_secret_value()
    if not key.startswith("sb_publishable_") or len(key) > 512:
        return None
    return f"https://{hostname}", key


def _admin_resolver_ready() -> bool:
    return all((
        settings.utilities_enabled,
        settings.link_resolver_enabled,
        settings.link_resolver_admin_enabled,
        settings.link_resolver_public_rate_limit_confirmed,
        _mind_supabase_credentials() is not None,
    ))


async def _verify_mind_admin(
    access_token: str,
    *,
    transport: httpx.AsyncBaseTransport | None = None,
) -> bool | None:
    """Verify the session and admin policy with Supabase on every broad request.

    `None` means the bearer session could not be authenticated; `False` means it
    is valid but not an administrator. The token is never logged or persisted.
    `transport` is only used by controlled tests.
    """
    if not access_token or len(access_token) > _MAX_ADMIN_TOKEN_CHARS or any(c.isspace() for c in access_token):
        return None
    credentials = _mind_supabase_credentials()
    if credentials is None:
        return None
    origin, publishable_key = credentials
    headers = {
        "apikey": publishable_key,
        "Authorization": "Bearer " + access_token,
        "Accept": "application/json",
    }
    timeout = httpx.Timeout(3.0, connect=1.0, read=2.0, write=1.0, pool=1.0)

    async def check() -> bool | None:
        async with httpx.AsyncClient(
            transport=transport,
            timeout=timeout,
            follow_redirects=False,
            trust_env=False,
        ) as client:
            identity = await client.get(origin + "/auth/v1/user", headers=headers)
            if identity.status_code != 200:
                return None
            user = identity.json()
            if not isinstance(user, dict) or not isinstance(user.get("id"), str) or not user["id"]:
                return None

            admin = await client.post(
                origin + "/rest/v1/rpc/mind_is_admin",
                headers={**headers, "Content-Type": "application/json"},
                content=b"{}",
            )
            if admin.status_code == 401:
                return None
            if admin.status_code != 200:
                return None
            return admin.json() is True

    try:
        return await asyncio.wait_for(check(), timeout=3.0)
    except (httpx.HTTPError, ValueError, TypeError):
        return None
    except Exception:
        return None


def _restricted_public_ready() -> bool:
    return all((
        settings.utilities_enabled,
        settings.link_resolver_enabled,
        settings.link_resolver_restricted_public_enabled,
        settings.link_resolver_public_rate_limit_confirmed,
    ))


def _utilities_available(request: Request) -> bool:
    if _vercel_runtime():
        return _restricted_public_ready() or _admin_resolver_ready()
    return settings.utilities_enabled and _is_loopback_request(request)


def _resolver_available(request: Request) -> bool:
    if _vercel_runtime():
        return _restricted_public_ready() or _admin_resolver_ready()
    return (
        settings.utilities_enabled
        and settings.link_resolver_enabled
        and _is_loopback_request(request)
    )


@router.get("/capabilities", response_model=UtilityCapabilities, include_in_schema=False)
def capabilities(request: Request) -> UtilityCapabilities:
    if not _utilities_available(request):
        raise HTTPException(status_code=404, detail="Utilitários indisponíveis.")
    on_vercel = _vercel_runtime()
    return UtilityCapabilities(
        utilities_enabled=True,
        link_resolver_enabled=settings.link_resolver_enabled and (not on_vercel or _restricted_public_ready() or _admin_resolver_ready()),
        admin_login_enabled=on_vercel and _admin_resolver_ready(),
        background_remover_enabled=False if on_vercel else settings.background_remover_enabled,
    )


def _unavailable_result(url: str = "") -> LinkResolveResponse:
    return LinkResolveResponse(
        status="service_unavailable",
        original_url=url,
        final_url=None,
        final_status_code=None,
        redirect_count=0,
        redirects=[],
        security={"https": False, "warnings": [], "reputation_checked": False},
    )


async def _read_request_body(request: Request) -> bytes:
    body = bytearray()
    content_length = request.headers.get("content-length")
    if content_length is not None:
        try:
            declared_length = int(content_length)
        except ValueError as error:
            raise HTTPException(status_code=400, detail="Tamanho da requisição inválido.") from error
        if declared_length < 0:
            raise HTTPException(status_code=400, detail="Tamanho da requisição inválido.")
        if declared_length > _MAX_REQUEST_BODY_BYTES:
            raise HTTPException(status_code=413, detail="Corpo da requisição muito grande.")

    deadline = time.monotonic() + _REQUEST_BODY_TIMEOUT_SECONDS
    while True:
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise HTTPException(status_code=408, detail="A leitura da requisição excedeu o tempo limite.")
        try:
            message = await asyncio.wait_for(request.receive(), timeout=remaining)
        except asyncio.TimeoutError as error:
            raise HTTPException(status_code=408, detail="A leitura da requisição excedeu o tempo limite.") from error
        if message["type"] == "http.disconnect":
            raise HTTPException(status_code=400, detail="A requisição foi interrompida.")
        if message["type"] != "http.request":
            raise HTTPException(status_code=400, detail="A requisição é inválida.")
        chunk = message.get("body", b"")
        if len(chunk) > _MAX_REQUEST_BODY_BYTES - len(body):
            raise HTTPException(status_code=413, detail="Corpo da requisição muito grande.")
        body.extend(chunk)
        if not message.get("more_body", False):
            break
    return bytes(body)


@router.post("/links/resolve", response_model=LinkResolveResponse, include_in_schema=False)
async def resolve_link_endpoint(request: Request) -> LinkResolveResponse:
    """Use the anonymous allowlist or a server-verified Mente admin session on Vercel."""
    if not _resolver_available(request):
        raise HTTPException(status_code=404, detail="Utilitário indisponível.")
    content_type = request.headers.get("content-type", "").split(";", 1)[0].strip().lower()
    if content_type != "application/json":
        raise HTTPException(status_code=415, detail="Envie um corpo application/json.")

    try:
        data = LinkResolveRequest.model_validate_json(await _read_request_body(request))
    except (ValidationError, ValueError, json.JSONDecodeError) as error:
        raise HTTPException(status_code=422, detail="Requisição inválida.") from error

    restricted_public = False
    if _vercel_runtime():
        authorization = request.headers.get("authorization")
        if authorization is not None:
            scheme, separator, token = authorization.partition(" ")
            if (
                scheme.lower() != "bearer"
                or not separator
                or not token
                or token != token.strip()
                or len(token) > _MAX_ADMIN_TOKEN_CHARS
                or any(char.isspace() for char in token)
            ):
                raise HTTPException(status_code=401, detail="Sessão administrativa inválida.")
            if not _admin_resolver_ready():
                raise HTTPException(status_code=403, detail="A resolução ampla exige a sessão administrativa da Mente.")
            administrator = await _verify_mind_admin(token)
            if administrator is None:
                raise HTTPException(status_code=401, detail="Sessão administrativa inválida ou expirada.")
            if not administrator:
                raise HTTPException(status_code=403, detail="Esta conta não possui permissão administrativa.")
        elif _restricted_public_ready():
            restricted_public = True
        else:
            raise HTTPException(status_code=401, detail="Entre na conta administradora da Mente para usar o serviço.")

    if not _RESOLVER_SLOTS.acquire(blocking=False):
        raise HTTPException(
            status_code=429,
            detail="Muitas consultas simultâneas. Tente novamente em instantes.",
            headers={"Retry-After": "2"},
        )

    try:
        try:
            if _vercel_runtime():
                return await resolve_link(data.url, restricted_public=restricted_public)
            return await resolve_link(data.url)
        except Exception as error:
            # Never log the URL, headers, redirect location, or exception message.
            logger.error("link resolver unavailable; error_type=%s", type(error).__name__)
            return _unavailable_result(data.url)
    finally:
        _RESOLVER_SLOTS.release()
