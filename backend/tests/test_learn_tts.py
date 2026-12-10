import html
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
    monkeypatch.setattr(settings, "learn_azure_tts_enabled", True)
    monkeypatch.setattr(settings, "learn_azure_tts_aria_hd_enabled", True)
    monkeypatch.setattr(settings, "learn_azure_tts_dariya_enabled", True)
    monkeypatch.setattr(settings, "learn_azure_tts_allowed_usernames", "matheus")
    monkeypatch.setattr(settings, "azure_speech_key", SecretStr("test-azure-secret"))
    monkeypatch.setattr(settings, "azure_speech_region", "brazilsouth")
    monkeypatch.setattr(settings, "mind_cloud_enabled", True)
    monkeypatch.setattr(settings, "mind_supabase_url", "https://example.supabase.co")
    monkeypatch.setattr(settings, "mind_supabase_publishable_key", SecretStr("test-supabase-key"))
    learn_tts._rate_windows.clear()


def test_azure_tts_is_disabled_by_default():
    config = Settings(_env_file=None)
    assert config.learn_azure_tts_enabled is False
    assert config.learn_azure_tts_aria_hd_enabled is False
    assert config.learn_azure_tts_dariya_enabled is False
    assert config.azure_speech_key is None
    assert config.learn_azure_tts_allowed_usernames == ""


def test_azure_tts_rejects_blank_or_oversized_text_and_unknown_language():
    with pytest.raises(ValidationError):
        learn_tts.LearnTtsRequest(text="   ", language="en")
    with pytest.raises(ValidationError):
        learn_tts.LearnTtsRequest(text="x" * 3001, language="en")
    with pytest.raises(ValidationError):
        learn_tts.LearnTtsRequest(text="Hello", language="pt")


def test_azure_tts_requires_a_bearer_token(monkeypatch):
    configure(monkeypatch)
    with pytest.raises(HTTPException) as error:
        learn_tts.speak_with_azure(learn_tts.LearnTtsRequest(text="Hello", language="en"), authorization=None)
    assert error.value.status_code == 401


def test_azure_tts_cannot_use_a_voice_until_its_individual_flag_is_enabled(monkeypatch):
    configure(monkeypatch)
    monkeypatch.setattr(settings, "learn_azure_tts_aria_hd_enabled", False)
    with pytest.raises(HTTPException) as error:
        learn_tts.speak_with_azure(learn_tts.LearnTtsRequest(text="Hello", language="en"), "Bearer valid-token")
    assert error.value.status_code == 503
    assert "Aria Dragon HD" in error.value.detail


def test_azure_tts_allows_only_configured_username(monkeypatch):
    configure(monkeypatch)
    user = {"id": "user-id", "app_metadata": {"learn_username": "another"}}
    monkeypatch.setattr(
        learn_tts.urllib.request,
        "urlopen",
        lambda *_args, **_kwargs: FakeResponse(200, json.dumps(user).encode()),
    )
    with pytest.raises(HTTPException) as error:
        learn_tts.speak_with_azure(
            learn_tts.LearnTtsRequest(text="Hello", language="en"),
            "Bearer valid-token",
        )
    assert error.value.status_code == 403


@pytest.mark.parametrize(
    ("language", "text", "voice_name", "output_format", "locale"),
    [
        ("en", "Hello & goodbye <friend>", "en-US-Aria:DragonHDLatestNeural", "audio-48khz-96kbitrate-mono-mp3", "en-US"),
        ("ru", "Здравствуйте", "ru-RU-DariyaNeural", "audio-24khz-48kbitrate-mono-mp3", "ru-RU"),
    ],
)
def test_azure_tts_uses_the_selected_voice_and_returns_unvalidated_audio(
    monkeypatch, language, text, voice_name, output_format, locale
):
    configure(monkeypatch)
    user = {"id": "user-id", "app_metadata": {"learn_username": "Matheus"}}
    mp3 = b"ID3\x04\x00fixture-audio"
    seen = []

    def fake_urlopen(request, **_kwargs):
        seen.append(request)
        if request.full_url.endswith("/auth/v1/user"):
            return FakeResponse(200, json.dumps(user).encode())
        return FakeResponse(200, mp3, "audio/mpeg")

    monkeypatch.setattr(learn_tts.urllib.request, "urlopen", fake_urlopen)
    response = learn_tts.speak_with_azure(
        learn_tts.LearnTtsRequest(text=text, language=language),
        "Bearer valid-token",
    )

    assert response.body == mp3
    assert response.media_type == "audio/mpeg"
    assert response.headers["Cache-Control"] == "no-store"
    assert response.headers["X-Learn-Audio-Validated"] == "false"
    assert len(seen) == 2
    assert seen[0].get_header("Authorization") == "Bearer valid-token"
    tts_request = seen[1]
    assert tts_request.full_url == "https://brazilsouth.tts.speech.microsoft.com/cognitiveservices/v1"
    headers = {key.casefold(): value for key, value in tts_request.header_items()}
    assert headers["ocp-apim-subscription-key"] == "test-azure-secret"
    assert headers["x-microsoft-outputformat"] == output_format
    assert headers["content-type"] == "application/ssml+xml"
    body = tts_request.data.decode()
    assert f'<speak version="1.0" xml:lang="{locale}">' in body
    assert f'<voice xml:lang="{locale}" name="{voice_name}">' in body
    assert html.escape(text) in body
    assert "test-azure-secret" not in str(response.headers)


def test_azure_tts_rate_limit_returns_retry_after():
    learn_tts._rate_windows.clear()
    for second in range(learn_tts.RATE_LIMIT):
        learn_tts._check_rate_limit("user-id", now=float(second))
    with pytest.raises(HTTPException) as error:
        learn_tts._check_rate_limit("user-id", now=11.5)
    assert error.value.status_code == 429
    assert "Retry-After" in error.value.headers
