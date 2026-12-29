#!/usr/bin/env python3
"""As partes que o GitHub roda ao mesmo tempo precisam dar, juntas, todos os testes da suíte, uma vez cada (29/12)."""
import json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import qualidade as q

T = [t['cmd'] for t in json.load(open(os.path.join(q.RAIZ, 'ferramentas', 'qualidade.json'), encoding='utf-8'))['testes']]
Y = open(os.path.join(q.RAIZ, '.github', 'workflows', 'qualidade.yml'), encoding='utf-8').read()
P = re.findall(r"'(\d+/\d+)'", re.search(r'parte: \[(.*?)\]', Y).group(1))
juntas = [c for p in P for c in q.fatia(T, p)]
casos = [('as partes do GitHub dão todos os testes, uma vez cada', len(P) > 1 and sorted(juntas) == sorted(T)),
         ('sem pedir parte, roda a suíte inteira', q.fatia(T, '1/1') == T),
         ('uma parte que falha não cancela as outras', 'fail-fast: false' in Y),
         ('o GitHub passa a parte para a suíte', '--parte=${{ matrix.parte }}' in Y)]
for n, ok in casos:
    print(('ok    ' if ok else 'FALHA ') + n)
sys.exit(0 if all(ok for _, ok in casos) else 1)
