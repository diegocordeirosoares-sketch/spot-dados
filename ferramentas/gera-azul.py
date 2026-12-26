#!/usr/bin/env python3
"""Gera app-previa/painel-azul.css: o painel.css nas cores e na letra da Agora nova.

26/12/2026 (Diego: "as cores internas de outras abas e sub telas de menus estão abrindo com a cor branca"): Mesa, Agenda,
Cotações, Stories e todas as folhas (perfil, alerta, convite, contas) usam o mesmo azul da Agora. O desenho e as medidas
continuam os do painel.css; aqui só a cor e a letra mudam, pela função de cada cor (fundo, letra, borda).

Uso: python3 ferramentas/gera-azul.py            grava o arquivo
     python3 ferramentas/gera-azul.py --conferir falha se o painel.css mudou e o azul não foi gerado de novo
"""
import colorsys, os, re, sys

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app-previa')
ORIGEM, DESTINO, EXTRA = (os.path.join(RAIZ, n) for n in ('painel.css', 'painel-azul.css', 'painel-azul-extra.css'))

FUNDO, QUADRO, RELEVO, RELEVO2 = '#0B1322', '#0F1A2C', '#1A2840', '#24344F'
LETRA, LETRA2, LETRA3 = '#F3F6FB', '#A3AFC0', '#8E9BB0'
AZUL, AZUL_CLARO, AMARELO, ALTA, QUEDA = '#2F6BA8', '#6FA8DC', '#EFC55E', '#EE7C7C', '#79D9A0'
LINHA = '200,220,250'
# verde de letra só quando é o dólar caindo ou dinheiro a favor; nos links e nas ações ele vira azul claro
VERDE_VALE = re.compile(r'c-dn|\.dn\b|\.bom\b|dd2-num|^:root|\.spot')
ACAO = '#A9C9EA'
COR = re.compile(r'#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|(?<![\w-])(?:white|black)(?![\w-])')
# nomes de variáveis do painel.css que são fundo; as outras são letra ou linha
VAR_FUNDO = re.compile(r'^--(bg|surface.*|ag2-card|azul-topo|ag4-azul|selected)$')


def ler_cor(t):
    t = t.lower()
    if t in ('white', 'black'):
        return (255, 255, 255, 1.0) if t == 'white' else (0, 0, 0, 1.0)
    if t[0] == '#':
        h = t[1:]
        if len(h) in (3, 4):
            h = ''.join(c * 2 for c in h)
        return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + ((int(h[6:8], 16) / 255) if len(h) == 8 else 1.0,)
    n = re.findall(r'[\d.]+%?', t)
    v = [float(x.rstrip('%')) for x in n[:3]]
    a = 1.0 if len(n) < 4 else (float(n[3][:-1]) / 100 if n[3].endswith('%') else float(n[3]))
    return (*(int(x) for x in v), a)


def com_alfa(cor, a):
    if a >= .995:
        return cor
    r, g, b, _ = ler_cor(cor)
    return 'rgba(%d,%d,%d,%s)' % (r, g, b, ('%.3f' % a).rstrip('0').rstrip('.').lstrip('0') or '0')


def linha(a):
    return 'rgba(%s,%s)' % (LINHA, ('%.3f' % a).rstrip('0').rstrip('.').lstrip('0') or '0')


def familia(r, g, b):
    """matiz com cor de verdade ou cinza (creme e grafite contam como cinza)"""
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    croma = (max(r, g, b) - min(r, g, b)) / 255
    h *= 360
    if croma < .13:
        return 'cinza', l
    if h < 22 or h >= 330:
        return 'vermelho', l
    if h < 70:
        return 'amarelo', l
    if h < 175:
        return 'verde', l
    return 'azul', l


def troca(t, papel, fundo_amarelo=False, verde=QUEDA):
    r, g, b, a = ler_cor(t)
    f, l = familia(r, g, b)
    if papel == 'fundo':
        if f == 'cinza':
            if l < .5:
                if a < .995:
                    return linha(a) if a <= .12 else com_alfa('#060A13', a)
                return FUNDO if l < .085 else QUADRO if l < .125 else RELEVO if l < .2 else RELEVO2
            if a < .3:
                return linha(a)
            if l < .75:
                return com_alfa(RELEVO2, a)
            return com_alfa(QUADRO if l < .92 else RELEVO, a)
        if f == 'verde':
            return com_alfa(AZUL, a) if .2 < l < .75 else com_alfa(RELEVO, a)
        if f == 'azul':
            return com_alfa(AZUL, a) if .33 < l < .75 else com_alfa(RELEVO, a) if l >= .75 or l > .2 else com_alfa(QUADRO, a)
        if f == 'amarelo':
            return com_alfa(AMARELO, min(a, .16) if l > .8 else a) if l > .4 else com_alfa(RELEVO, a)
        return com_alfa(ALTA, min(a, .16)) if l > .8 or a < 1 else com_alfa('#C95B5F', a) if l > .35 else com_alfa(RELEVO, a)
    if papel == 'linha':
        if f in ('cinza', 'azul') and not (f == 'azul' and .4 < l < .85):
            return linha(min(a, .14) if a < 1 else .12)
        return com_alfa({'verde': AZUL_CLARO, 'azul': AZUL_CLARO, 'amarelo': AMARELO, 'vermelho': ALTA}[f], a)
    # letra, ícone e traço
    if f == 'cinza':
        if fundo_amarelo and l < .4:
            return com_alfa('#1B1508', a)
        if l < .24 or l > .84:
            return com_alfa(LETRA, a)
        return com_alfa(LETRA2 if l < .42 or l > .58 else LETRA3, a)
    if fundo_amarelo:
        return t
    return com_alfa({'verde': verde, 'azul': AZUL_CLARO if l < .85 else LETRA, 'amarelo': AMARELO, 'vermelho': ALTA}[f], a)


def partes(corpo):
    """separa as declarações sem quebrar url(data:...;...)"""
    saida, ini, nivel, aspas = [], 0, 0, ''
    for i, c in enumerate(corpo):
        if aspas:
            aspas = '' if c == aspas else aspas
        elif c in '"\'':
            aspas = c
        elif c == '(':
            nivel += 1
        elif c == ')':
            nivel -= 1
        elif c == ';' and not nivel:
            saida.append(corpo[ini:i]); ini = i + 1
    return saida + [corpo[ini:]]


def papel(prop):
    if prop.startswith('--'):
        return 'fundo' if VAR_FUNDO.match(prop) else 'linha' if 'border' in prop or 'borda' in prop else 'letra'
    if prop.startswith('background'):
        return 'fundo'
    if prop.startswith('border') or prop.startswith('outline'):
        return 'linha'
    if prop in ('color', 'fill', 'stroke', '-webkit-text-fill-color', 'caret-color', 'text-decoration-color', 'text-decoration'):
        return 'letra'
    return ''


def declaracoes(corpo, sel=''):
    lista, verde = partes(corpo), QUEDA if VERDE_VALE.search(sel) else ACAO
    amarelo = False
    for d in lista:
        p, _, v = d.partition(':')
        if p.strip().startswith('background'):
            for t in COR.findall(re.sub(r'url\([^)]*\)', '', v)):
                r, g, b, a = ler_cor(t); f, l = familia(r, g, b)
                amarelo = amarelo or (f == 'amarelo' and .4 < l <= .8 and a > .6)
    nova = []
    for d in lista:
        m = re.match(r'(\s*)([\w-]+)(\s*:)(.*)$', d, re.S)
        if not m:
            nova.append(d); continue
        esp, prop, dois, v = m.groups()
        pp = papel(prop.lower())
        if 'url(' in v and pp:
            pp = pp if 'data:' not in v else ''
        if pp:
            v = COR.sub(lambda t: troca(t.group(0), pp, amarelo, verde), v)
        elif prop == 'box-shadow':
            def sombra(t):
                r, g, b, a = ler_cor(t.group(0)); f, l = familia(r, g, b)
                return t.group(0) if l < .3 and a < 1 else linha(min(a, .12))
            v = COR.sub(sombra, v)
        if prop.startswith('font') or prop.startswith('--'):
            v = re.sub(r"""["']?(?:IBM )?Plex (?:Serif Texto|Serif|Mono|Sans)["']?""", 'ManropeV', v)
            v = re.sub(r'\bInter\b|ui-monospace|\bmonospace\b|\bGeorgia\b', 'ManropeV', v)
        nova.append(esp + prop + dois + v)
    return ';'.join(nova)


def gerar(css):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    saida, i = [], 0
    while True:
        a = css.find('{', i)
        if a < 0:
            saida.append(css[i:]); break
        sel = css[i:a]
        cab = sel.split('}')[-1].strip()
        if cab.startswith('@') and not cab.startswith('@font-face'):
            saida.append(css[i:a + 1]); i = a + 1; continue
        f = css.index('}', a)
        corpo = css[a + 1:f]
        # o que já nasceu na cor nova, e a fonte, passam como estão
        if not cab.startswith('@font-face') and 'body.ag5' not in cab and '.ag5 ' not in cab:
            corpo = declaracoes(corpo, cab)
        saida.append(sel + '{' + corpo + '}'); i = f + 1
    return re.sub(r'\n\s*\n+', '\n', ''.join(saida)).strip() + '\n'


def montar():
    with open(ORIGEM, encoding='utf8') as f:
        css = gerar(f.read())
    with open(EXTRA, encoding='utf8') as f:
        extra = f.read()
    return '/* Gerado por ferramentas/gera-azul.py a partir de painel.css e painel-azul-extra.css. Não editar aqui. */\n' + css + extra


if __name__ == '__main__':
    novo = montar()
    if '--conferir' in sys.argv:
        with open(DESTINO, encoding='utf8') as f:
            igual = f.read() == novo
        print('Azul: em dia com o painel.css' if igual else 'FALHA: o painel.css ou o extra mudou. Rode python3 ferramentas/gera-azul.py')
        sys.exit(0 if igual else 1)
    with open(DESTINO, 'w', encoding='utf8') as f:
        f.write(novo)
    print('painel-azul.css:', len(novo) // 1024, 'KB')
