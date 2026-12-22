#!/usr/bin/env python3
"""Testes do vigia dos dados (13/12/2026): cada erro conhecido precisa ser pego, e o dia normal não pode dar alarme falso."""
import copy, json, os, subprocess, sys, tempfile

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
BASE = json.load(open(os.path.join(AQUI, 'fixtures', 'hoje-2026-12-11.json'), encoding='utf-8'))  # dia fixo: o teste não depende do dado de hoje
falhas = 0


def rodar(hoje, *extra, diego=None, juros=None):
    p = tempfile.mkdtemp()
    json.dump(hoje, open(os.path.join(p, 'hoje.json'), 'w'), ensure_ascii=False)
    json.dump(diego or {'versao': 1, 'textos': []}, open(os.path.join(p, 'diego.json'), 'w'), ensure_ascii=False)
    json.dump(juros or {'selic': {'v': 13.75}, 'fed': {'de': 4.0, 'ate': 4.25}, 'conferidoEm': '2026-12-12T01:26Z'}, open(os.path.join(p, 'juros.json'), 'w'))
    r = subprocess.run([sys.executable, os.path.join(AQUI, 'vigia_dados.py'), '--pasta', p, '--agora', '2026-12-11T18:00:00-03:00'] + list(extra), capture_output=True, text=True)
    return r.returncode, r.stdout, p


def ok(c, m):
    global falhas
    print(('ok ' if c else 'FALHA ') + m)
    if not c:
        falhas += 1


def caso(nome, mexer, codigo, **kw):
    d = copy.deepcopy(BASE)
    mexer(d)
    cod, out, _ = rodar(d, **kw)
    ok(cod == 1 and codigo in out, nome + ' -> ' + codigo)


cod, out, _ = rodar(BASE)
ok(cod == 0 and 'CRITICO ' not in out, 'dia normal (11/12) sem alarme crítico')
F_AN = [{'nome': 'InfoMoney', 'url': 'https://www.infomoney.com.br/'}]
caso('análise com previsão', lambda d: d.update(analises=[{'em': '2026-12-11T12:00:00-03:00', 'texto': 'O dólar vai subir mais.', 'fontes': F_AN}]), 'texto-ia')
caso('análise sem fonte', lambda d: d.update(analises=[{'em': '2026-12-11T12:00:00-03:00', 'texto': 'O petróleo caiu e aliviou o dólar.'}]), 'texto-ia')
caso('cotação longe do gráfico', lambda d: d['cotacao'].update(valor=6.2), 'cotacao-x-grafico')
caso('ponto do gráfico fora da curva', lambda d: d['serie'][1].update(valor=5.0), 'grafico-fora')
caso('variação informada diferente da conta', lambda d: d['cotacao'].update(variacaoPct=0.8), 'variacao-x-conta')
caso('base da variação diferente do fechamento de ontem', lambda d: d['cotacao'].update(fechamentoAnterior=5.70), 'fechamento-x-base')
caso('fechamento fora da mínima e máxima', lambda d: [i.update(maxima=5.70) for i in d['fechamento']['itens'] if i['id'] == 'usd'], 'fechamento-fora-da-faixa')
caso('texto da IA com previsão', lambda d: d.update(resumo='O dólar vai subir amanhã.'), 'texto-ia')
caso('texto da IA dizendo alta num dia de queda', lambda d: d.update(resumo='Dólar: R$ 5,75 (+0,80%) no fechamento.', edicao=dict(d['edicao'], data='2026-12-11')), 'texto-ia')
caso('leitura chamando para fechar câmbio', lambda d: d['leitura'].update(texto='Bom momento para fechar câmbio.'), 'texto-ia')
caso('notícia no futuro', lambda d: d['linhaDoTempo'][0].update(em='2026-12-11T23:00:00-03:00'), 'noticia-futuro')
caso('ponto do gráfico no futuro', lambda d: d['serie'][-1].update(em='2026-12-11T23:00:00-03:00'), 'grafico-futuro')
caso('formato quebrado (cotação sem hora)', lambda d: d['cotacao'].update(observadoEm='ontem'), 'formato')
caso('Selic absurda', lambda d: None, 'selic-invalida', juros={'selic': {'v': 1375}, 'fed': {'de': 4, 'ate': 4.25}})
caso('texto do Diego com produto, sem validação', lambda d: None, 'texto-diego', diego={'textos': [{'id': 't1', 'tipo': 'texto', 'titulo': 'Use ACC agora', 'texto': 'x', 'publicadoEm': '2026-12-11T10:00:00-03:00'}]})
d = copy.deepcopy(BASE); d['edicao']['data'] = '2026-12-10'
cod, out, _ = rodar(d, '--ao-vivo')
ok(cod == 1 and 'edicao-atrasada' in out, 'às 18h de um dia útil a edição de ontem é cobrada')
cod, out, _ = rodar(BASE, diego={'textos': [{'id': 't1', 'tipo': 'texto', 'titulo': 'Use ACC agora', 'texto': 'x', 'publicadoEm': '2026-12-11T10:00:00-03:00', 'validado': {'em': 'x'}}]})
ok(cod == 0, 'texto do Diego validado por ele não bloqueia')
d = copy.deepcopy(BASE); d['resumo'] = 'O dólar vai subir amanhã.'
cod, out, p = rodar(d, '--corrigir')
novo = json.load(open(os.path.join(p, 'hoje.json'), encoding='utf-8'))
ok(cod == 0 and novo['resumo'] is None and 'CRITICO-CORRIGIDO' in out, '--corrigir tira do ar só o texto errado e mantém o resto')
ok(novo['cotacao'] == BASE['cotacao'] and novo['serie'] == BASE['serie'], '--corrigir não mexe nos números')
print('falhas: %d' % falhas)
sys.exit(1 if falhas else 0)
