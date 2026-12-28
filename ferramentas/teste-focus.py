#!/usr/bin/env python3
"""28/12/2026: robô do Boletim Focus (focus.py). Semana com feriado compara com a sexta anterior, e a meia arredonda para cima."""
import datetime, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import focus
falhas = 0


def ok(c, m):
    global falhas
    print(('ok ' if c else 'FALHA ') + m)
    falhas += 0 if c else 1


# câmbio de 2026 nas semanas do Natal (Banco Central): 25/12 foi feriado, o último dia com dado é 24/12
S = {'2026-12-17': 5.63, '2026-12-18': 5.68, '2026-12-23': 5.68, '2026-12-24': 5.675}
ref = focus.sexta(datetime.date(2026, 12, 27))
ok(ref == datetime.date(2026, 12, 25), 'a sexta do boletim de 28/12 é 25/12')
ok(focus.par(S, ref) == ('2026-12-24', 5.68, 5.68), 'com o feriado, compara com 18/12 e não inventa alta: %s' % (focus.par(S, ref),))
ok(focus.par({'2026-12-11': 5.6, '2026-12-18': 5.68}, datetime.date(2026, 12, 18)) == ('2026-12-18', 5.68, 5.6), 'semana normal compara com a sexta anterior')
ok(focus.par({'2026-12-24': 5.2}, ref)[2] is None, 'sem a semana anterior, não compara')
ok([focus.duas(v) for v in (5.675, 5.2133, 1.6725, 5.3765)] == [5.68, 5.21, 1.67, 5.38], 'duas casas, meia para cima')
focus.ARQ = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixtures', 'focus.json')
ok(focus.saiu_hoje(datetime.date(2026, 12, 28)) is False, 'sem diego.json, não busca à toa')
print('falhas:', falhas)
sys.exit(1 if falhas else 0)
