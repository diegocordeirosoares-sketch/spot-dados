#!/usr/bin/env python3
"""Manda um texto da Agenda do Câmbio para o gerencial do $pot (repositório spot-dados).

Uso:
  python3 enviar_gerencial.py --tipo dado --titulo "Produção industrial · outubro" texto.txt
  echo "texto" | python3 enviar_gerencial.py --tipo vies --titulo "Viés para a abertura · 03/12"

Tipos: expectativa, vies, agenda, expectativa-dado, dado, leilao, fechamento, alerta, alerta-motivo, outro.
alerta (aviso da escada do dólar, ex.: "▼ USD/BRL -1,0%"; emoji é trocado/tirado sozinho) e alerta-motivo (o texto com o motivo,
que vem logo depois) vão SEMPRE direto ao ar, sem passar pela caixa. O --titulo do alerta vira o
título da notificação no celular e o --resumo é o que o $pot fala.
O texto vai no formato do WhatsApp (com *negrito*), igual ao que é mandado ao Diego.
Por padrão cai na caixa de entrada do gerencial. Se o Diego ligou "Publicar direto" (config.json,
autoPublicarDado), TODO texto da rotina vai direto ao ar (decisão do Diego em 07/12); a nova versão de
expectativa, viés, agenda ou fechamento substitui a antiga que já está no ar hoje.

Grava por git (clone raso guardado em --pasta, padrão ~/spot-dados): pull, grava, commit, push.
Precisa do repositório diegocordeirosoares-sketch/spot-dados anexado à sessão com acesso de escrita.
"""
import argparse, datetime, json, os, random, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from conferir_texto import limpar, problemas  # trava de conteúdo (auditoria 13/12/2026)

URL = 'https://github.com/diegocordeirosoares-sketch/spot-dados'
TIPOS = {'expectativa', 'vies', 'agenda', 'expectativa-dado', 'dado', 'leilao', 'fechamento', 'alerta', 'alerta-motivo', 'outro'}
SEMPRE_DIRETO = {'alerta', 'alerta-motivo'}
ATUALIZAVEIS = {'expectativa', 'vies', 'agenda', 'fechamento'}
BR = datetime.timezone(datetime.timedelta(hours=-3))


def git(pasta, *args, ok=False):
    r = subprocess.run(['git', '-C', pasta] + list(args), capture_output=True, text=True)
    if r.returncode != 0 and not ok:
        raise RuntimeError(f'git {" ".join(args)}: {(r.stderr or r.stdout).strip()}')
    return r


def preparar(pasta):
    if not os.path.isdir(os.path.join(pasta, '.git')):
        r = subprocess.run(['git', 'clone', '--depth', '20', URL, pasta], capture_output=True, text=True)
        if r.returncode != 0:
            raise SystemExit('não consegui clonar o spot-dados: ' + (r.stderr or r.stdout).strip())
    git(pasta, 'fetch', '--depth', '20', 'origin', 'main')
    git(pasta, 'checkout', '-q', '-B', 'main', 'origin/main')


def escrever(pasta, caminho, obj):
    p = os.path.join(pasta, caminho)
    os.makedirs(os.path.dirname(p) or pasta, exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)


def ler(pasta, caminho):
    p = os.path.join(pasta, caminho)
    if not os.path.exists(p):
        return None
    with open(p, encoding='utf-8') as f:
        return json.load(f)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--tipo', required=True, choices=sorted(TIPOS))
    ap.add_argument('--titulo', default='')
    ap.add_argument('--resumo', default='', help='uma linha para o balão do $pot (opcional)')
    ap.add_argument('--pasta', default=os.path.expanduser('~/spot-dados'))
    ap.add_argument('arquivo', nargs='?')
    a = ap.parse_args()
    texto = (open(a.arquivo, encoding='utf-8').read() if a.arquivo else sys.stdin.read()).strip()
    texto = re.sub(r'^```\w*\n|\n```$', '', texto).strip()
    if not texto:
        raise SystemExit('texto vazio')
    agora = datetime.datetime.now(BR).replace(microsecond=0)
    titulo = a.titulo.strip() or re.sub(r'[*_]', '', texto.split('\n')[0]).strip()[:90]
    # 13/12 (auditoria): sem emoji e sem " - " como conector no título (vira título da notificação no celular) e no resumo
    titulo = limpar(titulo); a.resumo = limpar(a.resumo)
    ident = agora.strftime('%Y%m%d-%H%M%S') + '-' + a.tipo + '-' + '%04x' % random.randrange(65536)
    item = {'id': ident, 'tipo': a.tipo, 'titulo': titulo, 'texto': texto, 'resumo': a.resumo.strip() or None,
            'criadoEm': agora.isoformat(), 'origem': 'rotina'}
    pasta = a.pasta

    erro = None
    for _ in range(4):
        preparar(pasta)
        cfg = ler(pasta, 'config.json') or {}
        hoje = agora.date().isoformat()
        no_ar = ler(pasta, 'diego.json')
        atualiza = (a.tipo in ATUALIZAVEIS and no_ar and no_ar.get('data') == hoje
                    and any(t.get('tipo') == a.tipo for t in no_ar.get('textos', [])))
        # 13/12 (auditoria): texto que contradiz os dados do dia ou fere a regra de tom não vai direto ao ar,
        # nem com "Publicar direto" ligado: cai na caixa do gerencial com o motivo, para o Diego decidir.
        bloqueio = problemas(titulo + '\n' + texto + '\n' + (a.resumo or ''), a.tipo, ler(pasta, 'hoje.json'))
        if bloqueio:
            item['bloqueio'] = bloqueio
            print('AVISO: texto retido na caixa pela trava de conteúdo:\n- ' + '\n- '.join(bloqueio))
        if not bloqueio and (a.tipo in SEMPRE_DIRETO or cfg.get('autoPublicarDado')):
            d = no_ar
            if d and d.get('data') != hoje:
                escrever(pasta, f"historico/{d['data']}.json", d)
                d = None
            d = d or {'versao': 1, 'data': hoje, 'audio': None, 'textos': []}
            item['publicadoEm'] = agora.isoformat()
            fica = [t for t in d.get('textos', []) if t.get('id') != ident and not (atualiza and t.get('tipo') == a.tipo)]
            d['textos'] = fica + [item]
            if atualiza:  # versões anteriores do mesmo texto que ainda estejam na caixa saem
                cx = os.path.join(pasta, 'caixa')
                for n in (os.listdir(cx) if os.path.isdir(cx) else []):
                    if re.fullmatch(agora.strftime('%Y%m%d') + r'-\d{6}-' + re.escape(a.tipo) + r'-[0-9a-f]{4}\.json', n):
                        os.remove(os.path.join(cx, n))
            d['atualizadoEm'] = agora.isoformat()
            escrever(pasta, 'diego.json', d)
            msg, fim = 'No ar (automático): ' + titulo, 'publicado direto no $pot: '
        else:
            escrever(pasta, f'caixa/{ident}.json', item)
            msg, fim = 'Caixa: ' + titulo, 'na caixa de entrada do gerencial: '
        git(pasta, 'add', '-A')
        git(pasta, '-c', 'user.name=Agenda do Câmbio', '-c', 'user.email=271045667+diegocordeirosoares-sketch@users.noreply.github.com',
            'commit', '-qm', msg)
        r = git(pasta, 'push', 'origin', 'main', ok=True)
        if r.returncode == 0:
            print(fim + titulo)
            return
        erro = (r.stderr or r.stdout).strip()
    raise SystemExit('não consegui gravar no spot-dados: ' + str(erro))


if __name__ == '__main__':
    main()
