#!/usr/bin/env python3
"""Suíte de qualidade do $pot: roda TODOS os testes de ferramentas/qualidade.json e diz se a versão pode ir ao ar.

Criada em 13/12/2026 (pedido do Diego: a qualidade faz parte do sistema, não depende de auditoria manual).
Uso:  python3 ferramentas/qualidade.py            (tudo; sobe um servidor local na porta 8765 se precisar)
      python3 ferramentas/qualidade.py --rapido   (só os testes sem navegador, ~1 min)
      python3 ferramentas/qualidade.py --parte=1/4  (um quarto dos testes; o GitHub roda as quatro partes ao mesmo tempo)
Sai com código 1 se um teste 'critico' falhar. O GitHub usa isso para barrar a publicação.
"""
import json, os, re, shlex, subprocess, sys, time, urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAPIDO = '--rapido' in sys.argv
# 29/12: a suíte inteira passou de 58 min e o GitHub corta em 60. As partes são fatias da mesma lista: juntas, dão todos os testes.
PARTE = next((a.split('=')[1] for a in sys.argv if a.startswith('--parte=')), '1/1')


def fatia(testes, parte):
    k, n = map(int, parte.split('/'))
    if not 1 <= k <= n:
        sys.exit('parte inválida: ' + parte)
    return testes[k - 1::n]


def servidor_no_ar():
    try:
        urllib.request.urlopen('http://localhost:8765/app/index.html', timeout=3).read(10)
        return True
    except Exception:
        return False


def nome_log(cmd):
    # o GitHub recusa guardar registro com aspas, dois-pontos etc. no nome, e a verificação ficava vermelha com tudo certo (26/12)
    partes = [x.split('/')[-1].replace('--', '') for x in shlex.split(cmd)]
    i = max([k for k, x in enumerate(partes) if x.endswith(('.js', '.mjs', '.py'))] or [0])
    return re.sub(r'[^\w.-]+', '-', '-'.join(partes[i:]), flags=re.ASCII).strip('-') + '.log'


def main():
    cfg = json.load(open(os.path.join(RAIZ, 'ferramentas', 'qualidade.json'), encoding='utf-8'))
    testes = fatia([t for t in cfg['testes'] if not (RAPIDO and t.get('web'))], PARTE)
    srv = None
    if any(t.get('web') for t in testes) and not servidor_no_ar():
        srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=RAIZ, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(30):
            if servidor_no_ar():
                break
            time.sleep(0.5)
    os.makedirs(os.path.join(RAIZ, 'qualidade-saida'), exist_ok=True)
    linhas, criticas = [], 0
    try:
        for t in testes:
            ini = time.time()
            log = os.path.join(RAIZ, 'qualidade-saida', nome_log(t['cmd']))
            try:
                r = subprocess.run(t['cmd'], shell=True, cwd=RAIZ, capture_output=True, text=True, timeout=t.get('limite', 900))
                saida, cod = r.stdout + r.stderr, r.returncode
            except subprocess.TimeoutExpired as e:
                saida, cod = (e.stdout or '') if isinstance(e.stdout, str) else '', 124
            open(log, 'w', encoding='utf-8').write(saida)
            ok = cod == 0
            if not ok and t['nivel'] == 'critico':
                criticas += 1
            fim = [l for l in saida.strip().splitlines() if l.strip()][-1:] or ['']
            falhas = [l for l in saida.splitlines() if l.startswith(('FALHA', 'FALHOU', 'PAGEERR', 'CRITICO'))][:5]
            linhas.append((ok, t, round(time.time() - ini), fim[0][:90], falhas))
            print(('ok    ' if ok else 'FALHOU') + f"  {t['nome']}  ({round(time.time() - ini)} s)  {fim[0][:80]}", flush=True)
            for f in falhas:
                print('        ' + f[:160])
    finally:
        if srv:
            srv.terminate()
    md = ['## Qualidade do $pot', '', '| | Teste | Área | Nível | Tempo | Resultado |', '|---|---|---|---|---|---|']
    for ok, t, s, fim, _ in linhas:
        md.append(f"| {'✅' if ok else ('⛔' if t['nivel'] == 'critico' else '⚠️')} | {t['nome']} | {t['area']} | {t['nivel']} | {s} s | {fim.replace('|', '/')} |")
    md += ['', ('**Versão BLOQUEADA: ' + str(criticas) + ' teste(s) crítico(s) falharam.**') if criticas else '**Tudo certo: pode publicar.**']
    open(os.path.join(RAIZ, 'qualidade-saida', 'resumo.md'), 'w', encoding='utf-8').write('\n'.join(md) + '\n')
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8').write('\n'.join(md) + '\n')
    print('\n' + ('BLOQUEADO: %d teste(s) crítico(s) falharam' % criticas if criticas else 'TUDO CERTO: %d testes' % len(linhas)))
    sys.exit(1 if criticas else 0)


if __name__ == '__main__':
    main()
