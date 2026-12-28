#!/usr/bin/env python3
"""Vigia dos dados do $pot: confere se cotação, gráfico, notícias, agenda, textos de IA, juros e avisos batem entre si.

Criado em 13/12/2026 (pedido do Diego: qualidade como parte do sistema). Roda sozinho no GitHub
(.github/workflows/vigia.yml) a cada mudança de hoje.json, diego.json ou juros.json e a cada 30 min no pregão.

Uso:
  python3 ferramentas/vigia_dados.py                 confere os arquivos do repositório
  python3 ferramentas/vigia_dados.py --so-formato    só formato e coerência interna (para a suíte; ignora se o dado é velho)
  python3 ferramentas/vigia_dados.py --ao-vivo       também cobra a edição do dia e a cotação recente (horário de Brasília)
  python3 ferramentas/vigia_dados.py --fontes        também testa as fontes externas (AwesomeAPI e o servidor de avisos)
  python3 ferramentas/vigia_dados.py --corrigir      tira do ar o texto da rotina que fere a trava (fica nulo até alguém validar)
  python3 ferramentas/vigia_dados.py --relatorio r.json
  --pasta DIR  lê os arquivos de outra pasta (testes)

Cada achado é CRITICO (informação errada ou contraditória: bloqueia e abre alerta) ou AVISO (atenção, não bloqueia).
Sai com código 1 se houver achado CRITICO que não foi corrigido.
"""
import datetime, json, os, re, sys, urllib.request

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from conferir_texto import problemas  # noqa: E402

BR = datetime.timezone(datetime.timedelta(hours=-3))
ARGS = sys.argv[1:]
SO_FORMATO = '--so-formato' in ARGS
AO_VIVO = '--ao-vivo' in ARGS
FONTES = '--fontes' in ARGS
CORRIGIR = '--corrigir' in ARGS


def arg(nome):
    return ARGS[ARGS.index(nome) + 1] if nome in ARGS and ARGS.index(nome) + 1 < len(ARGS) else None


PASTA = arg('--pasta') or os.path.dirname(AQUI)
AGORA = datetime.datetime.fromisoformat(arg('--agora')) if arg('--agora') else datetime.datetime.now(BR)
achados = []


def achar(nivel, codigo, onde, msg):
    achados.append({'nivel': nivel, 'codigo': codigo, 'onde': onde, 'msg': msg})


def ler(nome):
    try:
        return json.load(open(os.path.join(PASTA, nome), encoding='utf-8'))
    except FileNotFoundError:
        return None
    except ValueError as e:
        achar('CRITICO', 'json-invalido', nome, 'arquivo não abre como JSON: %s' % e)
        return None


def quando(s):
    try:
        t = datetime.datetime.fromisoformat(str(s).replace('Z', '+00:00'))
        return t if t.tzinfo else t.replace(tzinfo=BR)
    except ValueError:
        return None


def num(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool)


def br(v, c=2):
    return ('%.' + str(c) + 'f') % v


# ---------------------------------------------------------------- hoje.json
def conferir_hoje(d):
    if not isinstance(d, dict):
        achar('CRITICO', 'sem-edicao', 'hoje.json', 'arquivo do dia não existe ou está vazio')
        return
    # formato (mesma régua do publicar_hoje.py)
    try:
        from publicar_hoje import validar
        validar(d)
    except SystemExit as e:
        achar('CRITICO', 'formato', 'hoje.json', str(e).replace('\n', ' '))
    except Exception as e:  # noqa: BLE001
        achar('CRITICO', 'formato', 'hoje.json', 'não deu para validar: %s' % e)
    ed = (d.get('edicao') or {}).get('data') or ''
    c = d.get('cotacao') if isinstance(d.get('cotacao'), dict) else {}
    serie = [p for p in d.get('serie') or [] if isinstance(p, dict) and num(p.get('valor')) and p['valor'] > 1]
    serie.sort(key=lambda p: str(p.get('em')))
    v, ant = c.get('valor'), c.get('fechamentoAnterior')

    # cotação x gráfico: o número grande e o último ponto do gráfico não podem ser de mundos diferentes
    if num(v) and serie:
        u = serie[-1]['valor']
        if abs(v / u - 1) > 0.03:
            achar('CRITICO', 'cotacao-x-grafico', 'hoje.json', 'cotação R$ %s e último ponto do gráfico R$ %s diferem %.1f%%' % (br(v, 4), br(u, 4), abs(v / u - 1) * 100))
    # pontos do gráfico fora da curva (erro de digitação, outra moeda)
    if len(serie) >= 3:
        vals = sorted(p['valor'] for p in serie)
        med = vals[len(vals) // 2]
        for p in serie:
            if abs(p['valor'] / med - 1) > 0.05:
                achar('CRITICO', 'grafico-fora', 'hoje.json serie ' + str(p.get('id')), 'ponto R$ %s foge %.1f%% do resto do dia' % (br(p['valor'], 4), abs(p['valor'] / med - 1) * 100))
    for p in serie:
        t = quando(p.get('em'))
        if not t:
            achar('CRITICO', 'grafico-hora', 'hoje.json serie ' + str(p.get('id')), 'ponto sem hora válida')
        elif not SO_FORMATO and t > AGORA + datetime.timedelta(minutes=10):
            achar('CRITICO', 'grafico-futuro', 'hoje.json serie ' + str(p.get('id')), 'ponto com hora no futuro (%s)' % p.get('em'))
        elif ed and str(p.get('em'))[:10] != ed:
            achar('AVISO', 'grafico-outro-dia', 'hoje.json serie ' + str(p.get('id')), 'ponto de %s numa edição de %s' % (str(p.get('em'))[:10], ed))
    # variação informada x calculada
    if num(v) and num(ant) and ant > 1:
        calc = (v / ant - 1) * 100
        if num(c.get('variacaoPct')) and abs(c['variacaoPct'] - calc) > 0.05:
            achar('CRITICO', 'variacao-x-conta', 'hoje.json cotacao', 'variação informada %s%% mas a conta dá %s%%' % (br(c['variacaoPct']), br(calc)))
        if abs(calc) > 6:
            achar('CRITICO', 'variacao-absurda', 'hoje.json cotacao', 'variação de %s%% no dia: confira o fechamento anterior' % br(calc))
    # fechamento de ontem x base da variação de hoje
    fe = d.get('fechamento') if isinstance(d.get('fechamento'), dict) else {}
    usd = next((i for i in fe.get('itens') or [] if isinstance(i, dict) and i.get('id') == 'usd'), None)
    if usd and num(usd.get('valor')):
        if num(ant) and fe.get('data') and ed and fe['data'] < ed and abs(usd['valor'] / ant - 1) > 0.001:
            achar('CRITICO', 'fechamento-x-base', 'hoje.json', 'fechamento de %s (R$ %s) diferente da base da variação de hoje (R$ %s)' % (fe['data'], br(usd['valor'], 4), br(ant, 4)))
        mi, ma = usd.get('minima'), usd.get('maxima')
        if num(mi) and num(ma) and not (mi - 1e-9 <= usd['valor'] <= ma + 1e-9):
            achar('CRITICO', 'fechamento-fora-da-faixa', 'hoje.json fechamento', 'fechamento R$ %s fora da mínima e máxima do dia (%s a %s)' % (br(usd['valor'], 4), br(mi, 4), br(ma, 4)))
    # notícias e agenda
    for k in ('linhaDoTempo', 'agenda'):
        for x in d.get(k) or []:
            if not isinstance(x, dict):
                continue
            t = quando(x.get('em'))
            if not t:
                achar('CRITICO', 'hora-invalida', 'hoje.json %s %s' % (k, x.get('id')), 'sem hora válida')
            elif k == 'linhaDoTempo' and not SO_FORMATO and t > AGORA + datetime.timedelta(minutes=10):
                achar('CRITICO', 'noticia-futuro', 'hoje.json linhaDoTempo ' + str(x.get('id')), 'notícia com hora no futuro (%s)' % x.get('em'))
            if x.get('url') and not str(x['url']).startswith('https://'):
                achar('AVISO', 'link-inseguro', 'hoje.json %s %s' % (k, x.get('id')), 'link sem https')
            r = x.get('resultado') if isinstance(x.get('resultado'), dict) else None
            if r and r.get('frase'):
                # o esperado citado antes do dado e o esperado citado no resultado precisam ser o mesmo número
                a = re.search(r'espera(?:va|do)?\s+(?:uma\s+)?(?:alta|queda|avanço|recuo)?\s*(?:de\s+)?([+\-−]?\d+(?:,\d+)?)\s?%', x.get('descricao') or '', re.I)
                b = re.search(r'esperad[oa]\s*\(?\s*([+\-−]?\d+(?:,\d+)?)\s?%', r['frase'], re.I)
                if a and b and a.group(1).replace('−', '-') != b.group(1).replace('−', '-'):
                    achar('AVISO', 'esperado-contraditorio', 'hoje.json agenda ' + str(x.get('id')), 'antes dizia que o mercado esperava %s%%, o resultado diz %s%%' % (a.group(1), b.group(1)))
                if quando(r.get('em')) and t and quando(r['em']) < t - datetime.timedelta(minutes=1):
                    achar('AVISO', 'resultado-antes', 'hoje.json agenda ' + str(x.get('id')), 'resultado com hora antes do próprio evento')
    # textos escritos pela rotina (IA)
    for onde, obj, chave, tipo in (('resumo', d, 'resumo', 'resumo'), ('leitura', d.get('leitura') or {}, 'texto', 'leitura')):
        txt = obj.get(chave) if isinstance(obj, dict) else None
        if txt:
            p = problemas(txt, tipo, d, hoje_iso=AGORA.date().isoformat())
            if p:
                if CORRIGIR:
                    obj[chave] = None
                    achar('CRITICO-CORRIGIDO', 'texto-ia', 'hoje.json ' + onde, 'retirado do ar até ser validado: ' + '; '.join(p))
                else:
                    achar('CRITICO', 'texto-ia', 'hoje.json ' + onde, '; '.join(p))
    # respostas do "Por que mexeu?" (21/12): o app esconde a que fere o tom; aqui ela também sai do arquivo
    for x in list(d.get('analises') or []):
        p = problemas(str(x.get('titulo') or '') + '\n' + str(x.get('texto') or '') + '\n' + str(x.get('mais') or ''), 'analise', None) if isinstance(x, dict) else ['formato inválido']
        if isinstance(x, dict) and not x.get('fontes'):
            p.append('análise sem fonte')
        if p:
            if CORRIGIR:
                d['analises'].remove(x)
            achar('CRITICO-CORRIGIDO' if CORRIGIR else 'CRITICO', 'texto-ia', 'hoje.json analises', '; '.join(p))
    for x in d.get('linhaDoTempo') or []:
        if isinstance(x, dict) and x.get('titulo'):
            p = [m for m in problemas(x['titulo'], 'noticia', None) if 'previsão' in m or 'cita' in m or 'fechar' in m]
            if p:
                achar('AVISO', 'titulo-noticia', 'hoje.json linhaDoTempo ' + str(x.get('id')), '; '.join(p))
    # o dia: edição de hoje e cotação recente
    if AO_VIVO:
        dia_util = AGORA.weekday() < 5
        hm = AGORA.hour * 60 + AGORA.minute
        if dia_util and hm >= 8 * 60 + 30 and ed != AGORA.date().isoformat() and not d.get('feriado'):
            achar('CRITICO', 'edicao-atrasada', 'hoje.json', 'são %02dh%02d e a edição no ar ainda é de %s' % (AGORA.hour, AGORA.minute, ed or '?'))


# ---------------------------------------------------------------- diego.json, juros.json
def conferir_diego(dg, hoje):
    if not isinstance(dg, dict):
        return
    for t in dg.get('textos') or []:
        if not isinstance(t, dict):
            continue
        onde = 'diego.json ' + str(t.get('id'))
        if t.get('bloqueio'):
            achar('AVISO', 'texto-retido', onde, 'texto marcado pela trava (o app e os avisos não mostram até o Diego validar): ' + '; '.join(t['bloqueio']))
            continue
        p = problemas('\n'.join(str(t.get(k) or '') for k in ('titulo', 'texto', 'resumo')), t.get('tipo') or 'texto', hoje, hoje_iso=AGORA.date().isoformat())
        if p and not t.get('validado'):
            achar('CRITICO', 'texto-diego', onde, '; '.join(p))
        if not quando(t.get('publicadoEm') or t.get('criadoEm')):
            achar('AVISO', 'texto-sem-hora', onde, 'texto sem hora de publicação')
    varios = dg.get('audios') if isinstance(dg.get('audios'), list) else []
    for a in [dg.get('audio')] + varios:
        if isinstance(a, dict) and a.get('url') and not str(a['url']).startswith('https://'):
            achar('AVISO', 'link-inseguro', 'diego.json audio', 'áudio sem https')
            break


def conferir_juros(j):
    if not isinstance(j, dict):
        achar('AVISO', 'sem-juros', 'juros.json', 'arquivo dos juros não existe')
        return
    s, f = j.get('selic') or {}, j.get('fed') or {}
    if not (num(s.get('v')) and 0 < s['v'] < 40):
        achar('CRITICO', 'selic-invalida', 'juros.json', 'Selic fora do esperado: %s' % s.get('v'))
    if not (num(f.get('de')) and num(f.get('ate')) and 0 <= f['de'] < f['ate'] < 20):
        achar('CRITICO', 'fed-invalido', 'juros.json', 'faixa do Fed fora do esperado: %s a %s' % (f.get('de'), f.get('ate')))
    t = quando(j.get('conferidoEm'))
    if not SO_FORMATO and t and AGORA - t > datetime.timedelta(days=4):
        achar('AVISO', 'juros-parados', 'juros.json', 'robô dos juros não confere desde %s' % j.get('conferidoEm'))


def conferir_focus(fo, dg):
    """28/12/2026: o resultado do Focus saiu às 9h36 com o focus.json da semana anterior, e o quadro aprovado sumiu sem ninguém saber."""
    if SO_FORMATO or not isinstance(dg, dict):
        return
    for t in dg.get('textos') or []:
        em = quando(t.get('publicadoEm'))
        if t.get('tipo') != 'dado' or 'focus' not in (t.get('titulo') or '').lower() or not em or not datetime.timedelta(hours=1) <= AGORA - em <= datetime.timedelta(days=1):
            continue
        try:
            dias = (em.date() - datetime.date.fromisoformat((fo or {}).get('data'))).days
        except Exception:  # noqa: BLE001
            dias = 99
        if not 0 <= dias <= 7:
            achar('CRITICO', 'focus-atrasado', 'focus.json', 'o resultado do Focus saiu em %s e o arquivo do Banco Central ainda é de %s' % (em.date().isoformat(), (fo or {}).get('data')))


# ---------------------------------------------------------------- fontes externas
def pegar(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'spot-vigia'})
    return json.loads(urllib.request.urlopen(req, timeout=15).read().decode('utf-8'))


def conferir_fontes(hoje):
    pregao = AGORA.weekday() < 5 and 9 * 60 + 15 <= AGORA.hour * 60 + AGORA.minute <= 17 * 60 + 30
    aw = None
    try:
        j = pegar('https://economia.awesomeapi.com.br/json/last/USD-BRL')['USDBRL']
        aw = float(j['bid'])
        if not aw > 1:
            achar('CRITICO', 'fonte-invalida', 'AwesomeAPI', 'cotação inválida: %s' % j.get('bid'))
        dt = datetime.datetime.strptime(j['create_date'], '%Y-%m-%d %H:%M:%S').replace(tzinfo=BR)
        if pregao and AGORA - dt > datetime.timedelta(minutes=30):
            achar('AVISO', 'fonte-parada', 'AwesomeAPI', 'última cotação às %s (há %d min)' % (j['create_date'], (AGORA - dt).seconds // 60))
    except Exception as e:  # noqa: BLE001
        achar('AVISO', 'fonte-fora', 'AwesomeAPI', 'não respondeu: %s' % str(e)[:120])
    try:
        s = pegar('https://spot-avisos.mesadecambio.workers.dev/serie')
        pts = s.get('pontos') or []
        if pregao:
            if s.get('dia') != AGORA.date().isoformat() or not pts:
                achar('CRITICO', 'servidor-sem-linha', 'servidor de avisos', 'linha do dia de hoje não está sendo gravada (último dia: %s)' % s.get('dia'))
            else:
                u = pts[-1]
                idade = AGORA - quando(u['em'])
                if idade > datetime.timedelta(minutes=20):
                    achar('CRITICO', 'servidor-parado', 'servidor de avisos', 'último ponto do gráfico às %s (há %d min)' % (u['em'][11:16], idade.seconds // 60))
                if aw and abs(u['valor'] / aw - 1) > 0.01:
                    achar('CRITICO', 'fontes-contraditorias', 'servidor x AwesomeAPI', 'servidor R$ %s e AwesomeAPI R$ %s diferem %.1f%%' % (br(u['valor'], 4), br(aw, 4), abs(u['valor'] / aw - 1) * 100))
    except Exception as e:  # noqa: BLE001
        achar('CRITICO' if pregao else 'AVISO', 'servidor-fora', 'servidor de avisos', 'não respondeu: %s' % str(e)[:120])
    c = (hoje or {}).get('cotacao') or {}
    if aw and num(c.get('valor')) and (hoje.get('edicao') or {}).get('data') == AGORA.date().isoformat() and abs(c['valor'] / aw - 1) > 0.03:
        achar('CRITICO', 'edicao-x-mercado', 'hoje.json x AwesomeAPI', 'a edição diz R$ %s e o mercado está em R$ %s' % (br(c['valor'], 4), br(aw, 4)))


def main():
    hoje = ler('hoje.json')
    conferir_hoje(hoje)
    conferir_diego(ler('diego.json'), hoje)
    conferir_juros(ler('juros.json'))
    conferir_focus(ler('focus.json'), ler('diego.json'))
    if FONTES:
        conferir_fontes(hoje)
    if CORRIGIR and any(a['nivel'] == 'CRITICO-CORRIGIDO' for a in achados):
        with open(os.path.join(PASTA, 'hoje.json'), 'w', encoding='utf-8') as f:
            json.dump(hoje, f, ensure_ascii=False, indent=2)
            f.write('\n')
    for a in achados:
        print('%-17s %-24s %-32s %s' % (a['nivel'], a['codigo'], a['onde'], a['msg']))
    crit = [a for a in achados if a['nivel'] == 'CRITICO']
    print('vigia: %d crítico(s), %d corrigido(s), %d aviso(s)' % (len(crit), sum(a['nivel'] == 'CRITICO-CORRIGIDO' for a in achados), sum(a['nivel'] == 'AVISO' for a in achados)))
    if arg('--relatorio'):
        json.dump({'em': AGORA.isoformat(), 'achados': achados}, open(arg('--relatorio'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    sys.exit(1 if crit else 0)


if __name__ == '__main__':
    main()
