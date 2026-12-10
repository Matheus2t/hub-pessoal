import json

import pytest
from fastapi import HTTPException
from pydantic import SecretStr, ValidationError

from app import learn_tts
from app.config import Settings, settings


class FakeHeaders(dict):
    pass


class FakeResponse:
    def __init__(self, status, body, content_type="application/json"):
        self.status = status
        self.body = body
        self.headers = FakeHeaders({"Content-Type": content_type})

    def __enter__(self):
        return self

    def __exit__(self, *_args):
        return False

    def read(self, _limit=-1):
        return self.body


def configure(monkeypatch):
    monkeypatch.setattr(settings, "learn_grok_tts_enabled", True)
    monkeypatch.setattr(settings, "learn_grok_tts_allowed_usernames", "matheus")
    monkeypatch.setattr(settings, "learn_grok_tts_voice_id", "luna")
    monkeypatch.setattr(settings, "xai_api_key", SecretStr("test-xai-secret"))
    monkeypatch.setattr(settings, "mind_cloud_enabled", True)
    monkeypatch.setattr(settings, "mind_supabase_url", "https://example.supabase.co")
    monkeypatch.setattr(settings, "mind_supabase_publishable_key", SecretStr("test-supabase-key"))
    learn_tts._rate_windows.clear()


def test_grok_tts_is_disabled_by_default():
    config = Settings(_env_file=None)
    assert config.learn_grok_tts_enabled is False
    assert config.xai_api_key is None
    assert config.learn_grok_tts_allowed_usernames == ""


def test_grok_tts_rejects_blank_or_oversized_text():
    with pytest.raises(ValidationError):
        learn_tts.LearnGrokTtsRequest(text="   ", language="en")
    with pytest.raises(ValidationError):
        learn_tts.LearnGrokTtsRequest(text="x" * 3001, language="en")
    with pytest.raises(ValidationError):
        learn_tts.LearnGrokTtsRequest(text="Hello", language="pt")


def test_grok_tts_requires_a_bearer_token(monkeypatch):
    configure(monkeypatch)
    with pytest.raises(HTTPException) as error:
        learn_tts.speak_with_grok(learn_tts.LearnGrokTtsRequest(text="Hello", language="en"), authorization=None)
    assert error.value.status_code == 401


def test_grok_tts_allows_only_configured_username(monkeypatch):
    configure(monkeypatch)
    user = {"id": "user-id", "app_metadata": {"learn_username": "another"}}
    monkeypatch.setattr(
        learn_tts.urllib.request,
        "urlopen",
        lambda *_args, **_kwargs: FakeResponse(200, json.dumps(user).encode()),
    )
    with pytest.raises(HTTPException) as error:
        learn_tts.speak_with_grok(
            learn_tts.LearnGrokTtsRequest(text="Hello", language="en"),
            "Bearer valid-token",
        )
    assert error.value.status_code == 403


def test_grok_tts_returns_unvalidated_audio_and_keeps_secrets_server_side(monkeypatch):
    configure(monkeypatch)
    user = {"id": "user-id", "app_metadata": {"learn_username": "Matheus"}}
    mp3 = b"ID3\x04\x00\x00fixture-audio"
    seen = []

    def fake_urlopen(request, **_kwargs):
        seen.append(request)
        if request.full_url.endswith("/auth/v1/user"):
            return FakeResponse(200, json.dumps(user).encode())
        return FakeResponse(200, mp3, "audio/mpeg")

    monkeypatch.setattr(learn_tts.urllib.request, "urlopen", fake_urlopen)
    response = learn_tts.speak_with_grok(
        learn_tts.LearnGrokTtsRequest(text="Здравствуйте", language="ru"),
        "Bearer valid-token",
    )

    assert response.body == mp3
    assert response.media_type == "audio/mpeg"
    assert response.headers["Cache-Control"] == "no-store"
    assert response.headers["X-Learn-Audio-Validated"] == "false"
    assert len(seen) == 2
    assert seen[0].get_header("Authorization") == "Bearer valid-token"
    tts_request = json.loads(seen[1].data)
    assert tts_request == {
        "text": "Здравствуйте",
        "voice_id": "luna",
        "language": "ru",
        "output_format": {"codec": "mp3", "sample_rate": 24000, "bit_rate": 128000},
    }
    assert "test-xai-secret" not in str(response.headers)


def test_grok_tts_rate_limit_returns_retry_after():
    learn_tts._rate_windows.clear()
    for second in range(learn_tts.RATE_LIMIT):
        learn_tts._check_rate_limit("user-id", now=float(second))
    with pytest.raises(HTTPException) as error:
        learn_tts._check_rate_limit("user-id", now=11.5)
    assert error.value.status_code == 429
    assert "Retry-After" in error.value.headers
