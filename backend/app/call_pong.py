"""Ephemeral, two-player Pong relay hosted beside the existing Call signaler."""
import asyncio
import json
import math
import os
import re
import secrets
import time
from collections import deque
from dataclasses import dataclass, field

from fastapi import FastAPI, WebSocket, WebSocketDisconnect


@dataclass(eq=False)
class PongPeer:
    socket: WebSocket
    role: str
    send_lock: asyncio.Lock = field(default_factory=asyncio.Lock)

    async def send(self, message: dict):
        async with self.send_lock:
            await asyncio.wait_for(self.socket.send_json(message), 3)


@dataclass
class PongRoom:
    code: str
    host: PongPeer
    guest: PongPeer | None
    expires: float


class PongRooms:
    """Short-lived invite rooms. The host owns the physics; the guest sends input."""
    def __init__(self, allowed_origins: str, clock=time.time):
        self.origins = {value.strip() for value in allowed_origins.split(",") if value.strip()}
        self.clock = clock
        self.rooms: dict[str, PongRoom] = {}
        self.connections = 0
        self.lock = asyncio.Lock()

    def _sweep(self):
        now = self.clock()
        for code, room in list(self.rooms.items()):
            if room.expires <= now:
                del self.rooms[code]

    async def _read(self, socket: WebSocket, timeout=120):
        raw = await asyncio.wait_for(socket.receive_text(), timeout)
        if len(raw.encode("utf-8")) > 4096:
            raise ValueError("message_too_large")
        try:
            value = json.loads(raw)
        except (TypeError, ValueError):
            raise ValueError("invalid_message") from None
        if not isinstance(value, dict):
            raise ValueError("invalid_message")
        return value

    @staticmethod
    def _valid_state(value):
        if not isinstance(value, dict) or set(value) != {
            "ballX", "ballY", "leftY", "rightY", "leftScore", "rightScore", "status"
        }:
            return False
        for key, maximum in (("ballX", 700), ("ballY", 420), ("leftY", 350), ("rightY", 350)):
            number = value[key]
            if isinstance(number, bool) or not isinstance(number, (int, float)) or not math.isfinite(number) or not 0 <= number <= maximum:
                return False
        for key in ("leftScore", "rightScore"):
            number = value[key]
            if isinstance(number, bool) or not isinstance(number, int) or not 0 <= number <= 7:
                return False
        return value["status"] in {"ready", "playing", "paused", "over"}

    async def _attach(self, peer: PongPeer, message: dict):
        async with self.lock:
            self._sweep()
            if message.get("type") == "create" and set(message) == {"type"}:
                if len(self.rooms) >= 64:
                    raise ValueError("capacity")
                code = secrets.token_urlsafe(9)
                while code in self.rooms:
                    code = secrets.token_urlsafe(9)
                room = PongRoom(code, peer, None, self.clock() + 7200)
                self.rooms[code] = room
                peer.role = "host"
                return room, {"type": "created", "room": code}
            if message.get("type") == "join" and set(message) == {"type", "room"}:
                code = message.get("room")
                if not isinstance(code, str) or not re.fullmatch(r"[A-Za-z0-9_-]{12}", code):
                    raise ValueError("invalid_room")
                room = self.rooms.get(code)
                if not room:
                    raise ValueError("room_unavailable")
                if room.guest:
                    raise ValueError("room_full")
                room.guest = peer
                peer.role = "guest"
                return room, {"type": "joined"}
        raise ValueError("invalid_message")

    async def _relay(self, room: PongRoom, peer: PongPeer, message: dict):
        kind = message.get("type")
        target = None
        outbound = None
        if kind == "ping" and set(message) == {"type"}:
            outbound = {"type": "pong"}
            target = peer
        elif peer is room.host and kind == "start" and set(message) == {"type"}:
            target = room.guest
            outbound = {"type": "start"}
        elif peer is room.host and kind == "state" and set(message) == {"type", "state"} and self._valid_state(message["state"]):
            target = room.guest
            outbound = {"type": "state", "state": message["state"]}
        elif peer is room.guest and kind == "paddle" and set(message) == {"type", "y"}:
            y = message["y"]
            if isinstance(y, bool) or not isinstance(y, (int, float)) or not math.isfinite(y) or not 0 <= y <= 350:
                raise ValueError("invalid_message")
            target = room.host
            outbound = {"type": "paddle", "y": float(y)}
        elif kind == "leave" and set(message) == {"type"}:
            return False
        else:
            raise ValueError("invalid_message")
        if target:
            await target.send(outbound)
        return True

    async def _detach(self, room: PongRoom | None, peer: PongPeer | None):
        notify = None
        async with self.lock:
            self.connections = max(0, self.connections - 1)
            if not room or not peer or self.rooms.get(room.code) is not room:
                return
            if peer is room.host:
                del self.rooms[room.code]
                notify = (room.guest, {"type": "room_closed"}) if room.guest else None
            elif peer is room.guest:
                room.guest = None
                notify = (room.host, {"type": "opponent_left"})
        if notify:
            try:
                await notify[0].send(notify[1])
            except Exception:
                pass

    async def handle(self, socket: WebSocket):
        if (os.getenv("VERCEL") or socket.headers.get("origin") not in self.origins
                or socket.url.query):
            await socket.close(code=1008)
            return
        async with self.lock:
            self._sweep()
            if self.connections >= 128:
                await socket.close(code=1013)
                return
            self.connections += 1
        await socket.accept()
        peer = PongPeer(socket, "pending")
        room = None
        bucket = deque()
        try:
            try:
                handshake = await self._read(socket, 8)
                room, response = await self._attach(peer, handshake)
                await peer.send(response)
                if peer.role == "guest":
                    await room.host.send({"type": "opponent_joined"})
            except ValueError as error:
                await peer.send({"type": "error", "code": str(error)})
                await socket.close(code=1008)
                return
            while True:
                message = await self._read(socket)
                now = time.monotonic()
                while bucket and bucket[0] < now - 10:
                    bucket.popleft()
                if len(bucket) >= 300:
                    raise ValueError("rate_limited")
                bucket.append(now)
                if not await self._relay(room, peer, message):
                    break
        except (WebSocketDisconnect, asyncio.TimeoutError, RuntimeError, ValueError):
            pass
        finally:
            await self._detach(room, peer)


def install_pong_route(app: FastAPI, allowed_origins: str):
    rooms = PongRooms(allowed_origins)
    app.state.pong_rooms = rooms

    @app.websocket("/games/pong/ws")
    async def pong_websocket(socket: WebSocket):
        await rooms.handle(socket)
