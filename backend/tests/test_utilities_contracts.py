import pytest
import asyncio
import httpx
from fastapi import HTTPException
from pydantic import ValidationError
from pydantic import SecretStr
from starlette.requests import Request

from app import main
from app.config import Settings, settings
from app.utilities.schemas import (
    BackgroundJobStatusResponse,
    ConfirmUploadRequest,
    CreateBackgroundJobRequest,
    LinkResolveRequest,
    LinkResolveResponse,
    UtilityCapabilities,
)
from app.utilities.router import capabilities


def test_api_cors_exposes_retry_after_for_rate_limit_feedback():
    async def run():
        transport = httpx.ASGITransport(app=main.app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            response = await client.get("/api/health", headers={"Origin": "http://localhost:3000"})
        assert response.status_code == 200
        assert response.headers["access-control-expose-headers"] == "Retry-After"

    asyncio.run(run())


def capability_request(client=("127.0.0.1", 43120), origin=None):
    headers = [(b"origin", origin.encode())] if origin else []
    return Request({
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": "GET",
        "scheme": "http",
        "path": "/api/utilities/capabilities",
        "raw_path": b"/api/utilities/capabilities",
        "query_string": b"",
        "root_path": "",
        "headers": headers,
        "client": client,
        "server": ("localhost", 8000),
    })


def enable_all(monkeypatch):
    monkeypatch.setattr(settings, "utilities_enabled", True)
    monkeypatch.setattr(settings, "link_resolver_enabled", True)
    monkeypatch.setattr(settings, "background_remover_enabled", True)


def test_utility_flags_default_to_disabled(monkeypatch):
    for variable in (
        "UTILITIES_ENABLED", "LINK_RESOLVER_ENABLED", "BACKGROUND_REMOVER_ENABLED",
        "LINK_RESOLVER_PUBLIC_ENABLED", "LINK_RESOLVER_PUBLIC_RATE_LIMIT_CONFIRMED",
        "LINK_RESOLVER_PUBLIC_EGRESS_CONFIRMED", "LINK_RESOLVER_RESTRICTED_PUBLIC_ENABLED",
        "LINK_RESOLVER_ADMIN_ENABLED", "MIND_SUPABASE_URL", "MIND_SUPABASE_PUBLISHABLE_KEY",
    ):
        monkeypatch.delenv(variable, raising=False)
    defaults = Settings(_env_file=None)
    assert defaults.utilities_enabled is False
    assert defaults.link_resolver_enabled is False
    assert defaults.link_resolver_admin_enabled is False
    assert defaults.background_remover_enabled is False


def test_resolver_limits_cannot_exceed_hard_caps():
    with pytest.raises(ValidationError):
        Settings(_env_file=None, link_resolver_max_redirects=9)
    with pytest.raises(ValidationError):
        Settings(_env_file=None, link_resolver_total_timeout_seconds=12.1)
    with pytest.raises(ValidationError):
        Settings(_env_file=None, link_resolver_connect_timeout_seconds=3.1)
    with pytest.raises(ValidationError):
        Settings(_env_file=None, link_resolver_read_timeout_seconds=3.1)


def test_capabilities_are_hidden_when_disabled(monkeypatch):
    monkeypatch.setattr(settings, "utilities_enabled", False)
    with pytest.raises(HTTPException) as error:
        capabilities(capability_request())
    assert error.value.status_code == 404


def test_local_capabilities_reflect_independent_flags(monkeypatch):
    monkeypatch.setattr(settings, "utilities_enabled", True)
    monkeypatch.setattr(settings, "link_resolver_enabled", True)
    monkeypatch.setattr(settings, "background_remover_enabled", False)
    response = capabilities(capability_request(origin="http://localhost:3000"))
    assert response.model_dump() == {
        "utilities_enabled": True,
        "link_resolver_enabled": True,
        "admin_login_enabled": False,
        "background_remover_enabled": False,
    }


@pytest.mark.parametrize(
    "client,origin",
    [
        (("203.0.113.9", 43120), "https://matheus2t.com.br"),
        (("127.0.0.1", 43120), "https://matheus2t.com.br"),
    ],
)
def test_capabilities_reject_non_loopback_client_or_origin(monkeypatch, client, origin):
    enable_all(monkeypatch)
    with pytest.raises(HTTPException) as error:
        capabilities(capability_request(client=client, origin=origin))
    assert error.value.status_code == 404


def test_link_endpoint_is_present_but_hidden_from_public_openapi(monkeypatch):
    enable_all(monkeypatch)
    paths = {getattr(route, "path", None) for route in main.app.routes}
    assert "/api/utilities/links/resolve" in paths
    assert "/api/utilities/background/jobs" not in paths
    assert "/api/utilities/links/resolve" not in main.app.openapi()["paths"]


def test_link_contract_limits_raw_url_and_models_all_outcomes():
    assert LinkResolveRequest(url="https://bit.ly/example").url == "https://bit.ly/example"
    with pytest.raises(ValidationError):
        LinkResolveRequest(url="")
    with pytest.raises(ValidationError):
        LinkResolveRequest(url="https://example.com/" + "x" * 2048)

    statuses = [
        "resolved", "destination_identified", "invalid_url", "blocked_url", "timeout", "redirect_loop",
        "redirect_limit", "tls_error", "unresolved", "service_unavailable",
    ]
    for status in statuses:
        response = LinkResolveResponse(
            status=status,
            original_url="https://bit.ly/example",
            final_url="https://example.com/page" if status == "resolved" else None,
            final_status_code=200 if status == "resolved" else None,
            redirect_count=1 if status == "resolved" else 0,
            redirects=[{"url": "https://bit.ly/example", "status_code": 301}] if status == "resolved" else [],
            security={"https": True, "warnings": [], "reputation_checked": False},
        )
        assert response.status == status


def test_background_contracts_validate_upload_and_all_states():
    CreateBackgroundJobRequest(file_name="photo.png", content_type="image/png", size_bytes=1200)
    with pytest.raises(ValidationError):
        CreateBackgroundJobRequest(file_name="photo.png", content_type="image/png", size_bytes=0)
    with pytest.raises(ValidationError):
        ConfirmUploadRequest(job_id="job-1", sha256="short")

    states = ["created", "uploaded", "queued", "processing", "completed", "failed", "expired", "cancelled"]
    for state in states:
        result = BackgroundJobStatusResponse(
            job_id="job-1", status=state, progress_percent=25 if state == "processing" else None
        )
        assert result.status == state


def test_capability_schema_rejects_extra_fields():
    with pytest.raises(ValidationError):
        UtilityCapabilities(
            utilities_enabled=True,
            link_resolver_enabled=False,
            admin_login_enabled=False,
            background_remover_enabled=False,
            secret="must not be accepted",
        )


def _set_link_flags(monkeypatch):
    monkeypatch.setattr(settings, "utilities_enabled", True)
    monkeypatch.setattr(settings, "link_resolver_enabled", True)


def test_vercel_runtime_stays_closed_without_all_public_release_gates(monkeypatch):
    _set_link_flags(monkeypatch)
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setattr(settings, "link_resolver_public_enabled", True)
    monkeypatch.setattr(settings, "link_resolver_public_rate_limit_confirmed", True)
    monkeypatch.setattr(settings, "link_resolver_public_egress_confirmed", False)
    with pytest.raises(HTTPException) as error:
        capabilities(capability_request(client=("203.0.113.10", 43120)))
    assert error.value.status_code == 404

    async def run():
        transport = httpx.ASGITransport(app=main.app)
        async with httpx.AsyncClient(transport=transport, base_url="http://localhost") as client:
            response = await client.post("/api/utilities/links/resolve", json={"url": "https://example.com"})
        assert response.status_code == 404

    asyncio.run(run())


def test_legacy_generic_public_gates_do_not_enable_anonymous_resolution(monkeypatch):
    _set_link_flags(monkeypatch)
    monkeypatch.setenv("VERCEL", "1")
    for setting in (
        "link_resolver_public_enabled",
        "link_resolver_public_rate_limit_confirmed",
        "link_resolver_public_egress_confirmed",
    ):
        monkeypatch.setattr(settings, setting, True)
    monkeypatch.setattr(settings, "background_remover_enabled", True)

    with pytest.raises(HTTPException) as error:
        capabilities(capability_request(
            client=("203.0.113.10", 43120), origin="https://matheus2t.com.br"
        ))
    assert error.value.status_code == 404

    async def run():
        transport = httpx.ASGITransport(app=main.app, client=("203.0.113.10", 43120))
        async with httpx.AsyncClient(transport=transport, base_url="https://matheus2t.com.br") as client:
            response = await client.post(
                "/api/utilities/links/resolve", json={"url": "https://example.com/"},
                headers={"Origin": "https://matheus2t.com.br"},
            )
        assert response.status_code == 404

    asyncio.run(run())


def _enable_admin_resolver(monkeypatch):
    _set_link_flags(monkeypatch)
    monkeypatch.setattr(settings, "link_resolver_admin_enabled", True)
    monkeypatch.setattr(settings, "link_resolver_public_rate_limit_confirmed", True)
    monkeypatch.setattr(settings, "mind_supabase_url", "https://admin-test.supabase.co")
    monkeypatch.setattr(settings, "mind_supabase_publishable_key", SecretStr("sb_publishable_test-key"))


def test_mind_admin_session_is_verified_by_auth_and_admin_rpc(monkeypatch):
    from app.utilities import router as router_module

    _enable_admin_resolver(monkeypatch)
    observed = []

    def handler(request):
        observed.append((request.url.path, request.headers.get("authorization"), request.headers.get("apikey")))
        if request.url.path == "/auth/v1/user":
            return httpx.Response(200, json={"id": "admin-user-id"})
        if request.url.path == "/rest/v1/rpc/mind_is_admin":
            return httpx.Response(200, json=True)
        return httpx.Response(404)

    result = asyncio.run(router_module._verify_mind_admin(
        "test-access-token", transport=httpx.MockTransport(handler)
    ))
    assert result is True
    assert observed == [
        ("/auth/v1/user", "Bearer test-access-token", "sb_publishable_test-key"),
        ("/rest/v1/rpc/mind_is_admin", "Bearer test-access-token", "sb_publishable_test-key"),
    ]


def test_mind_admin_verifier_distinguishes_non_admin_and_rejects_untrusted_config(monkeypatch):
    from app.utilities import router as router_module

    _enable_admin_resolver(monkeypatch)
    handler = httpx.MockTransport(lambda request: httpx.Response(
        200, json={"id": "regular-user"} if request.url.path == "/auth/v1/user" else False
    ))
    assert asyncio.run(router_module._verify_mind_admin("valid-user-token", transport=handler)) is False

    monkeypatch.setattr(settings, "mind_supabase_url", "https://auth.attacker.example")
    assert router_module._admin_resolver_ready() is False
    assert asyncio.run(router_module._verify_mind_admin("valid-user-token")) is None


def test_vercel_admin_session_unlocks_generic_resolution_and_checks_each_request(monkeypatch):
    _enable_admin_resolver(monkeypatch)
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setattr(settings, "link_resolver_restricted_public_enabled", False)
    from app.utilities import router as router_module

    assert capabilities(capability_request(client=("203.0.113.10", 43120))).model_dump() == {
        "utilities_enabled": True,
        "link_resolver_enabled": True,
        "admin_login_enabled": True,
        "background_remover_enabled": False,
    }
    verified = []
    called = []

    async def verify(token):
        verified.append(token)
        return True

    async def fake_resolve(url, **kwargs):
        called.append((url, kwargs))
        return LinkResolveResponse(
            status="resolved", original_url=url, final_url="https://public-site.example/page",
            final_status_code=200, redirect_count=1,
            redirects=[{"url": url, "status_code": 302}],
            security={"https": True, "warnings": [], "reputation_checked": False},
        )

    monkeypatch.setattr(router_module, "_verify_mind_admin", verify)
    monkeypatch.setattr(router_module, "resolve_link", fake_resolve)

    async def run():
        transport = httpx.ASGITransport(app=main.app, client=("203.0.113.10", 43120))
        async with httpx.AsyncClient(transport=transport, base_url="https://matheus2t.com.br") as client:
            response = await client.post(
                "/api/utilities/links/resolve", json={"url": "https://new-domain.example/s"},
                headers={"Authorization": "Bearer admin-token"},
            )
        assert response.status_code == 200
    asyncio.run(run())
    assert verified == ["admin-token"]
    assert called == [("https://new-domain.example/s", {"restricted_public": False})]


def test_vercel_broad_mode_rejects_invalid_or_non_admin_sessions(monkeypatch):
    _enable_admin_resolver(monkeypatch)
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setattr(settings, "link_resolver_restricted_public_enabled", False)
    from app.utilities import router as router_module

    async def verify(_token):
        return False

    called = []

    async def fake_resolve(url, **kwargs):
        called.append((url, kwargs))
        raise AssertionError("The resolver must not run for a non-admin.")

    monkeypatch.setattr(router_module, "_verify_mind_admin", verify)
    monkeypatch.setattr(router_module, "resolve_link", fake_resolve)

    async def run():
        transport = httpx.ASGITransport(app=main.app, client=("203.0.113.10", 43120))
        async with httpx.AsyncClient(transport=transport, base_url="https://matheus2t.com.br") as client:
            response = await client.post(
                "/api/utilities/links/resolve", json={"url": "https://new-domain.example/s"},
                headers={"Authorization": "Bearer user-token"},
            )
        assert response.status_code == 403
        assert response.json()["detail"] == "Esta conta não possui permissão administrativa."
    asyncio.run(run())
    assert called == []


def test_local_concurrency_limit_returns_retryable_429(monkeypatch):
    _set_link_flags(monkeypatch)
    monkeypatch.delenv("VERCEL", raising=False)
    from app.utilities import router as router_module

    acquired_slots = 0
    try:
        while acquired_slots < 4:
            assert router_module._RESOLVER_SLOTS.acquire(blocking=False)
            acquired_slots += 1

        async def run():
            transport = httpx.ASGITransport(app=main.app)
            async with httpx.AsyncClient(transport=transport, base_url="http://localhost") as client:
                return await client.post("/api/utilities/links/resolve", json={"url": "https://example.com"})

        response = asyncio.run(run())
        assert response.status_code == 429
        assert response.headers["retry-after"] == "2"
    finally:
        for _ in range(acquired_slots):
            router_module._RESOLVER_SLOTS.release()


@pytest.mark.parametrize(
    "client_ip,origin",
    [("203.0.113.9", None), ("127.0.0.1", "https://matheus2t.com.br")],
)
def test_resolver_rejects_nonlocal_client_or_origin(monkeypatch, client_ip, origin):
    _set_link_flags(monkeypatch)
    monkeypatch.delenv("VERCEL", raising=False)

    async def run():
        transport = httpx.ASGITransport(app=main.app, client=(client_ip, 43120))
        headers = {"Origin": origin} if origin else {}
        async with httpx.AsyncClient(transport=transport, base_url="http://localhost") as client:
            response = await client.post("/api/utilities/links/resolve", json={"url": "https://example.com"},
                                         headers=headers)
        assert response.status_code == 404

    asyncio.run(run())


def test_resolver_requires_both_flags_and_json_body(monkeypatch):
    monkeypatch.setattr(settings, "utilities_enabled", True)
    monkeypatch.setattr(settings, "link_resolver_enabled", False)
    monkeypatch.delenv("VERCEL", raising=False)

    async def run():
        transport = httpx.ASGITransport(app=main.app)
        async with httpx.AsyncClient(transport=transport, base_url="http://localhost") as client:
            disabled = await client.post("/api/utilities/links/resolve", json={"url": "https://example.com"})
            monkeypatch.setattr(settings, "link_resolver_enabled", True)
            wrong_type = await client.post("/api/utilities/links/resolve", content=b"{}",
                                          headers={"Content-Type": "text/plain"})
            bad_body = await client.post("/api/utilities/links/resolve", content=b"{bad",
                                         headers={"Content-Type": "application/json"})
        assert disabled.status_code == 404
        assert wrong_type.status_code == 415
        assert bad_body.status_code == 422

    asyncio.run(run())


def test_local_endpoint_calls_resolver_without_persisting(monkeypatch):
    _set_link_flags(monkeypatch)
    monkeypatch.delenv("VERCEL", raising=False)
    from app.utilities import router as router_module

    async def fake_resolve(url):
        assert url == "https://example.com/private-query?token=not-logged"
        return LinkResolveResponse(
            status="resolved", original_url=url, final_url=url, final_status_code=200,
            redirect_count=0, redirects=[],
            security={"https": True, "warnings": [], "reputation_checked": False},
        )

    monkeypatch.setattr(router_module, "resolve_link", fake_resolve)

    async def run():
        transport = httpx.ASGITransport(app=main.app)
        async with httpx.AsyncClient(transport=transport, base_url="http://localhost") as client:
            response = await client.post("/api/utilities/links/resolve",
                                         json={"url": "https://example.com/private-query?token=not-logged"})
        assert response.status_code == 200
        payload = response.json()
        assert payload["status"] == "resolved"
        assert payload["final_status_code"] == 200
        assert payload["security"]["reputation_checked"] is False

    asyncio.run(run())


def test_unexpected_resolver_error_does_not_log_submitted_url(monkeypatch, caplog):
    _set_link_flags(monkeypatch)
    monkeypatch.delenv("VERCEL", raising=False)
    from app.utilities import router as router_module

    async def fail(url):
        raise RuntimeError(f"transport error at {url}")

    monkeypatch.setattr(router_module, "resolve_link", fail)

    async def run():
        transport = httpx.ASGITransport(app=main.app)
        async with httpx.AsyncClient(transport=transport, base_url="http://localhost") as client:
            return await client.post("/api/utilities/links/resolve",
                                     json={"url": "https://example.com/?secret=private"})

    response = asyncio.run(run())
    assert response.status_code == 200
    assert response.json()["status"] == "service_unavailable"
    assert "example.com" not in caplog.text
    assert "private" not in caplog.text
    assert "RuntimeError" in caplog.text


def test_oversized_http_body_is_rejected_before_validation(monkeypatch):
    _set_link_flags(monkeypatch)
    monkeypatch.delenv("VERCEL", raising=False)

    async def run():
        transport = httpx.ASGITransport(app=main.app)
        async with httpx.AsyncClient(transport=transport, base_url="http://localhost") as client:
            response = await client.post("/api/utilities/links/resolve", content=b" " * 4097,
                                         headers={"Content-Type": "application/json"})
        assert response.status_code == 413

    asyncio.run(run())


def test_oversized_asgi_chunk_is_rejected_even_with_understated_content_length():
    from app.utilities.router import _read_request_body

    async def receive():
        return {"type": "http.request", "body": b"x" * 4097, "more_body": False}

    request = Request({
        "type": "http", "asgi": {"version": "3.0"}, "http_version": "1.1",
        "method": "POST", "scheme": "http", "path": "/api/utilities/links/resolve",
        "raw_path": b"/api/utilities/links/resolve", "query_string": b"", "root_path": "",
        "headers": [(b"content-type", b"application/json"), (b"content-length", b"1")],
        "client": ("127.0.0.1", 43120), "server": ("localhost", 8000),
    }, receive=receive)

    async def run():
        with pytest.raises(HTTPException) as error:
            await _read_request_body(request)
        assert error.value.status_code == 413

    asyncio.run(run())


def test_declared_oversized_body_is_rejected_before_reading():
    from app.utilities.router import _read_request_body

    async def unexpected_receive():
        raise AssertionError("oversized declared body must be rejected before reading")

    request = Request({
        "type": "http", "asgi": {"version": "3.0"}, "http_version": "1.1",
        "method": "POST", "scheme": "http", "path": "/api/utilities/links/resolve",
        "raw_path": b"/api/utilities/links/resolve", "query_string": b"", "root_path": "",
        "headers": [(b"content-type", b"application/json"), (b"content-length", b"4097")],
        "client": ("127.0.0.1", 43120), "server": ("localhost", 8000),
    }, receive=unexpected_receive)

    async def run():
        with pytest.raises(HTTPException) as error:
            await _read_request_body(request)
        assert error.value.status_code == 413

    asyncio.run(run())


def test_slow_request_body_times_out_before_consuming_a_resolver_slot(monkeypatch):
    _set_link_flags(monkeypatch)
    monkeypatch.delenv("VERCEL", raising=False)
    from app.utilities import router as router_module

    monkeypatch.setattr(router_module, "_REQUEST_BODY_TIMEOUT_SECONDS", 0.01)

    receives = 0

    async def receive():
        nonlocal receives
        receives += 1
        if receives == 1:
            return {"type": "http.request", "body": b'{"url":', "more_body": True}
        await asyncio.sleep(0.05)
        return {"type": "http.request", "body": b'"https://example.com"}', "more_body": False}

    request = Request({
        "type": "http", "asgi": {"version": "3.0"}, "http_version": "1.1",
        "method": "POST", "scheme": "http", "path": "/api/utilities/links/resolve",
        "raw_path": b"/api/utilities/links/resolve", "query_string": b"", "root_path": "",
        "headers": [(b"content-type", b"application/json")], "client": ("127.0.0.1", 43120),
        "server": ("localhost", 8000),
    }, receive=receive)

    async def run():
        with pytest.raises(HTTPException) as error:
            await router_module._read_request_body(request)
        assert error.value.status_code == 408

    asyncio.run(run())
    assert router_module._RESOLVER_SLOTS.acquire(blocking=False)
    router_module._RESOLVER_SLOTS.release()


def test_vercel_restricted_mode_requires_waf_and_never_enables_background_or_broad_egress(monkeypatch):
    _set_link_flags(monkeypatch)
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setattr(settings, "link_resolver_public_enabled", False)
    monkeypatch.setattr(settings, "link_resolver_public_egress_confirmed", False)
    monkeypatch.setattr(settings, "link_resolver_restricted_public_enabled", True)
    monkeypatch.setattr(settings, "link_resolver_public_rate_limit_confirmed", False)
    with pytest.raises(HTTPException) as error:
        capabilities(capability_request(client=("203.0.113.10", 43120)))
    assert error.value.status_code == 404

    monkeypatch.setattr(settings, "link_resolver_public_rate_limit_confirmed", True)
    monkeypatch.setattr(settings, "background_remover_enabled", True)
    response = capabilities(capability_request(client=("203.0.113.10", 43120)))
    assert response.model_dump() == {
        "utilities_enabled": True, "link_resolver_enabled": True,
        "admin_login_enabled": False, "background_remover_enabled": False,
    }

    from app.utilities import router as router_module
    called = []
    async def fake_resolve(url, **kwargs):
        called.append((url, kwargs))
        return LinkResolveResponse(
            status="destination_identified", original_url=url, final_url="https://example.com/land",
            final_status_code=None, redirect_count=1,
            redirects=[{"url": url, "status_code": 302}],
            security={"https": True, "warnings": [], "reputation_checked": False},
        )
    monkeypatch.setattr(router_module, "resolve_link", fake_resolve)

    async def run():
        transport = httpx.ASGITransport(app=main.app, client=("203.0.113.10", 43120))
        async with httpx.AsyncClient(transport=transport, base_url="https://matheus2t.com.br") as client:
            response = await client.post("/api/utilities/links/resolve", json={"url": "https://bit.ly/demo"})
        assert response.status_code == 200
        assert response.json()["status"] == "destination_identified"
        assert response.json()["final_status_code"] is None
    asyncio.run(run())
    assert called == [("https://bit.ly/demo", {"restricted_public": True})]
