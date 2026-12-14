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
    # 14/12 (Diego): a imagem da decisão do Copom mostra a escada da Selic no último ano; guarda cada mudança (desde, valor)
    iso = lambda x: '%s-%s-%s' % tuple(reversed(x.split('/')))
    hist, ant = [], None
    for x in d:
        vx = float(x['valor'])
        if vx != ant: hist.append({'desde': iso(x['data']), 'v': vx}); ant = vx
    if any(not 0 < h['v'] < 40 for h in hist): raise ValueError('histórico da Selic fora da faixa')
    return {'v': v, 'desde': '%s-%s-%s' % (aa, mm, dd), 'hist': hist[-8:], 'fonte': 'Banco Central do Brasil (SGS 432, meta Selic do Copom)'}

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

CAL = os.path.join(os.path.dirname(__file__), 'juros-calendario.json')
MESES_EN = {m: i + 1 for i, m in enumerate(['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'])}
MESES_PT = {m: i + 1 for i, m in enumerate(['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'])}

def ler_cal():
    return json.load(open(CAL))

def fomc_oficial():
    """Lê no site do Federal Reserve as reuniões de cada ano (\"2028 FOMC Meetings\" ... mês ... \"25-26\")."""
    import re, html as H
    t = H.unescape(re.sub(r'<[^>]+>', ' ', get('https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm')))
    t = re.sub(r'\s+', ' ', t)
    out = []
    partes = re.split(r'(\d{4}) FOMC Meetings', t)
    for k in range(1, len(partes) - 1, 2):
        ano, bloco = int(partes[k]), partes[k + 1]
        for m in re.finditer(r'\b(January|February|March|April|May|June|July|August|September|October|November|December)(?:/(January|February|March|April|May|June|July|August|September|October|November|December))? (\d{1,2})(?:-(\d{1,2}))?\*?', bloco):
            mes = MESES_EN[(m.group(2) or m.group(1)).lower()]
            dia = int(m.group(4) or m.group(3))
            try: out.append(datetime.date(ano, mes, dia).isoformat())
            except ValueError: pass
    return sorted(set(out))

def copom_oficial():
    """Calendário do Copom no site do BC ("26 e 27 de janeiro"); o ano é o explícito na data ou o último ano escrito antes dela."""
    import re, html as H
    out = []
    for url in ('https://www.bcb.gov.br/controleinflacao/calendarioreunioescopom',
                'https://www.bcb.gov.br/api/servico/sitebcb/calendarioCopom?ano=%d' % (datetime.date.today().year + 1)):
        try: t = re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' ', get(url))))
        except Exception: continue
        for m in re.finditer(r'(\d{1,2}) e (\d{1,2}) de (' + '|'.join(MESES_PT) + r')(?: de (\d{4}))?', t, re.I):
            anos = re.findall(r'\b(20\d\d)\b', t[:m.start()])
            a = m.group(4) or (anos[-1] if anos else None)
            if not a: continue
            try: out.append(datetime.date(int(a), MESES_PT[m.group(3).lower()], int(m.group(2))).isoformat())
            except ValueError: pass
    return sorted(set(out))

def estender_calendario():
    """12/12 (Diego): o calendário vale para os próximos anos sem ninguém trocar à mão.
    No dia 1º de cada mês (ou na rodada manual), acrescenta só ANOS NOVOS que vierem completos da fonte oficial."""
    cal = ler_cal(); mudou = False
    for nome, f, minimo in (('fomc', fomc_oficial, 6), ('copom', copom_oficial, 6)):
        try: achadas = f()
        except Exception as e: print('calendário', nome, 'falhou:', e); continue
        ult = max(cal[nome])[:4]
        for ano in sorted({d[:4] for d in achadas}):
            if ano <= ult: continue
            datas = [d for d in achadas if d[:4] == ano]
            if len(datas) < minimo: print('calendário', nome, ano, 'incompleto:', datas); continue
            cal[nome] = sorted(set(cal[nome] + datas)); mudou = True; print('calendário', nome, ano, '->', datas)
    if mudou: json.dump(cal, open(CAL, 'w'), ensure_ascii=False, indent=1)

def hora_de_olhar():
    """12/12 (Diego): Selic e Fed só mudam em dia de decisão. O robô olha na noite da decisão e na manhã seguinte;
    no dia 1º de cada mês confere de reserva. Se o ano ainda não tem calendário (o novo não saiu ou não foi lido),
    olha todo dia até ter: nunca fica com número velho. Rodada manual sempre olha."""
    if os.environ.get('FORCAR') == 'sim': return True
    hoje = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).date()
    ontem = (hoje - datetime.timedelta(days=1)).isoformat()
    cal = ler_cal()
    for nome in ('copom', 'fomc'):
        if max(cal[nome]) < hoje.isoformat(): print('sem calendário de', nome, 'para a frente: confere todo dia'); return True
    dias = set(cal['copom']) | set(cal['fomc'])
    # 13/12 (auditoria): a faixa do Fed só aparece na EFFR do NY Fed no dia útil seguinte à decisão (publicada
    # por volta das 9h de Nova York, depois da rodada da manhã). Olhando só na noite da decisão e na manhã
    # seguinte, o app ficava com a faixa antiga até o dia 1º. Agora olha nos 5 dias depois de cada decisão.
    janela = {(hoje - datetime.timedelta(days=k)).isoformat() for k in range(0, 6)}
    return bool(janela & dias) or hoje.day == 1

def main():
    hoje = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).date()
    if hoje.day == 1 or os.environ.get('FORCAR') == 'sim': estender_calendario()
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
