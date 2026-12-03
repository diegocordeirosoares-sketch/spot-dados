#!/usr/bin/env python3
"""Manda um texto da Agenda do Câmbio para o gerencial do $pot (repositório spot-dados).

Uso:
  python3 enviar_gerencial.py --tipo dado --titulo "Produção industrial · outubro" texto.txt
  echo "texto" | python3 enviar_gerencial.py --tipo vies --titulo "Viés para a abertura · 03/12"

Tipos: expectativa, vies, agenda, expectativa-dado, dado, leilao, fechamento, outro.
O texto vai no formato do WhatsApp (com *negrito*), igual ao que é mandado ao Diego.
Por padrão cai na caixa de entrada do gerencial. Se o Diego ligou "Publicar resultado de dado
direto" (config.json), o tipo dado vai direto ao ar.
Precisa do gh autenticado com acesso a diegocordeirosoares-sketch/spot-dados.
"""
import argparse, base64, datetime, json, random, re, subprocess, sys

REPO = 'diegocordeirosoares-sketch/spot-dados'
TIPOS = {'expectativa', 'vies', 'agenda', 'expectativa-dado', 'dado', 'leilao', 'fechamento', 'outro'}
BR = datetime.timezone(datetime.timedelta(hours=-3))


def gh(args, entrada=None):
    r = subprocess.run(['gh', 'api'] + args, input=entrada, capture_output=True, text=True)
    return r.returncode, r.stdout, r.stderr


def ler(caminho):
    cod, out, err = gh([f'repos/{REPO}/contents/{caminho}?ref=main'])
    if cod != 0:
        if '404' in err or 'Not Found' in err or 'Not Found' in out:
            return None, None
        raise SystemExit(f'erro ao ler {caminho}: {err.strip() or out.strip()}')
    j = json.loads(out)
    return j['sha'], json.loads(base64.b64decode(j['content']).decode('utf-8'))


def gravar(caminho, obj, msg, sha=None):
    corpo = {'message': msg, 'branch': 'main',
             'content': base64.b64encode(json.dumps(obj, ensure_ascii=False, indent=2).encode('utf-8')).decode()}
    if sha:
        corpo['sha'] = sha
    cod, out, err = gh(['-X', 'PUT', f'repos/{REPO}/contents/{caminho}', '--input', '-'], json.dumps(corpo))
    if cod != 0:
        raise RuntimeError(err.strip() or out.strip())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--tipo', required=True, choices=sorted(TIPOS))
    ap.add_argument('--titulo', default='')
    ap.add_argument('--resumo', default='', help='uma linha para o balão do $pot (opcional)')
    ap.add_argument('arquivo', nargs='?')
    a = ap.parse_args()
    texto = (open(a.arquivo, encoding='utf-8').read() if a.arquivo else sys.stdin.read()).strip()
    texto = re.sub(r'^```\w*\n|\n```$', '', texto).strip()
    if not texto:
        raise SystemExit('texto vazio')
    agora = datetime.datetime.now(BR).replace(microsecond=0)
    titulo = a.titulo.strip() or re.sub(r'[*_]', '', texto.split('\n')[0]).strip()[:90]
    ident = agora.strftime('%Y%m%d-%H%M%S') + '-' + a.tipo + '-' + '%04x' % random.randrange(65536)
    item = {'id': ident, 'tipo': a.tipo, 'titulo': titulo, 'texto': texto, 'resumo': a.resumo.strip() or None,
            'criadoEm': agora.isoformat(), 'origem': 'rotina'}

    _, cfg = ler('config.json')
    if a.tipo == 'dado' and cfg and cfg.get('autoPublicarDado'):
        hoje = agora.date().isoformat()
        for _ in range(3):
            sha, d = ler('diego.json')
            if d and d.get('data') != hoje:
                try:
                    gravar(f"historico/{d['data']}.json", d, f"Arquiva {d['data']}")
                except RuntimeError:
                    pass
                d = None
            d = d or {'versao': 1, 'data': hoje, 'audio': None, 'textos': []}
            item['publicadoEm'] = agora.isoformat()
            d['textos'] = [t for t in d.get('textos', []) if t.get('id') != ident] + [item]
            d['atualizadoEm'] = agora.isoformat()
            try:
                gravar('diego.json', d, 'No ar (automático): ' + titulo, sha)
                print('publicado direto no $pot:', titulo)
                return
            except RuntimeError as e:
                erro = e
        raise SystemExit(f'não consegui publicar: {erro}')

    gravar(f'caixa/{ident}.json', item, 'Caixa: ' + titulo)
    print('na caixa de entrada do gerencial:', titulo)


if __name__ == '__main__':
    main()
