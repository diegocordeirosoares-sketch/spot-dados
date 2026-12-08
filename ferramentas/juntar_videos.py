#!/usr/bin/env python3
"""Junta as partes de um vídeo do gerencial num arquivo só (08/12, pedido do Diego: vídeo demorava a abrir).

O gerencial envia vídeo grande em partes de 7 MB (o GitHub não aceita um envio grande de uma vez) e o app
precisava baixar todas antes de tocar. Aqui as partes viram videos/<id>.mp4 com o índice no começo
(faststart), e o videos.json ganha "arquivo". Assim o celular começa a tocar logo, baixando aos poucos.
As partes ficam guardadas como reserva. Roda pelo GitHub (.github/workflows/juntar-videos.yml).
"""
import json, os, re, shutil, subprocess, sys, tempfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LISTA = os.path.join(RAIZ, 'videos.json')
LIMITE = 95 * 1024 * 1024  # o GitHub recusa arquivo acima de 100 MB


def main():
    d = json.load(open(LISTA, encoding='utf-8'))
    mudou = False
    for v in d.get('videos', []):
        partes = v.get('partes') or []
        if v.get('arquivo') or not partes:
            continue
        if not all(re.match(r'^videos/[\w.-]+\.p\d+\.(mp4|mov|m4v|webm)$', p) for p in partes):
            print(v.get('id'), 'partes com nome estranho, pulei'); continue
        caminhos = [os.path.join(RAIZ, p) for p in partes]
        if not all(os.path.exists(c) for c in caminhos):
            print(v.get('id'), 'faltam partes, pulei'); continue
        ext = partes[0].rsplit('.', 1)[1].lower()
        saida_rel = 'videos/%s.%s' % (re.sub(r'[^\w.-]', '', str(v['id'])), 'mp4' if ext in ('mp4', 'mov', 'm4v') else ext)
        saida = os.path.join(RAIZ, saida_rel)
        with tempfile.TemporaryDirectory() as tmp:
            junto = os.path.join(tmp, 'junto.' + ext)
            with open(junto, 'wb') as o:
                for c in caminhos:
                    with open(c, 'rb') as i:
                        shutil.copyfileobj(i, o)
            final = junto
            if ext in ('mp4', 'mov', 'm4v') and shutil.which('ffmpeg'):
                pronto = os.path.join(tmp, 'pronto.mp4')
                r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', junto, '-c', 'copy', '-movflags', '+faststart', pronto])
                if r.returncode == 0 and os.path.getsize(pronto) > 0.9 * os.path.getsize(junto):
                    final = pronto
                else:
                    print(v['id'], 'ffmpeg não conseguiu, uso as partes coladas')
            if os.path.getsize(final) > LIMITE:
                print(v['id'], 'grande demais para um arquivo só, fica em partes'); continue
            shutil.copyfile(final, saida)
        v['arquivo'] = saida_rel
        mudou = True
        print(v['id'], '->', saida_rel, os.path.getsize(saida) // 1024, 'KB')
    if mudou:
        with open(LISTA, 'w', encoding='utf-8') as o:
            json.dump(d, o, ensure_ascii=False, indent=2)
            o.write('\n')
    else:
        print('nada a juntar')


if __name__ == '__main__':
    sys.exit(main())
