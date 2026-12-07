#!/usr/bin/env python3
"""Gera historico/ano.json: a PTAX de venda de cada dia útil dos últimos 13 meses (Banco Central).
Usado pelo botão Ano do gráfico do app. Roda todo dia útil pelo GitHub Actions (.github/workflows/ano.yml).
Uso: python3 ferramentas/ano_ptax.py [arquivo_ptax.json]   (com arquivo, lê dele em vez de buscar no BC)"""
import json, sys, urllib.request, datetime, os

SAIDA = os.path.join(os.path.dirname(__file__), '..', 'historico', 'ano.json')

def buscar(ini, fim):
    url = ("https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarPeriodo("
           "dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)?@dataInicial='%s'&@dataFinalCotacao='%s'&$format=json"
           % (ini.strftime('%m-%d-%Y'), fim.strftime('%m-%d-%Y')))
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'spot-dados'}), timeout=60) as r:
        return json.load(r)

def main():
    hoje = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).date()
    bruto = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else buscar(hoje - datetime.timedelta(days=400), hoje)
    pontos = {}
    for x in bruto.get('value', []):
        v, dh = x.get('cotacaoVenda'), str(x.get('dataHoraCotacao', ''))
        if not isinstance(v, (int, float)) or not (1 < v < 50) or len(dh) < 10: continue
        pontos[dh[:10]] = round(float(v), 4)  # um por dia; se vier repetido, fica o último
    lista = [{'d': d, 'v': pontos[d]} for d in sorted(pontos)]
    if len(lista) < 100: sys.exit('PTAX veio com poucos dias (%d); não troco o arquivo' % len(lista))
    novo = {'versao': 1, 'fonte': 'Banco Central do Brasil, PTAX de venda', 'pontos': lista}
    try: velho = json.load(open(SAIDA))
    except Exception: velho = None
    if velho and velho.get('pontos') == lista:
        print('sem mudança'); return
    novo['atualizadoEm'] = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).isoformat(timespec='seconds')
    with open(SAIDA, 'w') as f: json.dump(novo, f, ensure_ascii=False, separators=(',', ':'))
    print('ok', len(lista), lista[0]['d'], lista[-1]['d'])

main()
