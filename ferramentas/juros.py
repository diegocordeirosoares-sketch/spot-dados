#!/usr/bin/env python3
"""Selic e Fed do app (juros.json), só de fonte oficial.

Selic: meta definida pelo Copom, série 432 do SGS do Banco Central.
Fed: faixa-alvo dos Fed Funds, API do Federal Reserve Bank of New York (reserva: FRED, Fed de St. Louis).
Grava só valor que passa na conferência; se a fonte falhar, mantém o arquivo como está.
"""
import json, os, sys, datetime, urllib.request, csv, io

ARQ = os.path.join(os.path.dirname(__file__), '..', 'juros.json')
UA = {'User-Agent': 'spot-dados-juros/1.0'}

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.read().decode('utf-8')

def selic():
    ini = (datetime.date.today() - datetime.timedelta(days=400)).strftime('%d/%m/%Y')
    d = json.loads(get('https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados?formato=json&dataInicial=' + ini))
    if not d: raise ValueError('SGS 432 vazio')
    v = float(d[-1]['valor'])
    desde = d[-1]['data']
    for x in reversed(d):
        if float(x['valor']) != v: break
        desde = x['data']
    if not 0 < v < 40: raise ValueError('Selic fora da faixa: %s' % v)
    dd, mm, aa = desde.split('/')
    return {'v': v, 'desde': '%s-%s-%s' % (aa, mm, dd), 'fonte': 'Banco Central do Brasil (SGS 432, meta Selic do Copom)'}

def fed():
    try:
        d = json.loads(get('https://markets.newyorkfed.org/api/rates/unsecured/effr/last/1.json'))['refRates'][0]
        de, ate, em = float(d['targetRateFrom']), float(d['targetRateTo']), d['effectiveDate']
        fonte = 'Federal Reserve Bank of New York (faixa-alvo dos Fed Funds)'
    except Exception as e:
        print('NY Fed falhou, usando FRED:', e)
        def ult(serie):
            linhas = [l for l in csv.reader(io.StringIO(get('https://fred.stlouisfed.org/graph/fredgraph.csv?id=' + serie)))][1:]
            linhas = [l for l in linhas if l[1] not in ('', '.')]
            return linhas[-1][0], float(linhas[-1][1])
        em, de = ult('DFEDTARL'); _, ate = ult('DFEDTARU')
        fonte = 'Federal Reserve (FRED, DFEDTARL e DFEDTARU)'
    if not (0 <= de < ate < 15 and abs(ate - de - 0.25) < 0.01): raise ValueError('Fed fora da faixa: %s %s' % (de, ate))
    return {'de': de, 'ate': ate, 'em': em, 'fonte': fonte}

# Dias de decisão (2º dia da reunião). FOMC: federalreserve.gov/monetarypolicy/fomccalendars.htm;
# Copom: calendário de 2027 divulgado pelo Banco Central em 06/2026. Ao sair o calendário de 2028, acrescentar aqui.
COPOM = ['2026-12-09', '2027-01-27', '2027-03-17', '2027-04-28', '2027-06-16', '2027-08-04', '2027-09-22', '2027-10-27', '2027-12-08']
FOMC = ['2026-12-09', '2027-01-27', '2027-03-17', '2027-04-28', '2027-06-09', '2027-07-28', '2027-09-15', '2027-10-27', '2027-11-17']

def hora_de_olhar():
    """12/12 (Diego): Selic e Fed só mudam em dia de decisão. O robô olha na noite da decisão e na manhã seguinte;
    no dia 1º de cada mês confere de reserva (caso o calendário mude). Rodada manual sempre olha."""
    if os.environ.get('FORCAR') == 'sim': return True
    hoje = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).date()
    ontem = (hoje - datetime.timedelta(days=1)).isoformat()
    dias = set(COPOM) | set(FOMC)
    if hoje.isoformat() in dias or ontem in dias: return True
    if hoje.day == 1: return True
    return False

def main():
    if not hora_de_olhar():
        print('hoje não tem decisão de Copom nem de Fed; nada a fazer'); return
    antigo = {}
    if os.path.exists(ARQ):
        antigo = json.load(open(ARQ))
    novo = dict(antigo); novo['versao'] = 1
    for nome, f in (('selic', selic), ('fed', fed)):
        try:
            novo[nome] = f()
        except Exception as e:
            print('falhou', nome, e, file=sys.stderr)
    # a data do EFFR muda todo dia; só vale guardar a data quando a faixa muda (decisão nova)
    if 'fed' in novo and novo.get('fed') is not antigo.get('fed'):
        f = novo['fed']; em = f.pop('em', None)
        a = antigo.get('fed') or {}
        f['desde'] = a.get('desde') if (a.get('de'), a.get('ate')) == (f['de'], f['ate']) and a.get('desde') else em
    if novo == antigo:
        print('nada mudou'); return
    if 'selic' not in novo or 'fed' not in novo:
        print('sem os dois valores, não grava'); sys.exit(1)
    novo['conferidoEm'] = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ')
    json.dump(novo, open(ARQ, 'w'), ensure_ascii=False, indent=1)
    print(json.dumps(novo, ensure_ascii=False))

main()
