#!/usr/bin/env python3
"""Gera app-previa/painel-claro.css e app-previa/lib/agora-claro.css: as cores do layout novo (31/12/2026, aprovado pelo Diego)
por cima do azul. Só sai daqui a declaração de cor que muda; tamanho, espaço e letra continuam nos arquivos de origem.

O azul continua valendo no iPad, no Duo aberto e no computador, e como volta (localStorage 'spot-visual' = 'azul').
A classe `claro` fica no <html> (página) e no #ag5 (área isolada). O desenho das telas novas está em lib/claro.css.

Uso: python3 ferramentas/gera-claro.py            grava os arquivos
     python3 ferramentas/gera-claro.py --conferir falha se a origem mudou e o claro não foi gerado de novo
"""
import colorsys, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importlib import import_module
A = import_module('gera-azul')
RAIZ = A.RAIZ
FUNDO, QUADRO, AREIA = '#F6F1E6', '#FFFDF8', '#EDE5D5'
TINTA, APOIO = '#0B1F3B', '#5A5F69'
DETALHE, FORTE, AMARELO, ALTA, QUEDA, OURO = '#2F5D8C', '#123A63', '#F9D34A', '#D0142B', '#007A32', '#7A5400'
SAIDAS = [('painel-claro.css', ['painel-azul.css', 'lib/padrao.css'], 'html.claro', 0), ('lib/agora-claro.css', ['lib/agora-nova.css', 'lib/padrao.css'], ':host(.claro)', 1)]
# telas que continuam sobre foto ou fundo escuro: o texto claro delas fica como está (o desenho novo delas é de lib/claro.css)
FICA = re.compile(r'#ag3-st|\.ag3-st|\.st3|\.e3\b|\.e3-|\.va\b|\.vq|\.vb1|#va\b|\.sroda|\.sent\b|\.rc-|\.ck3|\.luz9|\.spot\b|\.bd8|\.flag|\.n-ban|::selection|\.vid9|\.tq-|\.n-qf|\.n-foto')


def tinta(r, g, b, a):
    return 'rgba(%d,%d,%d,%s)' % (r, g, b, ('%.3f' % a).rstrip('0').rstrip('.').lstrip('0') or '0')


def fam(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255); c = (max(r, g, b) - min(r, g, b)) / 255; h *= 360
    if c < .1 or (l > .86 and c < .16) or (l < .24 and c < .2) or (180 < h < 260 and c < .3 and (l < .32 or l > .6)):
        return 'cinza', l
    return ('vermelho' if h < 22 or h >= 330 else 'amarelo' if h < 70 else 'verde' if h < 175 else 'azul'), l


def cor(t):
    c = A.ler_cor(t)
    return c if len(c) == 4 and not ('var(' in t) else None


def troca(t, papel, forte):
    if not cor(t):
        return t
    r, g, b, a = cor(t); f, l = fam(r, g, b)
    if a == 0:
        return t
    if papel == 'fundo':
        if f == 'cinza':
            if l >= .5:
                return t if a >= .6 else tinta(11, 31, 59, min(a * .7, .2))
            if a < .995:
                return t if l < .06 else tinta(255, 253, 248, a) if a > .5 else tinta(11, 31, 59, a * .5)
            return FUNDO if l < .092 else QUADRO if l < .125 else AREIA
        return A.com_alfa({'azul': FORTE if l < .6 else DETALHE, 'verde': QUEDA, 'vermelho': ALTA, 'amarelo': AMARELO}[f], a)
    if papel == 'linha':
        if f in ('cinza', 'azul'):
            return tinta(11, 31, 59, min(max(a, .1), .3) if f == 'cinza' else a)
        return A.com_alfa({'verde': QUEDA, 'vermelho': ALTA, 'amarelo': '#A87400'}[f], a)
    if f == 'cinza':
        if l < .4 or (forte and l > .6):
            return t
        return A.com_alfa(TINTA if l > .9 else APOIO, 1 if l > .9 and a > .7 else a if l > .9 else 1)
    if forte:
        return t
    return A.com_alfa({'verde': QUEDA, 'azul': DETALHE, 'amarelo': OURO, 'vermelho': ALTA}[f], a)


def corpo(txt):
    ds, forte, saida = A.partes(txt), False, []
    for d in ds:
        p, _, v = d.partition(':')
        if p.strip().startswith('background'):
            if 'url(' in v and 'data:' not in v:
                forte = True
            for t in A.COR.findall(re.sub(r'url\([^)]*\)', '', v)):
                if not cor(t):
                    continue
                r, g, b, a = cor(t); f, l = fam(r, g, b)
                forte = forte or (a > .6 and (f in ('azul', 'verde', 'vermelho') and l < .62)) or (f == 'cinza' and l < .06 and .3 < a < 1)
    for d in ds:
        m = re.match(r'\s*([\w-]+)\s*:(.*)$', d, re.S)
        if not m:
            continue
        prop, v = m.groups(); pp = A.papel(prop.lower())
        if prop.startswith('--') and not pp:
            continue
        if prop == 'box-shadow':
            nv = re.sub(r'rgba\((?:2[0-5]\d|1[5-9]\d),[^)]*\)', lambda t: tinta(11, 31, 59, .08), v)
            nv = re.sub(r'rgba\((\d{1,2}),(\d{1,2}),(\d{1,2}),([\d.]+)\)', lambda t: tinta(29, 28, 42, min(float(t.group(4)) * .22, .12)), nv)
        elif pp and 'url(' not in v:
            nv = A.COR.sub(lambda t: troca(t.group(0), pp, forte), v)
        else:
            continue
        if nv != v:
            saida.append(prop + ':' + nv.strip())
    return ';'.join(saida)


def seletor(s, pre):
    r = []
    for x in A_virgula(s):
        x = x.strip()
        if not x or FICA.search(x):
            continue
        if pre.startswith(':host'):
            r.append(re.sub(r'^:host(?:\(([^)]*)\))?', lambda m: ':host(.claro%s)' % (m.group(1) or ''), x) if x.startswith(':host') else pre + ' ' + x)
        elif ':host' in x:
            continue
        else:
            r.append(re.sub(r'^(:root|html)(?=[\s.:\[>]|$)', 'html.claro', x) if re.match(r'(:root|html)(?=[\s.:\[>]|$)', x) else pre + ' ' + x)
    return ','.join(r)


def A_virgula(s):
    n, ini, l = 0, 0, []
    for i, c in enumerate(s):
        n += c in '([' ; n -= c in ')]'
        if c == ',' and not n:
            l.append(s[ini:i]); ini = i + 1
    return l + [s[ini:]]


def gerar(css, pre):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S); out, i, pilha = [], 0, []
    while True:
        a, f = css.find('{', i), css.find('}', i)
        if f < 0:
            break
        if 0 <= a < f:
            cab = css[i:a].strip()
            if cab.startswith('@') and re.match(r'@(font-face|(-webkit-)?keyframes)', cab):
                n, j = 1, a + 1
                while n:
                    n += css[j] == '{'; n -= css[j] == '}'; j += 1
                i = j; continue
            if cab.startswith('@'):
                pilha.append(len(out)); out.append(cab + '{'); i = a + 1; continue
            c, s = corpo(css[a + 1:f]), seletor(cab, pre)
            if c and s:
                out.append(s + '{' + c + '}')
            i = f + 1
        else:
            if pilha:
                k = pilha.pop()
                if len(out) == k + 1:
                    out.pop()
                else:
                    out.append('}')
            i = f + 1
    return '\n'.join(out) + '\n'


def montar(orig, pre):
    t = '/* Gerado por ferramentas/gera-claro.py a partir de %s. Não editar aqui. */\n' % ' e '.join(orig)
    for o in orig:
        with open(os.path.join(RAIZ, o), encoding='utf8') as f:
            t += gerar(f.read(), pre)
    return t


def expandir(css):
    """claro-fonte.css escreve @@ antes do que vale na página e dentro da área isolada; sai um seletor para cada uma"""
    out = []
    for lin in css.split('\n'):
        if '@@' in lin:
            pedacos = re.findall(r'([^{}]+)(\{[^{}]*\})', lin)
            assert ''.join(a + b for a, b in pedacos).strip() == lin.strip(), 'linha com @@ fora do formato: ' + lin[:90]
            lin = ''
            for sel, corpo_ in pedacos:
                if '@@' in sel:
                    p = [x.replace('@@', '').strip() for x in sel.split(', @@') ] if ', @@' in sel else [re.sub(r'\s*@@\s*', '', y) for y in sel.split(',@@')]
                    sel = ','.join([':host(.claro) .app ' + x for x in p] + ['html.claro.claro ' + x for x in p])
                lin += sel + corpo_
        out.append(lin)
    return '/* Gerado por ferramentas/gera-claro.py a partir de ferramentas/claro-fonte.css. Não editar aqui. */\n' + '\n'.join(out)


if __name__ == '__main__':
    mau = 0
    mao = expandir(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'claro-fonte.css'), encoding='utf8').read())
    for nome, novo in [(n, montar(o, p)) for n, o, p, _ in SAIDAS] + [('lib/claro.css', mao)]:
        dest = os.path.join(RAIZ, nome)
        if '--conferir' in sys.argv:
            igual = os.path.exists(dest) and open(dest, encoding='utf8').read() == novo
            print('Claro: %s em dia' % nome if igual else 'FALHA: %s mudou. Rode python3 ferramentas/gera-claro.py' % nome); mau += not igual
        else:
            open(dest, 'w', encoding='utf8').write(novo); print(nome, len(novo) // 1024, 'KB')
    sys.exit(1 if mau else 0)
