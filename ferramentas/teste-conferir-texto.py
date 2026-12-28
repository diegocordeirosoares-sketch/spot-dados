#!/usr/bin/env python3
"""Teste da trava de conteúdo (auditoria 13/12/2026): python3 ferramentas/teste-conferir-texto.py"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from conferir_texto import problemas, limpar

HOJE = {'cotacao': {'valor': 5.75, 'fechamentoAnterior': 5.782}, 'serie': [{'em': '2026-12-11T09:00:00-03:00', 'valor': 5.77}, {'em': '2026-12-11T17:00:00-03:00', 'valor': 5.75}]}
falhas = 0
def caso(nome, cond):
    global falhas
    print(('ok ' if cond else 'FALHOU: ') + nome)
    falhas += 0 if cond else 1

caso('bloqueia alta quando o dia é de queda', problemas('Dólar fecha em alta de 0,5%.', 'fechamento', HOJE))
caso('bloqueia queda quando o dia é de alta', problemas('O dólar caiu hoje.', 'resumo', {'cotacao': {'valor': 5.8, 'fechamentoAnterior': 5.7}, 'serie': []}))
caso('bloqueia porcentagem errada no fechamento', problemas('*Dólar:* R$ 5,750 (-0,95%) ▼', 'fechamento', HOJE))
caso('aceita fechamento certo', not problemas('*FECHAMENTO DO CÂMBIO - 11/12*\n\n• *Dólar:* R$ 5,750 (-0,55%) ▼\n• *PTAX dólar:* R$ 5,73', 'fechamento', HOJE))
caso('aceita arredondamento de 0,01', not problemas('Dólar fechou em queda de 0,56%.', 'resumo', HOJE))
caso('bloqueia "feche o câmbio com a Mesa"', problemas('Feche o câmbio com a Mesa hoje.', 'outro'))
caso('bloqueia produto (ACC)', problemas('Exportador pode antecipar com ACC.', 'outro'))
caso('bloqueia prazo (D+2)', problemas('Liquidação em D+2.', 'outro'))
caso('bloqueia tarifa', problemas('Sem tarifa de contrato.', 'outro')); caso('aceita tarifa de importação na notícia', not problemas('Trump anuncia tarifas de 10% sobre o Brasil.', 'outro'))
caso('bloqueia previsão categórica', problemas('O dólar vai subir amanhã.', 'vies'))
caso('aceita "pode subir"', not problemas('O dólar pode subir se o payroll vier forte.', 'vies'))
caso('alerta no meio do dia não confere número (degrau da escada)', not problemas('🔻 USD/BRL -0,7%', 'alerta', HOJE))
caso('limpar tira emoji e troca seta', limpar('🔻 USD/BRL -0,7%') == '▼ USD/BRL -0,7%')
caso('limpar troca hífen conector', limpar('Agenda do câmbio - sexta') == 'Agenda do câmbio · sexta')
caso('trava pega queda com "na máxima do dia" na frase', problemas('Dólar fechou em queda de 1,76%, na máxima do dia.', 'resumo', {'cotacao': {'valor': 5.8, 'fechamentoAnterior': 5.7}, 'serie': []}))
caso('trava pega "a maior desde maio"', problemas('O dólar caiu 1,76%, a maior queda desde maio.', 'resumo', {'cotacao': {'valor': 5.8, 'fechamentoAnterior': 5.7}, 'serie': []}))
caso('Selic 15% na frase não bloqueia', not problemas('Com a Selic em 15%, o dólar subiu 1,75%.', 'resumo', {'cotacao': {'valor': 5.79975, 'fechamentoAnterior': 5.7}, 'serie': []}))
caso('edição da manhã (variação 0) não bloqueia', not problemas('O dólar sobe 0,40% no exterior.', 'resumo', {'cotacao': {'valor': 5.7, 'fechamentoAnterior': 5.7}, 'serie': []}))
caso('linha do fechamento com sinal trocado bloqueia', problemas('• Dólar: R$ 5,750 (+0,55%) ▲', 'fechamento', HOJE))
caso('limpar mantém "- 0,7%"', limpar('USD/BRL - 0,7%') == 'USD/BRL - 0,7%')
caso('limpar mantém número negativo', limpar('queda de -0,7%') == 'queda de -0,7%')
# publicar_hoje.py: formato e trava da manhã
import json, copy
import publicar_hoje as P
real = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'hoje.json'), encoding='utf-8'))
try: P.validar(copy.deepcopy(real)); caso('hoje.json real passa no formato', True)
except SystemExit as e: caso('hoje.json real passa no formato: ' + str(e), False)
ruim = copy.deepcopy(real); ruim['cotacao']['observadoEm'] = None
try: P.validar(ruim); caso('recusa cotação sem observadoEm', False)
except SystemExit: caso('recusa cotação sem observadoEm', True)
import datetime as _dt
fixa = json.load(open(os.path.join(os.path.dirname(__file__), 'fixtures', 'hoje-2026-12-11.json'), encoding='utf-8'))  # sexta 11/12, caiu 0,55%; não depende da edição do dia
m = copy.deepcopy(fixa); m['edicao']['data'] = _dt.datetime.now(P.BR).date().isoformat(); m['resumo'] = 'Dólar fechou em alta de 0,9%.'; P.conferir_manha(m)
caso('manhã: frase do dia que contradiz os dados sai da edição', m['resumo'] is None)
m = copy.deepcopy(fixa); m['edicao']['data'] = _dt.datetime.now(P.BR).date().isoformat(); m['resumo'] = 'Dólar fechou em queda de 0,55% - sexta.'; P.conferir_manha(m)
caso('manhã: frase certa fica (limpa)', m['resumo'] == 'Dólar fechou em queda de 0,55% · sexta.')
try: P.travar('Feche o câmbio com a Mesa.', 'fato', real); caso('comando fato recusa regra de tom', False)
except SystemExit: caso('comando fato recusa regra de tom', True)
# 21/12: respostas do "Por que mexeu?" (publicar_hoje.py analise)
AN = json.load(open(os.path.join(os.path.dirname(__file__), 'fixtures', 'analises-2026-12.json'), encoding='utf-8'))['dias']
vistas = []
for dia, l in AN.items():
    for x in l:
        pr = P.conferir_analise(x['texto'], x['mais'], x['fontes'], None, vistas, len(x['fontes']) < 2); vistas.append(x)
        caso('análise ' + x['em'][:16] + ' passa na conferência ' + ' | '.join(pr), not pr)
bom = AN['2026-12-21'][0]; conf = lambda t=bom['texto'], m=bom['mais'], f=bom['fontes'], a=(), u=False: ' '.join(P.conferir_analise(t, m, f, None, a, u))
caso('análise recusa texto enorme', 'letras' in conf(t=bom['texto'] * 2)); caso('análise recusa frase solta', 'letras' in conf(t='Dia de vaivém no câmbio.'))
caso('análise recusa uma fonte só sem avisar', 'duas fontes' in conf(f=bom['fontes'][:1])); caso('análise recusa duas páginas do mesmo site', 'duas fontes' in conf(f=[bom['fontes'][0]] * 2))
caso('fonte única precisa dizer que é provável', 'provável' in conf(t='O petróleo caiu 5% e o dólar acompanhou. ' + 'x' * 40, m='Sem mais.', f=bom['fontes'][:1], u=True))
caso('análise recusa a mesma abertura', 'começa igual' in conf(t='O governo quer cortar gastos no ano que vem, e isso ajudou o real nesta manhã de pouco negócio.', a=[bom]))
caso('análise recusa trecho repetido', 'repete' in conf(t='Mudou o assunto: ' + bom['texto'][0].lower() + bom['texto'][1:], a=[bom]))
caso('análise passa na trava de tom', 'previsão' in conf(m='Amanhã o dólar vai subir.'))
# 28/12: texto único, com título; o que o Diego aprovou passa, e o formato grande de antes não volta
UN = json.load(open(os.path.join(os.path.dirname(__file__), 'fixtures', 'analises-texto-unico-2026-12.json'), encoding='utf-8'))['respostas']
vistas = []
for x in UN:
    pr = P.conferir_analise(x['texto'], x['mais'], x['fontes'], None, vistas, False, x['titulo'], x['parado']); vistas.append(x)
    caso('texto único ' + x['em'][:16] + ' passa na conferência ' + ' | '.join(pr), not pr)
u = UN[1]; un = lambda t=u['texto'], m=u['mais'], f=u['fontes'], a=(), tit=u['titulo'], par=False: ' '.join(P.conferir_analise(t, m, f, None, a, False, tit, par))
caso('texto único recusa texto de 131 letras', 'letras' in un(t='a' * 131)); caso('texto único recusa complemento vazio', 'complemento' in un(m='')); caso('texto único recusa complemento de 226 letras', 'o complemento tem' in un(m='a' * 226)); caso('texto único recusa soma acima de 325 letras', 'somam' in un(t='a' * 130, m='b' * 200))
caso('texto único recusa título vazio ou comprido', 'título' in un(tit='') and 'título' in un(tit='a' * 35)); caso('texto único recusa título repetido', 'título igual' in un(a=[{'titulo': u['titulo'], 'texto': 'Outro.'}]))
caso('texto único recusa complemento que repete o texto', 'repete o texto' in un(m=u['texto'])); caso('texto único: a trava de tom olha o título', 'fechar' in un(tit='Feche o câmbio com a Mesa'))
caso('causa pede duas fontes, parado aceita uma', 'duas fontes' in un(f=u['fontes'][:1]) and 'duas fontes' not in un(f=u['fontes'][:1], par=True)); caso('parado sem fonte é recusado', 'fontes' in un(f=[], par=True))
r = {'analises': [dict(x) for x in UN[1:]]}
caso('retirar tira a da hora dita', P.retirar_analise(r, '10h35')['em'] == UN[1]['em'] and len(r['analises']) == 2); caso('retirar sem hora tira a mais nova', P.retirar_analise(r)['em'] == UN[3]['em'] and len(r['analises']) == 1)
try: P.retirar_analise(r, '09:00'); caso('retirar hora que não existe avisa', False)
except SystemExit: caso('retirar hora que não existe avisa', len(r['analises']) == 1)
print('falhas:', falhas)
sys.exit(1 if falhas else 0)
