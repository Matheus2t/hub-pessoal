import pytest
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from backend.app.call_signaling import CallSettings, create_app

ORIGIN = "http://127.0.0.1:8001"
SITE = "https://matheus2t.com.br"
SIGNAL = "https://signal-test.onrender.com"
KEY = "synthetic-private-owner-key-for-pong-tests-not-production-0123456789"


@pytest.fixture
def service(monkeypatch):
    monkeypatch.delenv("VERCEL", raising=False)
    with TestClient(create_app(CallSettings(admin_key=KEY, allowed_origins=ORIGIN))) as client:
        yield client


def test_invite_room_relays_host_state_and_guest_input(service):
    with service.websocket_connect("/games/pong/ws", headers={"origin": ORIGIN}) as host:
        host.send_json({"type": "create"})
        created = host.receive_json()
        assert created["type"] == "created"
        assert len(created["room"]) == 12
        with service.websocket_connect("/games/pong/ws", headers={"origin": ORIGIN}) as guest:
            guest.send_json({"type": "join", "room": created["room"]})
            assert guest.receive_json() == {"type": "joined"}
            assert host.receive_json() == {"type": "opponent_joined"}
            guest.send_json({"type": "paddle", "y": 160})
            assert host.receive_json() == {"type": "paddle", "y": 160.0}
            state = {"ballX": 350, "ballY": 210, "leftY": 90, "rightY": 160,
                     "leftScore": 2, "rightScore": 1, "status": "playing"}
            host.send_json({"type": "state", "state": state})
            assert guest.receive_json() == {"type": "state", "state": state}
            host.send_json({"type": "start"})
            assert guest.receive_json() == {"type": "start"}
        assert host.receive_json() == {"type": "opponent_left"}


def test_invite_room_rejects_third_player_and_can_be_rejoined(service):
    with service.websocket_connect("/games/pong/ws", headers={"origin": ORIGIN}) as host:
        host.send_json({"type": "create"})
        room = host.receive_json()["room"]
        with service.websocket_connect("/games/pong/ws", headers={"origin": ORIGIN}) as guest:
            guest.send_json({"type": "join", "room": room})
            assert guest.receive_json()["type"] == "joined"
            host.receive_json()
            with service.websocket_connect("/games/pong/ws", headers={"origin": ORIGIN}) as extra:
                extra.send_json({"type": "join", "room": room})
                assert extra.receive_json() == {"type": "error", "code": "room_full"}
            guest.close()
            assert host.receive_json() == {"type": "opponent_left"}
            with service.websocket_connect("/games/pong/ws", headers={"origin": ORIGIN}) as rejoined:
                rejoined.send_json({"type": "join", "room": room})
                assert rejoined.receive_json()["type"] == "joined"
                assert host.receive_json() == {"type": "opponent_joined"}


@pytest.mark.parametrize("origin", [None, "null", "https://evil.example"])
def test_invite_socket_requires_exact_origin(service, origin):
    headers = {"origin": origin} if origin else {}
    with pytest.raises(WebSocketDisconnect):
        with service.websocket_connect("/games/pong/ws", headers=headers):
            pass


def test_invite_socket_rejects_query_strings_and_invalid_room_codes(service):
    with pytest.raises(WebSocketDisconnect):
        with service.websocket_connect("/games/pong/ws?room=secret", headers={"origin": ORIGIN}):
            pass
    with service.websocket_connect("/games/pong/ws", headers={"origin": ORIGIN}) as guest:
        guest.send_json({"type": "join", "room": "short"})
        assert guest.receive_json() == {"type": "error", "code": "invalid_room"}


def test_public_render_boundary_allows_only_pong_socket_alongside_call(monkeypatch):
    monkeypatch.setenv("RENDER", "true")
    monkeypatch.setenv("RENDER_EXTERNAL_URL", SIGNAL)
    monkeypatch.delenv("VERCEL", raising=False)
    settings = CallSettings(admin_key=KEY, proxy_mode="render", allowed_origins=SITE)
    with TestClient(create_app(settings), base_url=SIGNAL) as client:
        headers = {"origin": SITE, "x-forwarded-proto": "https"}
        with client.websocket_connect(SIGNAL.replace("https:", "wss:") + "/games/pong/ws", headers=headers) as host:
            host.send_json({"type": "create"})
            assert host.receive_json()["type"] == "created"
        assert client.get("/games/pong/ws", headers=headers).status_code == 404
        assert client.get("/api/health", headers=headers).status_code == 404
