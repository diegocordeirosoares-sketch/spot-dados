#!/usr/bin/env python3
"""Trava de conteúdo antes de um texto da rotina (escrito por IA) ir ao ar no $pot.

Criada na auditoria de 13/12/2026. Usada por publicar_hoje.py e enviar_gerencial.py.

limpar(texto)          -> texto sem emoji e sem " - " / travessão como conector (troca por " · " ou vírgula)
problemas(texto, tipo, hoje) -> lista de motivos para NÃO publicar automaticamente (vazia = pode ir ao ar)

O que bloqueia (vai para a caixa do gerencial, para o Diego aprovar):
- produto, tarifa ou prazo (ACC, ACE, NDF, D+n, tarifa) e "feche o câmbio com a Mesa" (regra de tom do Diego);
- previsão categórica de preço ("vai subir", "certamente", "garantido");
- texto que diz que o dólar sobe quando a variação do dia é de queda (ou o contrário);
- em fechamento e na frase do dia, porcentagem do dólar que não bate com a variação calculada dos dados.
Uso pela linha de comando (para testar um texto): python3 conferir_texto.py --tipo fechamento texto.txt [--hoje hoje.json]
"""
import json, re, sys

EMOJI = re.compile('[\U0001F000-\U0001FAFF☀-➿⬀-⯿️‍]')
SETA = [(re.compile('[\U0001F53B\U0001F4C9]'), '▼'), (re.compile('[\U0001F53A\U0001F4C8]'), '▲')]

PROIBIDO = [
    (re.compile(r'\b(ACC|ACE|NDF)\b'), 'cita produto (ACC, ACE, NDF)'),
    (re.compile(r'\bD\s?\+\s?\d\b'), 'cita prazo (D+n)'),
    # "tarifa" sozinha aparece em notícia (tarifas de importação dos EUA); trava só a tarifa da operação de câmbio
    (re.compile(r'\bsem\s+tarifas?\b|\btarifas?\s+(de\s+contrato|banc[áa]rias?|da\s+remessa|do\s+c[âa]mbio)', re.I), 'cita tarifa da operação'),
    (re.compile(r'\bfech(e|ar|a)\s+(o\s+|seu\s+|o\s+seu\s+)?c[âa]mbio\b', re.I), 'chamada para fechar câmbio'),
    (re.compile(r'\b(vai|irá|ir[aá])\s+(subir|cair|disparar|despencar|chegar\s+a)\b|\bcom\s+certeza\b|\bcertamente\b|\bgarantid[oa]\b', re.I), 'previsão categórica'),
]
NUM = r'([+\-−]?\d+(?:,\d+)?)'


def _f(s):
    return float(s.replace('−', '-').replace(',', '.'))


def limpar(texto):
    t = str(texto or '')
    for rx, s in SETA:
        t = rx.sub(s, t)
    t = EMOJI.sub('', t)
    t = re.sub(r'\s+[—–]\s+', ', ', t)          # travessão como conector vira vírgula
    t = re.sub(r'(?<=[\w%)*])\s+-\s+(?=[\w*(])', ' · ', t)  # " - " como conector vira " · "
    t = re.sub(r'[ \t]{2,}', ' ', t)
    return t.strip()


def variacao(hoje):
    """Variação do dólar no dia pelos dados (último ponto da série contra o fechamento anterior)."""
    if not hoje:
        return None, []
    c = hoje.get('cotacao') or {}
    serie = [p for p in hoje.get('serie') or [] if isinstance(p.get('valor'), (int, float)) and p['valor'] > 1]
    serie.sort(key=lambda p: p.get('em', ''))
    v = serie[-1]['valor'] if serie else c.get('valor')
    ant = c.get('fechamentoAnterior')
    vals = [p['valor'] for p in serie] + [x for x in (c.get('valor'), ant) if isinstance(x, (int, float))]
    return ((v / ant - 1) * 100 if v and ant else None), vals


def problemas(texto, tipo, hoje=None, tol_pct=0.06):
    erros = []
    t = re.sub(r'[*_]', '', limpar(texto))
    for rx, nome in PROIBIDO:
        m = rx.search(t)
        if m:
            erros.append(f'{nome}: "{m.group(0)}"')
    var, vals = variacao(hoje)
    # só para textos do fim do dia, quando os dados do dia estão completos. Alerta é rótulo de degrau da escada
    # (-0,7% = cruzou -0,7%) e sai no meio do pregão, quando o hoje.json pode estar alguns minutos atrás.
    if var is None or tipo not in ('fechamento', 'resumo'):
        return erros
    # só a primeira frase que fala do dólar no dia: é a manchete, e é onde a contradição engana o leitor
    for frase in re.split(r'\n+|(?<=[.;!])\s+', t):
        if not re.search(r'd[óo]lar|USD\s?/?\s?BRL', frase, re.I):
            continue
        if re.search(r'no mundo|DXY|índice|semana|m[êe]s|ano\b|ontem|desde|chegou a|m[íi]nima|m[áa]xima|futuro|euro', frase, re.I):
            continue
        sobe = re.search(r'\b(sobe|subiu|subindo|alta|avança|avançou|dispara|disparou)\b|▲', frase, re.I)
        cai = re.search(r'\b(cai|caiu|caindo|queda|recua|recuou|baixa|derrete)\b|▼', frase, re.I)
        if sobe and not cai and var < -0.05:
            erros.append(f'diz alta, mas a variação do dia é {var:+.2f}%: "{frase[:90]}"')
        if cai and not sobe and var > 0.05:
            erros.append(f'diz queda, mas a variação do dia é {var:+.2f}%: "{frase[:90]}"')
        if True:
            for m in re.finditer(NUM + r'\s?%', frase):
                p = abs(_f(m.group(1)))
                if abs(p - abs(var)) > tol_pct:
                    erros.append(f'{m.group(0)} não bate com a variação calculada ({var:+.2f}%)')
                break
        break
    return erros


if __name__ == '__main__':
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument('--tipo', default='outro')
    ap.add_argument('--hoje')
    ap.add_argument('arquivo')
    a = ap.parse_args()
    hoje = json.load(open(a.hoje, encoding='utf-8')) if a.hoje else None
    txt = open(a.arquivo, encoding='utf-8').read()
    p = problemas(txt, a.tipo, hoje)
    print('\n'.join(p) if p else 'ok')
    sys.exit(1 if p else 0)
