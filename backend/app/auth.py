import base64
import hashlib
import hmac
import secrets
import time
from datetime import datetime, timezone

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .config import settings
from .db import get_db
from .models import LearnUser
from .schemas import AuthCredentials, AuthUser

router = APIRouter(prefix='/api/auth', tags=['auth'])
SESSION_COOKIE = 'learn_session'
ITERATIONS = 310_000


def normalize_username(value: str) -> str:
    return ' '.join(value.strip().split()).casefold()


def hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac('sha256', password.encode(), salt, ITERATIONS)
    return f'{base64.urlsafe_b64encode(salt).decode()}${base64.urlsafe_b64encode(digest).decode()}'


def valid_password(password: str, stored: str) -> bool:
    try:
        salt_text, digest_text = stored.split('$', 1)
        salt = base64.urlsafe_b64decode(salt_text.encode())
        expected = base64.urlsafe_b64decode(digest_text.encode())
        actual = hashlib.pbkdf2_hmac('sha256', password.encode(), salt, ITERATIONS)
        return hmac.compare_digest(actual, expected)
    except (ValueError, TypeError):
        return False


def sign_session(user_id: int) -> str:
    expires = int(time.time()) + settings.auth_session_days * 86400
    body = f'{user_id}.{expires}'
    signature = hmac.new(settings.auth_session_secret.encode(), body.encode(), hashlib.sha256).hexdigest()
    return f'{body}.{signature}'


def session_user(token: str | None, db: Session | None):
    if not token or db is None:
        return None
    try:
        user_text, expires_text, signature = token.split('.', 2)
        body = f'{user_text}.{expires_text}'
        if int(expires_text) < int(time.time()) or not hmac.compare_digest(
            signature, hmac.new(settings.auth_session_secret.encode(), body.encode(), hashlib.sha256).hexdigest()
        ):
            return None
        return db.get(LearnUser, int(user_text))
    except (ValueError, TypeError):
        return None


def current_user(learn_session: str | None = Cookie(default=None), db: Session | None = Depends(get_db)):
    user = session_user(learn_session, db)
    if user is None:
        raise HTTPException(401, 'Faça login para acessar o Learn.')
    return user


def user_payload(user: LearnUser) -> AuthUser:
    return AuthUser(id=user.id, username=user.display_username)


@router.post('/register', response_model=AuthUser, status_code=201)
def register(data: AuthCredentials, response: Response, db: Session | None = Depends(get_db)):
    if db is None:
        raise HTTPException(503, 'Autenticação indisponível: banco de dados não configurado.')
    username = normalize_username(data.username)
    if len(username) < 3 or len(username) > 32 or not username.replace('_', '').replace('-', '').isalnum():
        raise HTTPException(422, 'Username deve ter entre 3 e 32 caracteres alfanuméricos, hífen ou sublinhado.')
    if len(data.password) < 8 or len(data.password) > 128:
        raise HTTPException(422, 'A senha deve ter entre 8 e 128 caracteres.')
    user = LearnUser(username=username, display_username=data.username.strip(), password_hash=hash_password(data.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, 'Esse username já está em uso.')
    db.refresh(user)
    response.set_cookie(SESSION_COOKIE, sign_session(user.id), httponly=True, samesite='lax', secure=settings.auth_cookie_secure, max_age=settings.auth_session_days * 86400, path='/')
    return user_payload(user)


@router.post('/login', response_model=AuthUser)
def login(data: AuthCredentials, response: Response, db: Session | None = Depends(get_db)):
    if db is None:
        raise HTTPException(503, 'Autenticação indisponível: banco de dados não configurado.')
    user = db.query(LearnUser).filter(LearnUser.username == normalize_username(data.username)).first()
    if user is None or not valid_password(data.password, user.password_hash):
        raise HTTPException(401, 'Username ou senha inválidos.')
    response.set_cookie(SESSION_COOKIE, sign_session(user.id), httponly=True, samesite='lax', secure=settings.auth_cookie_secure, max_age=settings.auth_session_days * 86400, path='/')
    return user_payload(user)


@router.post('/logout', status_code=204)
def logout(response: Response):
    response.delete_cookie(SESSION_COOKIE, path='/')


@router.get('/me', response_model=AuthUser)
def me(user: LearnUser = Depends(current_user)):
    return user_payload(user)
