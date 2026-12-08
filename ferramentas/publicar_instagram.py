#!/usr/bin/env python3
"""Publica no Instagram o que o gerencial pediu (roda no GitHub Actions do spot-dados).

O gerencial grava ig/<id>/pedido.json e as mídias (JPEG ou MP4, às vezes em partes).
Aqui as partes viram um arquivo só, o site publica a pasta (o Instagram precisa
buscar a mídia num endereço público) e a API oficial do Instagram publica.

Destinos: feed (uma foto vira post; várias viram carrossel, até 10), reels (vídeo) e stories
(cada foto ou vídeo vira um story). Um pedido pode ter mais de um destino.

Segredos: IG_TOKEN (token de longa duração do Instagram); IG_USER_ID é opcional (sai do próprio token).
Uso: python3 ferramentas/publicar_instagram.py preparar   (junta as partes)
     python3 ferramentas/publicar_instagram.py publicar   (depois que o site publicou)
     python3 ferramentas/publicar_instagram.py renovar    (estica o token por mais 60 dias)
"""
import datetime, glob, json, os, sys, time, urllib.parse, urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.environ.get('SITE', 'https://app.mesadecambio.com.br/')
API = os.environ.get('IG_API', 'https://graph.instagram.com/v25.0/')
TOKEN = os.environ.get('IG_TOKEN', '')
IG = os.environ.get('IG_USER_ID', '')


def agora():
    return datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).isoformat(timespec='seconds')


def pedidos(estado):
    for p in sorted(glob.glob(os.path.join(RAIZ, 'ig', '*', 'pedido.json'))):
        pasta = os.path.dirname(p)
        st = os.path.join(pasta, 'status.json')
        s = json.load(open(st, encoding='utf-8')) if os.path.exists(st) else {'estado': 'na-fila'}
        if s.get('estado') == estado:
            yield pasta, json.load(open(p, encoding='utf-8')), s


def gravar_status(pasta, **k):
    st = os.path.join(pasta, 'status.json')
    s = json.load(open(st, encoding='utf-8')) if os.path.exists(st) else {}
    s.update(k); s['atualizadoEm'] = agora()
    json.dump(s, open(st, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


def preparar():
    """Junta as partes de cada mídia e marca o pedido como pronto para o site publicar."""
    n = 0
    for pasta, ped, _ in pedidos('na-fila'):
        if ped.get('quando') and ped['quando'] > agora():
            continue  # agendado para depois
        for m in ped['midias']:
            if m.get('partes'):
                destino = os.path.join(RAIZ, m['arquivo'])
                with open(destino, 'wb') as o:
                    for p in m['partes']:
                        o.write(open(os.path.join(RAIZ, p), 'rb').read())
                for p in m['partes']:
                    os.remove(os.path.join(RAIZ, p))
        gravar_status(pasta, estado='enviando')
        n += 1
    print(n, 'pedido(s) preparado(s)')


def chamar(caminho, dados=None, metodo='POST'):
    dados = dict(dados or {}); dados['access_token'] = TOKEN
    corpo = urllib.parse.urlencode(dados).encode()
    url = API + caminho
    if metodo == 'GET':
        req = urllib.request.Request(url + '?' + corpo.decode())
    else:
        req = urllib.request.Request(url, data=corpo, method='POST')
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        msg = e.read().decode('utf-8', 'replace')
        try:
            msg = json.loads(msg)['error']['message']
        except Exception:
            pass
        raise RuntimeError(msg) from None


def esperar_pronto(cid, limite=600):
    t0 = time.time()
    while time.time() - t0 < limite:
        s = chamar(cid, {'fields': 'status_code'}, 'GET').get('status_code')
        if s == 'FINISHED':
            return
        if s in ('ERROR', 'EXPIRED'):
            raise RuntimeError('O Instagram recusou a mídia (' + s + ').')
        time.sleep(10)
    raise RuntimeError('O Instagram demorou demais para processar o vídeo.')


def esperar_site(url, limite=420):
    t0 = time.time()
    while time.time() - t0 < limite:
        try:
            with urllib.request.urlopen(urllib.request.Request(url, method='HEAD'), timeout=20) as r:
                if r.status == 200:
                    return
        except Exception:
            pass
        time.sleep(15)
    raise RuntimeError('O site não publicou a mídia a tempo: ' + url)


def container(m, extra):
    url = SITE + m['arquivo']
    esperar_site(url)
    d = dict(extra)
    if m['arquivo'].lower().endswith('.mp4'):
        d.setdefault('media_type', 'VIDEO' if extra.get('is_carousel_item') else 'REELS'); d['video_url'] = url
    else:
        d['image_url'] = url
    cid = chamar(IG + '/media', d)['id']
    esperar_pronto(cid)  # foto fica pronta na hora; vídeo leva alguns minutos
    return cid


def publicar_container(cid):
    mid = chamar(IG + '/media_publish', {'creation_id': cid})['id']
    try:
        return chamar(mid, {'fields': 'permalink'}, 'GET').get('permalink', '')
    except Exception:
        return ''


def publicar_um(ped, feitos):
    """Publica em cada destino pedido (feed, reels, stories) e devolve os links."""
    midias, legenda = ped['midias'][:10], ped.get('legenda', '')
    for destino in ped['destinos']:
        if destino == 'feed' and len(midias) > 1:
            filhos = [container(m, {'is_carousel_item': 'true'}) for m in midias]
            cid = chamar(IG + '/media', {'media_type': 'CAROUSEL', 'children': ','.join(filhos), 'caption': legenda})['id']
            esperar_pronto(cid)
            feitos.append({'destino': 'carrossel', 'link': publicar_container(cid)})
        elif destino == 'feed':
            feitos.append({'destino': 'post', 'link': publicar_container(container(midias[0], {'caption': legenda}))})
        elif destino == 'reels':
            cid = container(midias[0], {'media_type': 'REELS', 'caption': legenda, 'share_to_feed': 'true'})
            feitos.append({'destino': 'reels', 'link': publicar_container(cid)})
        elif destino == 'stories':
            for m in midias:  # cada imagem ou vídeo vira um story
                feitos.append({'destino': 'story', 'link': publicar_container(container(m, {'media_type': 'STORIES'}))})
    return feitos


def publicar():
    global IG
    if TOKEN and not IG:  # sem IG_USER_ID: descobre pela própria conta do token
        try:
            IG = str(chamar('me', {'fields': 'user_id'}, 'GET').get('user_id', ''))
        except Exception as e:
            print('Não achei a conta:', e)
    if not TOKEN or not IG:
        for pasta, _, _ in pedidos('enviando'):
            gravar_status(pasta, estado='erro', erro='A conta do Instagram ainda não foi ligada no GitHub (falta o segredo IG_TOKEN).')
        print('sem token'); return
    for pasta, ped, _ in pedidos('enviando'):
        feitos = []
        try:
            publicar_um(ped, feitos)
            gravar_status(pasta, estado='publicado', publicados=feitos, erro='')
            print('Publicado', pasta, feitos)
            for m in ped['midias']:  # a mídia já está no Instagram; não fica guardada aqui
                c = os.path.join(RAIZ, m['arquivo'])
                if os.path.exists(c):
                    os.remove(c)
        except Exception as e:
            gravar_status(pasta, estado='erro', erro=str(e)[:400], publicados=feitos)
            print('Erro em', pasta, e)


def renovar():
    """O token do Instagram vale 60 dias; renovar estica por mais 60. Imprime o novo token (para o segredo)."""
    url = 'https://graph.instagram.com/refresh_access_token?' + urllib.parse.urlencode({'grant_type': 'ig_refresh_token', 'access_token': TOKEN})
    with urllib.request.urlopen(url, timeout=60) as r:
        j = json.load(r)
    vence = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(seconds=int(j.get('expires_in', 0)))).date().isoformat()
    os.makedirs(os.path.join(RAIZ, 'ig'), exist_ok=True)
    json.dump({'renovadoEm': agora(), 'venceEm': vence}, open(os.path.join(RAIZ, 'ig', 'conta.json'), 'w'), indent=1)
    print('::add-mask::' + j['access_token'])
    open(os.environ.get('NOVO_TOKEN_ARQ', '/tmp/novo-token'), 'w').write(j['access_token'])
    print('Token renovado, vence em', vence)


if __name__ == '__main__':
    {'preparar': preparar, 'publicar': publicar, 'renovar': renovar}[sys.argv[1] if len(sys.argv) > 1 else 'publicar']()
