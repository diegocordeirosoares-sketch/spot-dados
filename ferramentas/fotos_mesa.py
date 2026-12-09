#!/usr/bin/env python3
"""Foto do cartão de cada dia da aba Mesa (07/12, pedido do Diego).

Escolhe, para cada pregão recente, uma foto da Agência Brasil ligada ao fato mais forte do dia e grava:
  fotos/mesa-AAAA-MM-DD.jpg  e  fotos/mesa.json  {versao, dias: {AAAA-MM-DD: {url, credito, link, titulo}}}
Regra do Diego: só foto com crédito terminado em "/Agência Brasil" (nunca Reuters, AFP, AP, EFE, divulgação...).
O app mostra em preto e branco, escurecida, com o crédito no canto. Foto que a rotina mandar no próprio fato vale mais.
Roda pelo GitHub (.github/workflows/fotos-mesa.yml); a nuvem do Claude não alcança a Agência Brasil.
"""
import glob, html, json, os, re, sys, unicodedata, urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PASTA = os.path.join(RAIZ, 'fotos')
SAIDA = os.path.join(PASTA, 'mesa.json')
SITE = 'https://agenciabrasil.ebc.com.br'
SECOES = ['economia', 'politica', 'internacional', 'geral']
PROIBIDO = re.compile(r'reuters|afp|\bap\b|efe|bloomberg|getty|lusa|xinhua|direitos reservados|proibid|divulga|arquivo pessoal', re.I)
VAZIAS = set('sobre entre depois antes ainda contra quando apenas segundo segunda terca quarta quinta sexta sabado domingo'
             ' governo novembro dezembro janeiro outubro durante pelos pelas desde deve podem pode'.split())
# assunto do dia -> palavras que costumam estar na foto certa
TEMAS = [
    (r'fiscal|gasto|despesa|haddad|fazenda|orcamento|arcabouco|durigan|pacote', ['fazenda', 'haddad', 'fiscal', 'orcamento', 'gastos', 'durigan', 'economia']),
    (r'copom|selic|juros|banco central|galipolo', ['copom', 'selic', 'juros', 'banco central', 'galipolo']),
    (r'fed\b|payroll|eua|estados unidos|trump|powell', ['estados unidos', 'eua', 'dolar', 'washington', 'fed']),
    (r'inflacao|ipca|igp|precos', ['inflacao', 'ipca', 'precos', 'supermercado', 'alimentos']),
    (r'focus|projec|previs|expectativa', ['mercado', 'projecoes', 'previsao', 'inflacao', 'focus', 'expectativas']),
    (r'dolar|cambio|usd|real\b', ['dolar', 'cambio', 'moeda', 'notas', 'real']),
    (r'petroleo|petrobras|opep', ['petroleo', 'petrobras', 'combustiveis']),
    (r'china|exporta|balanca|comercio', ['exportacoes', 'porto', 'comercio', 'china', 'balanca']),
    (r'bolsa|ibovespa|acoes|asia|wall street|nova york|futuros', ['bolsa', 'ibovespa', 'acoes', 'mercado', 'b3', 'investidores']),
    (r'lula|planalto|congresso|camara|senado|motta|alcolumbre', ['planalto', 'congresso', 'camara', 'senado', 'lula']),
]


def get(u, binario=False):
    r = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=25).read()
    return r if binario else r.decode('utf-8', 'ignore')


def norm(t):
    return unicodedata.normalize('NFKD', str(t or '').lower()).encode('ascii', 'ignore').decode()


def ler(p):
    try:
        return json.load(open(p, encoding='utf-8'))
    except Exception:
        return None


def dias_recentes():
    """Últimos pregões que a Mesa mostra: hoje.json e o arquivo de cada dia em historico/."""
    out = {}
    h = ler(os.path.join(RAIZ, 'hoje.json'))
    if h and h.get('edicao', {}).get('data'):
        out[h['edicao']['data']] = h
    # historico/hoje-AAAA-MM-DD.json é o dia inteiro; historico/AAAA-MM-DD.json são só os textos do Diego
    for p in sorted(glob.glob(os.path.join(RAIZ, 'historico', 'hoje-*.json'))):
        m = re.search(r'hoje-(\d{4}-\d{2}-\d{2})\.json$', p)
        if not m or m.group(1) in out:
            continue
        d = ler(p)
        if d and isinstance(d.get('linhaDoTempo'), list):
            out[m.group(1)] = d
    datas = sorted(out)[-6:]
    return {k: out[k] for k in datas}


def titulos_do_dia(data, d):
    lt = [e for e in d.get('linhaDoTempo') or [] if str(e.get('em', '')).startswith(data) and e.get('tipo') != 'diego']
    dec = [e['titulo'] for e in lt if e.get('decisivo')]
    ag = [a.get('titulo', '') for a in d.get('agenda') or [] if str(a.get('em', '')).startswith(data) and a.get('resultado')]
    # o alerta da escada ("USD/BRL -1,0%") não diz o assunto: fica de fora da busca
    alerta = re.compile(r'USD/BRL|^\W*[-+]?\d+,\d+%')
    return [t for t in dec + ag + [e['titulo'] for e in lt if not e.get('decisivo')] if t and not alerta.search(t)]


def palavras(titulos):
    forte = norm(' '.join(titulos[:2]))
    ps = [w for w in re.findall(r'[a-z]{5,}', forte) if w not in VAZIAS]
    tema = []
    for rx, ws in TEMAS:
        if re.search(rx, norm(' '.join(titulos[:3]))):
            tema += ws
    return ps, tema


def materia(caminho):
    try:
        h = get(SITE + caminho)
    except Exception:
        return None
    m = re.search(r'class="credito-foto[^"]*">(.*?)</figcaption>', h, re.S)
    og = re.search(r'property="og:image" content="([^"]+)"', h)
    if not (m and og):
        return None
    cred = html.unescape(re.sub(r'<[^>]+>', '/', m.group(1))).replace('©', '').strip(' /')
    cred = re.sub(r'\s*/+\s*', '/', cred)
    cred = re.sub(r'(?<=[a-zà-ú])(?=Ag[êe]ncia Brasil$)', '/', cred)  # "Marcello Casal JrAgência Brasil"
    if PROIBIDO.search(cred) or not re.search(r'/Ag[êe]ncia Brasil$', cred):
        return None
    nome = re.sub(r'/Ag[êe]ncia Brasil$', '', cred).strip()
    if not nome:
        return None
    tit = re.search(r'property="og:title" content="([^"]+)"', h)
    alt = re.findall(r'property="og:image:alt" content="([^"]{8,})"', h) or \
        [a for a in re.findall(r'<img[^>]+alt="([^"]{8,})"', h) if 'logo' not in a.lower()]
    quando = re.search(r'(20\d\d)-(\d\d)/', caminho)
    pub = re.search(r'"datePublished":\s*"(\d{4}-\d{2}-\d{2})', h) or re.search(r'article:published_time" content="(\d{4}-\d{2}-\d{2})', h)
    return {'link': SITE + caminho, 'titulo': html.unescape(tit.group(1)) if tit else '', 'imagem': html.unescape(og.group(1)),
            'credito': nome + '/Agência Brasil', 'alt': html.unescape(' '.join(alt[:3])), 'data': pub.group(1) if pub else ''}


def coletar():
    caminhos = []
    for s in SECOES:
        for pg in range(5):
            try:
                h = get(f'{SITE}/{s}' + (f'?page={pg}' if pg else ''))
            except Exception:
                continue
            for c in re.findall(r'href="(/[a-z-]+/noticia/20\d\d-\d\d/[^"#?]+)"', h):
                if c not in caminhos:
                    caminhos.append(c)
    with ThreadPoolExecutor(8) as ex:
        return [r for r in ex.map(materia, caminhos[:260]) if r]


def tem(texto, termo):
    """palavra inteira (ou expressão) no texto já normalizado: "fiscal" não casa com "fiscalizacao"."""
    return re.search(r'\b' + re.escape(termo) + r'\b', texto) is not None


def escolher(data, ps, tema, banco, usadas, minimo=3):
    d0 = date.fromisoformat(data)
    notas = []
    for x in banco:
        if x['imagem'] in usadas:
            continue
        a, t = norm(x['alt']), norm(x['titulo'])
        if re.search(r'big tech|celular|futebol|policia|cigarro|apreen|lula', a + ' ' + t):  # 09/12: nunca foto do Lula (Diego)
            continue  # assunto que não tem nada a ver com câmbio
        nota = sum(3 for p in set(ps) if tem(a, p)) + sum(2 for p in set(ps) if tem(t, p)) + \
            sum(2 for p in tema if tem(a, p)) + sum(1 for p in tema if tem(t, p))
        if nota < minimo:
            continue
        if x['data']:
            dd = abs((date.fromisoformat(x['data']) - d0).days)
            nota += 2 if dd == 0 else 1 if dd <= 2 else 0
        notas.append((nota, x))
    notas.sort(key=lambda n: -n[0])
    for n, x in notas[:3]:
        print('   ', n, x['credito'], '|', x['titulo'][:70], '| alt:', x['alt'][:60])
    return notas[0][1] if notas else None


def main():
    os.makedirs(PASTA, exist_ok=True)
    atual = ler(SAIDA) or {'versao': 1, 'dias': {}}
    dias = dias_recentes()
    hoje = datetime.now(timezone(timedelta(hours=-3))).date().isoformat()
    # refaz hoje (o fato forte muda ao longo do dia) e os dias que ainda não têm foto
    # refaz hoje e qualquer dia que ainda não tenha foto (do dia ou de um dado com resultado)
    faltam = {k: v for k, v in dias.items() if k == hoje or k not in atual['dias'] or any(
        str(a.get('em', '')).startswith(k) and isinstance((a.get('resultado') or {}).get('realizado'), (int, float)) and k + ':' + a.get('id', '') not in atual['dias']
        and re.search(r'payroll|infla|cpi|ipca|pib|pce', norm(str(a.get('tipo', '')) + ' ' + a.get('titulo', ''))) for a in v.get('agenda') or [])}
    if not faltam:
        print('nada a fazer'); return
    banco = coletar()
    print(f'{len(banco)} fotos com crédito da Agência Brasil nas matérias recentes')
    usadas = {v.get('imagem') for k, v in atual['dias'].items() if k[:10] not in faltam}
    pedidos = []
    hoje_usadas = set()  # 09/12 (Diego): no mesmo dia, cada cartão com uma foto diferente
    for data, d in sorted(faltam.items()):
        pedidos.append((data, data, titulos_do_dia(data, d)))
        # dado forte com resultado (Payroll, inflação, PIB) tem cartão próprio na Mesa: foto própria
        for a in d.get('agenda') or []:
            r = a.get('resultado') or {}
            if str(a.get('em', '')).startswith(data) and isinstance(r.get('realizado'), (int, float)) and re.search(r'payroll|infla|cpi|ipca|pib|pce', norm(str(a.get('tipo', '')) + ' ' + a.get('titulo', ''))):
                pedidos.append((data + ':' + a['id'], data, [a.get('titulo', '')]))
    # 08/12 (Diego): cada texto do Diego compartilhado como imagem ganha a sua foto (antes todos usavam a do dia)
    dg = ler(os.path.join(RAIZ, 'diego.json')) or {}
    for t in dg.get('textos') or []:
        em = str(t.get('publicadoEm') or t.get('criadoEm') or '')
        if em[:10] == hoje and hoje in faltam and t.get('id'):
            corpo = re.sub(r'[*_~]', '', str(t.get('resumo') or t.get('texto') or ''))[:240]
            pedidos.append((hoje + ':tx:' + str(t['id']), hoje, [t.get('titulo', ''), corpo]))
    for chave, data, tits in pedidos:
        if not tits:
            continue
        ps, tema = palavras(tits)
        x = escolher(data, ps, tema, banco, usadas)
        if not x:
            # 08/12 (Diego): cartão de hoje saiu sem foto porque o fato forte (bolsas da Ásia) não casou com nenhuma foto.
            # Dado de fora (Payroll, CPI) ou assunto sem foto própria: vale uma foto do dólar, do mercado ou do tema.
            x = escolher(data, ps, tema + ['dolar', 'cambio', 'moeda', 'mercado', 'bolsa', 'economia'], banco, usadas, 1)
        if not x:
            # 09/12 (Diego): ainda ficava sem foto quando as fotos do tema já tinham sido usadas: pode repetir uma foto de dias anteriores
            x = escolher(data, ps, tema + ['dolar', 'cambio', 'moeda', 'mercado', 'bolsa', 'economia', 'juros', 'banco central', 'fazenda', 'inflacao'], banco, {i for c, i in hoje_usadas if c == data}, 1)
        if not x:
            print(chave, 'sem foto que combine (o app usa a nota de US$ 100):', tits[0][:70]); continue
        arq = 'mesa-' + chave.replace(':', '-') + '.jpg'
        try:
            img = get(x['imagem'], True)
            if len(img) < 5000:
                raise ValueError('imagem pequena demais')
            open(os.path.join(PASTA, arq), 'wb').write(img)
        except Exception as e:
            print(chave, 'não baixou:', e); continue
        usadas.add(x['imagem']); hoje_usadas.add((data, x['imagem']))
        atual['dias'][chave] = {'url': 'fotos/' + arq, 'credito': x['credito'], 'link': x['link'], 'titulo': x['titulo'], 'imagem': x['imagem'], 'assunto': tits[0]}
        print(chave, '->', x['credito'], '|', x['titulo'][:70], '| assunto:', tits[0][:60])
    # guarda só os dias que a Mesa ainda mostra
    for k in list(atual['dias']):
        if k[:10] not in dias and k[:10] < min(dias):
            try: os.remove(os.path.join(PASTA, 'mesa-' + k.replace(':', '-') + '.jpg'))
            except OSError: pass
            del atual['dias'][k]
    json.dump(atual, open(SAIDA, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
