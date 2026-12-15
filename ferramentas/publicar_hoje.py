#!/usr/bin/env python3
"""Publica o arquivo do dia (hoje.json) do $pot no repositório spot-dados.

A extensão lê esse arquivo a cada minuto: aba Agora (cotação, gráfico, News), O que mexeu, Vem aí e Consulta.
Usado pela rotina da Agenda do Câmbio. Grava por git (clone raso em --pasta, padrão ~/spot-dados).

Comandos:
  manha ARQUIVO.json
      Publica a edição do dia inteira (mesmo formato de ferramentas/exemplo-hoje.json).
  ponto --valor 5.612 [--fonte "InfoMoney"] [--hora 10:45] [--url ...]
      Acrescenta uma cotação ao gráfico e atualiza a cotação do topo.
  resultado --evento ID --frase "−0,2% no mês, abaixo da projeção de +0,5%" [--fonte IBGE] [--hora 9:00]
            [--json '{"realizado": 180000, "consenso": 150000}']
      Grava o resultado de um evento da agenda. Vira um ponto no gráfico e a frase do News.
  fato --titulo "BC vende US$ 2 bilhões em leilão de linha" [--hora 10:30] [--tipo central_bank|macro|policy] [--fonte ...] [--url ...]
      Fato fora da agenda que mexeu no dólar (leilão surpresa, decisão do governo). Também vira ponto no gráfico.
  foto --id ID --url URL --credito "Fotógrafo/Agência Brasil" [--link URL_DA_MATERIA]
      Põe a foto da notícia no fato (ou no evento da agenda). Aparece de fundo no cartão do dia, na aba Mesa.
      Só foto da Agência Brasil (livre com crédito "Fotógrafo/Agência Brasil"). Nunca foto de parceiro
      (Reuters, AFP, AP, EFE, "direitos reservados") nem do site de onde veio a notícia (InfoMoney, Globo...).
      fato e resultado também aceitam --foto URL --credito "..." [--foto-link URL].
  resumo --texto "Uma frase do dia"
      Troca a frase do dia (aparece no News quando ainda não saiu nenhum fato).
Todas as horas são de Brasília. Se o arquivo do repositório for de outro dia, só "manha" é aceito.
"""
import argparse, datetime, json, os, re, subprocess, sys, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from conferir_texto import limpar, problemas  # trava de conteúdo (auditoria 13/12/2026)

URL = 'https://github.com/diegocordeirosoares-sketch/spot-dados'
BR = datetime.timezone(datetime.timedelta(hours=-3))
TIPOS_AGENDA = {'payroll', 'inflacao', 'dados-eua', 'fed', 'copom', 'ptax', 'leilao', 'outro', 'dado-br'}


FOTO_HOST = re.compile(r'^https://(agenciabrasil\.ebc\.com\.br|imagens\.ebc\.com\.br)/[^\s"\'()<>]+$', re.I)
PARCEIRO = re.compile(r'reuters|afp|\bap\b|associated press|\befe\b|getty|direitos reservados|bloomberg|xinhua', re.I)


def foto_item(pasta, url, credito, link, nome):
    """Valida a foto (só Agência Brasil, com crédito) e tenta guardar uma cópia em fotos/ do repositório."""
    if not url:
        return None
    if not FOTO_HOST.match(url):
        raise SystemExit('foto recusada: use só foto da Agência Brasil (agenciabrasil.ebc.com.br ou imagens.ebc.com.br)')
    credito = (credito or '').strip()
    if not credito or 'agência brasil' not in credito.lower() or PARCEIRO.search(credito):
        raise SystemExit('foto recusada: o crédito precisa ser "Fotógrafo/Agência Brasil" (foto de parceiro ou "direitos reservados" não pode)')
    item = {'url': url, 'credito': credito, 'link': link or None}
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'spot-dados'})
        with urllib.request.urlopen(req, timeout=20) as r:
            tipo, dados = r.headers.get('Content-Type', ''), r.read(6_000_000)
        ext = 'png' if 'png' in tipo else 'webp' if 'webp' in tipo else 'jpg'
        if dados and tipo.startswith('image/') and len(dados) < 5_900_000:
            os.makedirs(os.path.join(pasta, 'fotos'), exist_ok=True)
            arq = 'fotos/' + nome + '.' + ext
            with open(os.path.join(pasta, arq), 'wb') as fh:
                fh.write(dados)
            item['url'], item['original'] = arq, url
    except Exception as e:  # sem rede para a EBC: fica o endereço de lá (o app também aceita)
        print('aviso: não baixei a foto (' + str(e)[:80] + '); fica o endereço da Agência Brasil')
    return item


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


def agora():
    return datetime.datetime.now(BR).replace(microsecond=0)


def iso_hora(hhmm, base=None):
    base = base or agora()
    if not hhmm:
        return base.isoformat()
    h, m = hhmm.replace('h', ':').split(':')[:2]
    return base.replace(hour=int(h), minute=int(m or 0), second=0).isoformat()


def validar(d):
    erros = []
    if d.get('versao') != 1:
        erros.append('versao precisa ser 1')
    ed = d.get('edicao') or {}
    try:
        datetime.date.fromisoformat(ed.get('data', ''))
    except ValueError:
        erros.append('edicao.data precisa ser AAAA-MM-DD')
    for k in ('serie', 'linhaDoTempo', 'agenda'):
        if not isinstance(d.get(k), list):
            erros.append(f'{k} precisa ser uma lista')
    c = d.get('cotacao')
    if not isinstance(c, dict):
        erros.append('cotacao precisa existir (valor pode ser null)')
    elif c.get('valor') is not None:
        # 13/12 (auditoria): sem observadoEm válido o app quebrava a aba Agora
        if not isinstance(c.get('valor'), (int, float)) or not c['valor'] > 1:
            erros.append('cotacao.valor precisa ser número (ex.: 5.75) ou null')
        try:
            datetime.datetime.fromisoformat(str(c.get('observadoEm')))
        except ValueError:
            erros.append('cotacao.observadoEm precisa ser data e hora (AAAA-MM-DDTHH:MM:SS-03:00) quando há valor')
    for i, e in enumerate(d.get('agenda') or []):
        for k in ('id', 'em', 'pais', 'tipo', 'titulo'):
            if not e.get(k):
                erros.append(f'agenda[{i}] sem {k}')
    for i, p in enumerate(d.get('serie') or []):
        if not isinstance(p.get('valor'), (int, float)) or not p.get('valor') > 1 or not p.get('em'):
            erros.append(f'serie[{i}] precisa de em e valor')
    ids = [x.get('id') for x in (d.get('agenda') or []) + (d.get('linhaDoTempo') or []) + (d.get('serie') or [])]
    if len(ids) != len(set(ids)):
        erros.append('há ids repetidos entre agenda, linhaDoTempo e serie')
    if erros:
        raise SystemExit('hoje.json fora do formato:\n- ' + '\n- '.join(erros))


def travar(texto, tipo, d):
    """Recusa o texto (o comando para) se ele contradiz os dados ou fere a regra de tom. Nada vai ao ar."""
    p = problemas(texto, tipo, d)
    if p:
        raise SystemExit('texto recusado pela trava de conteúdo (nada foi publicado). Reescreva:\n- ' + '\n- '.join(p))
    return False


def conferir_manha(d):
    """Na edição da manhã, o texto com problema sai da edição (a edição vai ao ar com os dados) e o aviso fica no log."""
    if d.get('resumo'):
        d['resumo'] = limpar(d['resumo'])
        p = problemas(d['resumo'], 'resumo', d)
        if p:
            print('AVISO: frase do dia retirada pela trava de conteúdo; publique de novo com "resumo":\n- ' + '\n- '.join(p))
            d['resumo'] = None
    lt = d.get('leitura') or {}
    if lt.get('texto'):
        p = problemas(lt['texto'], 'leitura', d)
        if p:
            print('AVISO: leitura retirada pela trava de conteúdo:\n- ' + '\n- '.join(p))
            lt['texto'] = None
    for x in d.get('linhaDoTempo') or []:
        if x.get('titulo'):
            x['titulo'] = limpar(x['titulo'])


ATUALIZAVEIS = {'expectativa', 'vies', 'agenda', 'fechamento'}  # igual ao enviar_gerencial.py


def liberar_caixa(pasta, d):
    """15/12/2026: a rotina manda o fechamento (17h51) segundos ANTES da cotação das 17h. A trava conferia a % do
    texto com a cotação velha (15h35) e o fechamento certo ficou retido na caixa. Agora, cada cotação nova confere
    de novo os textos de hoje retidos na caixa: o que passa na MESMA trava com os dados novos vai ao ar como iria
    (só com "Publicar direto" ligado). O que continua com problema fica na caixa para o Diego."""
    cfg = ler_json(os.path.join(pasta, 'config.json')) or {}
    cx = os.path.join(pasta, 'caixa')
    if not cfg.get('autoPublicarDado') or not os.path.isdir(cx):
        return []
    hoje = d['edicao']['data']
    no_ar = ler_json(os.path.join(pasta, 'diego.json'))
    liberados = []
    for n in sorted(os.listdir(cx)):
        if not n.startswith(hoje.replace('-', '')) or not n.endswith('.json'):
            continue
        it = ler_json(os.path.join(cx, n))
        if not it or not it.get('bloqueio') or it.get('origem') != 'rotina':
            continue
        if problemas(it.get('titulo', '') + '\n' + it.get('texto', '') + '\n' + (it.get('resumo') or ''), it.get('tipo'), d, hoje_iso=hoje):
            continue
        if not no_ar or no_ar.get('data') != hoje:
            if no_ar:
                os.makedirs(os.path.join(pasta, 'historico'), exist_ok=True)
                with open(os.path.join(pasta, 'historico', no_ar['data'] + '.json'), 'w', encoding='utf-8') as fh:
                    json.dump(no_ar, fh, ensure_ascii=False, indent=2)
            no_ar = {'versao': 1, 'data': hoje, 'audio': None, 'textos': []}
        it.pop('bloqueio', None)
        it['publicadoEm'] = agora().replace(microsecond=0).isoformat()
        tipo = it.get('tipo')
        no_ar['textos'] = [t for t in no_ar.get('textos', []) if t.get('id') != it['id'] and not (tipo in ATUALIZAVEIS and t.get('tipo') == tipo)] + [it]
        no_ar['atualizadoEm'] = it['publicadoEm']
        os.remove(os.path.join(cx, n))
        liberados.append(it.get('titulo') or n)
    if liberados:
        with open(os.path.join(pasta, 'diego.json'), 'w', encoding='utf-8') as fh:
            json.dump(no_ar, fh, ensure_ascii=False, indent=2)
    return liberados


def ler_json(caminho):
    if not os.path.exists(caminho):
        return None
    with open(caminho, encoding='utf-8') as fh:
        return json.load(fh)


def completar(d):
    d.setdefault('feriado', False)
    d.setdefault('mercadoFechado', False)
    d.setdefault('destaqueEvento', None)
    d.setdefault('resumo', None)
    d.setdefault('leitura', {})
    d.setdefault('fontes', [])
    d.setdefault('observacoes', [])
    d['edicao'].setdefault('status', 'live')
    if d['edicao']['status'] == 'historical':
        d['edicao']['status'] = 'live'
    d['serie'].sort(key=lambda p: p['em'])
    d['atualizadoEm'] = agora().isoformat()
    return d


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--pasta', default=os.path.expanduser('~/spot-dados'))
    sub = ap.add_subparsers(dest='cmd', required=True)
    m = sub.add_parser('manha'); m.add_argument('arquivo')
    p = sub.add_parser('ponto'); p.add_argument('--valor', type=float, required=True); p.add_argument('--fonte', default='Mesa de Câmbio'); p.add_argument('--hora'); p.add_argument('--url')
    r = sub.add_parser('resultado'); r.add_argument('--evento', required=True); r.add_argument('--frase', required=True); r.add_argument('--fonte'); r.add_argument('--hora'); r.add_argument('--json', default='{}')
    f = sub.add_parser('fato'); f.add_argument('--titulo', required=True); f.add_argument('--hora'); f.add_argument('--tipo', default='macro'); f.add_argument('--fonte', default='Mesa de Câmbio'); f.add_argument('--url'); f.add_argument('--paga'); f.add_argument('--recebe')
    for q in (r, f):
        q.add_argument('--foto'); q.add_argument('--credito'); q.add_argument('--foto-link')
    fo = sub.add_parser('foto'); fo.add_argument('--id', required=True); fo.add_argument('--url', required=True); fo.add_argument('--credito', required=True); fo.add_argument('--link')
    s = sub.add_parser('resumo'); s.add_argument('--texto', required=True)
    t = sub.add_parser('termometro'); t.add_argument('--id', required=True); t.add_argument('--valor', type=float); t.add_argument('--variacao', type=float); t.add_argument('--detalhe'); t.add_argument('--hora')
    a = ap.parse_args()
    pasta = a.pasta
    erro = None
    for _ in range(4):
        preparar(pasta)
        caminho = os.path.join(pasta, 'hoje.json')
        hoje = agora().date().isoformat()
        if a.cmd == 'manha':
            with open(a.arquivo, encoding='utf-8') as fh:
                d = json.load(fh)
            validar(d)
            antigo = None
            if os.path.exists(caminho):
                with open(caminho, encoding='utf-8') as fh:
                    antigo = json.load(fh)
            if antigo and antigo.get('edicao', {}).get('data') not in (None, d['edicao']['data']):
                os.makedirs(os.path.join(pasta, 'historico'), exist_ok=True)
                with open(os.path.join(pasta, 'historico', 'hoje-' + antigo['edicao']['data'] + '.json'), 'w', encoding='utf-8') as fh:
                    json.dump(antigo, fh, ensure_ascii=False, indent=2)
            d['edicao'].setdefault('publicadaEm', agora().isoformat())
            # 13/12 (auditoria): a base da variação de hoje precisa ser o fechamento da edição anterior
            if antigo and antigo.get('edicao', {}).get('data', '') < d['edicao']['data']:
                fa, va = (d.get('cotacao') or {}).get('fechamentoAnterior'), (antigo.get('cotacao') or {}).get('valor')
                if fa and va and abs(fa / va - 1) > 0.001:
                    print(f'AVISO: fechamentoAnterior {fa} é diferente do fechamento da edição anterior ({va}, {antigo["edicao"]["data"]}). Confira na fonte.')
            conferir_manha(d)
            msg = 'Edição do dia ' + d['edicao']['data']
        else:
            if not os.path.exists(caminho):
                raise SystemExit('ainda não existe hoje.json: publique a edição com "manha" primeiro')
            with open(caminho, encoding='utf-8') as fh:
                d = json.load(fh)
            if d['edicao']['data'] != hoje:
                raise SystemExit(f"o hoje.json é de {d['edicao']['data']}: publique a edição de hoje com \"manha\" primeiro")
            if a.cmd == 'ponto':
                em = iso_hora(a.hora)
                pid = 'p' + em[11:16].replace(':', '')
                d['serie'] = [x for x in d['serie'] if x['id'] != pid] + [{'id': pid, 'em': em, 'valor': a.valor, 'casas': 4 if round(a.valor, 3) != a.valor else 3, 'fonte': a.fonte, 'url': a.url, 'evento': None}]
                ult = max(d['serie'], key=lambda x: x['em'])
                c = d['cotacao']
                c.update({'valor': ult['valor'], 'casas': ult['casas'], 'observadoEm': ult['em'], 'fonte': ult['fonte'], 'fonteUrl': ult.get('url')})
                msg = f'Cotação {a.valor} às {em[11:16]}'
            elif a.cmd == 'resultado' and travar(a.frase, 'resultado', d):
                pass
            elif a.cmd == 'fato' and travar(a.titulo, 'fato', d):
                pass
            elif a.cmd == 'resumo' and travar(a.texto, 'resumo', d):
                pass
            elif a.cmd == 'resultado':
                ev = next((e for e in d['agenda'] if e['id'] == a.evento), None)
                if not ev:
                    raise SystemExit('evento não encontrado na agenda: ' + a.evento + ' (ids: ' + ', '.join(e['id'] for e in d['agenda']) + ')')
                extra = json.loads(a.json)
                ev['resultado'] = dict(extra, frase=limpar(a.frase), em=iso_hora(a.hora or ev['em'][11:16]), fonte=a.fonte or ev.get('fonte'))
                ft = foto_item(pasta, a.foto, a.credito, a.foto_link, hoje + '-' + ev['id'])
                if ft: ev['foto'] = ft
                msg = 'Resultado: ' + ev['titulo']
            elif a.cmd == 'fato':
                em = iso_hora(a.hora)
                fid = 'f' + em[11:16].replace(':', '') + '-' + str(len(d['linhaDoTempo']))
                item = {'id': fid, 'em': em, 'pais': 'BR', 'titulo': limpar(a.titulo), 'fonte': a.fonte, 'url': a.url, 'tipo': a.tipo, 'decisivo': True}
                ft = foto_item(pasta, a.foto, a.credito, a.foto_link, hoje + '-' + fid)
                if ft: item['foto'] = ft
                if a.paga or a.recebe:
                    item['paraVoce'] = {k: v for k, v in (('paga', a.paga), ('recebe', a.recebe)) if v}
                d['linhaDoTempo'].append(item)
                msg = 'Fato: ' + a.titulo
            elif a.cmd == 'foto':
                alvo = next((e for e in d['linhaDoTempo'] + d['agenda'] if e.get('id') == a.id), None)
                if not alvo:
                    raise SystemExit('fato ou evento não encontrado: ' + a.id + ' (ids: ' + ', '.join(e['id'] for e in d['linhaDoTempo'] + d['agenda']) + ')')
                alvo['foto'] = foto_item(pasta, a.url, a.credito, a.link, hoje + '-' + a.id)
                msg = 'Foto: ' + alvo.get('titulo', a.id)
            elif a.cmd == 'termometro':
                te = d.setdefault('termometros', {'itens': []})
                it = next((x for x in te['itens'] if x['id'] == a.id), None)
                if not it:
                    raise SystemExit('termômetro não encontrado: ' + a.id + ' (ids: ' + ', '.join(x['id'] for x in te['itens']) + ')')
                if a.valor is not None: it['valor'] = a.valor
                if a.variacao is not None: it['variacaoPct'] = a.variacao
                if a.detalhe: it['detalhe'] = a.detalhe
                if it.get('valor') is not None or it.get('variacaoPct') is not None: it.pop('falta', None)
                if a.hora: te['hora'] = a.hora
                msg = 'Termômetro ' + it['nome']
            else:
                d['resumo'] = limpar(a.texto)
                msg = 'Frase do dia'
        validar(d)
        completar(d)
        with open(caminho, 'w', encoding='utf-8') as fh:
            json.dump(d, fh, ensure_ascii=False, indent=2)
        if a.cmd in ('ponto', 'manha'):
            lib = liberar_caixa(pasta, d)
            if lib:
                print('liberado da caixa (passou na trava com a cotação nova): ' + '; '.join(lib))
                msg += ' · no ar: ' + '; '.join(lib)
        git(pasta, 'add', '-A')
        if git(pasta, 'diff', '--cached', '--quiet', ok=True).returncode == 0:
            print('nada mudou'); return
        git(pasta, '-c', 'user.name=Agenda do Câmbio', '-c', 'user.email=271045667+diegocordeirosoares-sketch@users.noreply.github.com', 'commit', '-qm', msg)
        rr = git(pasta, 'push', 'origin', 'main', ok=True)
        if rr.returncode == 0:
            print('publicado:', msg); return
        erro = (rr.stderr or rr.stdout).strip()
    raise SystemExit('não consegui gravar no spot-dados: ' + str(erro))


if __name__ == '__main__':
    main()
