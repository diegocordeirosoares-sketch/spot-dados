#!/usr/bin/env python3
"""Edição de vídeo curto pedida pelo gerencial (roda no GitHub Actions).

Lê cada pasta edicao/<id>/ com pedido.json no estado "na-fila", monta o vídeo
em pé (1080x1920) e grava edicao/<id>/pronto.mp4 e edicao/<id>/status.json.

O que faz: tira faixas pretas, enquadra em 9:16, zoom lento opcional, frase fixa
no topo (caixa branca, serifa reta), falas que trocam ao longo do vídeo e, se
pedido, a legenda da própria fala (Whisper, em português). Sai em H.264 + AAC,
que o iPhone e o Instagram abrem.

Uso: python3 ferramentas/editar_video.py [pasta-do-pedido ...]
"""
import json, os, re, subprocess, sys, tempfile, glob, datetime
from PIL import Image, ImageDraw, ImageFilter, ImageFont

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTES = os.path.join(RAIZ, 'gerencial', 'conteudo', 'fontes')
W, H, FPS = 1080, 1920, 30
FORMATOS = {'9:16': (1080, 1920), '4:5': (1080, 1350), '1:1': (1080, 1080), '16:9': (1920, 1080)}
AZUL = (23, 63, 103, 255)


def agora():
    return datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).isoformat(timespec='seconds')


def sh(*a, **k):
    return subprocess.run(a, check=True, capture_output=True, text=True, **k)


# ---------- letras ----------
_ttf = {}
def fonte(nome, tam):
    """nome: serif, serifB, sans600. Converte o woff2 do gerencial em ttf uma vez."""
    arq = {'serif': 'source-serif-4-latin-400-normal', 'serifB': 'source-serif-4-latin-600-normal',
           'sans600': 'inter-latin-600-normal'}[nome]
    if arq not in _ttf:
        from fontTools.ttLib import TTFont
        f = TTFont(os.path.join(FONTES, arq + '.woff2'))
        f.flavor = None
        destino = os.path.join(tempfile.gettempdir(), arq + '.ttf')
        f.save(destino)
        _ttf[arq] = destino
    return ImageFont.truetype(_ttf[arq], tam)


def palavras(txt):
    """'*trecho*' marca destaque. Devolve [(palavra, destaque)]."""
    out, dest = [], False
    for parte in re.split(r'(\*)', txt or ''):
        if parte == '*':
            dest = not dest
            continue
        for w in parte.split():
            out.append((w, dest))
    return out


def quebrar(ws, larg, f_normal, f_dest):
    linhas, atual, x = [], [], 0
    esp = f_normal.getlength(' ')
    for w, d in ws:
        f = f_dest if d else f_normal
        lw = f.getlength(w)
        extra = esp if atual else 0
        if atual and x + extra + lw > larg:
            linhas.append((atual, x)); atual, x, extra = [], 0, 0
        atual.append((w, d, x + extra, lw)); x += extra + lw
    if atual:
        linhas.append((atual, x))
    # evita uma palavra sozinha na última linha
    if len(linhas) > 1 and len(linhas[-1][0]) == 1 and len(linhas[-2][0]) > 2:
        return quebrar(ws, larg * 0.82, f_normal, f_dest) if larg > 400 else linhas
    return linhas


def png_topo(txt, caminho):
    tam, lh = 64, int(64 * 1.18)
    fn, fb = fonte('serif', tam), fonte('serifB', tam)
    cw = min(W - 140, 1200); bx = (W - cw) / 2
    ls = quebrar(palavras(txt), cw - 72, fn, fb)
    h = (len(ls) - 1) * lh + tam + 64
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    y0 = round(H * 0.156)
    d.rectangle((bx, y0, W - bx, y0 + h), fill=(255, 255, 255, 255))
    for i, (itens, lw) in enumerate(ls):
        x0 = (W - lw) / 2; base = y0 + 30 + tam * 0.82 + i * lh
        for j, (w, dest, x, _) in enumerate(itens):
            ult = i == len(ls) - 1 and j == len(itens) - 1 and w.endswith('.')
            t = w[:-1] if ult else w
            f = fb if dest else fn
            d.text((x0 + x, base), t, font=f, fill=(17, 17, 17, 255), anchor='ls')
            if ult:
                r = 6.5; cx = x0 + x + f.getlength(t) + r + 5
                d.ellipse((cx - r, base - 2 * r, cx + r, base), fill=AZUL)
    im.save(caminho)


def png_fala(txt, caminho, y0=None):
    y0 = round(H * 0.72) if y0 is None else y0
    tam, lh = 54, int(54 * 1.3)
    f = fonte('sans600', tam)
    larg = min(W - 180, 1100)
    ls = quebrar(palavras(txt), larg, f, f)
    if len(ls) == 2 and ls[1][1] < ls[0][1] * 0.5:
        l2 = quebrar(palavras(txt), larg * 0.72, f, f)
        if len(l2) == 2:
            ls = l2
    sombra = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ds = ImageDraw.Draw(sombra)
    caixa = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dc = ImageDraw.Draw(caixa)
    texto = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dt = ImageDraw.Draw(texto)
    for i, (itens, lw) in enumerate(ls):
        x0 = (W - lw) / 2; base = y0 + tam * 0.85 + i * lh
        for w, dest, x, ww in itens:
            if dest:
                dc.rounded_rectangle((x0 + x - 10, base - tam * 0.86, x0 + x + ww + 10, base + tam * 0.26), radius=6, fill=AZUL)
            else:
                ds.text((x0 + x, base + 2), w, font=f, fill=(0, 0, 0, 170), anchor='ls')
            dt.text((x0 + x, base), w, font=f, fill=(255, 255, 255, 255), anchor='ls')
    im = Image.alpha_composite(sombra.filter(ImageFilter.GaussianBlur(7)), caixa)
    Image.alpha_composite(im, texto).save(caminho)


# ---------- vídeo ----------
def sondar(arq):
    j = json.loads(sh('ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height',
                      '-of', 'json', arq).stdout)
    dur = float(j['format']['duration'])
    v = [s for s in j['streams'] if s['codec_type'] == 'video'][0]
    tem_audio = any(s['codec_type'] == 'audio' for s in j['streams'])
    if tem_audio:
        r = subprocess.run(['ffmpeg', '-v', 'info', '-i', arq, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True)
        m = re.search(r'max_volume: (-?[\d.]+) dB', r.stderr)
        if m and float(m.group(1)) < -60:
            tem_audio = False  # gravação muda
    return dur, v['width'], v['height'], tem_audio


def faixas_pretas(arq, dur):
    r = subprocess.run(['ffmpeg', '-v', 'info', '-ss', str(min(1, dur / 3)), '-i', arq, '-t', '2',
                        '-vf', 'cropdetect=24:2:0', '-f', 'null', '-'], capture_output=True, text=True)
    m = re.findall(r'crop=(\d+):(\d+):(\d+):(\d+)', r.stderr)
    return tuple(map(int, m[-1])) if m else None


def transcrever(arq):
    from faster_whisper import WhisperModel
    modelo = WhisperModel(os.environ.get('WHISPER_MODELO', 'small'), device='cpu', compute_type='int8')
    # o áudio sai do FFmpeg (16 kHz, mono) para não depender do PyAV
    import numpy as np
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', arq, '-vn', '-ac', '1', '-ar', '16000', '-f', 's16le', '-'],
                         check=True, capture_output=True).stdout
    audio = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768.0
    segs, _ = modelo.transcribe(audio, language='pt', word_timestamps=True, vad_filter=True)
    ws = []
    for s in segs:
        for w in (s.words or []):
            ws.append((w.word.strip(), w.start, w.end))
    return ws


def blocos_legenda(ws, max_chars=34, max_seg=2.6):
    blocos, atual = [], []
    for w in ws:
        txt = ' '.join(x[0] for x in atual + [w])
        if atual and (len(txt) > max_chars or w[2] - atual[0][1] > max_seg or re.search(r'[.!?]$', atual[-1][0])):
            blocos.append(atual); atual = []
        atual.append(w)
    if atual:
        blocos.append(atual)
    return [(' '.join(x[0] for x in b), b[0][1], b[-1][2]) for b in blocos]


def editar(pasta):
    global W, H
    pedido = json.load(open(os.path.join(pasta, 'pedido.json'), encoding='utf-8'))
    W, H = FORMATOS.get(pedido.get('formato') or '9:16', FORMATOS['9:16'])
    status_arq = os.path.join(pasta, 'status.json')
    def status(**k):
        s = json.load(open(status_arq, encoding='utf-8')) if os.path.exists(status_arq) else {}
        s.update(k); s['atualizadoEm'] = agora()
        json.dump(s, open(status_arq, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    status(estado='editando')
    tmp = tempfile.mkdtemp()
    # junta as partes enviadas pelo gerencial (pedaços de bytes do mesmo arquivo)
    partes = pedido['video'].get('partes') or [pedido['video']['arquivo']]
    entrada = os.path.join(tmp, 'entrada' + os.path.splitext(partes[0])[1].replace('.p1', ''))
    with open(entrada, 'wb') as o:
        for p in partes:
            o.write(open(os.path.join(RAIZ, p), 'rb').read())
    # se o Claude já atendeu o pedido livre (ex.: tirar uma mancha), parte do vídeo dele
    limpo = os.path.join(pasta, 'limpo.mp4')
    if os.path.exists(limpo):
        entrada = limpo
    dur, vw, vh, tem_audio = sondar(entrada)
    corte = faixas_pretas(entrada, dur) or (vw, vh, 0, 0)
    cw, chh, cx, cy = corte

    ins, filtros, n = [], [], 1
    def entrada_png(caminho, ini, fim, fade=True):
        nonlocal n
        ins.extend(['-loop', '1', '-t', '%.2f' % (dur + 0.2), '-i', caminho])
        f = '[%d:v]format=rgba' % n
        if fade:
            f += ',fade=in:st=%.2f:d=0.25:alpha=1' % ini
            if fim < dur - 0.1:
                f += ',fade=out:st=%.2f:d=0.2:alpha=1' % max(ini, fim - 0.2)
        filtros.append((f, ini, fim, fade))
        n += 1

    if pedido.get('topo', '').strip():
        p = os.path.join(tmp, 'topo.png'); png_topo(pedido['topo'], p); entrada_png(p, 0.2, dur + 1)

    transcricao, legendas = '', []
    if tem_audio:
        try:
            ws = transcrever(entrada)
            transcricao = ' '.join(w[0] for w in ws)
            legendas = blocos_legenda(ws) if pedido.get('legendaFala') else []
        except Exception as e:  # sem legenda, segue a edição
            print('Whisper falhou:', e)
    falas = [l.strip() for l in pedido.get('falas', []) if l.strip()]
    y_falas = round(H * 0.615) if legendas else round(H * 0.72)
    if falas:
        passo = (dur - 0.4) / len(falas)
        for i, t in enumerate(falas):
            p = os.path.join(tmp, 'fala%d.png' % i); png_fala(t, p, y_falas)
            entrada_png(p, 0.4 + i * passo, 0.4 + (i + 1) * passo if i < len(falas) - 1 else dur + 1)
    for i, (t, a, b) in enumerate(legendas):
        p = os.path.join(tmp, 'leg%d.png' % i); png_fala(t, p)
        entrada_png(p, a, b, fade=False)

    z = "1+0.08*on/%d" % max(1, int(dur * FPS)) if pedido.get('zoom', True) else '1'
    g = ['[0:v]crop=%d:%d:%d:%d,fps=%d,scale=%d:%d:force_original_aspect_ratio=increase,crop=%d:%d,'
         "zoompan=z='%s':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=%dx%d:fps=%d,setsar=1[b0]"
         % (cw, chh, cx, cy, FPS, W * 2, H * 2, W * 2, H * 2, z, W, H, FPS)]
    atual = 'b0'
    for i, (f, ini, fim, fade) in enumerate(filtros, start=1):
        g.append(f + '[o%d]' % i)
        en = '' if fade else ":enable='between(t,%.2f,%.2f)'" % (ini, fim)
        g.append('[%s][o%d]overlay=shortest=0%s[b%d]' % (atual, i, en, i)); atual = 'b%d' % i
    g.append('[%s]format=yuv420p[v]' % atual)
    saida = os.path.join(pasta, 'pronto.mp4')
    def codificar(crf):
        cmd = ['ffmpeg', '-v', 'error', '-y', '-i', entrada] + ins + ['-filter_complex', ';'.join(g), '-map', '[v]']
        if sondar_tem_trilha(entrada):
            cmd += ['-map', '0:a', '-c:a', 'aac', '-b:a', '128k']
        cmd += ['-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', str(crf),
                '-t', '%.2f' % dur, '-movflags', '+faststart', saida]
        sh(*cmd)
    codificar(20)
    if os.path.getsize(saida) / 1048576 > 90:  # o GitHub não aceita arquivo acima de 100 MB
        codificar(27)
    status(estado='pronto', video=os.path.relpath(saida, RAIZ), duracao=round(dur, 1),
           temAudio=tem_audio, transcricao=transcricao,
           formato=pedido.get('formato', '9:16'), legendaPost=pedido.get('legendaPost', ''),
           aviso='' if tem_audio or not pedido.get('legendaFala') else 'O vídeo veio sem som, então não teve legenda da fala.')
    # o vídeo bruto não fica guardado
    for p in partes + ([os.path.relpath(limpo, RAIZ)] if os.path.exists(limpo) else []):
        if os.path.exists(os.path.join(RAIZ, p)):
            os.remove(os.path.join(RAIZ, p))
    return saida


def sondar_tem_trilha(arq):
    j = json.loads(sh('ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type', '-of', 'json', arq).stdout)
    return any(s['codec_type'] == 'audio' for s in j['streams'])


def main():
    pastas = sys.argv[1:] or sorted(os.path.dirname(p) for p in glob.glob(os.path.join(RAIZ, 'edicao', '*', 'pedido.json')))
    feitos = 0
    for pasta in pastas:
        st = os.path.join(pasta, 'status.json')
        estado = json.load(open(st, encoding='utf-8')).get('estado') if os.path.exists(st) else 'na-fila'
        if estado not in ('na-fila', None):
            continue
        print('Editando', pasta)
        try:
            editar(pasta); feitos += 1
        except Exception as e:
            s = json.load(open(st, encoding='utf-8')) if os.path.exists(st) else {}
            s.update(estado='erro', erro=str(e)[-400:], atualizadoEm=agora())
            json.dump(s, open(st, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
            print('Erro em', pasta, e)
    print(feitos, 'vídeo(s) editado(s)')


if __name__ == '__main__':
    main()
