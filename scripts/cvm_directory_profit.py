"""Publish a conservative 2025 CVM net-income snapshot for the stock directory.

This is intentionally separate from the full-analysis pipeline: it provides one
annual profit figure for catalog issuers without promising full financial
statement coverage for every listed share.
"""
import argparse
import hashlib
import json
from pathlib import Path
import zipfile
import io

from scripts.cvm_financials import BASE, ROOT, download, money, read_csv, json_bytes

YEAR = 2025
URL = BASE + f'DOC/DFP/DADOS/dfp_cia_aberta_{YEAR}.zip'
FINAL_LABELS = {
    'Lucro/Prejuízo Consolidado do Período',
    'Lucro ou Prejuízo Líquido Consolidado do Período',
    'Lucro/Prejuízo do Período',
    'Lucro ou Prejuízo Líquido do Período',
}
BANK_FINAL_LABEL = 'Lucro/Prejuízo Consolidado do Período'


def statement_rows(archive, cnpj, cvm, scope):
    name = f'dfp_cia_aberta_DRE_{scope}_{YEAR}.csv'
    rows = [r for r in read_csv(archive.read(name))
            if r['CNPJ_CIA'] == cnpj and int(r['CD_CVM']) == cvm
            and r['DT_REFER'] == f'{YEAR}-12-31'
            and r.get('DT_INI_EXERC') == f'{YEAR}-01-01'
            and r['ORDEM_EXERC'] == 'ÚLTIMO']
    if not rows:
        return []
    version = max(int(r['VERSAO']) for r in rows)
    return [r for r in rows if int(r['VERSAO']) == version]


def find_profit(rows, bank):
    # Prefer the standard final DRE line 3.13. Older/custom statements may put
    # the exact final-profit label at 3.11. Never accept the continuing-ops
    # subtotal as total profit when a discontinued-ops line could follow it.
    candidates = []
    for account in ('3.13', '3.11'):
        candidates = [r for r in rows if r['CD_CONTA'] == account
                      and r['DS_CONTA'] in FINAL_LABELS]
        if candidates:
            break
    # A small number of banks publish the final consolidated result directly
    # as 3.09; accept only its exact label.
    if not candidates and bank:
        candidates = [r for r in rows if r['CD_CONTA'] == '3.09'
                      and r['DS_CONTA'] == BANK_FINAL_LABEL]
    values = {(r['DS_CONTA'], money(r)) for r in candidates}
    if len(values) != 1:
        return None
    label, value = next(iter(values))
    evidence = candidates[0]
    return {
        'profit': value,
        'account': evidence['CD_CONTA'],
        'label': label,
        'scope': evidence['_scope'],
        'version': int(evidence['VERSAO']),
        'document_id': evidence.get('ID_DOC'),
    }


def build(refresh=False, approve_revisions=False):
    registry_path = ROOT / 'docs/stocks-v3-issuers.json'
    registry = json.loads(registry_path.read_text(encoding='utf8'))
    blob = download(URL, ROOT / '.vercel/cvm-cache-v2', refresh)
    archive = zipfile.ZipFile(io.BytesIO(blob))
    metadata = list(read_csv(archive.read(f'dfp_cia_aberta_{YEAR}.csv')))
    companies = {}
    missing = []
    for issuer in registry['issuers']:
        scopes = []
        for scope in ('con', 'ind'):
            rows = statement_rows(archive, issuer['cnpj'], issuer['cvm'], scope)
            if rows:
                for row in rows:
                    row['_scope'] = scope
                scopes.append((scope, rows))
        # Prefer consolidated figures; individual is a fallback only when the
        # consolidated DFP does not contain a uniquely identified final result.
        selected = None
        for scope, rows in scopes:
            selected = find_profit(rows, bank=issuer['sector'] == 'Bancos')
            if selected:
                break
        if selected is None:
            missing.append(issuer['cnpj'])
            continue
        docs = [r for r in metadata if r['CNPJ_CIA'] == issuer['cnpj']
                and r['DT_REFER'] == f'{YEAR}-12-31'
                and int(r['VERSAO']) == selected['version']]
        doc_ids = {r['ID_DOC'] for r in docs}
        if len(doc_ids) != 1:
            raise ValueError(f"{issuer['cnpj']}: annual DFP document is ambiguous")
        selected['document_id'] = next(iter(doc_ids))
        selected['year'] = YEAR
        selected['cnpj'] = issuer['cnpj']
        selected['cvm'] = issuer['cvm']
        selected['name'] = issuer['name']
        companies[issuer['cnpj']] = selected

    output = ROOT / 'frontend/public/financials/directory-profit-2025.json'
    previous = json.loads(output.read_text(encoding='utf8')) if output.exists() else None
    if previous and not approve_revisions:
        for cnpj, old in previous['companies'].items():
            new = companies.get(cnpj)
            if not new or (new['profit'], new['account'], new['scope']) != (old['profit'], old['account'], old['scope']):
                raise ValueError(f'{cnpj}: published profit changed; review before using --approve-revisions')
    result = {
        'year': YEAR,
        'processed_at': __import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat(),
        'source': 'CVM DFP',
        'dataset': URL,
        'sha256': hashlib.sha256(blob).hexdigest(),
        'license': 'ODbL-1.0',
        'attribution': 'Comissão de Valores Mobiliários (CVM); valores normalizados pela 2T',
        'companies': companies,
        'coverage': {'available': len(companies), 'catalog_issuers': len(registry['issuers']), 'unavailable': len(missing)},
        'limitations': ['Um único exercício anual (2025).', 'Somente lucro líquido identificado por conta/descrição final da DRE.', 'Não substitui a análise financeira completa; emissores sem mapeamento inequívoco ficam indisponíveis.'],
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    temp = output.with_suffix('.tmp')
    temp.write_bytes(json_bytes(result))
    temp.replace(output)
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--refresh', action='store_true')
    parser.add_argument('--approve-revisions', action='store_true')
    args = parser.parse_args()
    result = build(args.refresh, args.approve_revisions)
    print(json.dumps({'coverage': result['coverage'], 'sha256': result['sha256']}, ensure_ascii=True))
