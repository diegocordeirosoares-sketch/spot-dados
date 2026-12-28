#!/usr/bin/env python3
"""Boletim Focus para a imagem de compartilhar do app (focus.json), só de fonte oficial.

14/12/2026 (Diego): a imagem do Focus com a cara da Mesa (ideia tirada do post do Banco Central, sem copiar).
Fonte: Banco Central do Brasil, Expectativas de Mercado (Olinda, ExpectativasMercadoAnuais), mediana.
O Focus sai na segunda às 8h25 com os números da sexta anterior; o robô compara com a sexta de uma semana antes.
Grava só valor que passa na conferência; se a fonte falhar, mantém o arquivo como está.
"""
import json, os, re, sys, datetime, decimal, urllib.request, urllib.parse

ARQ = os.path.join(os.path.dirname(__file__), '..', 'focus.json')
UA = {'User-Agent': 'spot-dados-focus/1.0'}
URL = 'https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoAnuais'
# indicador no BC -> (nome na imagem, unidade, faixa aceitável)
IND = [('IPCA', 'IPCA', '%', (-5, 30)), ('PIB Total', 'PIB', 'var. %', (-15, 15)),
       ('Câmbio', 'Câmbio', 'R$/US$', (2, 15)), ('Selic', 'Selic', '% a.a.', (0, 40))]

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return json.loads(r.read().decode('utf-8'))

def serie(ind, ano):
    q = {'$filter': "Indicador eq '%s' and DataReferencia eq '%d' and baseCalculo eq 0" % (ind, ano),
         '$orderby': 'Data desc', '$top': '40', '$format': 'json', '$select': 'Indicador,Data,DataReferencia,Mediana'}
    d = get(URL + '?' + urllib.parse.urlencode(q, quote_via=urllib.parse.quote))['value']
    return {x['Data']: float(x['Mediana']) for x in d if x.get('Mediana') is not None}

def sexta(ate):
    while ate.weekday() != 4: ate -= datetime.timedelta(days=1)
    return ate

def duas(v):
    """Duas casas com a meia para cima, como o BC publica (5,675 = 5,68). O app arredondava 5,675 para 5,67."""
    return float(decimal.Decimal(str(v)).quantize(decimal.Decimal('0.01'), rounding=decimal.ROUND_HALF_UP))

def par(s, ref):
    """(dia, valor, valor da semana anterior). As duas semanas contam da sexta do boletim, não do último dia com dado:
    em 24/12/2026 (sexta foi Natal) contar 7 dias do dia 24 pegava o dia 17 e inventava uma alta do dólar que não houve."""
    d1 = max(k for k in s if k <= ref.isoformat())
    d0 = max((k for k in s if k <= (ref - datetime.timedelta(days=7)).isoformat()), default=None)
    return d1, duas(s[d1]), (duas(s[d0]) if d0 else None)

def saiu_hoje(hoje):
    """A rotina publicou hoje o resultado do Focus? (diego.json)"""
    try: ts = json.load(open(os.path.join(os.path.dirname(ARQ), 'diego.json'), encoding='utf-8')).get('textos') or []
    except Exception: return False
    return any(t.get('tipo') == 'dado' and re.search(r'\bfocus\b', t.get('titulo') or '', re.I) and str(t.get('publicadoEm') or '')[:10] == hoje.isoformat() for t in ts)

def main():
    hoje = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).date()
    if os.environ.get('SO_SE_SAIU') == 'sim' and not saiu_hoje(hoje):
        print('hoje não saiu resultado do Focus; nada a fazer'); return
    ref = sexta(hoje - datetime.timedelta(days=1))
    ano = ref.year  # o Focus mostra o ano corrente e o próximo
    itens = []
    for ind, nome, un, (mn, mx) in IND:
        anos = {}
        for a in (ano, ano + 1):
            s = serie(ind, a)
            if not s: raise ValueError('sem dados: %s %d' % (ind, a))
            # a sexta do boletim (ou o último dia antes dela) e a sexta anterior
            d1, v, v0 = par(s, ref)
            if not mn < v < mx: raise ValueError('%s %d fora da faixa: %s' % (ind, a, v))
            anos[str(a)] = {'v': v, 'ant': v0, 'data': d1}
        itens.append({'k': nome, 'u': un, 'anos': anos})
    data = max(i['anos'][str(ano)]['data'] for i in itens)
    novo = {'versao': 1, 'data': data, 'anos': [str(ano), str(ano + 1)], 'itens': itens,
            'fonte': 'Banco Central do Brasil, Focus (Expectativas de Mercado, mediana)',
            'conferidoEm': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ')}
    antigo = json.load(open(ARQ)) if os.path.exists(ARQ) else {}
    if {k: v for k, v in antigo.items() if k != 'conferidoEm'} == {k: v for k, v in novo.items() if k != 'conferidoEm'}:
        print('nada mudou'); return
    json.dump(novo, open(ARQ, 'w'), ensure_ascii=False, indent=1)
    print(json.dumps(novo, ensure_ascii=False))

if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        print('Focus falhou, arquivo mantido:', e, file=sys.stderr); sys.exit(1)
