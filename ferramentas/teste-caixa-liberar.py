#!/usr/bin/env python3
"""Caso real de 15/12/2026: o fechamento chegou à caixa 2 s antes da cotação das 17h e ficou retido.
Confere que a cotação nova libera o texto certo e que o texto errado continua retido.
python3 ferramentas/teste-caixa-liberar.py"""
import copy, json, os, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import publicar_hoje as P
from conferir_texto import problemas

falhas = 0
def caso(nome, cond):
    global falhas
    print(('ok ' if cond else 'FALHOU: ') + nome)
    falhas += 0 if cond else 1

HOJE = {'edicao': {'data': '2026-12-15'}, 'cotacao': {'valor': 5.786, 'fechamentoAnterior': 5.773},
        'serie': [{'id': 'p0903', 'em': '2026-12-15T09:03:00-03:00', 'valor': 5.769},
                  {'id': 'p1535', 'em': '2026-12-15T15:35:00-03:00', 'valor': 5.786}]}
TXT = '*FECHAMENTO DO CÂMBIO - 15/12*\n\n• *Dólar:* R$ 5,771 (-0,03%) ▼\n• *PTAX dólar:* R$ 5,7868'
def item(ident, texto, tipo='fechamento'):
    return {'id': ident, 'tipo': tipo, 'titulo': 'Fechamento do câmbio - 15/12', 'texto': texto, 'resumo': None,
            'criadoEm': '2026-12-15T17:51:00-03:00', 'origem': 'rotina', 'bloqueio': ['x']}

def montar(auto=True, itens=()):
    pasta = tempfile.mkdtemp()
    os.makedirs(os.path.join(pasta, 'caixa'))
    json.dump({'autoPublicarDado': auto}, open(os.path.join(pasta, 'config.json'), 'w'))
    json.dump({'versao': 1, 'data': '2026-12-15', 'audio': None, 'textos': [{'id': 'a', 'tipo': 'vies', 'titulo': 'Viés'}]},
              open(os.path.join(pasta, 'diego.json'), 'w'))
    for it in itens:
        json.dump(it, open(os.path.join(pasta, 'caixa', it['id'] + '.json'), 'w'), ensure_ascii=False)
    return pasta

d0 = copy.deepcopy(HOJE)
caso('com a cotação das 15h35 o fechamento certo é retido (o que aconteceu)', problemas(TXT, 'fechamento', d0, hoje_iso='2026-12-15'))
d1 = copy.deepcopy(HOJE); d1['serie'].append({'id': 'p1700', 'em': '2026-12-15T17:00:00-03:00', 'valor': 5.771}); d1['cotacao']['valor'] = 5.771

pasta = montar(itens=[item('20261215-175100-fechamento-a342', TXT)])
caso('sem a cotação nova nada sai da caixa', P.liberar_caixa(pasta, copy.deepcopy(d0)) == [])
lib = P.liberar_caixa(pasta, copy.deepcopy(d1))
no_ar = json.load(open(os.path.join(pasta, 'diego.json')))
caso('cotação das 17h libera o fechamento', lib and not os.listdir(os.path.join(pasta, 'caixa')))
f = [t for t in no_ar['textos'] if t['tipo'] == 'fechamento']
caso('fechamento no ar, sem bloqueio e com publicadoEm', len(f) == 1 and 'bloqueio' not in f[0] and f[0].get('publicadoEm'))
caso('o que já estava no ar continua', any(t['tipo'] == 'vies' for t in no_ar['textos']))

errado = TXT.replace('(-0,03%) ▼', '(+0,95%) ▲')
pasta = montar(itens=[item('20261215-175100-fechamento-b111', errado)])
caso('fechamento com número errado continua na caixa', P.liberar_caixa(pasta, copy.deepcopy(d1)) == [] and os.listdir(os.path.join(pasta, 'caixa')))
pasta = montar(itens=[item('20261215-175100-fechamento-c222', TXT + '\nFeche o câmbio com a Mesa.')])
caso('texto que fere o tom continua na caixa', P.liberar_caixa(pasta, copy.deepcopy(d1)) == [])
pasta = montar(auto=False, itens=[item('20261215-175100-fechamento-d333', TXT)])
caso('com "Publicar direto" desligado, nada vai ao ar sozinho', P.liberar_caixa(pasta, copy.deepcopy(d1)) == [])
ontem = item('20261214-175100-fechamento-e444', TXT)
pasta = montar(itens=[ontem])
caso('texto retido de outro dia não vai ao ar', P.liberar_caixa(pasta, copy.deepcopy(d1)) == [])
manual = dict(item('20261215-175100-fechamento-f555', TXT), origem='gerencial')
pasta = montar(itens=[manual])
caso('só texto da rotina é conferido de novo', P.liberar_caixa(pasta, copy.deepcopy(d1)) == [])

print('\n' + ('tudo certo' if not falhas else f'{falhas} falha(s)'))
sys.exit(1 if falhas else 0)
