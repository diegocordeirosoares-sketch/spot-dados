# 26/12/2026: um teste com parâmetro entre aspas gerou um registro com aspas no nome; o GitHub recusou guardar e a
# verificação ficou vermelha mesmo com todos os testes certos. Confere que todo teste da lista gera um nome aceito e só dele.
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from qualidade import nome_log

lista = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'qualidade.json'), encoding='utf-8'))['testes']
nomes, falhas = {}, 0
for t in lista:
    n = nome_log(t['cmd'])
    if not re.fullmatch(r'[A-Za-z0-9._-]+\.log', n):
        print('FALHA nome recusado pelo GitHub:', n); falhas += 1
    if n in nomes and nomes[n] != t['cmd']:
        print('FALHA dois testes no mesmo registro:', n); falhas += 1
    nomes[n] = t['cmd']
print('%d registros, %d falha(s)' % (len(nomes), falhas))
sys.exit(1 if falhas else 0)
