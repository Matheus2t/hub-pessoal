import json
import time
from datetime import datetime, timedelta, timezone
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
        # Fallback oficial diário para ambientes que bloqueiam a fonte comercial.
        for offset in range(5):
            day = datetime.now(timezone.utc).date() - timedelta(days=offset)
            url = "https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/" \
                f"CotacaoDolarDia(dataCotacao='{day.strftime('%m-%d-%Y')}')?$top=1&$format=json"
            try:
                with urlopen(Request(url, headers={'Accept': 'application/json', 'User-Agent': '2T/1.0'}), timeout=8) as response:
                    rows = json.loads(response.read(100_000)).get('value', [])
                if rows:
                    result = {'pair': 'USD/BRL', 'value': float(rows[0]['cotacaoVenda']), 'updated_at': f'{day.isoformat()}T00:00:00+00:00', 'source': 'bcb.gov.br'}
                    _cache = (now, result)
                    return result
            except (HTTPError, URLError, TimeoutError, OSError, KeyError, TypeError, ValueError, json.JSONDecodeError):
                continue
        raise HTTPException(503, 'Cotação do dólar indisponível no momento.') from None
    except (KeyError, TypeError, ValueError, json.JSONDecodeError):
        raise HTTPException(502, 'A fonte retornou uma cotação inválida.') from None
