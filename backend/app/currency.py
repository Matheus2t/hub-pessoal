import json
import time
from datetime import datetime, timezone
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from fastapi import APIRouter, HTTPException

router = APIRouter(prefix='/api/currency', tags=['currency'])
_cache: tuple[float, dict] | None = None


@router.get('/usd-brl')
def usd_brl():
    global _cache
    now = time.monotonic()
    if _cache and now - _cache[0] < 60:
        return _cache[1]
    request = Request(
        'https://economia.awesomeapi.com.br/json/last/USD-BRL',
        headers={'Accept': 'application/json', 'User-Agent': '2T/1.0'},
    )
    try:
        with urlopen(request, timeout=8) as response:
            payload = json.loads(response.read(100_000))
        quote = payload['USDBRL']
        value = float(quote['bid'])
        if value <= 0:
            raise ValueError()
        result = {
            'pair': 'USD/BRL',
            'value': value,
            'updated_at': datetime.now(timezone.utc).isoformat(),
            'source': 'awesomeapi.com.br',
        }
        _cache = (now, result)
        return result
    except (HTTPError, URLError, TimeoutError, OSError):
        raise HTTPException(503, 'Cotação do dólar indisponível no momento.') from None
    except (KeyError, TypeError, ValueError, json.JSONDecodeError):
        raise HTTPException(502, 'A fonte retornou uma cotação inválida.') from None
