/* Meu plano vivo (28/12/2026, 3ª rodada do Diego). Vale para todos os objetivos; cada um tem recipiente, objetos, gastos e textos próprios (TP).
 * No alto o bilhete (quanto, quando, quanto já está na mão). Abaixo três partes, uma por vez:
 *  - checklist: os objetos entram na bolsa (tocar ou arrastar), a lista encolhe e no fim a bolsa fecha com festa;
 *  - compras (ou recebimentos): a pessoa registra quanto saiu em reais e quantos dólares vieram; o app acha o custo de cada dólar e o IOF;
 *  - gastos: hotel, aluguel e o resto, e o que sobra livre.
 * Tudo é anotação da própria pessoa: o app não compra nada. Contas puras em SpotViagem: datas, conta, dia, lePrint. */
(function (raizJ) {
  'use strict';
  var F = raizJ.SpotFeriados, M3 = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], S3 = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  function soma(d, n) { return new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10); }
  function entre(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5); }
  function util(d) { return F.util(d, 'BR') && F.util(d, 'US'); }
  function mil(v) { return Math.round(v).toLocaleString('pt-BR'); }
  function br(d) { return d.slice(8) + '/' + d.slice(5, 7); }

  // datas das compras que faltam: espalhadas de hoje até 3 dias úteis antes da viagem, só em dia de banco aberto aqui e nos EUA
  function datas(hoje, venc, n) {
    var fim = venc, k = 3, out = [], T, i, d; while (k && fim > hoje) { fim = soma(fim, -1); if (util(fim)) k--; }
    T = Math.max(0, entre(hoje, fim));
    for (i = 0; i < n; i++) { d = soma(hoje, Math.round((i + .5) * T / n)); while (!util(d) || out.indexOf(d) >= 0) { d = soma(d, 1); } out.push(d); }
    return out.sort();
  }

  // o que a pessoa pagou de verdade: total em reais e dólares recebidos. O IOF incide sobre o câmbio, então total = câmbio * (1 + r); em quem recebe, ele sai do que entra
  function conta(rs, usd, r, recebe, iof) {
    if (!(rs > 0) || !(usd > 0)) return null; var i = iof > 0 ? iof : recebe ? rs * r / (1 - r) : rs - rs / (1 + r);
    return { cada: rs / usd, iof: i, sem: (recebe ? rs + i : rs - i) / usd };
  }
  // entende a data escolhida: por que não serve e qual a mais próxima que serve
  function dia(d, hoje, venc, viaja) {
    if (!d) return { q: 'falta' }; if (d < hoje) return { q: 'passou', usa: util(hoje) ? hoje : prox(hoje, 1) };
    if (venc && d > venc) return { q: 'depois', usa: prox(soma(venc, 1), -1) };
    if (!util(d)) { var w = new Date(d + 'T12:00:00Z').getUTCDay(), f = w % 6 ? F.entre(d, d).filter(function (x) { return x.pais === (F.util(d, 'BR') ? 'US' : 'BR'); })[0] : null, u = prox(d, 1); if (venc && u > venc) u = prox(d, -1);
      if (w % 6 && F.util(d, 'BR')) return { q: 'eua', ok: 1, por: f ? f.nome : '', usa: u }; return { q: 'fechado', por: f ? 'feriado no Brasil (' + f.nome + ')' : w ? 'sábado' : 'domingo', usa: u }; }
    if (venc && viaja) { var n = 0, x = d; while (x < venc && n < 3) { x = soma(x, 1); if (x < venc && util(x)) n++; } if (n < 2) return { q: 'justo', ok: 1 }; }
    return { q: 'ok', ok: 1 };
  }
  function prox(d, s) { do { d = soma(d, s); } while (!util(d)); return d; }
  // refaz só o que falta: as datas que a pessoa escolheu ficam, as outras se espalham de novo até o dia
  function refaz(ds, n, hoje, venc) {
    var fx = ds.filter(function (x) { return x.f && x.d >= hoje && x.d <= venc && util(x.d); }).slice(0, n), q = n - fx.length, novas = q > 0 ? datas(hoje, venc, n) : [];
    fx.forEach(function (x) { if (!novas.length) return; var k = 0; novas.forEach(function (d, i) { if (Math.abs(entre(d, x.d)) < Math.abs(entre(novas[k], x.d))) k = i; }); novas.splice(k, 1); });
    return fx.concat(novas.slice(0, Math.max(0, q)).map(function (d) { while (fx.some(function (x) { return x.d === d; })) d = prox(d, 1); return { d: d }; })).sort(function (a, b) { return a.d < b.d ? -1 : 1; });
  }
  function num(t) { t = String(t == null ? '' : t).replace(/[^\d.,]/g, ''); if (!t) return 0; var v = t.lastIndexOf(','), p = t.lastIndexOf('.'), c = Math.max(v, p); if (c >= 0 && t.length - c - 1 !== 3 && t.length - c - 1 <= 4) return +(t.slice(0, c).replace(/[.,]/g, '') + '.' + t.slice(c + 1)); return +t.replace(/[.,]/g, ''); }
  // o dinheiro saiu ou entrou? (28/12, Diego: "o usuário pode estar trazendo valores também"). No contrato de câmbio quem compra ou vende é o
  // banco: contrato de venda é de quem envia, contrato de compra é de quem recebe. No comprovante de aplicativo é a pessoa que compra.
  // Sem pista, ou com pistas dos dois lados na mesma medida, devolve '' e a tela pergunta
  function deQueLado(t) {
    var L = t.split(/\n+/), sai = 0, ent = 0, formal = /contrato de c[aâ]mbio|confirma[cç][aã]o de (?:opera[cç][aã]o de )?c[aâ]mbio|valor me\b|banco (?:comprador|vendedor)|contrata[cç][aã]o/i.test(t);
    L.forEach(function (l, i) {
      var a = (L[i - 1] || '').trim(), z = l.trim(), v = /\bvenda\b/i.test(z), c = /\bcompra\b/i.test(z), rot = /contrata[cç]|contrato|tipo d|natureza|evento|opera[cç][aã]o/i;
      if (formal && v !== c && (rot.test(z) || (rot.test(a) && /^(?:\d+\s*-?\s*)?(?:compra|venda)\b/i.test(z))) && !/compra d[eo] (?:d[oó]lar|moeda|papel)/i.test(z)) { if (v) sai += 3; else ent += 3; }
      if (/(?:tipo d[eao]|natureza)/i.test(z + ' ' + a)) { if (/importa[cç]/i.test(z)) sai += 3; if (/exporta[cç]/i.test(z)) ent += 3; }
      if (/transferindo|voc[eê] (?:envia|paga|pagou|comprou)|a ser debitad|total a debitar|(?:brasil|reais) para o exterior|(?:remessa|envio|transfer[eê]ncia) (?:para o|ao) exterior|^compra d[eo] (?:d[oó]lar|moeda)/i.test(z)) sai += 2;
      if (/recebendo:|a ser creditad|total a creditar|(?:do )?exterior para o brasil|(?:remessa|ordem|transfer[eê]ncia|pagamento)[^\n]{0,20}recebid[ao]|(?:recebimento|ingresso|remessa|dinheiro|valor)[^\n]{0,18} d[oe] exterior|ingresso de (?:recursos|moeda)|voc[eê] vendeu|^venda d[eo] (?:d[oó]lar|moeda)/i.test(z)) ent += 2;
    });
    return sai > ent ? 'paga' : ent > sai ? 'recebe' : '';
  }
  // contrato, confirmação de câmbio ou print (28/12, exemplos do Diego). Cada banco põe os valores num lugar, então quem manda é a conta:
  // o par reais e moeda cuja divisão dá uma das taxas escritas no documento. O IOF entra no total de quem paga e sai do de quem recebe.
  // Devolve usd, rs (total com IOF), iof, em, e mais: moeda, sim (é simulação), lado ('paga' ou 'recebe'), par (os valores bateram com a taxa)
  function lePrint(txt, hoje, forca) {
    var t = String(txt || '').replace(/[|\u00a0]/g, ' ').replace(/US[S5]?\s?\$/g, 'US$'), out = leSolto(t, hoje), L = t.split(/\n+/), x, m, re, rs = [], me = [], tx = [], io = [];
    var fora = { EUR: /\bEUR\b|€|\beuros?\b/i, GBP: /\bGBP\b|£|libras? esterlin/i, CNY: /\bCNY\b|\bRMB\b|\bCNH\b|renminbi/i, CAD: /\bCAD\b/, CHF: /\bCHF\b/, JPY: /\bJPY\b/, AUD: /\bAUD\b/ };
    if (!/\bUSD\b|US\$|d[oó]lar/i.test(t)) for (x in fora) if (fora[x].test(t)) { out.moeda = x; break; } if (!out.moeda && !/\bUSD\b|US\$/.test(t)) for (x in fora) if (new RegExp('(?:\\b' + x + '\\b' + (x === 'EUR' ? '|€' : x === 'GBP' ? '|£' : '') + ')\\s*\\d|\\d\\s*' + x).test(t)) out.moeda = x;
    if (/simula[cç]|em preenchimento|sujeitos? a altera/i.test(t)) out.sim = 1;
out.lado = forca || deQueLado(t); if (!out.lado) delete out.lado;
    L.forEach(function (l, i) {
      var ant = L[i - 1] || '', q, v, ri = []; re = /(R\s?[$S5]\s*:?\s*)?(\d{1,3}(?:[.]\d{3})+,\d{2}(?!\d)|\d+[.,]\d{2,}|\d{4,})(\s*%)?/g;
      while ((m = re.exec(l))) { if (m[3] || /[\/\d]$/.test(l.slice(0, m.index)) || /^[\/]/.test(l.slice(re.lastIndex))) continue; q = m[2]; var dec = (q.match(/[.,](\d+)$/) || ['', ''])[1].length;
        // a taxa às vezes vem colada no texto seguinte ("5,6890000065 - Teletransmissão"): bastam seis casas
        v = dec > 3 ? +(q.replace(',', '.').slice(0, q.length - dec + 6)) : num(q); if (!(v > 0)) continue;
        if (v >= 2 && v < 15 && dec >= 2) { tx.push(v); if (dec > 3) continue; } if (dec > 3) continue; if (m[1]) { rs.push(v); ri.push(v); } else if (dec === 2 || /\b(USD|EUR|GBP|US\$)\s*$/.test(l.slice(0, m.index))) me.push(v); }
      if (/\biof\b/i.test(l) || /\biof\b/i.test(ant)) ri.forEach(function (v) { io.push(v); });
    });
    var perto = function (a, b) { return Math.abs(a / b - 1) < .0022; }, P = [];
    me.forEach(function (u) { if (u < 5) return; rs.forEach(function (r) { if (r <= u * 1.5) return; tx.forEach(function (k) { if (perto(r / u, k)) P.push({ u: u, r: r, k: k }); }); }); });
    if (P.length) {
      var u = P.slice().sort(function (a, b) { return b.r - a.r; })[0].u, Q = P.filter(function (p) { return p.u === u; }), lo = Math.min.apply(0, Q.map(function (p) { return p.r; })), hi = Math.max.apply(0, Q.map(function (p) { return p.r; })), rec = out.lado === 'recebe';
      var i0 = io.filter(function (v) { return v >= .01 && v / lo > .0005 && v / lo < .08; })[0] || 0, pc = t.match(/iof[^\n%]{0,12}?(\d+[.,]\d+)\s*%/i), ce = pc ? lo * num(pc[1].replace('.', ',')) / 100 : 0, tot, vet = tx.filter(function (k) { return k > lo / u * 1.0022 && k < lo / u * 1.08; })[0], bruto = tx.filter(function (k) { return i0 && perto((lo - i0) / u, k); })[0];
      if (i0 && ce && Math.abs(i0 - ce) > .02 && Math.abs(i0 / ce - 1) < .02) i0 = ce; // um dígito mal lido na foto: a alíquota escrita acerta
      if (rec) tot = hi - lo > .5 ? lo : lo - i0; else if (hi - lo > .5) { tot = hi; if (!i0) i0 = hi - lo; } else if (bruto && bruto < lo / u * .9978) tot = lo; else if (i0) tot = lo + i0; else if (vet) { tot = Math.round(u * vet * 100) / 100; i0 = tot - lo; } else tot = lo;
      var mesmo = rs.filter(function (v) { return Math.abs(v - tot) < .06; })[0]; out.usd = u; out.rs = Math.round((mesmo || tot) * 100) / 100; out.iof = Math.round(i0 * 100) / 100; out.par = 1; delete out.duvida;
    }
    // o dia da operação vem antes de vencimento, embarque e liquidação
    for (var i = 0; i < L.length; i++) { if (!/data(?: d[ao])?\s*(?:opera|contrat|:)|simula[cç][aã]o de|\bdata\s*$/i.test(L[i]) || /liquida|embarque|recebimento|previst/i.test(L[i])) continue; m = (L[i] + ' ' + (L[i + 1] || '')).match(/\b(\d{2})\/(\d{2})\/(\d{4})\b/); if (m && m[3] + '-' + m[2] + '-' + m[1] <= hoje) { out.em = m[3] + '-' + m[2] + '-' + m[1]; break; } }
    return out;
  }
  // sem taxa escrita para conferir, vale o rótulo de cada linha. Só devolve o que achou; a pessoa confere antes de guardar
  function leSolto(txt, hoje) {
    var L = String(txt || '').replace(/US[S5]?\s?\$/g, 'US$').replace(/(USD|US\$|R\$)[ \t]*\n+(?=\s*\d)/g, '$1 ').split(/\n+/), out = {}, rs = [], us = [], nr = '([\\d][\\d.,\\s]*[.,]\\s?\\d{2}(?!\\d)|\\d[\\d.]*\\d|\\d)';
    L.forEach(function (l, i) {
      var t = l.replace(/\s+/g, ' '), z = t.toLowerCase(), ant = (L[i - 1] || '').toLowerCase(), m, re;
      if (/iof/.test(z) && !/sem iof|al[ií]quota/.test(z)) { m = t.replace(/\d+[.,]?\d*\s*%/g, '').match(new RegExp('R\\s?[$S5]\\s*' + nr)); if (m) { out.iof = num(m[1]); return; } }
      else if (/\biof\b/.test(ant) && !/%/.test(z) && /^\s*r\s?[$s]/i.test(t) && !/total/.test(z) && !new RegExp('R\\s?[$S5]\\s*' + nr).test(L[i - 1])) { m = t.match(new RegExp('R\\s?[$S5]\\s*' + nr)); if (m) { out.iof = num(m[1]); return; } }
      re = new RegExp('(?:US\\s?[$S]|USD|U\\$)\\s*' + nr + '|' + nr + '\\s*(?:USD|US\\$|d[oó]lares)', 'gi'); while ((m = re.exec(t))) us.push({ v: num(m[1] || m[2]), p: /receb|comprad|cr[eé]dit|carreg|enviad|estrangeir/.test(z + ' ' + ant) ? 2 : 1 });
      var s = t.replace(/US\s?[$S]\s*[\d.,]+/gi, ' '); re = new RegExp('R\\s?[$S]\\s*' + nr, 'gi'); while ((m = re.exec(s))) rs.push({ v: num(m[1]), p: /total|pago|debitad|voc[eê] paga/.test(z + ' ' + ant) ? 3 : /taxa|cota|vet|tarifa/.test(z + ' ' + ant) ? 0 : 1 });
      if (!out.em && (m = t.match(/\b(\d{2})[\/.](\d{2})[\/.](\d{4}|\d{2})\b/))) { var d = (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + m[2] + '-' + m[1]; if (!isNaN(Date.parse(d)) && +m[2] < 13 && d <= hoje) out.em = d; }
      else if (!out.em && (m = z.match(/\b(\d{1,2})(?: de)? (jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-zç]*\.?(?: de)? (\d{4})/))) { var e = m[3] + '-' + ('0' + (M3.indexOf(m[2]) + 1)).slice(-2) + '-' + ('0' + m[1]).slice(-2); if (e <= hoje) out.em = e; }
    });
    var melhor = function (l) { return l.filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.p - a.p || b.v - a.v; })[0]; }, u = melhor(us), r = melhor(rs.filter(function (x) { return x.p; }));
    if (u) out.usd = u.v; if (r) out.rs = r.v; if (out.rs && out.usd) { var c = out.rs / out.usd; if (c < 2 || c > 15) { out.duvida = 1; } } if (out.iof && out.rs && out.iof > out.rs * .2) delete out.iof;
    return out;
  }

  var I = function (p) { return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var SE = '<svg class="se7" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 3.500 4.500 4.500L6 12.500"/></svg>';
  // 02/01/2027 (Diego: "não consegui alterar a data"): a folha se refazia a cada toque no calendário do iPhone e levava embora o campo que o
  // calendário estava usando. Aqui tudo em volta do campo é refeito e o campo fica: o calendário continua aberto até a pessoa terminar
  function refaz9(raiz, html, sel) {
    var i = raiz.querySelector(sel), t = document.createElement('template'); t.innerHTML = html; var n = t.content.querySelector(sel), fundo = function (e, r) { var k = 0; for (; e && e !== r; e = e.parentNode) k++; return k; };
    if (!i || !n || fundo(i, raiz) !== fundo(n, t.content)) { raiz.innerHTML = html; return; }
    if (i.value !== n.value) i.value = n.value; ['min', 'max'].forEach(function (k) { if (n.hasAttribute(k)) i.setAttribute(k, n.getAttribute(k)); });
    for (var a = i, b = n; a !== raiz; a = a.parentNode, b = b.parentNode) {
      var pa = a.parentNode, l = [].slice.call(b.parentNode.childNodes), q = l.indexOf(b); [].slice.call(pa.childNodes).forEach(function (x) { if (x !== a) x.remove(); });
      a.before.apply(a, l.slice(0, q)); a.after.apply(a, l.slice(q + 1)); if (pa !== raiz) [].forEach.call(b.parentNode.attributes, function (x) { if (pa.getAttribute(x.name) !== x.value) pa.setAttribute(x.name, x.value); });
    }
  }
  var NC = function (d) { return '<span class="n-i"><svg class="n-ic" viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg></span>'; }, CL = NC('<path d="M19 11.500l-7.500 7.500a4.500 4.500 0 0 1-6.400-6.400l8-8a3 3 0 0 1 4.300 4.300l-7.900 7.900a1.500 1.500 0 0 1-2.200-2.200L14 8"/>');
  var CK = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 8.400 2.600 2.600L12 5.600"/></svg>';

  // recipientes: b = borda da frente (o que está abaixo dela cobre os objetos), x0/x1 = boca, e/f = centro da etiqueta aberto e fechado, a/af = largura por altura
  var RC = {
    bolsa: { ate: 'a bolsa', na: 'na bolsa', fecha: 'Fechar a bolsa', a: 462 / 352, af: 462 / 378, x0: 17, x1: 83, y: 26, b: '0 24%,5% 22%,15% 25%,30% 28%,50% 30.500%,70% 29%,84% 25%,95% 20%,100% 22%,100% 100%,0 100%', e: 51, f: 55 },
    mochila: { ate: 'a mochila', na: 'na mochila', fecha: 'Fechar a mochila', a: 330 / 425, af: 335 / 429, x0: 20, x1: 80, y: 37, b: '0 41%,10% 41%,13% 38.500%,18% 37.500%,32% 39.500%,50% 41%,68% 39.500%,82% 37.500%,90% 38.500%,93% 42%,100% 42%,100% 100%,0 100%', e: 81, f: 80 },
    casa: { ate: 'a casa', na: 'na casa', fecha: 'Pôr o telhado', a: 372 / 338, af: 375 / 386, x0: 18, x1: 82, y: 36, b: '0 37%,100% 37%,100% 100%,0 100%', e: 50, f: 56 },
    caixa: { ate: 'a caixa', na: 'na caixa', fecha: 'Fechar a caixa', a: 424 / 345, af: 428 / 348, x0: 18, x1: 82, y: 29, b: '0 29.500%,100% 29.500%,100% 100%,0 100%', e: 62, f: 65 },
    envelope: { ate: 'o envelope', na: 'no envelope', fecha: 'Fechar o envelope', a: 363 / 430, af: 380 / 320, x0: 20, x1: 80, y: 33, b: '0 28%,3% 28%,14% 34.500%,86% 34.500%,97% 28%,100% 28%,100% 100%,0 100%', e: 68, f: 65 },
    pasta: { ate: 'a pasta', na: 'na pasta', fecha: 'Fechar a pasta', a: 423 / 385, af: 421 / 396, x0: 16, x1: 84, y: 40, b: '0 41%,100% 41%,100% 100%,0 100%', e: 66, f: 69 }
  };
  RC.fatura = { ate: 'a fatura', na: 'na fatura', fecha: 'Carimbar a fatura', a: 330 / 487, af: 330 / 506, x0: 10, x1: 90, y: 45, b: '0 0,0 0,0 0', e: 8.5, f: 11, fila: 1 }; // pagar e receber de fora: cada passo vira uma linha com visto
  var OB = { passaporte: 'passaporte', quanto: 'carteira', iof: 'calculadora', carregar: 'cartao', banco: 'telefone', embarque: 'bilhete', especie: 'notas', invoice: 'documento', margem: 'calculadora', docs: 'pasta', swift: 'agenda', horario: 'despertador', mt103: 'recibo', data: 'calendario', custos: 'calculadora', programou: 'despertador', chegou: 'moedas', valor: 'calendario', dados: 'agenda', custo: 'calculadora', compr: 'recibo', plano: 'grafico', conta: 'banco', natureza: 'carimbo', saida: 'documento', parcelas: 'calendario', formas: 'carteira', escola: 'capelo', pagar: 'recibo', contrato: 'contrato', reais: 'calculadora', origem: 'moedas', imposto: 'imposto', etapas: 'notas' };
  // cada objetivo: recipiente, foto, o que anda na linha, palavras, IOF de partida e gastos [chave, objeto, nome]. gm: 'tira' = sai do valor, 'soma' = entra por cima
  var CV = [['hotel', 'hotel', 'Hotel'], ['carro', 'carro', 'Carro'], ['comida', 'comida', 'Comida'], ['passeio', 'roda', 'Passeios'], ['compras', 'sacolas', 'Presentes'], ['seguro', 'guardachuva', 'Seguro'], ['voo', 'aviao', 'Passagem'], ['outro', 'camera', 'Outro']];
  // 02/01/2027 (Diego): o gasto também se monta por unidade ou por porcentagem, do jeito que se pensa em cada objetivo. O total sempre pode ser escrito direto.
  // por unidade: [um, vários, nome da linha, escolhas prontas, quantos de partida]; 'dv' = a duração do plano, 'dv-1' = as noites dela. Por porcentagem: { pc: sobre o quê }, sem escolha pronta: imposto e comissão mudam de caso a caso
  function mes(l, n) { return ['mês', 'meses', 'Meses', l, n || 'dv']; }
  var PASSEIO = ['passeio', 'passeios', 'Passeios', [50, 100, 200, 300], 1];
  var PU = {
    viagem: { hotel: ['noite', 'noites', 'Noites', [100, 150, 200, 300], 'dv-1'], carro: ['dia', 'dias', 'Dias', [40, 60, 80, 120], 'dv'], comida: ['dia', 'dias', 'Dias', [30, 50, 80, 120], 'dv'], passeio: PASSEIO, outro: ['unidade', 'unidades', 'Quantidade', [20, 50, 100, 200], 1] },
    estudo: { curso: ['parcela', 'parcelas', 'Parcelas', [500, 1000, 2000, 3000], 1], casa: mes([800, 1200, 1500, 2000]), comida: mes([300, 500, 700, 1000]), passeio: PASSEIO },
    mudanca: { casa: mes([1000, 1500, 2000, 3000]), carro: mes([300, 500, 700, 1000]), saude: mes([200, 400, 600, 1000]), comida: mes([400, 600, 800, 1200]) },
    empresa: { sala: mes([500, 1000, 2000, 3000], 12), equipe: mes([2000, 4000, 6000, 10000], 12), contador: mes([200, 300, 500, 800], 12) },
    imovel: { registro: { pc: 'do preço do imóvel' }, imposto: { pc: 'do preço do imóvel' }, corretor: { pc: 'do preço do imóvel' }, cond: mes([200, 400, 600, 1000], 12) },
    paga: { frete: ['contêiner', 'contêineres', 'Contêineres', [2000, 3000, 4000, 6000], 1], seguro: { pc: 'do valor da mercadoria' }, imposto: { pc: 'do valor da mercadoria' } },
    recebe: { imposto: { pc: 'do que vai receber' } }, imovelVenda: { corretor: { pc: 'do valor da venda' } }
  };
  // a duração do plano com o nome dela: [Nome, o nome com artigo]
  var DUR = { viagem: ['Viagem', 'a viagem'], estudo: ['Intercâmbio', 'o intercâmbio'], mudanca: ['Plano', 'o plano'] };
  // quantos cabem na duração do plano (0 = não depende dela), a conta do total e a da porcentagem, com centavos certos
  function cabem(t, k, dv) { var n = (PU[t] && PU[t][k] || [])[4]; return n === 'dv-1' ? Math.max(1, dv - 1) : n === 'dv' ? dv : 0; }
  function pct(v, pc) { return Math.round(v * pc) / 100; }
  // até que dólar a conta fecha em quem recebe em dólar: a porcentagem cresce junto com o dólar, o valor fixo não
  function empata(usd, fixo, pc) { return pc < 100 && fixo > 0 ? fixo / (usd * (1 - pc / 100)) : 0; }
  // o resumo dos gastos para a folha "Meu objetivo" da Agora: a mesma conta da parte Gastos do Plano, com o valor que está escrito na folha
  function resumoG(tipo, est, valor, moeda, preco) {
    var T = TP[tipo]; if (!T || !(valor > 0)) return null; var g = est && (!est.tipo || est.tipo === tipo) && est.g || {}, REC = !!T.rec, US = moeda !== 'BRL', tt = REC && US ? valor * preco : valor, un = function (v) { return (!REC && US ? 'US$ ' : 'R$ ') + Math.round(v).toLocaleString('pt-BR'); };
    var L = T.g.map(function (x) { return g[x[0]]; }).filter(Boolean), S = L.reduce(function (a, x) { return a + (x.p ? 0 : x.pc ? pct(tt, x.pc) : x.v); }, 0), li = tt - S;
    return { nome: REC ? 'Destino' : 'Gastos', soma: S, v: S ? un(S) : L.length ? 'Já pagos' : 'Planejar', s: !S ? '' : T.gm === 'soma' ? 'Com tudo, ' + un(tt + S) : li < -1 ? 'Passa ' + un(-li) + ' do valor' : li < 1 ? 'Tudo com destino' : REC ? 'Sobram ' + un(li) : 'Falta destino para ' + un(li) };
  }
  // os gastos ficam na moeda do plano (em quem recebe, sempre em reais): trocou a moeda, trocam os valores; a porcentagem e o número de dias ficam
  function trocaMoeda(tipo, est, para, preco) {
    var T = TP[tipo]; if (!T || T.rec || !est || !est.g || est.tipo && est.tipo !== tipo || !(preco > 0) || !Object.keys(est.g).length) return null; var c = function (v) { return Math.round(v * (para === 'BRL' ? preco : 1 / preco) * 100) / 100; }, g = {};
    Object.keys(est.g).forEach(function (k) { var x = g[k] = Object.assign({}, est.g[k]); if (x.u) { x.u = c(x.u); x.v = vezes(x.u, x.q || 1); } else x.v = c(x.v); }); return Object.assign({}, est, { g: g });
  }
  function vezes(u, q) { return Math.round(u * 100) * q / 100; }
  var TP = {
    viagem: { rc: 'bolsa', foto: 'obj-aeroporto', anda: 'aviao', ate: 'até a viagem', dia: 'da viagem', rot: 'Para levar', fim: 'Boa viagem', r: .035, por: ['dia', 'dias', 10], g: CV, festa: 'praia', dicas: ['Chegue cedo ao aeroporto, com o passaporte na mão.', 'Na maquininha, prefira pagar na moeda do país.', 'Guarde os comprovantes do câmbio.'] },
    estudo: { rc: 'mochila', foto: 'obj-estudo', anda: 'aviao', ate: 'até o intercâmbio', dia: 'do intercâmbio', rot: 'Para o curso', fim: 'Bons estudos', r: .035, por: ['mês', 'meses', 6], g: [['curso', 'capelo', 'Curso'], ['casa', 'predio', 'Moradia'], ['comida', 'comida', 'Comida'], ['livros', 'livros', 'Material'], ['saude', 'saude', 'Seguro saúde'], ['voo', 'aviao', 'Passagem'], ['passeio', 'roda', 'Passeios'], ['outro', 'camera', 'Outro']], dicas: ['Chegue cedo ao aeroporto, com o passaporte na mão.', 'Guarde o comprovante de cada parcela.'] },
    mudanca: { rc: 'caixa', foto: 'obj-cidade', anda: 'aviao', ate: 'até a mudança', dia: 'da mudança', rot: 'Para levar', fim: 'Boa mudança', r: .035, por: ['mês', 'meses', 6], g: [['casa', 'predio', 'Moradia'], ['frete', 'mudanca', 'Mudança'], ['moveis', 'sofa', 'Móveis'], ['carro', 'carro', 'Carro'], ['saude', 'saude', 'Saúde'], ['comida', 'comida', 'Comida'], ['voo', 'aviao', 'Passagem'], ['outro', 'camera', 'Outro']], festa: 'praia', dicas: ['Leve os documentos na mala de mão.', 'Guarde o contrato e os comprovantes do câmbio.'] },
    familia: { rc: 'envelope', foto: 'obj-notas', anda: 'envelope', ate: 'até o envio', dia: 'do envio', rot: 'Para a família', fim: 'Tudo certo', r: .035, g: [['casa', 'predio', 'Moradia'], ['comida', 'comida', 'Comida'], ['saude', 'saude', 'Saúde'], ['escola', 'livros', 'Escola'], ['mimo', 'presente', 'Presente'], ['outro', 'carteira', 'Outro']] },
    pagaPessoa: { rc: 'pasta', foto: 'obj-globo', anda: 'fatura', ate: 'até o pagamento', dia: 'do pagamento', rot: 'Para pagar', fim: 'Tudo certo', r: .035, g: [['casa', 'predio', 'Aluguel'], ['escola', 'livros', 'Escola'], ['cartao', 'cartao', 'Cartão'], ['saude', 'saude', 'Saúde'], ['imposto', 'imposto', 'Impostos'], ['outro', 'recibo', 'Outro']] },
    imovel: { rc: 'casa', foto: 'obj-imovel', anda: 'chave', ate: 'até a compra', dia: 'da compra', rot: 'Valor do imóvel', fim: 'Boa casa nova', r: .035, gm: 'soma', gu: 'do imóvel', g: [['registro', 'carimbo', 'Registro'], ['imposto', 'imposto', 'Impostos'], ['corretor', 'chave', 'Corretor'], ['reforma', 'mudanca', 'Reforma'], ['moveis', 'sofa', 'Móveis'], ['cond', 'predio', 'Condomínio'], ['seguro', 'guardachuva', 'Seguro'], ['outro', 'recibo', 'Outro']] },
    investe: { rc: 'pasta', foto: 'obj-investe', anda: 'moedas', ate: 'até o envio', dia: 'do envio', rot: 'Para investir', fim: 'Tudo certo', r: .011, g: [['aplicar', 'grafico', 'Aplicar'], ['reserva', 'notas', 'Reserva'], ['conta', 'banco', 'Custos da conta'], ['outro', 'recibo', 'Outro']] },
    empresa: { rc: 'pasta', foto: 'obj-cidade', anda: 'moedas', ate: 'até a remessa', dia: 'da remessa', rot: 'Para a empresa', fim: 'Tudo certo', r: .011, g: [['abertura', 'carimbo', 'Abertura'], ['sala', 'predio', 'Escritório'], ['equipe', 'agenda', 'Equipe'], ['contador', 'calculadora', 'Contador'], ['imposto', 'imposto', 'Impostos'], ['outro', 'recibo', 'Outro']] },
    paga: { rc: 'caixa', foto: 'obj-importa', anda: 'navio', vira: 1, ate: 'até o pagamento', dia: 'do pagamento', rot: 'Para o fornecedor', fim: 'Pagamento pronto', r: 0, gm: 'soma', gu: 'da mercadoria', g: [['frete', 'navio', 'Frete'], ['seguro', 'guardachuva', 'Seguro'], ['imposto', 'imposto', 'Impostos'], ['armazem', 'galpao', 'Armazém'], ['entrega', 'mudanca', 'Entrega'], ['outro', 'conteiner', 'Outro']] },
    recebe: { rc: 'caixa', foto: 'obj-exporta', anda: 'navio', vira: 1, ate: 'até o recebimento', dia: 'do recebimento', rot: 'Vai receber', fim: 'Tudo certo', rec: 1, r: .0038, g: [['forn', 'conteiner', 'Fornecedores'], ['folha', 'agenda', 'Folha'], ['imposto', 'imposto', 'Impostos'], ['frete', 'mudanca', 'Frete'], ['armazem', 'galpao', 'Estrutura'], ['outro', 'recibo', 'Outro']] },
    recebePessoa: { rc: 'pasta', foto: 'obj-notas', anda: 'fatura', ate: 'até o recebimento', dia: 'do recebimento', rot: 'Vai receber', fim: 'Tudo certo', rec: 1, r: .0038, g: [['contas', 'recibo', 'Contas'], ['casa', 'predio', 'Moradia'], ['reserva', 'moedas', 'Reserva'], ['escola', 'livros', 'Escola'], ['imposto', 'imposto', 'Impostos'], ['outro', 'carteira', 'Outro']] },
    imovelVenda: { rc: 'casa', foto: 'obj-imovel', anda: 'chave', ate: 'até o recebimento', dia: 'do recebimento', rot: 'Valor da venda', fim: 'Venda concluída', rec: 1, r: .0038, g: [['imposto', 'imposto', 'Impostos'], ['corretor', 'chave', 'Corretor'], ['divida', 'banco', 'Quitar dívida'], ['reserva', 'moedas', 'Reserva'], ['casa', 'predio', 'Outro imóvel'], ['outro', 'recibo', 'Outro']] }
  };
  var CR = ['#6FA8DC', '#A9C9EA', '#2F6BA8', '#7C93B8', '#C9D4E4', '#4C7FB5', '#8E9BB0', '#566C92'], ORD = ['1ª', '2ª', '3ª', '4ª', '5ª', '6ª'];

  var CSS = `.vg7{-webkit-user-select:none;user-select:none}
.vg7 button{font-family:inherit;-webkit-tap-highlight-color:transparent}
.vg7 img{-webkit-user-drag:none;pointer-events:none}
/* o padrão único (29/12): linha de lista, letras e folha vêm de lib/padrao.css; aqui fica só o que é do Plano */
.h7{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:20px 0 0;font-size:18px;line-height:24px;font-weight:550;letter-spacing:-.2px}.h7 span{font-size:14px;font-weight:400;letter-spacing:0;color:#B2BFD6;white-space:nowrap}
.s7{margin:2px 0 0;font-size:14px;line-height:20px;color:#B2BFD6}.se7{color:#B2BFD6;flex:none}
.bt7{display:flex;align-items:center;justify-content:center;width:100%;height:50px;margin-top:20px;padding:0 18px;border-radius:25px;background:#2F6BA8;color:#FFF8EB;font-size:16px;font-weight:550}.bt7:active{opacity:.8}.bt7.ap{background:rgba(214,230,255,.12);color:#B2BFD6}
.lk7{display:block;margin:6px auto 0;min-height:44px;padding:0 14px;font-size:16px;font-weight:500;color:#A9C9EA}.lk7[hidden]{display:none}.pe9{display:flex;justify-content:center;gap:8px}.pe9:empty{display:none}
/* o cartão do valor, com a foto por baixo */
.bi7{position:relative;border-radius:22px;overflow:hidden;background:var(--vidro);box-shadow:var(--solto)}.fp7{position:absolute;left:0;right:0;top:0;height:190px;background:50% 30%/cover;-webkit-mask-image:linear-gradient(#000 30%,transparent 96%);mask-image:linear-gradient(#000 30%,transparent 96%)}.fp7:after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(20,32,58,.15),rgba(20,32,54,.9) 88%)}
.bc7{position:relative}.nv8{padding:88px 16px 0}.nv8 small{display:block;font-size:14px;line-height:19px;color:#C9D6E6}.nv8 b{display:block;font-size:44px;line-height:52px;font-weight:550;letter-spacing:-1.5px;white-space:nowrap}.nv8 span{display:block;font-size:16px;line-height:22px}
.pg8{padding:20px 16px 0}.pt7{display:grid;grid-template-columns:auto auto auto;justify-content:space-between;gap:8px;width:100%;min-height:44px;margin-top:15px;text-align:left;color:#B2BFD6}.pt7 small{white-space:nowrap;display:block;font-size:12.500px;line-height:17px;color:#B2BFD6}.pt7 b{white-space:nowrap;display:block;font-size:17px;line-height:22px;color:#FFF8EB;font-weight:550;letter-spacing:-.02em}.pt7.v7{display:none}
.qd8{display:flex;align-items:center;gap:10px;width:100%;min-height:64px;margin-top:6px;padding:10px 16px 14px;color:#FFF8EB;text-align:left}.qd8 span{flex:1;min-width:0}.qd8 b{display:block;font-size:16px;line-height:22px;font-weight:500}.qd8 small{display:block;font-size:14px;line-height:19px;color:#B2BFD6}.qd8 em{font-style:normal;font-size:16px;font-weight:500;color:#A9C9EA}
.res7 .d7>.n-li{margin-top:8px}
/* checklist, compras e gastos: um quadro só, em três */
.ab7{display:grid;grid-template-columns:repeat(3,1fr);margin-top:16px;padding:12px 2px;border-radius:22px;background:var(--vidro);box-shadow:var(--solto)}.ab7 button{position:relative;min-width:0;padding:0;color:#FFF8EB;text-align:center}.ab7 button+button{border-left:1px solid rgba(200,220,250,.12)}.ab7 img{display:block;height:50px;max-width:76px;margin:0 auto 6px;object-fit:contain;filter:drop-shadow(0 6px 6px rgba(0,0,0,.4))}.ab7 b{display:block;font-size:16px;line-height:22px;font-weight:500}.ab7 small{display:block;font-size:14px;line-height:19px;color:#B2BFD6;white-space:nowrap}.ab7 [aria-selected=true]:after{content:"";position:absolute;left:50%;bottom:-6px;width:40px;height:2px;margin-left:-20px;border-radius:1px;background:#A9C9EA}
.ck9{display:grid;place-items:center;border-radius:50%;background:#2F6BA8;color:#fff}.ab7 .ck9{position:absolute;right:10px;top:0;width:20px;height:20px}.ab7 .ck9 svg{width:12px;height:12px}
/* as etapas da checklist são a chave de escolha do app; a que terminou leva o visto */
.tl7 .ok svg{display:inline-block;vertical-align:-2px;margin-right:3px}.ck7>.s7{text-align:center;margin-top:10px}.cf7{padding:20px 0 0;text-align:center}.cf7 .ck9{width:44px;height:44px;margin:0 auto 10px}.cf7 .ck9 svg{width:26px;height:26px}.cf7 b{display:block;font-size:18px;line-height:24px;font-weight:550}.cf7 p{margin:4px 0 0;font-size:16px;line-height:23px}.cf7 .px9{display:flex;justify-content:center;gap:14px;margin-top:12px}.cf7 .px9 img{width:36px;height:36px;object-fit:contain}
/* compras: o que já tem e a média, dois números lado a lado, sem quadro */
.rs7{position:relative;display:grid;grid-template-columns:1fr 1fr;width:100%;padding:0 24px 0 0;color:#FFF8EB;text-align:left}.rs7 small,.rs7 i{font-style:normal;font-size:14px;line-height:19px;font-weight:400;color:#B2BFD6;white-space:nowrap}.rs7 b{grid-row:2;font-size:24px;line-height:30px;font-weight:550;letter-spacing:-.6px;white-space:nowrap}.rs7 i{grid-row:3}.rs7 .se7{position:absolute;right:0;top:calc(50% - 8px)}
.dv8{display:flex;justify-content:space-between;align-items:baseline;margin:18px 0 0;font-size:14px;line-height:19px;color:#B2BFD6}.dv8>span:first-child{font-size:16px;line-height:22px;font-weight:500;color:#FFF8EB}.dv8 b{font-weight:500}
/* gastos: o número embaixo dos objetos e, em quem viaja, quanto dá por dia */
.sb7{margin-top:20px}.sb7 small{display:block;font-size:14px;line-height:19px;color:#B2BFD6}.sb7 b{display:block;font-size:24px;line-height:30px;font-weight:550;letter-spacing:-.4px}.sb7 p{margin:0;font-size:14px;line-height:20px;color:#B2BFD6}
.dd7{margin-top:12px!important;border-top:1px solid rgba(200,220,250,.12)!important}.st7{display:flex;align-items:center;flex:none;height:44px;border-radius:22px;background:rgba(5,10,20,.32)}.st7 button{width:44px;height:44px;display:grid;place-items:center;font-size:22px;line-height:1;color:#FFF8EB}.st7 button:disabled{color:#5B6880}.st7 span{min-width:58px;text-align:center;font-size:16px;font-weight:500}
/* os campos das folhas são linhas: o nome à esquerda, o valor à direita */
/* o gasto por dia, por noite ou por unidade: a conta fica colada no valor, à vista com o teclado aberto */
.sg7{margin:4px 0 14px}.gg9 .s7 b{display:block;font-size:18px;line-height:24px;font-weight:600;letter-spacing:-.2px;color:#FFF8EB}.gg9.pc7 label{justify-content:flex-start}.gg9.pc7 label>span{order:2}.gg9.pc7 #gv7{flex:none;max-width:75%}.vg7 .gg9.po7 #gc7,.gg9.po7 #gc7{display:block;min-height:47px}#gh7{margin-bottom:14px}#gh7[hidden]{display:none}.qt7[hidden]{display:none}.qt7{flex-wrap:wrap}.qt7 .n-t{flex:1;min-width:0}.qt7 .n-t small{display:block}.qt7.ps7 .n-t small{color:#FFF8EB;font-weight:500}.qt7 .st7 span{min-width:34px}.qt7 .lk7{width:100%;margin:-4px 0 0;padding:0;min-height:44px;text-align:left}.qt7+.ca7>.cm7:first-child{border-top:1px solid rgba(200,220,250,.12)}
.cm7,.pr7,.ax8,.lt7,.tk8 button,.cb7,.md7 li,.to7{position:relative;display:flex;align-items:center;gap:14px;width:100%;min-height:64px;padding:10px 0;box-sizing:border-box;border-top:1px solid rgba(200,220,250,.12);color:#FFF8EB;text-align:left;font-size:16px;line-height:22px;font-weight:500}
.ca7>.cm7:first-child,.cu8>:first-child,.tk8>button:first-child,.lt7:first-child,.n-num+.ca7>.cm7:first-child{border-top:0}
.cm7>small{flex:1;min-width:0;font-size:16px;line-height:22px;color:#FFF8EB}.cm7>span:not(.ck9){display:flex;align-items:baseline;justify-content:flex-end;gap:6px;min-width:0}.cm7>b{font-weight:500;white-space:nowrap}.cm7 .se7{margin-left:-4px}
.cm7 input:not([type=date]){width:118px;min-width:0;height:44px;margin:-11px 0;padding:0;border:0;background:none;color:#FFF8EB;font:500 16px/22px ManropeV,Manrope,system-ui,sans-serif;text-align:right;outline:none;-webkit-user-select:text;user-select:text}.cm7 input[inputmode=decimal]{width:auto;min-width:22px;max-width:130px;field-sizing:content}.cm7 input[autocapitalize],.cm7 input[type=tel]{width:200px}.cm7 input::placeholder,.n-num input::placeholder{color:#B2BFD6;opacity:1}.cm7 input[type=date]{position:absolute;inset:0;width:100%;height:100%;opacity:0;font-size:16px;cursor:pointer}.cm7:focus-within{border-color:#A9C9EA}.n-num input{-webkit-user-select:text;user-select:text}
.cm7 .ck9,.n-num .ck9{width:20px;height:20px;flex:none}.ck9 svg{width:12px;height:12px}.n-num>label{align-items:center}
.pa7>input,.pa7>b{flex:1;min-width:0}.cm7.pa7>input:not([type=date]){text-align:left}.pa7 label{display:flex;align-items:baseline;gap:6px}.me8 label{color:#FFF8EB}
.pr7,.pr7>.n-i{cursor:pointer}.pr7{overflow:hidden}.pr7 span:not(.n-i),.lt7 span:not(.n-i),.ax8 span:not(.n-i),.cb7 span,.tk8 span:not(.ck9){flex:1;min-width:0}.fx7 :is(.pr7,.tk8,.cb7,.to7) small{display:block;font-size:14px;line-height:19px;font-weight:400;color:#B2BFD6}.pr7 input{position:absolute;inset:0;opacity:0;font-size:80px;cursor:pointer}.pr7.lendo span{animation:le7 1s infinite alternate}@keyframes le7{to{opacity:.45}}
.ax8 img{width:32px;height:40px;object-fit:cover;border-radius:6px;flex:none}.ax8 img.d{object-fit:contain}.ax8 span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}:is(.ax8,.lt7) button{flex:none;min-height:44px;padding:0 0 0 6px;color:#A9C9EA;font-size:16px;font-weight:500}.lt7 img{width:44px;height:44px;object-fit:contain}.lt7 .px{color:#B2BFD6;flex:none!important;font-size:14px;font-weight:400}
.tk8 i{flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;box-shadow:inset 0 0 0 1.6px #B2BFD6;color:transparent}.tk8 .ck9{background:none;color:inherit;width:16px;height:16px}.tk8 [aria-checked=true] i{background:#2F6BA8;box-shadow:none;color:#fff}
.md7{margin:0;padding:0;list-style:none}.md7 li{justify-content:space-between}.md7 b{font-weight:500;text-align:right}
.to7 span{flex:1}.to7 b{font-weight:500;text-align:right}
.op8{margin-top:14px}.op8>small,.io7>span{display:block;margin-bottom:8px;font-size:14px;line-height:19px;color:#B2BFD6}.io7{padding:10px 0 12px}.io7 p{margin:8px 0 0;font-size:14px;line-height:20px;color:#B2BFD6}.io7 p:empty,.dc7 .n-seg{display:none}.io7 .nd7{min-height:44px;margin:-6px 0 -10px;color:#A9C9EA;font-size:14px;font-weight:500}.io7 .nd7[hidden],.io7:not(.dc7) [data-mi]{display:none}
.tt8{margin:0 0 6px;font-size:16px;line-height:23px}.tt8 b{font-weight:550}.er8{display:block;margin:8px 0 0;font-size:14px;line-height:20px;color:#FFF8EB}.er8:empty{display:none}.rs8{margin:14px 0 0;font-size:14px;line-height:20px;color:#B2BFD6;min-height:44px}.rs8 b{display:block;font-size:18px;line-height:24px;font-weight:550;color:#FFF8EB}.rs8[hidden]{display:none}
.av7{display:block;margin:10px 0;font-size:16px;line-height:23px}.av7 button{display:block;min-height:44px;color:#A9C9EA;font-size:16px;font-weight:500}
.vi8{display:block;width:100%;max-height:300px;object-fit:contain;margin-top:8px;border-radius:14px;background:#0B1322}
/* a conta da compra: o preço de cada dólar primeiro */
.ta7{padding-top:12px;border-top:1px solid rgba(200,220,250,.12)}.ta7:empty{display:none}.ta7 div{display:flex;justify-content:space-between;gap:12px;margin-top:4px;font-size:14px;line-height:20px;color:#B2BFD6}.ta7 div b{color:#FFF8EB;font-weight:500;white-space:nowrap}.ta7>small{font-size:16px;line-height:30px;font-weight:500;color:#FFF8EB}.ta7>b{float:right;font-size:24px;line-height:30px;font-weight:550;letter-spacing:-.4px}.ta7 p{margin:6px 0 0;font-size:14px;line-height:20px}.ta7.so7{border:0}.ta7.so7>small{font-weight:400;font-size:14px;line-height:20px;color:#B2BFD6}
.jl7 .n-sec{display:none}.jl7 :is(.cm7,.pr7):not(.gr7){min-height:52px;padding:4px 0}.jl7 .bt7{margin-top:14px}
.gg9 .n-num{flex:1;min-width:0}.gg9 img{width:72px;height:64px;object-fit:contain;flex:none}.n-num .s7{margin:0;min-height:20px}
.ja8{margin-bottom:-6px}.cu9>span b{font-weight:550}.cu9 input#vb8{width:100%;height:30px;padding:0;border:0;background:none;color:#FFF8EB;font:550 24px/30px ManropeV,Manrope,system-ui,sans-serif;letter-spacing:-.4px;outline:none}.cu9 .n-t span{display:flex;gap:7px;align-items:baseline;font-size:24px;line-height:30px;font-weight:550;letter-spacing:-.4px}.cu9 i{font-style:normal}
.ck7{position:relative}
.ob7{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;margin:8px -6px 0}
.ob7 button{position:relative;flex:0 0 calc(33.33% - 3px);min-width:0;padding:6px 2px 6px;border-radius:18px;color:var(--c);-webkit-touch-callout:none}
.ob7 img{display:block;width:60px;height:60px;margin:0 auto 6px;object-fit:contain;filter:drop-shadow(0 7px 7px rgba(0,0,0,.45));transition:transform .28s cubic-bezier(.3,1.600,.5,1)}
.ob7 span{display:block;text-align:center;font-size:14px;line-height:18px;font-weight:500}
.ob7 .vai{visibility:hidden}
.re7{position:relative;display:block;width:var(--w);margin:16px auto 0;aspect-ratio:var(--a);color:#24324A;filter:drop-shadow(0 18px 18px rgba(0,0,0,.5))}
.re7>img{position:absolute;inset:0;width:100%;height:100%}
.re7 .fr7{clip-path:polygon(var(--b))}
.re7 .in7{position:absolute;inset:0}
.re7 .in7 img{position:absolute;width:25%;height:auto;max-height:44%;object-fit:contain;transform:translate(-50%,-62%) rotate(var(--r))}
.re7 .eq7{position:absolute;left:50%;top:var(--e);transform:translate(-50%,-50%);min-width:58px;padding:3px 6px;border-radius:3px;background:#F1F3F5;box-shadow:0 1px 3px rgba(0,0,0,.4),inset 0 0 0 3px #F1F3F5,inset 0 0 0 4px rgba(90,105,130,.3);font-size:12px;line-height:15px;font-weight:650;white-space:nowrap;text-align:center}
.re7 .eq7.ft9{background:none;box-shadow:none;color:#fff}
.re7 .fi7{display:flex;align-items:center;gap:7%;position:absolute;left:9%;right:9%;height:10%}
.re7 .fi7:nth-child(1){top:21%}
.re7 .fi7:nth-child(2){top:32.500%}
.re7 .fi7:nth-child(3){top:44%}
.re7 .fi7:nth-child(4){top:55.500%}
.re7 .fi7:nth-child(5){top:67%}
.re7 .fi7 img{position:static;width:18px;height:18px;max-height:none;transform:none}
.re7 .fi7 s{width:18px}
.re7 .fi7 u{flex:1;height:5px;border-radius:2px;background:#C4C9D1}
.re7 .fi7 img+u{background:#9BA9C3}
.re7 .fi7 .ck9,.re7 .fi7 s:last-child{width:15px;height:15px;flex:none}
.re7 .eq7.lz7{background:none;box-shadow:none}
.pul7{animation:pul7 .42s cubic-bezier(.3,1.400,.5,1)}
@keyframes pul7{0%{transform:none}35%{transform:scale(1.050,.94) translateY(6px)}100%{transform:none}}.gh7{position:absolute;z-index:5;width:56px;height:56px;object-fit:contain;pointer-events:none;filter:drop-shadow(0 16px 14px rgba(0,0,0,.5))}
.alvo7{outline:2px dashed rgba(111,168,220,.8);outline-offset:8px;border-radius:26px}
.ob7 .ck9{position:absolute;left:calc(50% + 16px);top:4px;width:20px;height:20px}
.ob7 .ck9 svg{width:13px;height:13px}
.fe7{position:relative;text-align:center;overflow:hidden;margin:14px -20px 0;padding:0 20px}
.ce7{position:relative;width:180px;margin:96px auto 0}
.ce7 .re7{margin-top:0;z-index:2}
.fo7f{position:absolute;z-index:1;left:50%;bottom:20%;width:236px;margin-left:-118px;transform-origin:50% 100%}
.fl7f{position:absolute;z-index:3;left:-10px;top:2%;width:64px;transform:rotate(-12deg);filter:drop-shadow(0 5px 6px rgba(0,0,0,.4))}
.so7f{position:absolute;z-index:1;right:-34px;top:-86px;width:52px}
.pt7f{position:absolute;z-index:3;right:-38px;bottom:-6px;width:62px;filter:drop-shadow(0 8px 8px rgba(0,0,0,.45))}
.pt7f svg{display:block;width:100%;height:auto;overflow:visible}
.fe7 h2{margin:26px 0 0;font-size:24px;line-height:30px;font-weight:550;letter-spacing:-.4px}
.fe7>p{margin:6px 0 0;font-size:16px;line-height:23px}
.di7{margin:24px 0 0;padding:0;text-align:left;list-style:none}
.di7 b{display:block;font-size:18px;line-height:24px;font-weight:550}
.di7 li{position:relative;margin-top:8px;padding-left:16px;font-size:16px;line-height:23px}
.di7 li:before{content:"";position:absolute;left:2px;top:8px;width:6px;height:6px;border-radius:50%;background:#A9C9EA}
.rg7{position:relative;margin:10px 0 0;padding:0 2px}
.rg7 input{-webkit-appearance:none;appearance:none;display:block;width:100%;height:44px;margin:0;background:none;touch-action:pan-y;cursor:grab}
.rg7 input::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:linear-gradient(90deg,#A9C9EA var(--g),rgba(214,230,255,.16) var(--g))}
.rg7 input::-webkit-slider-thumb{-webkit-appearance:none;width:40px;height:40px;margin-top:-17px;border-radius:50%;background:#FFF8EB url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%230B1322' stroke-width='1.800' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m9.500 8.500-3.500 3.500 3.500 3.500M14.500 8.500l3.500 3.500-3.500 3.500'/%3E%3C/svg%3E") center/22px no-repeat;box-shadow:0 4px 12px rgba(0,0,0,.5)}
.rg7 input::-moz-range-track{height:6px;border-radius:3px;background:linear-gradient(90deg,#A9C9EA var(--g),rgba(214,230,255,.16) var(--g))}
.rg7 input::-moz-range-thumb{width:40px;height:40px;border:0;border-radius:50%;background:#FFF8EB}
.nu7{display:flex;justify-content:space-between;padding:0 6px;font-size:14px;line-height:18px;color:var(--c)}
.nu7 span{width:30px;text-align:center}
.nu7 .on{color:var(--t);font-weight:500}
.fo7{display:flex;justify-content:center;align-items:flex-end;gap:8px;min-height:168px;margin-top:4px}
.fo7 button{position:relative;flex:1 1 0;min-width:0;max-width:104px;padding:0;color:var(--t);text-align:center;display:flex;flex-direction:column;align-items:center}
.fl7{position:relative;width:100%;max-width:74px;border-radius:12px;background:#1A2840;box-shadow:0 3px 0 -1px #111C30,0 8px 16px -6px rgba(0,0,0,.7);overflow:hidden;transform-origin:50% 0}
.fl7 u{display:block;text-decoration:none;font-size:12px;line-height:19px;font-weight:500;background:#33486E;color:#DCE7F6}
.fl7 b{display:block;font-size:24px;line-height:30px;font-weight:550;letter-spacing:-.4px;padding-top:3px}
.fl7 small{display:block;font-size:12px;line-height:14px;padding-bottom:7px;color:var(--c)}
.px7 .fl7{background:#FFF8EB;color:#0B1322}
.px7 .fl7 u{background:#2F6BA8;color:#fff}
.px7 .fl7 small{color:#46546A}
.ok7 .fl7{background:transparent;box-shadow:inset 0 0 0 1.500px #A9C9EA;color:#A9C9EA}
.ok7 .fl7 u{background:none;color:#A9C9EA}
.ok7 .fl7 b{height:30px;display:grid;place-items:center}
.ok7 .fl7 b svg{width:26px;height:26px}
.ok7 .fl7 small{color:#A9C9EA}
.mo7{position:relative;width:100%;max-width:92px;height:var(--h);margin-top:12px}
.mo7 i{position:absolute;left:0;right:0;bottom:calc(var(--k)*6px);aspect-ratio:2.380;background:url(imagens/agora/nota100.jpg) center/cover;border-radius:2px;transform:perspective(220px) rotateX(48deg) rotate(var(--r));transform-origin:50% 100%;box-shadow:0 2px 0 rgba(90,105,100,.9),0 4px 4px rgba(0,0,0,.45);filter:brightness(.62) saturate(.7);transition:filter .5s}
.ok7 .mo7 i{filter:none}
.px7 .mo7 i{filter:brightness(.82)}
.fo7 .q7{margin-top:7px;font-size:14px;line-height:19px;font-weight:500;color:var(--c);white-space:nowrap}
.q7 small{display:block;font-size:12px;line-height:14px;font-weight:400}
.px7 .q7,.ok7 .q7{color:var(--t)}
.me7{margin:10px 0 0;font-size:14px;line-height:20px;color:var(--c);text-align:center}
.me7 b{color:var(--t);font-weight:500}
.foc7 .re7{margin-top:12px}
.foc7 .fo7{min-height:0}
.foc7 .rg7{margin-top:4px}
.foc7 .ce7{margin-top:84px}
.foc7 .ob7 .lg{letter-spacing:-.05em;font-size:12px}
.bg7{display:flex;gap:2px;height:8px;margin-top:14px;border-radius:4px;overflow:hidden;background:rgba(214,230,255,.16)}
.bg7 i{flex:0 0 auto;width:calc(var(--v)*100%);background:var(--k);transition:width .5s cubic-bezier(.3,1,.4,1)}
.gg7{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:10px -6px 0}
.gg7.tr{grid-template-columns:repeat(3,1fr)}
.gg7 button{position:relative;min-width:0;padding:7px 1px;border-radius:18px;color:var(--c);text-align:center}
.gg7 button:active{background:rgba(200,220,250,.06)}
.gg7 img{display:block;width:44px;height:44px;margin:0 auto 5px;object-fit:contain;opacity:.75;filter:drop-shadow(0 6px 6px rgba(0,0,0,.4))}
.gg7 .on img{opacity:1}
.gg7 span{display:block;text-align:center;font-size:14px;line-height:18px;font-weight:500}
.gg7 .on span{color:var(--t)}
.gg7 small{display:flex;align-items:center;justify-content:center;gap:5px;margin-top:2px;font-size:14px;line-height:19px;color:#A9C9EA;white-space:nowrap}
.gg7 small i{width:8px;height:8px;border-radius:3px;background:var(--k);flex:none}
.fx7{padding-bottom:6px}
.tr8{position:relative;height:6px;border-radius:3px;background:rgba(214,230,255,.16)}
.tr8 i{position:absolute;left:0;top:0;bottom:0;width:calc(var(--v)*100%);border-radius:3px;background:#A9C9EA;transition:width .7s cubic-bezier(.3,1,.4,1)}
.tr8 b{position:absolute;top:-13px;left:clamp(0px,calc(var(--v)*100% - 17px),calc(100% - 34px));width:34px;height:32px;transition:left .7s cubic-bezier(.3,1,.4,1)}
.tr8 b img{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 4px 5px rgba(0,0,0,.5))}
.tr8 b.v img{transform:scaleX(-1)}
.res7 .sh8,.res7 .ve8{display:none}
.foc7 .ve8{display:block;position:fixed;inset:0;z-index:3;background:linear-gradient(transparent calc(var(--st) - 40px),rgba(4,8,16,.55) var(--st))}
.foc7 .sh8{display:flex;flex-direction:column;position:fixed;z-index:4;left:0;right:0;top:var(--st);bottom:0;border-radius:28px 28px 0 0;background:linear-gradient(#263A61,#1A2948 45%,#14203A);box-shadow:inset 0 1px 0 rgba(214,230,255,.28)}
.cs8{flex:none;display:flex;align-items:center;justify-content:space-between;padding:20px 20px 12px;touch-action:none}.cs8 h2{margin:0;font-size:24px;line-height:30px;font-weight:550;letter-spacing:-.4px}.cs8 button{position:relative;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;margin:-4px;border:4px solid transparent;border-radius:50%;background:rgba(214,230,255,.12);background-clip:padding-box;color:#FFF8EB}.vgp9:not(.res7):not(.foc7) .cs8{display:none}
.foc7 :is(.et7,.ga7)>.h7{display:none}
.ro8{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;padding:0 20px calc(10px + env(safe-area-inset-bottom))}
.vgp9:not(.res7) .ve8{display:none}
.foc7 .ob7{margin-top:16px}
.ob7 .q4{flex-basis:calc(25% - 3px)}.ob7 .q4 img{width:56px;height:56px}
.ob7 em{display:block;text-align:center;margin-top:2px;font-style:normal;font-size:14px;line-height:19px;font-weight:500;color:#A9C9EA}
.foc7 .ck7 .re7{margin-top:26px}
.ob7 [data-o] span{color:var(--t)}
.re7 .eq7.pt8{font-size:9px;letter-spacing:-.03em;min-width:0}
.vgp9:not(.res7) #vz7{display:none}
.foc7 .et7 .rg7{margin-top:0}
@media(max-width:350px){.nv8 b{font-size:36px;line-height:44px}.nv8 span,.qd8 b{font-size:15px}.qd8 .sm7{display:none}.fo7{gap:5px}.fl7 b{font-size:20px}.fo7 .q7,.gg7 span,.gg7 small,.ob7 span,.ob7 em,.ab7 small,.tl7 button{font-size:12px;letter-spacing:-.2px}.ab7 b{font-size:14px}.rs7 b{font-size:20px}.ce7{width:170px}.cm7 input[autocapitalize],.cm7 input[type=tel]{width:150px}}
/* aperto em três graus, só quando a parte aberta não cabe inteira */
.ap1 .ob7 img{width:52px;height:52px}.ap1 .ob7,.ap1 .ck7 .re7{margin-top:10px}.ap1 .re7{width:calc(var(--w)*.86)}.ap1 .bt7{margin-top:12px}.ap1 .dv8,.ap1 .sb7{margin-top:12px}.ap1 .gg7 img{width:38px;height:36px}.ap1 .gg7 button{padding:5px 1px}.ap1 .mo7{margin-top:4px}.ap1 .cs8{padding-top:14px;padding-bottom:8px}.ap1 .cf7{padding-top:12px}.ap1 .ce7{width:140px;margin-top:70px}.ap1 .fe7 .re7{width:100%;margin-top:0}.ap1 .fo7f{width:190px;margin-left:-95px}.ap1 .so7f{top:-66px}.ap1 .fe7 h2{margin-top:16px}.ap1 .di7{margin-top:14px}.ap1 .di7 li{margin-top:5px}
.ap2 .ob7 img,.ap2 .ob7 .q4 img{width:42px;height:42px}.ap2 .re7{width:calc(var(--w)*.7)}.ap2 .lk7{margin-top:0}.ap2 .gg7 img{width:32px;height:30px;margin-bottom:3px}.ap2 .mo7{height:calc(var(--h) - 14px)}.ap2 .fl7 b{font-size:20px;line-height:24px}.ap2 .fl7 small{padding-bottom:4px}.ap2 .dd7{margin-top:4px!important;padding:4px 0;min-height:52px}.ap2 .ce7{width:116px;margin-top:58px}.ap2 .fo7f{width:160px;margin-left:-80px}.ap2 .so7f{top:-54px;width:44px}.ap2 .pt7f{width:52px}.ap2 .di7 li{font-size:14px;line-height:19px}.ap2 .bt7{height:44px}
.ap2 .cf7 .ck9{width:32px;height:32px;margin-bottom:6px}.ap3 .cf7 .px9{display:none}.ap3 .cf7{padding-top:8px}.ap3 .fe7 h2{margin-top:6px}.ap3 .di7{margin-top:6px}.ap3 .di7 li{margin-top:2px}.ap3 .fe7>p{margin-top:2px}.ap3 .fe7 .bt7{margin-top:8px}.ap3 .fe7 .re7{margin-bottom:-4px}
.ap3 :is(.me7,.ck7>.s7,.ga7>.s7),.ap3 .nu7{display:none}.ap3 .re7{width:calc(var(--w)*.56)}.ap3 .ob7{flex-wrap:nowrap;gap:0}.ap3 .ob7 button{flex:1 1 0;padding:2px 0}.ap3 .ob7 span,.ap3 .gg7 :is(span,small){font-size:12px;line-height:15px}.ap3 .ce7{width:72px;margin-top:36px}.ap3 .fe7>.lk7{margin-top:-4px}.ap3 .re7 .eq7.ft9{font-size:8px}
@media(max-height:800px){.nv8{padding-top:56px}.fp7{height:160px}}
@media(max-height:760px){.mx .mi:has(.lk7:not([hidden])){padding-bottom:max(12px,env(safe-area-inset-bottom))}.mx .mi .bt7+.lk7{margin-top:0}.jl7 :is(.cm7,.pr7):not(.gr7){min-height:46px;padding:2px 0}.jl7 .io7{padding:6px 0 8px}.jl7 .io7 p{margin-top:4px}.jl7 .ta7{padding-top:8px}.jl7 .ta7 p{margin-top:3px}.jl7 .bt7{margin-top:10px}.mx .mi.jl7 .tt{padding-top:16px;margin-bottom:6px}}
@media(max-height:760px){.nv8{padding-top:44px}}
@media(max-height:700px){.nv8{padding-top:14px}.fp7{height:150px}.ab7 img{height:36px}.res7 .ab7{margin-top:10px;padding:8px 2px}}
@media(prefers-reduced-motion:reduce){.vg7 *{animation:none!important;transition:none!important}
}`;
  var FOCO = null; /* a parte aberta (checklist, compras ou gastos) continua aberta quando o preço chega */ var OLHA = null; // o dia que a pessoa está olhando sobrevive ao preço que chega e redesenha a tela; quem sai e volta vê hoje
  function estilo(el) { var r = el.getRootNode(), h = r.head || r; if (!h.querySelector('#css7')) { var s = document.createElement('style'); s.id = 'css7'; s.textContent = CSS; h.appendChild(s); } }

  function monta(el, o) {
    estilo(el);
    var K9 = o.claro, U9 = K9 ? 'US$' : 'USD'; /* 31/12: o layout novo (o.claro) troca a roupa e a ordem; as contas e as folhas são as mesmas */
    var T = TP[o.tipo] || TP.viagem; if (o.exporta) T = Object.assign({}, T, { r: 0 }); // 31/12 (Diego): "exportação não tem IOF"; as outras entradas seguem com 0,38%
    var R = RC[T.rc], REC = !!T.rec, US = o.moeda !== 'BRL', $ = function (q) { return el.querySelector(q); }, OI = o.OBJ || 'imagens/objetos/';
    var E = Object.assign({ n: 4, dv: 0, ok: [], ds: [], venc: '', g: {}, ab: 'ck' }, o.est || {}), ano = o.ano || [];
    E.ok = E.ok.map(function (x) { return x.usd ? x : { usd: US ? x.v : x.v / x.t, rs: US ? x.v * x.t : x.v, r: 0, em: x.em }; }); E.ds = E.ds.map(function (x) { return x.d ? x : { d: x }; }); if (E.tipo && E.tipo !== o.tipo) { E.g = {}; E.fim = 0; E.dv = 0; E.ab = 'ck'; } /* mudou de objetivo: gastos e festa são de outro plano */ if (!E.dv) E.dv = T.por ? T.por[2] : 1;
    var img = function (n, c) { return '<img src="' + OI + n + '.webp" alt=""' + (c ? ' class="' + c + '"' : '') + ' draggable="false">'; }, limpo = function (t) { return String(t).replace(/[&<>"]/g, ''); };
    var un = function (v) { return (US ? U9 + ' ' : 'R$ ') + mil(v); }, rs = function (v) { return 'R$ ' + mil(v); }, us = function (v) { return U9 + ' ' + mil(v); };
    var curto = function (v) { return E.n > 4 || mil(v).length > 6 ? '<small>' + (US ? U9 : 'R$') + '</small>' + mil(v) : un(v); };
    var nomeC = REC ? 'recebimento' : 'compra', art = REC ? 'º' : 'ª', ordem = function (i) { return (i + 1) + art; };
    function ent(x) { return US ? x.usd : x.rs; }
    // a conta das compras é uma só, a mesma da Agora (lib/compras.js)
    function soma9() { return raizJ.SpotCompras.resumo({ valor: o.valor, moeda: o.moeda, compras: E.ok }); }
    function feito() { return soma9().comprado; }
    function falta() { return soma9().falta; }
    function tudo() { return !falta(); }
    function passou() { var p = soma9().passou; return p ? un(p) : ''; }
    function lim() { return Math.max(E.ok.length + (tudo() ? 0 : 1), Math.min(6, E.ok.length + Math.max(1, o.uteis))); }
    function acerta(novo) { // só se refaz o que falta, e as datas que a pessoa escolheu ficam
      E.n = tudo() ? E.ok.length : Math.max(E.ok.length + 1, Math.min(E.n, lim())); var f = E.n - E.ok.length, muda = E.venc !== o.venc;
      if (novo || muda || E.ds.length !== f || E.ds.some(function (x) { return x.d < o.hoje; })) { E.ds = f > 0 ? refaz(E.ds, f, o.hoje, o.venc) : []; E.venc = o.venc; }
    }
    function guarda() { o.grava({ tipo: o.tipo, n: E.n, dv: E.dv, ok: E.ok, ds: E.ds, venc: E.venc, g: E.g, ab: E.ab, fim: E.fim ? 1 : 0, b: E.b || 0, bm: E.bm ? 1 : 0, bi: E.bi == null ? undefined : E.bi, bc: E.bc || undefined, t: E.t || {}, tt: E.tt || '' }); }
    var antes = E.venc, d0 = JSON.stringify(E.ds); acerta(); if (antes && antes !== o.venc) { guarda(); if (d0 !== JSON.stringify(E.ds) && E.ds.length) setTimeout(function () { o.diz(E.ds.length > 1 ? 'Datas refeitas até ' + br(o.venc) + '.' : 'Próxima em ' + br(E.ds[0].d) + '.'); }, 400); }
    function parte() { return E.ds.length ? falta() / E.ds.length : 0; }
    function outra(v) { return US ? rs(v * o.preco) : us(v / o.preco); }
    function cot(d) { if (d >= o.hoje) return { v: o.preco, n: 'Dólar agora' }; var i = ano.length - 1; while (i >= 0 && ano[i].d > d) i--; return i >= 0 && entre(ano[i].d, d) < 8 ? { v: ano[i].v, n: 'Dólar oficial do dia (PTAX)' } : null; }
    function media() { return soma9().medio; }

    // ---------- gastos: em quem recebe, em reais; nos outros, na moeda do plano ----------
    var gU = REC ? false : US, gun = function (v) { return (gU ? U9 + ' ' : 'R$ ') + mil(v); };
    function gTot() { return REC ? (US ? o.valor * o.preco : o.valor) : o.valor; }
    function gSoma() { return T.g.reduce(function (a, g) { var x = E.g[g[0]]; return a + (x && !x.p ? gVal(x) : 0); }, 0); }
    function gVal(x) { return x.pc ? pct(gTot(), x.pc) : x.v; } // a porcentagem acompanha o valor do plano e o dólar
    function livre() { return T.gm === 'soma' ? gTot() : gTot() - gSoma(); }

    // ---------- bilhete ----------
    function bilhete() {
      if (K9) return '<section class="pc-nt im bi9"><i class="rib" aria-hidden="true"></i><small id="fk8"></small><b class="va9" id="fa7"></b><p id="fr8"></p><div class="tr8" id="tr8" role="img"><i></i><b' + (T.vira ? ' class="v"' : '') + '>' + img(T.anda) + '</b></div><button class="qd8" id="plv"><b>' + (o.dias ? o.dias + (o.dias === 1 ? ' dia ' : ' dias ') + T.ate + (o.uteis ? ', ' + o.uteis + (o.uteis === 1 ? ' útil' : ' úteis') : '') : 'É hoje') + '</b><em>Mudar</em></button></section><button class="pc-q pt7" data-nu id="jt7"></button>';
      return '<div class="bi7"><i class="fp7" style="background-image:url(' + o.IMG + T.foto + '.jpg)' + (T.foto === 'obj-globo' ? ';background-size:144% auto;background-position:100% 20%' : '') + '"></i><div class="bc7"><div class="nv8"><small id="fk8"></small><b id="fa7"></b><span id="fr8"></span></div>'
        + '<div class="pg8"><div class="tr8" id="tr8" role="img"><i></i><b' + (T.vira ? ' class="v"' : '') + '>' + img(T.anda) + '</b></div><button class="pt7" data-nu id="jt7"></button></div>'
        + '<button class="qd8" id="plv"><span><b>' + o.dias + (o.dias === 1 ? ' dia ' : ' dias ') + T.ate + '</b><small>' + o.quando + '</small></span><em>Mudar</em></button></div>'
        + '</div>';
    }
    // o que falta vem primeiro, na moeda do plano e na outra; a barra é do dinheiro, não dos dias
    function numeros() {
      var f = feito(), td = tudo(), v = Math.max(0, Math.min(1, f / o.valor)), pc = f ? Math.max(1, Math.min(td ? 100 : 99, Math.round(v * 100))) : 0, resta = td ? o.valor : falta(), ap = function (t) { return t.replace(/(\d[\d.]*)$/, function (n) { var k = +n.replace(/\./g, ''); return k >= 10000 ? mil(Math.round(k / 100) * 100) : n; }); };
      $('#fk8').textContent = td ? (REC ? 'Já recebeu' : 'Já juntou') : f ? (REC ? 'Falta receber' : 'Falta juntar') + ', de ' + un(o.valor) : T.rot; $('#fa7').textContent = un(resta); $('#fr8').textContent = td ? 'Está tudo ' + (REC ? 'na conta' : 'na mão') + (passou() ? ', e passou ' + passou() : '') + '.' : 'cerca de ' + ap(outra(resta)) + ' hoje, sem o IOF';
      if (K9) { // no alto, só o que falta: na moeda do plano e na outra, pelo dólar de agora
        $('#fk8').textContent = f && !td ? 'Falta' + (resta > 1 ? 'm' : '') + (REC ? ' dos ' : ' para os ') + un(o.valor) + ' ' + T.dia : o.rotulo; $('#fa7').innerHTML = un(resta).replace(/^(\S+) /, '<small>$1</small>');
        $('#fr8').textContent = td ? 'Está tudo ' + (REC ? 'na conta' : 'na mão') + (passou() ? ', e passou ' + passou() : '') + '.' : 'Hoje ' + (US ? REC ? 'valem ' : 'custariam ' : REC ? 'vêm de ' : 'compram ') + outra(resta) + (T.r && !REC ? ', sem o IOF.' : '.'); }
      $('#tr8').style.setProperty('--v', v); $('#tr8').setAttribute('aria-label', pc + '% ' + (REC ? 'recebido' : 'na mão')); var s9 = f ? soma9() : null, ce = function (a, b) { return '<span><small>' + a + '</small><b>' + b.replace(' ', '\u00a0') + '</b></span>'; }; $('#jt7').innerHTML = !f ? '' : ce(K9 ? REC ? 'Já recebi' : 'Já tenho' : (REC ? 'Recebido' : 'Na mão') + ', ' + pc + '%', us(s9.usd)) + ce(REC ? 'Entrou em reais' : K9 ? 'Já paguei' : 'Já pagou', rs(s9.pago)) + ce('Dólar médio', o.n3(s9.pago / s9.usd)); $('.pt7').classList.toggle('v7', !f);
      if ($('#pl7')) { var d = Math.max(0, livre()) / E.dv; $('#pl7').textContent = gSoma() ? 'Livre por ' + T.por[0] : 'Dá por ' + T.por[0]; $('#pd7').textContent = un(d); $('#pr7').textContent = ', ' + outra(d); $('#dv7').textContent = E.dv + ' ' + T.por[E.dv === 1 ? 0 : 1]; $('[data-dv="-1"]').disabled = E.dv <= 1; }
    }
    function CT(i) { return { pagaPessoa: 'conta', paga: 'margem', recebe: 'custos', imovel: 'reais', imovelVenda: 'reais' }[o.tipo] === i.k; }

    // 28/12 (Diego): cada parte cabe numa tela sem rolar. O plano abre com o bilhete e as três partes; tocar numa delas abre só ela, com o resumo no alto para voltar
    function larga() { return el.clientWidth >= 700; }
    // 28/12 (Diego): cada parte sobe do rodapé até a barra do valor, sozinha, sem as outras duas à vista
    function foca(v) { var s = el, t = $('#sh8'), fim = function () { FOCO = null; painel(); var b = $('[data-ab="' + E.ab + '"]'); if (b) b.focus({ preventScroll: true }); };
      if (!v) { if (o.calmo || !t.animate) return fim(); $('#ve8').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'both' }); t.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 260, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'both' }).onfinish = fim; return; }
      FOCO = o.tipo; while ((s = s.parentNode || s.host)) if (s.scrollTop) s.scrollTop = 0; painel(1); if (!o.calmo && t.animate) { t.getAnimations().concat($('#ve8').getAnimations()).forEach(function (a) { a.cancel(); }); $('#ve8').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 }); t.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.25,1)' }); } var b = $('#sh8 [data-volta]'); if (b) b.focus({ preventScroll: true }); }
    function puxa8() { var t = $('#sh8'), c = $('.cs8'), g = null; c.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) return; g = { y: e.clientY, d: 0 }; try { c.setPointerCapture(e.pointerId); } catch (_) {} }); c.addEventListener('pointermove', function (e) { if (g) t.style.transform = 'translateY(' + (g.d = Math.max(0, e.clientY - g.y)) + 'px)'; });
      var s = function () { if (!g) return; var d = g.d; g = null; t.style.transform = ''; if (d > 90) foca(0); }; c.addEventListener('pointerup', s); c.addEventListener('pointercancel', s); }
    function cabe() { // aperta só o que for preciso para a parte terminar antes da barra de abas
      var c = $('.d7'), r = $('#ro8'), k = 0; c.className = 'co9 vg7 d7'; if (larga() || FOCO !== o.tipo) return; if (K9) { el.style.setProperty('--st', '0px'); return; } el.style.setProperty('--st', Math.round(Math.max(90, Math.min($('#tr8').getBoundingClientRect().bottom + 16, raizJ.innerHeight - 392))) + 'px'); while (k < 3 && r.scrollHeight > r.clientHeight + 1) c.classList.add('ap' + ++k);
    }
    // ---------- as três partes ----------
    // 31/12 (Diego: "Gastos ficou o desenho de um prédio, meio sem sentido"): era o primeiro gasto de cada objetivo (aluguel, hotel, navio). Agora o desenho é da tarefa: pagar
    function conta3() { var L = o.itens(), n = L.filter(function (x) { return !x.ok; }).length, g = gSoma(); return [
      ['ck', R.fila ? T.rc : 'r-' + T.rc, 'Checklist', n ? (L.length - n) + ' de ' + L.length + (K9 && L.length - n < 2 ? ' pronto' : ' prontos') : 'Tudo pronto', !n],
      ['co', 'notas', REC ? 'Recebimentos' : 'Meus dólares', E.ok.length ? (tudo() ? 'Tudo feito' : E.ok.length + ' de ' + E.n + (REC ? ' feito' : ' feita') + (E.ok.length > 1 ? 's' : '')) : 'Em ' + E.n + (E.n === 1 ? ' vez' : ' vezes'), E.ok.length && tudo()],
      ['ga', REC ? 'carteira' : 'maquininha', REC ? 'Destino' : 'Gastos', g ? gun(g) : 'Planejar']]; }
    function abas() { var fo = FOCO === o.tipo, lg = larga(); el.classList.toggle('foc7', fo && !lg); el.classList.toggle('res7', !lg); $('#ti8').innerHTML = E.ab === 'ck' ? 'Checklist' + (K9 ? ' ' + T.dia : '') : E.ab === 'co' ? (REC ? 'Recebimentos' : 'Meus dólares') : REC ? K9 ? 'Para onde vai' : 'Destino' : 'Gastos' + (K9 ? ' ' + T.dia : '');
      $('#ab7').innerHTML = conta3().map(function (x) { return '<button aria-haspopup="dialog" data-ab="' + x[0] + '" aria-selected="' + (E.ab === x[0] && lg) + '">' + img(x[1]) + '<b>' + x[2] + '</b><small>' + x[3] + '</small>' + (x[4] ? VI : '') + '</button>'; }).join(''); }
    function painel(anima) { abas(); numeros(); var p = $('#pn7'); p.innerHTML = ''; ({ ck: checa, co: compras, ga: gastos })[E.ab](p, anima); if (E.ab === 'ga') numeros(); cabe(); }

    // ---------- checklist ----------
    var sel = null, vs = null, conf = null, desf = null, VI = '<span class="ck9"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.500 8.500 3 3 6-6.500"/></svg></span>', OBJ = function (i) { return i.a ? 'sino' : CT(i) ? 'calculadora' : OB[i.k] || 'documento'; }, nm = function (i) { return i.t.split('|')[0]; };
    function cheia(f) { return f.itens.every(function (x) { return x.ok; }); }
    function daVez() { var F = o.fases(), i = 0; while (i < F.length - 1 && cheia(F[i])) i++; return i; }
    function trilha(F, a, v) { return '<div class="n-seg tl7" role="group" aria-label="Etapas até o dia">' + F.map(function (f, i) { var k = cheia(f); return '<button data-fs="' + i + '" class="' + (k ? 'ok' : i === a ? 'ag' : '') + '" aria-pressed="' + (i === v) + '" aria-label="Etapa ' + (i + 1) + ', ' + f.nome + ', ' + f.quando + (k ? ', concluída' : '') + '">' + (k ? CK.replace('width="16" height="16"', 'width="14" height="14"') : '') + f.nome.replace('Com antecedência', 'Antes') + '</button>'; }).join('') + '</div>'; }
    function dentro(L) { if (R.fila) { var q = Math.min(5, o.itens().length), f = L.slice(-q); while (f.length < q) f.push(null); return f.map(function (i) { return '<span class="fi7">' + (i ? img(OBJ(i)) : '<s></s>') + '<u></u>' + (i ? VI : '<s></s>') + '</span>'; }).join(''); } // o que já entrou aparece na boca; os últimos cinco
      var u = L.slice(-5), n = u.length; return u.map(function (i, j) { var x = n === 1 ? 50 : R.x0 + 6 + (R.x1 - R.x0 - 12) * j / (n - 1); return '<img src="' + OI + OBJ(i) + '.webp" alt="" style="left:' + x + '%;top:' + (R.y + (j % 2 ? 1.500 : -.5)) + '%;--r:' + [-10, 7, -4, 9, -8][j] + 'deg">'; }).join('');
    }
    function saco(L, n, fechado) { var w = { mochila: 104, envelope: 112, fatura: 112, casa: 124 }[T.rc] || 136; if (fechado) w = { mochila: 126, fatura: 120 }[T.rc] || 156; var et = '<span class="eq7' + (T.rc === 'pasta' ? ' pt8' : '') + (R.fila ? ' ft9' : !fechado && /caixa|envelope|pasta/.test(T.rc) || fechado && /envelope|pasta/.test(T.rc) ? ' lz7' : '') + '">' + (n ? n + (n === 1 ? ' pronto' : ' prontos') : 'Vazi' + (T.rc === 'envelope' ? 'o' : 'a')) + '</span>', st = ' style="--w:min(100%,' + w + 'px);--a:' + (fechado ? R.af : R.a) + ';--e:' + (fechado ? R.f : R.e) + '%;--b:' + R.b + '"';
      return fechado ? '<span class="re7" id="re7"' + st + '>' + img('r-' + T.rc + '-f') + et + '</span>' : '<button class="re7" id="re7" data-ver aria-label="Ver o que já está pronto"' + st + '>' + img('r-' + T.rc) + '<span class="in7">' + dentro(L) + '</span>' + img('r-' + T.rc, 'fr7') + et + '</button>'; }
    // os arquivos de uma tarefa: foto, print ou PDF, guardados só no aparelho. Uma peça só, para a conta e para as tarefas
    function anexos8(m, ctl, k, rot, mudou, novo, max) {
      var pl = o.id + '|' + o.tipo + '|' + k, d = dt(k), arq = [], abre = -1, url = [], fim = 0, cx = m.querySelector('#ax8');
      var larg = function () { url.forEach(function (u) { URL.revokeObjectURL(u); }); url = []; }, vivo = function () { return m.isConnected && !fim; };
      var arqs = function () { larg(); cx.innerHTML = arq.map(function (x, i) { var im = /^image\//.test(x.t), u = im ? URL.createObjectURL(x.b) : ''; if (u) url.push(u); return '<div class="ax8"><img src="' + (u || OI + 'recibo.webp') + '" alt=""' + (u ? '' : ' class="d"') + '><span>' + limpo(x.n) + '</span><button data-ab="' + i + '">' + (im && abre === i ? 'Fechar' : 'Abrir') + '</button><button data-rm="' + i + '">Tirar</button></div>' + (im && abre === i ? '<img class="vi8" src="' + u + '" alt="' + limpo(x.n) + '">' : ''); }).join('') + (arq.length < (max || 4) ? '<label class="pr7">' + CL + '<span>' + (arq.length ? 'Anexar outro' : rot || 'Anexar um arquivo') + '<small>Foto, print ou PDF. Fica só neste aparelho</small></span><input type="file" accept="image/*,application/pdf,.pdf" data-fi aria-label="Escolher foto, print ou PDF"></label>' : ''); [].forEach.call(cx.querySelectorAll('.ax8 img:not(.d)'), function (i) { i.onerror = function () { i.onerror = null; i.className = 'd'; i.src = OI + 'recibo.webp'; }; }); var gr = cx.querySelector('.vi8'); if (gr) gr.onload = function () { if (!fim) ctl.ajusta(); }; ctl.ajusta(); };
      var salva = function (l) { return AX.poe(pl, l).then(function () { arq = l; d.an = l.length; guarda(); abre = -1; if (vivo()) { arqs(); mudou(); } }, function () { o.diz('Não consegui guardar o arquivo neste aparelho.'); }); };
      arqs(); AX.le(pl).then(function (l) { arq = l; if ((d.an || 0) !== l.length) { d.an = l.length; guarda(); } if (vivo()) { arqs(); mudou(); } }, function () {});
      m.onchange = function (e) { var i = e.target; if (!i.dataset || !('fi' in i.dataset) || !i.files[0]) return; var f = i.files[0]; if (!/^image\/|pdf$/.test(f.type) && !/\.pdf$/i.test(f.name)) return o.diz('Escolha uma foto, um print ou um PDF.'); if (f.size > 15e6) return o.diz('Este arquivo passa de 15 MB. Tente um print dele.'); salva(arq.concat([{ n: f.name || 'Arquivo', t: f.type || 'application/pdf', b: f }])); if (novo) novo(f); };
      return { solta: function () { fim = 1; larg(); }, toque: function (z) { // devolve verdadeiro quando o toque era num arquivo
        if (z.rm) { salva(arq.filter(function (x, i) { return i !== +z.rm; })); return true; } if (!z.ab) return false;
        var x = arq[+z.ab]; if (/^image\//.test(x.t)) { abre = abre === +z.ab ? -1 : +z.ab; arqs(); return true; } var fl = new File([x.b], x.n, { type: x.t }); if (navigator.canShare && navigator.canShare({ files: [fl] })) { navigator.share({ files: [fl] }).catch(function () {}); return true; } var ln = document.createElement('a'), u = URL.createObjectURL(fl); ln.href = u; ln.download = x.n; ln.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); return true; } };
    }
    var SOAQ = '<p class="me7">Fica só neste aparelho.</p>';
    // a conta em reais ou em dólar: o que falta, contra o que a pessoa tem. É conta, não é previsão.
    // A moeda escolhida manda na tela inteira. O IOF é o do dinheiro da pessoa; em USD, o que falta usa o do plano
    function conta8(b, k) {
      o.folha(b, REC ? 'Quanto vira em reais' : 'Quanto custa em reais', function (m, ctl) {
        var u = US ? falta() : falta() / o.preco, um = E.bm ? 1 : 0, par = null, rt = E.bi == null || REC ? T.r : E.bi, bc = E.bc || null;
        var f = function (r) { return REC ? 1 - r : 1 + r; }, em = function (v, r) { return v * o.preco * f(r); }, pct = function (r) { return String(+(r * 100).toFixed(2)).replace('.', ',') + '%'; }, nb = function (h) { return h.replace(/(USD|US\$|R\$) (?=\d)/g, '$1\u00a0'); }; // o valor não se parte em duas linhas
        var feito = E.ok.reduce(function (a, x) { return a + x.usd; }, 0), lin = function (a, b, s) { return '<div class="n-li"><span class="n-t"><b>' + a + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</span><span class="n-v"><b>' + b + '</b></span></div>'; };
        m.innerHTML = '<div id="tp8" role="status"></div><h2 class="n-sec" id="lb8"></h2><div class="n-li cu9"><label class="n-t"><span><i id="mo8"></i><input type="text" inputmode="decimal" id="vb8" aria-labelledby="lb8" autocomplete="off" placeholder="0" value="' + doc(E.b) + '"></span><small id="cv8"></small></label><div class="n-seg cu um8" role="group" aria-label="Moeda do valor"><button data-um="1">' + U9 + '</button><button data-um="0">R$</button></div></div>'
          + (REC ? '' : '<div class="io7 io8"><span>IOF desse dinheiro</span><div class="n-seg" role="radiogroup" aria-label="IOF desse dinheiro">' + TX.map(function (r) { return '<button role="radio" data-r="' + r + '">' + tx(r) + '</button>'; }).join('') + '</div></div>') + '<p class="er8" id="er8" role="status"></p><div id="ax8"></div><button class="bt7" data-g>Guardar</button><button class="lk7 ja8" data-ja hidden>' + (REC ? 'Já recebi, anotar' : 'Já tenho, anotar') + '</button>';
        var g = function (q) { return m.querySelector(q); }, i = g('#vb8'), leu = '';
        // o mesmo dólar não conta duas vezes: igual a um que já está em Compras, ou à soma deles
        var dup = function (v) { return um && v > 0 && (Math.abs(v - feito) < .01 || E.ok.some(function (x) { return Math.abs(x.usd - v) < .01; })); };
        // cada número aparece uma vez só: em cima o que falta, já descontado o que a pessoa tem; no campo, o valor dela e quanto dá na outra moeda
        var c = function () {
          var v = val(i), ja = dup(v), r1 = um ? T.r : rt, tt = em(u, r1), s = um ? (ja ? u : u - v) : tt - v, q = v / (u * f(rt)), nada = REC ? 'Falta receber' : 'Falta juntar', bom = REC && !um ? s >= 0 : s <= 0, perto = !um && v && Math.abs(q / o.preco - 1) <= .2;
          var tit = !v || !um && REC && Math.abs(s) < 1 ? nada : REC && !um ? (bom ? 'Cobre, e sobram' : 'Não cobre, faltam') : Math.abs(s) < 1 ? nada : bom ? 'Cobre, e sobram' : um ? nada : 'Faltam', n = Math.abs(s);
          g('#tp8').innerHTML = nb('<div class="n-num"><small>' + tit + '</small><b>' + (um ? us(n) : rs(n)) + '</b></div>' + (um ? (n >= 1 ? lin('Em reais', rs(em(n, r1)), r1 ? REC ? 'Sem o IOF' : 'Com o IOF de ' + pct(r1) : '') : '') : lin('Em dólares', us(n / (o.preco * f(rt))))) + lin('Dólar agora', o.n3(o.preco)) + (perto ? lin(REC ? 'Cobre com o dólar em' : 'Cabe com o dólar em', o.n3(q) + (REC ? ' ou mais' : ' ou menos')) : '')); // longe do dólar de agora, esse preço não diz nada
          [].forEach.call(m.querySelectorAll('[data-r]'), function (x) { x.setAttribute('aria-checked', Math.abs(+x.dataset.r - rt) < 1e-6); });
          g('#cv8').innerHTML = nb(!v ? (um ? (REC ? 'O que ainda vai entrar' : 'O que já tem ou vai enviar') : '\u00a0') : um ? bc && bc.rs ? rs(bc.rs) + ' no contrato' : rs(em(v, rt)) + (rt ? REC ? ' sem o IOF' : ' com o IOF' : '') : (REC ? '' : 'Dá ') + us(v / (o.preco * f(rt))));
          g('#er8').textContent = leu || (ja ? 'Já está em ' + (REC ? 'Recebimentos' : 'Meus dólares') + '. Não descontei de novo.' : ''); g('[data-ja]').hidden = !um || !v || ja; g('[data-g]').classList.toggle('ap', !v); ctl.ajusta(); };
        var moeda = function () { g('#lb8').textContent = REC ? (um ? 'Quanto vai receber' : 'Quanto precisa cobrir') : 'Quanto você tem'; g('#mo8').textContent = um ? U9 : 'R$'; [].forEach.call(m.querySelectorAll('[data-um]'), function (b) { b.setAttribute('aria-pressed', +b.dataset.um === um); }); };
        // trocar a moeda converte o que está escrito; voltar sem mexer devolve o número da pessoa
        var troca = function (n) { if (n === um) return; var v = val(i), x = par && par[um] === v ? par[n] : Math.round(n ? v / (o.preco * f(rt)) : em(v, rt)); par = n ? [v, x] : [x, v]; um = n; i.value = doc(x); moeda(); c(); };
        // o contrato ou o print anexado preenche o valor, a moeda e o IOF. O arquivo fica guardado de qualquer jeito
        var le = function (fl) { if (!o.leImagem) return; leu = 'Lendo o arquivo.'; c(); o.leImagem(fl).then(function (t) { if (!m.isConnected) return; var x = lePrint(t, o.hoje), la = x.lado || ''; leu = '';
            if (x.moeda) leu = 'O arquivo não é em dólar. Guardei, mas não usei o valor.'; else if (la && (la === 'recebe') !== REC) leu = 'Este contrato é de ' + (REC ? 'envio' : 'recebimento') + '. Guardei, mas não usei o valor.';
            else { if (!la) x = lePrint(t, o.hoje, REC ? 'recebe' : 'paga'); if (x.usd) { var q = x.iof && x.rs > x.iof ? x.iof / (x.rs - x.iof) : x.par ? 0 : rt; TX.forEach(function (r) { if (Math.abs(r - q) < .0006) q = r; }); if (!REC) rt = q; um = 1; par = null; bc = { usd: x.usd, rs: x.rs || 0, iof: x.iof || 0, em: x.em || '' }; i.value = doc(x.usd); moeda(); } else leu = 'Não achei dólares no arquivo. Ele ficou guardado; escreva o valor.'; }
            c(); }, function () { if (m.isConnected) { leu = 'Não consegui ler o arquivo. Ele ficou guardado; escreva o valor.'; c(); } }); };
        var ax = anexos8(m, ctl, k, 'Anexar contrato ou print', function () {}, le, 1);
        moeda(); mask(i, function () { bc = null; leu = ''; c(); }); c();
        m.onclick = function (e) { var t = e.target.closest('button'), v = val(i); if (!t || ax.toque(t.dataset)) return; if (t.dataset.um) return troca(+t.dataset.um); if (t.dataset.r) { rt = +t.dataset.r; bc = par = null; return c(); }
          if ('ja' in t.dataset) { ax.solta(); return ctl.depois(function () { registra($('[data-o="' + k + '"]') || b, null, { usd: v, rs: bc ? bc.rs : 0, iof: bc ? bc.iof : 0, r: rt, em: bc && bc.em || o.hoje }); }); }
          if (!('g' in t.dataset)) return; if (!v) return i.focus(); E.b = v; E.bm = um; E.bi = rt; E.bc = um && bc || 0; guarda(); ax.solta(); ctl.fecha(); setTimeout(function () { poe(k); }, o.calmo ? 60 : 420); };
      });
    }
    // a tarefa de cada objeto: o que preencher, conferir, comparar ou anexar. O que se escreve já fica guardado; só o botão põe na caixa
    var TA = raizJ.SpotTarefas, AX = TA.anexos;
    function spec(k) { return (TA.tipos[o.tipo] || {})[k]; }
    function item(k) { return o.itens().filter(function (x) { return x.k === k; })[0]; }
    function dt(k) { if (E.tt !== o.tipo) { E.t = {}; E.tt = o.tipo; } return E.t[k] || (E.t[k] = {}); }
    function resto(k) { var s = spec(k), d = dt(k), f = TA.falta(s, d), v, u; if (s.custo) { v = TA.compara(s.custo.map(function (x, i) { return { v: d['v' + i] || 0 }; })); if (!v) f.push('dois totais para comparar'); } if (s.divide) { v = s.divide.reduce(function (a, x, i) { return a + (d['v' + i] || 0); }, 0); if (Math.abs(v - o.valor) > 1) f.push('fechar a divisão'); } if (s.vezes && !d.n) f.push('escolher em quantas vezes'); if (s.chegou && (!E.ok.length || !d.cf)) f.push('conferir o que caiu na conta'); return f; }
    function pode(k) { var i = item(k); return i && !i.a && !CT(i) && !resto(k).length; }
    function verbo(i) { var s = spec(i.k), d = E.tt === o.tipo && E.t && E.t[i.k]; return i.a ? 'Marcar preço' : CT(i) ? 'Fazer a conta' : !s ? 'Conferir' : d && Object.keys(d).some(function (x) { return d[x] && d[x] !== o.venc; }) ? 'Continuar' : s.v; }
    function tarefa(b, k) {
      var it = item(k), s = spec(k); if (!it) return; if (it.a) return o.alerta(b); if (CT(it)) return conta8(b, k); if (!s) return poe(k);
      o.folha(b, (K9 ? img(OBJ(it), 'ti9') : '') + nm(it), function (m, ctl) {
        var d = dt(k), temA = s.a && !(s.chegou && !E.ok.length), ax = null, errou = '', fim = 0, H = '';
        var solta = function () { fim = 1; if (ax) ax.solta(); };
        var tik = function (q, t, x) { return '<button role="checkbox" data-tk="' + q + '" aria-checked="' + !!d[q] + '"><i>' + VI + '</i><span>' + t + (x ? '<small>' + x + '</small>' : '') + '</span></button>'; };
        if (s.dia && !d.dia) d.dia = o.venc;
        H = s.p ? '<p class="tt8">' + s.p + '</p>' : '';
        if (s.confere) H += '<p class="tt8">Compare com o seu documento.</p><div class="tk8">' + tik('vv', 'O valor é ' + un(o.valor)) + tik('vd', 'A data é ' + br(o.venc) + '/' + o.venc.slice(0, 4)) + s.l.map(function (x) { return tik(x[0], x[1]); }).join('') + '</div>';
        if (s.c) H += '<div class="ca7">' + s.c.map(function (c) { var id = 'ct-' + c[0], v = d[c[0]] || '', w = s.c.length === 1 || /txt|data|tel/.test(c[2]) && !(c[2] === 'data' && s.c.length > 1) ? ' w' : ''; return c[2] === 'data' ? '<label class="cm7' + w + '"><small>' + c[1] + '</small><b id="' + id + 'b"' + (v ? '' : ' class="falta9"') + '>' + (v ? w ? DIA(v) : br(v) + '/' + v.slice(0, 4) : 'Escolher') + '</b>' + SE + '<input type="date" data-c="' + c[0] + '" id="' + id + '" value="' + v + '"></label>'
            : '<label class="cm7' + w + '"><small>' + c[1] + '</small><span>' + (c[2] === 'usd' ? U9 : '') + '<input data-c="' + c[0] + '" id="' + id + '" ' + (c[2] === 'hora' ? 'type="time"' : c[2] === 'tel' ? 'type="tel"' : c[2] === 'usd' ? 'type="text" inputmode="decimal"' : 'type="text" autocapitalize="' + (c[2] === 'swift' || c[2] === 'conta' ? 'characters' : 'words') + '"') + ' maxlength="60" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="' + (c[3] || (K9 ? 'Escrever' : '')) + '" value="' + (c[2] === 'usd' ? doc(v) : limpo(v)) + '"></span></label>'; }).join('') + '</div>';
        if (s.o) H += '<div class="op8" role="group" aria-label="' + s.o[0] + '"><small>' + s.o[0] + '</small><div class="n-seg">' + s.o[1].map(function (x) { return '<button data-op="' + x + '" aria-pressed="' + (d.op === x) + '">' + x + '</button>'; }).join('') + '</div></div>';
        if (s.l && !s.confere) H += '<div class="tk8">' + s.l.map(function (x) { return tik(x[0], x[1]); }).join('') + '</div>';
        if (s.custo) H += (/total em reais/i.test(s.p || '') ? '' : '<p class="tt8">Total em reais, já com o IOF e a taxa.</p>') + '<div class="cu8">' + s.custo.map(function (x, i) { var fixo = k === 'iof'; return '<div class="cm7 pa7" data-l="' + i + '">' + (fixo ? '<b>' + x + '</b>' : '<input type="text" data-c="n' + i + '" maxlength="18" autocomplete="off" placeholder="Nome" aria-label="' + x + '" value="' + limpo(d['n' + i] || '') + '">') + '<label>R$<input type="text" inputmode="decimal" data-c="v' + i + '" data-num autocomplete="off" placeholder="' + (K9 ? 'Pôr valor' : 0) + '" aria-label="Total em reais" value="' + doc(d['v' + i]) + '"></label></div>'; }).join('') + '</div>';
        if (s.divide) H += '<div class="cu8">' + s.divide.map(function (x, i) { return '<label class="cm7"><small>' + x + '</small><span>' + (US ? U9 : 'R$') + '<input type="text" inputmode="decimal" data-c="v' + i + '" data-num autocomplete="off" placeholder="' + (K9 ? 'Pôr valor' : 0) + '" value="' + doc(d['v' + i]) + '"></span></label>'; }).join('') + '</div>';
        if (s.vezes) H += '<div class="op8" role="group" aria-label="Em quantas vezes"><small>Em quantas vezes</small><div class="n-seg">' + [1, 2, 3, 4, 5, 6].map(function (n) { return '<button data-vz="' + n + '" aria-pressed="' + (d.n === n) + '"' + (n <= E.ok.length || n > lim() ? ' disabled style="opacity:.35"' : '') + '>' + n + '</button>'; }).join('') + '</div></div>';
        if (s.chegou) H += E.ok.length ? '<div class="n-num"><small>Você anotou</small><b>' + rs(soma9().pago) + '</b><p>De ' + us(soma9().usd) + (tudo() ? '' : ', faltam ' + un(falta())) + '</p></div><div class="tk8">' + tik('cf', 'É o mesmo valor que caiu na conta') + '</div>' : '<p class="tt8">Anote o que entrou e compare com o que caiu na sua conta.</p><button class="bt7" data-rg>Anotar o recebimento</button>';
        m.innerHTML = '<div id="cp8">' + H + '</div><p class="er8" id="er8" role="status"></p><div class="rs8" id="rs9" hidden></div><div id="ax8"></div>' + (s.chegou && !E.ok.length ? '' : '<button class="bt7" data-g>' + (it.ok ? 'Guardar' : (K9 ? 'Está pronto' : 'Pronto, pôr ' + R.na)) + '</button>') + '<div class="pe9">' + (s.copia ? '<button class="lk7" data-cp>Copiar os dados</button>' : '') + (s.confere ? '<button class="lk7" data-mu>Está diferente</button>' : '') + '</div>' + (s.copia && !temA ? SOAQ : '');
        var g = function (q) { return m.querySelector(q); };
        var pinta = function () { // avisa o que não confere e faz a conta da tarefa, na hora
          var av = '', h = '', v;
          (s.c || []).forEach(function (c) { if (av) return; var a = getAtivo(), x = TA.erro(c[2], d[c[0]]); if (x && a && a.dataset && a.dataset.c === c[0] && errou !== c[0]) return; av = x; if (x) errou = c[0]; }); // enquanto digita não acusa; corrigiu, some na hora
          if (s.passaporte && d.val) { v = entre(o.venc, d.val); av = v < 0 ? 'Ele vence antes da viagem. Precisa renovar.' : v < 183 ? 'Ele vale menos de 6 meses depois do embarque. Muitos países pedem 6 meses. Confira a regra do destino.' : ''; if (!av) h = '<b>Vale para esta viagem</b>Sobram ' + Math.floor(v / 30.4) + ' meses depois do embarque.'; }
          if (s.especie && d.usd > 10000) av = 'Acima de ' + U9 + ' 10 mil é preciso declarar à Receita antes de embarcar, pela e-DBV.';
          if (s.c && d.dia && k !== 'parcelas') { v = dia(d.dia, o.hoje); if (v.q === 'passou') av = 'Esse dia já passou.'; else if (v.q === 'fechado') av = 'Cai num ' + v.por + ', e o câmbio não funciona.'; else if (v.q === 'eua') av = 'É feriado nos EUA (' + v.por + '). O dinheiro pode só andar no dia seguinte.'; if (d.dia !== o.venc) h = 'O seu plano está em ' + br(o.venc) + '. Ao guardar, ele muda para ' + br(d.dia) + '.'; }
          if (s.custo) { var L = s.custo.map(function (x, i) { return { i: i, n: k === 'iof' ? x : d['n' + i] || x, v: d['v' + i] || 0 }; }), q = TA.compara(L), u = US ? o.valor : o.valor / o.preco; [].forEach.call(m.querySelectorAll('[data-l]'), function (x) { x.classList.toggle('me8', !!q && q.melhor.i === +x.dataset.l); }); h = q ? '<b>' + limpo(q.melhor.n) + ' sai ' + rs(q.dif) + ' mais barato</b>Cada dólar sai por ' + o.n3(q.melhor.v / u) + '.' : 'Para ' + us(u) + '. Com dois totais eu mostro a diferença.'; }
          if (s.divide) { v = o.valor - s.divide.reduce(function (a, x, i) { return a + (d['v' + i] || 0); }, 0); h = Math.abs(v) <= 1 ? '<b>Dividido</b>Os ' + un(o.valor) + ' têm lugar.' : v > 0 ? '<b>Falta dividir ' + un(v) + '</b>De ' + un(o.valor) + '.' : '<b>Passou ' + un(-v) + '</b>O plano tem ' + un(o.valor) + '.'; }
          if (s.vezes) { v = d.n ? d.n - E.ok.length : 0; h = v ? '<b>' + (v === 1 ? 'Uma vez' : v + ' vezes') + ' de ' + un(falta() / v) + '</b>As datas aparecem em Meus dólares.' : 'Faltam ' + un(falta()) + '.'; }
          var em = $('[data-o="' + k + '"] em'); if (em) em.textContent = verbo(it); g('#er8').textContent = av; g('#rs9').hidden = !h; g('#rs9').innerHTML = h; var bt = g('[data-g]'); if (bt) bt.classList.toggle('ap', !!resto(k).length); var cp = g('[data-cp]'); if (cp) cp.hidden = !s.c.some(function (c) { return d[c[0]]; }); ctl.ajusta();
        }, getAtivo = function () { var r = m.getRootNode(); return r.activeElement; };
        if (temA) ax = anexos8(m, ctl, k, s.a === 2 ? 'Anexar o comprovante' : s.rot, pinta);
        [].forEach.call(m.querySelectorAll('input[data-num],input[inputmode=decimal]'), function (i) { mask(i, function () { d[i.dataset.c] = val(i); guarda(); pinta(); }); });
        [].forEach.call(m.querySelectorAll('input[type=date]'), function (i) { abreD(i); i.onchange = function () { d[i.dataset.c] = i.value; guarda(); g('#' + i.id + 'b').classList.toggle('falta9', !i.value); g('#' + i.id + 'b').textContent = i.value ? i.parentNode.classList.contains('w') ? DIA(i.value) : br(i.value) + '/' + i.value.slice(0, 4) : 'Escolher'; pinta(); }; });
        [].forEach.call(m.querySelectorAll('input[data-c]:not([inputmode=decimal]):not([type=date])'), function (i) { i.oninput = function () { d[i.dataset.c] = i.value.trim(); guarda(); pinta(); }; i.onblur = function () { setTimeout(function () { if (m.isConnected && !fim) pinta(); }, 350); }; /* espera o toque terminar: o aviso empurra o botão */ });
        m.onclick = function (e) {
          var t = e.target.closest('button'); if (!t) return; var z = t.dataset;
          if (z.tk) { d[z.tk] = d[z.tk] ? 0 : 1; t.setAttribute('aria-checked', !!d[z.tk]); guarda(); return pinta(); }
          if (z.op) { d.op = z.op; [].forEach.call(t.parentNode.children, function (x) { x.setAttribute('aria-pressed', x === t); }); guarda(); return pinta(); }
          if (z.vz) { d.n = +z.vz; [].forEach.call(t.parentNode.children, function (x) { x.setAttribute('aria-pressed', x === t); }); guarda(); return pinta(); }
          if (ax && ax.toque(z)) return;
          if ('cp' in z) { var tx = s.c.filter(function (c) { return d[c[0]]; }).map(function (c) { return c[1] + ': ' + d[c[0]]; }).join('\n'), c = navigator.clipboard && navigator.clipboard.writeText(tx); if (c) c.then(function () { o.diz('Dados copiados.'); }, function () { o.diz('Não consegui copiar.'); }); return; }
          if ('mu' in z) { solta(); return ctl.depois(function () { o.mudar(b); }); }
          if ('rg' in z) return solta(), ctl.depois(function () { registra($('[data-o="' + k + '"]') || b); });
          if ('g' in z) { var f = resto(k); if (f.length) { o.diz('Falta ' + (/^[A-Z]{2}/.test(f[0]) ? f[0] : f[0][0].toLowerCase() + f[0].slice(1)) + '.'); var q = m.querySelector('.cm7 input:placeholder-shown'); if (q) q.focus(); return; }
            if (s.vezes && d.n !== E.n) { E.n = d.n; acerta(1); } guarda(); solta(); var nd = s.c && k !== 'parcelas' && d.dia && d.dia !== o.venc && d.dia >= o.hoje ? d.dia : 0; ctl.fecha(); setTimeout(function () { poe(k); if (nd) setTimeout(function () { o.poeData(nd); }, o.calmo ? 60 : 900); }, o.calmo ? 60 : 420); }
        };
        pinta();
      });
    }
    function checa(p, anima) {
      var L = o.itens(), F0 = L.filter(function (x) { return !x.ok; }), P0 = L.filter(function (x) { return x.ok; });
      if (!F0.length && E.fim) return festa(p, P0.length, anima); if (F0.length && E.fim) { E.fim = 0; guarda(); }
      if (!F0.length) { p.innerHTML = '<section class="ck7">' + trilha(o.fases(), -1, -1) + '<h2 class="h7">Tudo pronto' + '</h2><p class="s7">Está tudo ' + R.na + '. Só falta ' + (R.fila ? 'carimbar' : 'fechar') + '.</p>' + saco(P0, P0.length) + '<button class="bt7" data-fechar style="margin-top:22px">' + R.fecha + '</button></section>'; return; }
      var F = o.fases(), a = daVez(), v = vs == null || !F[vs] ? a : vs, f = F[v], np = f.itens.filter(function (x) { return x.ok; }).length, h = '<section class="ck7">', pe = saco(P0, P0.length) + (K9 ? '<div class="pe9"><button class="lk7" data-lista>Ver em lista</button>' + (desf ? '<button class="lk7" data-desf>Desfazer</button>' : '<button class="lk7" data-ver>O que já está pronto</button>') + '</div>' : desf ? '<button class="lk7" data-desf>Desfazer</button>' : '') + '</section>';
      if (conf != null && F[conf] && cheia(F[conf])) { // a etapa fechou: o visto, o que ficou pronto e o que vem
        var g = F[a], C = F[conf]; p.innerHTML = h + trilha(F, a, conf) + '<div class="cf7" role="status">' + VI + '<b>Etapa ' + (conf + 1) + ' concluída</b><p>Agora vem a etapa ' + (a + 1) + ' de ' + F.length + ': ' + g.nome.toLowerCase() + ', ' + g.quando + '.</p><div class="px9">' + g.itens.filter(function (x) { return !x.ok; }).slice(0, 5).map(function (i) { return img(OBJ(i)); }).join('') + '</div><button class="bt7" data-segue>Ver a etapa ' + (a + 1) + '</button></div>' + pe;
        if (anima && !o.calmo && p.animate) { $('.cf7').animate([{ transform: 'scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.3,1.300,.5,1)' }); $('.cf7 .ck9').animate([{ transform: 'scale(0) rotate(-40deg)' }, { transform: 'none' }], { duration: 460, delay: 120, easing: 'cubic-bezier(.3,1.700,.5,1)', fill: 'backwards' }); } return; }
      conf = null; var ag = f.itens.filter(function (x) { return !x.ok; }), vis = ag.length ? ag : f.itens, q4 = vis.length > 3 ? ' class="q4"' : ''; sel = null;
      p.innerHTML = h + trilha(F, a, v) + '<p class="s7">' + (K9 && ag.length ? 'Resolver ' + f.quando : f.quando[0].toUpperCase() + f.quando.slice(1)) + (ag.length ? K9 ? '' : '. Toque num objeto para resolver.' : '. Tudo pronto.') + '</p>' + '<div class="ob7">' + vis.map(function (i) { return i.ok ? '<button data-rv="' + i.k + '"' + q4 + '>' + img(OBJ(i)) + VI + '<span>' + nm(i) + '</span></button>' : '<button data-o="' + i.k + '" aria-haspopup="dialog"' + q4 + '>' + img(OBJ(i)) + '<span' + (/\S{11}/.test(nm(i)) ? ' class="lg"' : '') + '>' + nm(i) + '</span><em>' + verbo(i) + '</em></button>'; }).join('') + '</div>'
        + pe;
      if (anima && !o.calmo && $('.ob7').animate) [].forEach.call($('.ob7').children, function (b, i) { b.animate([{ transform: 'translateY(12px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: i * 40, easing: 'cubic-bezier(.3,1.400,.5,1)', fill: 'backwards' }); });
    }
    var ocupado = 0;
    function poe(k, ghost) { // o objeto voa para dentro; a lista encolhe
      if (ocupado) return; var it = o.itens().filter(function (x) { return x.k === k; })[0]; if (!it || it.ok) return; if (it.a) { if (ghost) ghost.remove(); return o.alerta($('[data-o="' + k + '"]')); }
      var fim = function () { ocupado = 0; if (ghost) ghost.remove(); var fa = o.fases().filter(function (f) { return f.itens.some(function (x) { return x.k === k; }); })[0]; o.marca(k, true); desf = k; sel = null; if (o.conta) o.conta('plano/pronto');
        var n = o.itens().filter(function (x) { return !x.ok; }).length, F = o.fases(), i = F.map(function (f) { return f.nome; }).indexOf(fa.nome), okF = cheia(F[i]); conf = okF && n ? i : null; if (okF) vs = null; painel(okF); var c = $('#re7'); if (c && !o.calmo) c.classList.add('pul7');
        if (!okF || !n) o.diz(!n ? 'Era o último. Agora é só ' + (R.fila ? 'carimbar.' : 'fechar.') : nm(it) + ' ' + R.na + '.'); };
      var b = $('[data-o="' + k + '"]'), im = b && b.querySelector('img'), c = $('#re7'), ck = $('.ck7'); if (o.calmo || !im || !im.animate) return fim(); ocupado = 1;
      var C = ck.getBoundingClientRect(), B = c.getBoundingClientRect(), g = ghost, G; if (!g) { g = im.cloneNode(); g.className = 'gh7'; var r = im.getBoundingClientRect(); g.style.left = r.left - C.left + 'px'; g.style.top = r.top - C.top + 'px'; ck.appendChild(g); } G = g.getBoundingClientRect(); b.classList.add('vai');
      var dx = B.left + B.width / 2 - (G.left + G.width / 2), dy = B.top + B.height * R.y / 100 - (G.top + G.height / 2);
      g.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + dx * .6 + 'px,' + (Math.min(dy, 0) * .5 - 34) + 'px) scale(1.100) rotate(-8deg)', opacity: 1, offset: .42 }, { transform: 'translate(' + dx + 'px,' + (dy + 8) + 'px) scale(.72) rotate(6deg)', opacity: 1, offset: .92 }, { transform: 'translate(' + dx + 'px,' + (dy + 26) + 'px) scale(.66)', opacity: 0 }], { duration: ghost ? 300 : 560, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'both' }); var g0 = g; setTimeout(function () { if (!ghost) g0.remove(); fim(); }, ghost ? 300 : 560);
    }
    function fecha() {
      var c = $('#re7'), fim = function () { E.fim = 1; desf = null; guarda(); painel(1); if (o.conta) o.conta('plano/completo'); }; if (o.calmo || !c.animate) return fim();
      c.animate([{ transform: 'none' }, { transform: 'scale(1.060,.86) translateY(14px)', offset: .6 }, { transform: 'scale(.97,1.060) translateY(-10px)' }], { duration: 330, easing: 'ease-in-out', fill: 'both' }); setTimeout(fim, 320);
    }
    function festa(p, n, anima) {
      var pr = T.festa === 'praia', nome = o.nome ? ', ' + limpo(o.nome) : '';
      p.innerHTML = '<section class="fe7" role="status"><div class="ce7">' + img(pr ? 'f-folhas' : 'f-fitas', 'fo7f') + (pr ? img('f-flores', 'fl7f') + img('f-sol', 'so7f') : '') + saco([], n, 1) + (o.spot ? '<span class="pt7f">' + o.spot + '</span>' : '') + '</div><h2>' + T.fim + nome + '!</h2><p>' + (o.dias > 1 ? 'Você deixou tudo pronto ' + o.dias + ' dias antes ' + T.dia + '.' : 'Você deixou tudo pronto a tempo.') + '</p>'
        + (T.dicas ? '<ul class="di7"><b>Para o dia</b>' + T.dicas.map(function (d) { return '<li>' + d + '</li>'; }).join('') + '</ul>' : '') + '<button class="lk7" data-abrir>Abrir de novo</button></section>';
      if (!anima || o.calmo || !p.animate) return; var A = function (q, k, d, t) { var x = $(q); if (x) x.animate(k, { duration: d, delay: t, easing: 'cubic-bezier(.25,1.500,.45,1)', fill: 'backwards' }); };
      A('#re7', [{ transform: 'scale(1.060,.9)' }, { transform: 'none' }], 420, 0); A('.fo7f', [{ transform: 'scale(.2) translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 640, 160); A('.fl7f', [{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'rotate(-12deg)' }], 480, 420); A('.so7f', [{ transform: 'translateY(80px) scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], 620, 480); A('.pt7f', [{ transform: 'translateY(70px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 480, 620); A('.fe7 h2', [{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 380, 420);
      var s = $('.fe7'); setTimeout(function () { if (s.isConnected && s.scrollIntoView) s.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 120);
    }
    function verDentro(b) { o.folha(b, K9 ? 'Já está pronto' : 'Já pronto', function (m, ctl) { var des = function () { var P = o.itens().filter(function (x) { return x.ok; }); m.innerHTML = P.length ? P.map(function (i) { return '<div class="lt7">' + img(OBJ(i)) + '<span>' + nm(i) + (K9 && i.a && i.t.split('|')[1] ? '<small>' + (o.taxa ? 'O $pot avisa em ' + o.taxa() : i.t.split('|')[1]) + '</small>' : '') + '</span>' + (i.a ? '' : '<button data-vt="' + i.k + '">Ver</button>') + (i.a ? K9 ? VI : '<span class="px">Pelo $pot</span>' : '<button data-t="' + i.k + '">Tirar</button>') + '</div>'; }).join('') + (K9 && P.length < o.itens().length ? '<p class="n-ap ft7">Falta' + (o.itens().length - P.length > 1 ? 'm ' : ' ') + (o.itens().length - P.length) + (o.itens().length - P.length > 1 ? ' coisas ' : ' coisa ') + T.ate + '.</p><button class="bt7" data-ff>Ver o que falta</button>' : '') : '<p class="s7">Ainda não tem nada. Toque num objeto para começar.</p>'; }; des(); m.onclick = function (e) { var t = e.target.closest('[data-t]'), w = e.target.closest('[data-vt]'); if (e.target.closest('[data-ff]')) return ctl.fecha(); if (w) return ctl.depois(function () { tarefa($('#re7') || b, w.dataset.vt); }); if (!t) return; o.marca(t.dataset.t, false); desf = conf = null; E.fim = 0; guarda(); des(); ctl.ajusta(); painel(); }; }); }
    // segurar e arrastar até a bolsa; um toque só escolhe o objeto
    function arrasta(p) {
      var d = null; p.addEventListener('pointerdown', function (e) { var b = e.target.closest('[data-o]'); if (!b || ocupado || e.button) return; d = { b: b, x: e.clientX, y: e.clientY, id: e.pointerId, m: e.pointerType === 'mouse' }; if (!d.m) d.t = setTimeout(function () { if (d) pega(d.x, d.y); }, 170); });
      var pega = function (x, y) { if (!d || d.g) return; var im = d.b.querySelector('img'), ck = $('.ck7'), g = im.cloneNode(), r = im.getBoundingClientRect(), C = ck.getBoundingClientRect(); g.className = 'gh7'; d.ox = r.left - C.left - 4; d.oy = r.top - C.top - 10; ck.appendChild(g); d.g = g; d.b.classList.add('vai'); $('#re7').classList.add('alvo7'); try { p.setPointerCapture(d.id); } catch (_) {} anda(x, y); };
      var anda = function (x, y) { d.g.style.left = d.ox + x - d.x + 'px'; d.g.style.top = d.oy + y - d.y + 'px'; };
      p.addEventListener('pointermove', function (e) { if (!d || e.pointerId !== d.id) return; if (d.g) return anda(e.clientX, e.clientY); if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7) { if (d.m) pega(e.clientX, e.clientY); else { clearTimeout(d.t); d = null; } } });
      p.addEventListener('touchmove', function (e) { if (d && d.g) e.preventDefault(); }, { passive: false });
      var solta = function (e) { if (!d) return; clearTimeout(d.t); var x = d; d = null; if (!x.g) return; var c = $('#re7'), r = c.getBoundingClientRect(), k = x.b.dataset.o; c.classList.remove('alvo7'); p.arrastou = 1; setTimeout(function () { p.arrastou = 0; }, 60);
        if (e.type === 'pointerup' && e.clientY > r.top - 40 && e.clientX > r.left - 30 && e.clientX < r.right + 30) { if (pode(k)) return poe(k, x.g); x.g.remove(); x.b.classList.remove('vai'); return tarefa(x.b, k); } x.g.remove(); x.b.classList.remove('vai'); };
      p.addEventListener('pointerup', solta); p.addEventListener('pointercancel', solta);
    }

    // ---------- compras ou recebimentos ----------
    function compras(p, anima) {
      var n = E.ok.length, T0 = tudo(), md = media(), m0 = n ? E.ok.reduce(function (a, x) { return a + (conta(x.rs, x.usd, x.r, REC, x.iof) || { iof: 0 }).iof; }, 0) : 0;
      if (K9) { p.innerHTML = '<section class="et7">' + (n ? '<div class="rs7"><small>' + (REC ? 'Já recebi' : 'Já tenho') + '</small><b>' + un(feito()) + '</b><i>' + (US ? rs(soma9().pago) + (REC ? ' na conta' : ' pagos') : us(soma9().usd)) + '</i><small>' + (REC ? 'Meu dólar recebido' : 'Dólar médio') + '</small><b id="md7">' + o.n3(md) + '</b><i>' + (m0 >= 1 ? (REC ? 'já sem ' : 'com ') + rs(m0) + ' de IOF' : REC ? 'o que caiu na conta' : 'contando tudo') + '</i></div>' : '<div class="n-num"><small>' + (REC ? 'Para receber' : 'Para juntar ' + T.ate) + '</small><b>' + un(o.valor).replace(/^(\S+) /, '<i>$1</i>') + '</b></div>')
          + (T0 ? '<p class="s7">' + (REC ? 'O dinheiro todo já entrou.' : 'Você já tem todos os dólares ' + T.dia + '.') + '</p>' : lim() <= n + 1 ? '' /* na véspera não há o que dividir */ : '<div class="dv8"><span>Dividir em</span><span class="st7" role="group" aria-label="Em quantas vezes"><button data-vn="-1" aria-label="Menos vezes">−</button><b id="vz7" aria-live="polite"></b><button data-vn="1" aria-label="Mais vezes">+</button></span></div>')
          + '<div class="fo7" id="fo7"></div><p class="me7">Toque em uma folhinha para mudar o dia' + (n ? ' ou corrigir' : '') + '.</p>' + (T0 ? '' : '<button class="bt7" data-reg>' + (n ? 'Anotar mais uma parte' : REC ? 'Já recebi parte' : 'Já tenho parte') + '</button>') + (n ? '<div class="pe9"><button class="lk7" data-an>Ver o que anotei</button></div>' : '') + '</section>'; return folhas(anima); }
      p.innerHTML = '<section class="et7"><h2 class="h7">' + 'Anotar em etapas' + '<span id="vz7"></span></h2><p class="s7">' + (T0 ? (REC ? 'O dinheiro todo já entrou.' : 'Você já tem todos os dólares ' + T.dia + '.') : '') + '</p>'
        + (n ? '<button class="rs7" data-an aria-label="O que você anotou. Ver, corrigir ou apagar">' + SE + '<small>' + (REC ? 'Já entrou' : 'Na mão') + '</small><b>' + un(feito()) + '</b><i>' + (US ? rs(soma9().pago) + (REC ? ' na conta' : ' pagos') : us(soma9().usd)) + '</i><small>' + (REC ? 'Cada dólar rendeu' : 'Cada dólar saiu por') + '</small><b id="md7">R$ ' + o.n3(md) + '</b><i>' + (m0 >= 1 ? (REC ? 'já sem o IOF, ' : 'com o IOF, ') + rs(m0) : REC ? 'o que caiu na conta' : 'contando tudo') + '</i></button>' : '')
        + (T0 ? '' : '<button class="bt7" data-reg>Anotar ' + nomeC + '</button>')
        + (T0 ? '' : '<div class="dv8"><span>' + 'Anotar <b id="vz8"></b></span><span id="vf8"></span></div>') + (T0 || lim() < 2 ? '' : '<div class="rg7"><input type="range" min="1" max="6" step="1" id="rg7" aria-label="Em quantas vezes"></div><div class="nu7" aria-hidden="true">' + [1, 2, 3, 4, 5, 6].map(function (i) { return '<span>' + i + '</span>'; }).join('') + '</div>') + '<div class="fo7" id="fo7"></div>'
        + '<p class="me7">Toque numa folhinha para mudar o dia ou corrigir.</p></section>';
      folhas(anima); var r = $('#rg7'); if (r) r.oninput = function (e) { var v = Math.max(E.ok.length + 1, Math.min(+e.target.value, lim())); if (v === E.n) { e.target.value = v; return; } E.n = v; acerta(1); folhas(1); guarda(); abas(); };
    }
    // o que a pessoa registrou, um por linha. É controle dela, não é documento da operação (28/12, Diego)
    function anotado(b) {
      o.folha(b, K9 ? 'O que anotei' : 'O que você anotou', function (m, ctl) {
        var q = soma9(); m.innerHTML = '<p class="n-ap">' + (K9 ? 'É um controle seu.' : 'Controle simples, feito por você.') + ' O que vale é o seu contrato.</p>' + E.ok.map(function (x, i) { var c = conta(x.rs, x.usd, x.r, REC, x.iof) || { iof: 0 }; return '<button class="n-li" data-i="' + i + '" aria-label="' + ordem(i) + ' ' + nomeC + '. Corrigir ou apagar"><span class="n-t"><b>' + br(x.em) + ', ' + us(x.usd) + '</b><small>' + (REC ? 'Rendeu ' : 'Saiu por ') + o.n3(x.rs / x.usd) + (c.iof >= .5 ? ', IOF ' + rs(c.iof) : '') + '</small></span><span class="n-v"><b>' + rs(x.rs) + '</b></span>' + SE + '</button>'; }).join('')
          + (E.ok.length > 1 ? '<div class="to7"><span>Total<small>Em média, ' + o.n3(q.medio) + ' por dólar</small></span><b>' + us(q.usd) + '<small>' + rs(q.pago) + '</small></b></div>' : '') + '<p class="n-ap">Toque numa linha para corrigir ou apagar.</p>';
        m.onclick = function (e) { var t = e.target.closest('[data-i]'); if (t) ctl.depois(function () { registra($('[data-an]') || b, +t.dataset.i); }); }; ctl.ajusta();
      });
    }
    function pilha(q) { var s = '', k; for (k = 0; k < q; k++) s += '<i style="--k:' + k + ';--r:' + ((k * 37 % 7) - 3) * .9 + 'deg"></i>'; return '<span class="mo7" style="--h:' + (34 + q * 6) + 'px" aria-hidden="true">' + s + '</span>'; }
    function folhinha(d) { return '<span class="fl7"><u>' + M3[+d.slice(5, 7) - 1] + '</u><b>' + +d.slice(8) + '</b><small>' + S3[new Date(d + 'T12:00:00Z').getUTCDay()] + '</small></span>'; }
    function folhas(anima) {
      var c = $('#fo7'); if (!c) return; var p = parte(), n = E.ok.length, q = function (v) { return Math.max(2, Math.min(10, Math.round(15 * v / o.valor))); };
      c.innerHTML = E.ok.map(function (x, i) { return '<button class="ok7" data-ok="' + i + '" aria-label="' + ordem(i) + ' ' + nomeC + ', ' + br(x.em) + ', ' + un(ent(x)) + '. Ver ou corrigir"><span class="fl7"><u>' + br(x.em) + '</u><b>' + CK + '</b><small>' + (REC ? 'entrou' : 'feita') + '</small></span>' + pilha(q(ent(x))) + '<span class="q7">' + curto(ent(x)) + '</span></button>'; }).join('')
        + E.ds.map(function (x, i) { var d = x.d; return '<button class="' + (i ? '' : 'px7') + '" data-et="' + i + '" aria-label="' + ordem(n + i) + ' ' + nomeC + ', ' + br(d) + ', ' + un(p) + '. Mudar o dia">' + folhinha(d) + pilha(q(p)) + '<span class="q7">' + curto(p) + '</span></button>'; }).join('');
      var r = $('#rg7'); if (r) { r.value = E.n; r.style.setProperty('--g', 'calc(20px + (100% - 40px)*' + (E.n - 1) / 5 + ')'); r.setAttribute('aria-valuetext', E.n + (E.n === 1 ? ' vez' : ' vezes')); [].forEach.call(el.querySelectorAll('.nu7 span'), function (x, i) { x.className = i + 1 === E.n ? 'on' : ''; }); } if ($('[data-vn]')) { $('[data-vn="-1"]').disabled = E.n <= E.ok.length + 1; $('[data-vn="1"]').disabled = E.n >= lim(); } if ($('#vz7')) $('#vz7').textContent = E.n + (E.n === 1 ? ' vez' : ' vezes'); if ($('#vz8')) { $('#vz8').textContent = 'em ' + E.n + (E.n === 1 ? ' vez' : ' vezes'); $('#vf8').textContent = n ? n + ' de ' + E.n + (REC ? ' feito' : ' feita') + (n > 1 ? 's' : '') : ''; }
      if (anima && !o.calmo && c.animate) [].forEach.call(c.children, function (b, i) { b.firstChild.animate([{ transform: 'translateY(-14px) rotate(' + (i % 2 ? 5 : -5) + 'deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, delay: i * 35, easing: 'cubic-bezier(.25,1.500,.45,1)', fill: 'backwards' }); [].forEach.call(b.querySelectorAll('.mo7 i'), function (m, k) { m.animate([{ translate: '0 -60px', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 260, delay: 60 + i * 35 + k * 28, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'backwards' }); }); });
    }
    var DIA = function (d) { return S3[new Date(d + 'T12:00:00Z').getUTCDay()] + ', ' + br(d) + '/' + d.slice(0, 4); };
    var campoD = function (id, rot, d, min, max) { return '<label class="cm7"><small>' + rot + '</small><b id="' + id + 'b">' + DIA(d) + '</b>' + SE + '<input type="date" id="' + id + '" value="' + d + '"' + (min ? ' min="' + min + '"' : '') + (max ? ' max="' + max + '"' : '') + '></label>'; };
    var abreD = function (i) { i.onclick = function () { try { i.showPicker(); } catch (_) {} }; };
    var mask = function (i, f) { i.oninput = function () { var t = i.value.replace(/[^\d,]/g, ''), p = t.split(','), a = p[0].replace(/^0+(?=\d)/, '').slice(0, 9); i.value = a.replace(/\B(?=(\d{3})+$)/g, '.') + (p.length > 1 ? ',' + p[1].slice(0, 2) : ''); f(); }; i.onfocus = function () { i.select(); }; }, val = function (i) { return +i.value.replace(/\./g, '').replace(',', '.') || 0; }, doc = function (v) { return v ? (Math.round(v * 100) / 100).toLocaleString('pt-BR', { minimumFractionDigits: v % 1 > .004 && v % 1 < .996 ? 2 : 0, maximumFractionDigits: 2 }) : ''; };
    var TX = [.035, .011, .0038, 0], tx = function (r) { return r ? String(+(r * 100).toFixed(2)).replace('.', ',') + '%' : 'Sem IOF'; };

    // registrar ou corrigir: total em reais, dólares, dia e IOF. O resto é conta
    // cada plano tem um sentido só (28/12, Diego): quem envia registra compras, quem recebe registra recebimentos. Contrato do outro sentido não entra
    function registra(b, idx, pre) { // pre = o dólar que a pessoa já tinha, vindo da conta em reais
      var txt = '', lido = null, nao = '';
      var ja = idx != null ? E.ok[idx] : null, S = ja ? Object.assign({}, ja) : { rs: 0, usd: US ? Math.round(parte()) : 0, r: T.r, em: o.hoje }; if (!ja && !US) S.rs = Math.round(parte()); if (pre) Object.assign(S, pre);
      o.folha(b, ja ? ordem(idx) + ' ' + nomeC : K9 ? REC ? 'Já recebi parte' : 'Já tenho parte' : 'Anotar ' + nomeC, function (m, ctl) {
        m.innerHTML = '<div class="n-num"><small>' + (K9 ? 'Quantos dólares' : REC ? 'Dólares enviados' : 'Dólares comprados') + '</small><label class="gr7"><span>' + U9 + '</span><input type="text" inputmode="decimal" id="vu7" autocomplete="off" placeholder="0" value="' + doc(S.usd) + '"></label></div><div id="dv7w"></div><h2 class="n-sec">Detalhes</h2>'
          + '<div class="ca7"><label class="cm7"><small>' + (REC ? K9 ? 'Quanto entrou em reais' : 'Entrou em reais' : K9 ? 'Quanto saiu em reais' : 'Saiu em reais') + '</small><span>R$<input type="text" inputmode="decimal" id="vr7" autocomplete="off" placeholder="' + (K9 ? 'Pôr valor' : 0) + '" value="' + doc(S.rs) + '"></span></label>' + campoD('vd7', K9 ? 'Em que dia' : 'Dia', S.em, '', o.hoje) + '</div>'
          + (o.leImagem ? '<label class="pr7" id="pr7f">' + CL + '<span>Mandar o contrato<small>Print, foto ou PDF. Não sai do aparelho.</small></span><input type="file" accept="image/*,application/pdf,.pdf" id="fi7" aria-label="Escolher print, foto ou PDF"></label>' : '')
          + '<div class="io7" id="io7"><span>' + (REC ? T.r ? 'IOF descontado' : 'IOF' : 'IOF que está dentro do total') + '</span>' + (REC ? '' : '<div class="n-seg" role="radiogroup" aria-label="IOF">' + TX.map(function (r) { return '<button role="radio" data-r="' + r + '">' + tx(r) + '</button>'; }).join('') + '</div>') + '<p id="ip7"></p>' + (REC ? '<button class="nd7" data-nd hidden></button>' : '<button class="nd7" data-mi>Mudar</button>') + '</div><div class="ta7" id="ta7"></div><button class="bt7" data-g>Guardar</button>' + (ja ? '<button class="lk7" data-x7>Apagar</button>' : '');
        var g = function (q) { return m.querySelector(q); }, aviso = function () { // devolve 1 quando o documento já foi guardado: contar duas vezes estragaria a média
          var h = nao, ja9 = S.p && lido && E.ok.some(function (k) { return k !== ja && k.em === S.em && Math.abs(k.usd - S.usd) < .01 && Math.abs(k.rs - S.rs) < .02; });
          if (ja9) h = 'Este documento já está guardado.'; else if (lido && lido.sim) h = 'Parece uma simulação. Guarde só se ' + (REC ? 'o dinheiro entrou.' : 'a compra foi feita.'); else if (lido && !lido.lado) h = 'O documento não diz se o dinheiro saiu ou entrou. Guarde só se for ' + (REC ? 'um recebimento.' : 'uma compra.');
          g('#dv7w').innerHTML = h ? '<span class="av7">' + h + '</span>' : ''; return ja9;
        }, pinta = function () {
          S.rs = val(g('#vr7')); S.usd = val(g('#vu7')); [].forEach.call(m.querySelectorAll('[data-r]'), function (x) { x.setAttribute('aria-checked', !S.iof && +x.dataset.r === S.r); }); g('#ip7').textContent = S.iof ? 'IOF que está no documento: R$\u00a0' + doc(S.iof) + '.' : REC ? (S.sem ? (S.r ? 'O documento não mostra o IOF. Descontei 0,38% dos R$\u00a0' + doc(S.sem) + '.' : 'Usei o valor em reais do documento, sem IOF.') : S.r ? '0,38%, igual para toda entrada de recursos.' : T.r ? 'Guardado sem IOF.' : 'Exportação não tem IOF.') : S.sem && !S.r ? 'O documento não traz IOF.' : S.r === T.r ? 'É a mais comum neste caso. Confira no comprovante.' : '';
          if (g('[data-nd]')) { g('[data-nd]').hidden = !S.sem || !!S.iof || !T.r; g('[data-nd]').textContent = S.r ? 'Usar o valor do documento' : 'Descontar 0,38%'; }
          g('#io7').classList.toggle('dc7', !!S.iof); m.classList.toggle('jl7', !!(S.rs && S.usd)); var c = conta(S.rs, S.usd, S.r, REC, S.iof), t = cot(S.em), el7 = g('#ta7'), h = '', ruim = c && t && (c.cada > t.v * 1.300 || c.cada < t.v * .75); g('[data-g]').classList.toggle('ap', !c || ruim); g('[data-g]').setAttribute('aria-disabled', !c || !!ruim);
          if (!c) h = '<small>' + (REC ? 'Ponha quanto entrou e quantos dólares vieram.' : 'Ponha quanto saiu e quantos dólares vieram.') + '</small>';
          else if (ruim) h = '<small>Cada dólar daria</small><b>R$ ' + o.n3(c.cada) + '</b><p>Está longe do dólar desse dia, que foi ' + o.n3(t.v) + '. Confira os dois valores.</p>';
          else { var p = t ? (REC ? 1 - c.cada / t.v : c.cada / t.v - 1) * 100 : 0; h = '<small>' + (REC ? 'Cada dólar rendeu' : 'Cada dólar saiu por') + '</small><b>R$ ' + o.n3(c.cada) + '</b>' + (c.iof >= .5 ? '<div>IOF<b>R$ ' + doc(c.iof) + '</b></div><div>Sem o IOF, cada dólar<b>' + o.n3(c.sem) + '</b></div>' : '') + (t ? '<div>' + t.n + '<b>' + o.n3(t.v) + '</b></div>' + (p > .05 ? '<p>' + (REC ? 'Ficou ' : 'Saiu ') + p.toFixed(1).replace('.', ',') + '% ' + (REC ? 'abaixo' : 'acima') + ' do dólar desse dia, contando tudo: R$\u00a0' + mil(Math.abs(c.cada - t.v) * S.usd) + '.</p>' : '') : ''); }
          el7.innerHTML = h; el7.classList.toggle('so7', !c); if (aviso()) { g('[data-g]').classList.add('ap'); g('[data-g]').setAttribute('aria-disabled', true); } ctl.ajusta();
        };
        mask(g('#vr7'), function () { pinta(); }); mask(g('#vu7'), function () { pinta(); }); abreD(g('#vd7')); g('#vd7').onchange = function (e) { var v = e.target.value; if (!v) return; if (v > o.hoje) { v = o.hoje; e.target.value = v; o.diz('Esse dia ainda não chegou.'); } S.em = v; g('#vd7b').textContent = DIA(v); pinta(); };
        // o que foi lido entra nos campos. Contrato do sentido contrário não preenche nada e diz onde ele entra
        var L = g('#pr7f'), diz = function (a, b) { L.querySelector('span:not(.n-i)').innerHTML = a + '<small>' + b + '</small>'; ctl.ajusta(); }, li = function (id) { var c = g(id).closest('label'); if (!c.querySelector('.ck9')) c.insertAdjacentHTML('beforeend', VI); };
        function poeDoc() {
          var x = lePrint(txt, o.hoje), q = []; [].forEach.call(m.querySelectorAll('label .ck9'), function (k) { k.remove(); }); lido = null; if (S.p) { g('#vr7').value = g('#vu7').value = ''; S.iof = S.sem = S.p = 0; S.r = T.r; }
          if (x.moeda) { diz('Este documento é em ' + ({ EUR: 'euro', GBP: 'libra', CNY: 'yuan', JPY: 'iene' }[x.moeda] || 'outra moeda'), 'O dólar médio soma só dólar. Não preenchi nada.'); return pinta(); }
          var la = x.lado || ''; if (la && (la === 'recebe') !== REC) { nao = REC ? 'Mande este arquivo num plano de compra ou envio. Aqui entram só recebimentos.' : 'Mande este arquivo num plano de recebimento. Aqui entram só compras e envios.'; diz('Este contrato é de ' + (REC ? 'envio' : 'recebimento'), 'Não guardei nada dele.'); return pinta(); }
          if (!la) x = lePrint(txt, o.hoje, REC ? 'recebe' : 'paga'); S.iof = S.sem = 0; S.r = T.r;
          if (x.rs) { g('#vr7').value = doc(x.rs); q.push('reais'); li('#vr7'); } if (x.usd) { g('#vu7').value = doc(x.usd); q.push('dólares'); li('#vu7'); } else if (x.rs) g('#vu7').value = ''; if (x.em) { S.em = x.em; g('#vd7').value = x.em; g('#vd7b').textContent = DIA(x.em); q.push('dia'); li('#vd7'); }
          if (x.iof) { S.iof = x.iof; q.push('IOF'); } else if (x.par) { S.sem = REC ? x.rs : 1; if (REC) { x.rs = Math.round(x.rs * (1 - S.r) * 100) / 100; g('#vr7').value = doc(x.rs); } else S.r = 0; } if (x.usd || x.rs) { S.p = 1; lido = { lado: la, sim: x.sim }; } if (o.conta && x.par) o.conta('plano/leu-documento');
          diz(q.length ? 'Achei ' + q.join(', ').replace(/, ([^,]*)$/, ' e $1') : 'Não consegui ler os valores', q.length ? (x.rs && x.usd ? 'Confira abaixo antes de guardar.' : 'Complete o que faltou.') : 'Tente outro arquivo ou preencha abaixo.'); pinta();
        }
        if (g('#fi7')) g('#fi7').onchange = function (e) { var f = e.target.files[0]; if (!f) return; L.classList.add('lendo'); txt = nao = ''; lido = null; pinta(); diz('Lendo o documento', 'Pode levar alguns segundos na primeira vez.');
          o.leImagem(f).then(function (t) { if (!m.isConnected) return; L.classList.remove('lendo'); txt = t; poeDoc(); }, function (e) { L.classList.remove('lendo'); diz(e && e.name === 'PasswordException' ? 'Este PDF tem senha' : 'Não consegui ler este arquivo', e && e.name === 'PasswordException' ? 'Mande um print dele ou preencha abaixo.' : 'Preencha os dois valores abaixo.'); }); e.target.value = ''; };
        m.onclick = function (e) { var t = e.target.closest('button'); if (!t) return; if ('mi' in t.dataset) { S.r = Math.abs(S.iof / (S.rs - S.iof) - .035) < .002 ? .035 : T.r; S.iof = 0; return pinta(); } if ('nd' in t.dataset) { S.r = S.r ? 0 : T.r; g('#vr7').value = doc(Math.round(S.sem * (1 - S.r) * 100) / 100); return pinta(); } if (t.dataset.r) { S.r = +t.dataset.r; S.iof = S.sem = 0; return pinta(); }
          if ('x7' in t.dataset) { E.ok.splice(idx, 1); E.n = Math.max(E.n, E.ok.length + 1); acerta(1); guarda(); ctl.fecha(); painel(); return o.diz('Apagado. Refiz o que falta.'); }
          if ('g' in t.dataset) { if (t.getAttribute('aria-disabled') === 'true') { (S.rs ? g('#vu7') : g('#vr7')).focus(); return; } var r = { rs: S.rs, usd: S.usd, r: S.r, em: S.em }; if (S.id) r.id = S.id; if (S.iof) r.iof = S.iof; if (ja) E.ok[idx] = r; else { E.ok.push(r); E.ds.shift(); } if (pre) { E.b = E.bc = 0; E.bi = null; } E.ok.sort(function (a, b) { return a.em < b.em ? -1 : a.em > b.em ? 1 : 0; }); E.n = E.ok.length + (tudo() ? 0 : Math.max(1, E.ds.length)); acerta(1); guarda(); ctl.fecha(); painel(); if (o.conta) o.conta('plano/registrou'); o.diz(passou() ? 'Guardado. Passou ' + passou() + ' do seu objetivo.' : tudo() ? (REC ? 'O dinheiro todo já entrou.' : 'Todos os dólares na mão.') : 'Guardado. Falta' + (falta() > 1 ? 'm ' : ' ') + un(falta()) + '.'); } };
        pinta();
      });
    }
    // muda o dia de uma compra que falta: entende fim de semana, feriado e o prazo
    function mudaDia(b, i) {
      var n = E.ok.length, d = E.ds[i].d; o.folha(b, ordem(n + i) + ' ' + nomeC, function (m, ctl) { var pinta = function () {
        var z = dia(d, o.hoje, o.venc, 1), rep = E.ds.some(function (x, j) { return j !== i && x.d === d; }), tx = z.q === 'eua' ? 'É feriado nos EUA (' + z.por + '). O dólar pode só andar no dia seguinte.' : z.q === 'fechado' ? 'Cai num ' + z.por + ', e o câmbio não funciona.' : z.q === 'depois' ? 'Passa do dia ' + T.dia + ', ' + br(o.venc) + '.' : z.q === 'passou' ? 'Esse dia já passou.' : z.q === 'justo' ? 'Fica em cima da hora. Se algo atrasar, não sobra um dia útil.' : rep ? 'Já tem outra marcada nesse dia.' : '';
        var j = E.ds.map(function (x, k) { return k === i ? d : x.d; }).sort(), pos = j.indexOf(d), ant = j[pos - 1] || (E.ok.length ? E.ok[E.ok.length - 1].em : ''), dep = j[pos + 1];
        refaz9(m, '<div class="n-num"><b>' + un(parte()) + '</b><p>Hoje, ' + outra(parte()) + '</p></div><div class="ca7">' + campoD('vm7', 'Dia marcado', d, o.hoje, o.venc) + '</div>' + (tx ? '<span class="av7">' + tx + (z.usa ? '<button data-u7="' + z.usa + '">Usar ' + DIA(z.usa).slice(0, -5) + '</button>' : '') + '</span>' : '') + '<ul class="md7">' + (ant ? '<li>Depois da anterior<b>' + entre(ant, d) + ' dias</b></li>' : '') + '<li>Antes ' + (dep ? 'da próxima' : T.dia) + '<b>' + entre(d, dep || o.venc) + ' dias</b></li></ul><button class="bt7' + (z.ok ? '' : ' ap') + '" data-s7 aria-disabled="' + !z.ok + '">Guardar o dia</button><button class="lk7" data-j7>Já ' + (REC ? 'recebi' : K9 ? 'tenho esta parte' : 'comprei') + ', anotar</button>', '#vm7');
        var c = m.querySelector('#vm7'); abreD(c); c.onchange = function () { if (c.value) { d = c.value; pinta(); } }; ctl.ajusta(); }; pinta();
        m.onclick = function (e) { var t = e.target.closest('button'); if (!t) return; if (t.dataset.u7) { d = t.dataset.u7; return pinta(); } if ('j7' in t.dataset) return ctl.depois(function () { registra($('[data-reg]') || b); }); if ('s7' in t.dataset && t.getAttribute('aria-disabled') !== 'true') { E.ds[i] = { d: d, f: 1 }; E.ds.sort(function (a, b) { return a.d < b.d ? -1 : 1; }); guarda(); ctl.fecha(); folhas(0); o.diz('Dia guardado: ' + br(d) + '.'); } }; });
    }
    // muda a data do objetivo e mostra, antes de guardar, tudo o que muda junto
    function mudaData(b) {
      var d = o.venc; o.folha(b, 'Mudar a data', function (m, ctl) { var pinta = function () {
        var z = d < o.hoje ? { q: 'passou' } : T.por ? { q: 'ok', ok: 1 } : dia(d, o.hoje), nd = entre(o.hoje, d), novas = z.q !== 'passou' && E.ds.length ? refaz(E.ds, E.ds.length, o.hoje, d) : [], ut = nd > 0 ? F.uteis(soma(o.hoje, 1), d, 'BR') : 0, f30 = soma(d, -30);
        refaz9(m, '<div class="ca7">' + campoD('vt7', 'Dia ' + T.dia, d, o.hoje) + '</div>' + (z.q === 'fechado' || z.q === 'eua' ? '<span class="av7">' + (z.q === 'eua' ? 'É feriado nos EUA (' + z.por + '). O dólar pode só andar no dia seguinte.' : 'Cai num ' + z.por + ', e o câmbio não funciona.') + '<button data-u7="' + z.usa + '">Usar ' + DIA(z.usa).slice(0, -5) + '</button></span>' : z.q === 'passou' ? '<span class="av7">Esse dia já passou.</span>' : '')
          + (z.q === 'passou' ? '' : '<ul class="md7"><li>Faltam<b>' + nd + (nd === 1 ? ' dia, ' : ' dias, ') + ut + (ut === 1 ? ' útil' : ' úteis') + '</b></li>' + (novas.length && !K9 ? '<li>' + (REC ? 'Recebimentos que faltam' : 'Compras que faltam') + '<b>' + novas.map(function (x) { return br(x.d); }).join(', ') + '</b></li>' : '') + '<li>' + (K9 ? 'Deixar tudo pronto' : 'Preparar com antecedência') + '<b>' + (f30 > o.hoje ? 'até ' + br(f30) : 'desde já') + '</b></li></ul>' + (K9 && novas.length ? '<div class="da7"><b>' + (novas.length > 1 ? 'Datas' : 'Data') + ' para ' + (REC ? 'receber' : novas.length > 1 ? 'as suas partes' : 'a sua parte') + '</b><div>' + novas.map(function (x) { return folhinha(x.d); }).join('') + '</div></div>' : ''))
          + '<button class="bt7' + (z.q === 'passou' ? ' ap' : '') + '" data-s7>Guardar a data</button><button class="lk7" data-v7>Mudar o valor ou o objetivo</button>', '#vt7'); var c = m.querySelector('#vt7'); abreD(c); c.onchange = function () { if (c.value) { d = c.value; pinta(); } }; ctl.ajusta(); }; pinta();
        m.onclick = function (e) { var t = e.target.closest('button'); if (!t) return; if (t.dataset.u7) { d = t.dataset.u7; return pinta(); } if ('v7' in t.dataset) return o.mudar(b, d >= o.hoje ? d : ''); if ('s7' in t.dataset && d >= o.hoje) { ctl.fecha(); if (d !== o.venc) o.poeData(d); } }; });
    }

    // ---------- gastos ----------
    function gastos(p) {
      var S = gSoma(), tt = gTot(), so = T.gm === 'soma', base = so ? tt + S : Math.max(tt, S), li = tt - S, k = 0, seg = '';
      if (so) seg = '<i style="--v:' + tt / base + ';--k:#33486E"></i>';
      var tl = T.g.map(function (g, i) { var x = E.g[g[0]]; if (x && !x.p) seg += '<i style="--v:' + gVal(x) / base + ';--k:' + CR[i] + '"></i>'; return '<button data-gt="' + g[0] + '" class="' + (x ? 'on' : '') + '">' + img(g[1]) + '<span>' + (x && x.n ? limpo(x.n) : g[2]) + '</span><small>' + (x ? (x.p ? 'já pago' : '<i style="--k:' + CR[i] + '"></i>' + (mil(gVal(x)).length > 6 ? mil(gVal(x)) : gun(gVal(x)))) : K9 ? 'Pôr valor' : '+ valor') + '</small></button>'; }).join('');
      var pcs = T.g.reduce(function (a, g) { var x = E.g[g[0]]; return a + (x && !x.p && x.pc || 0); }, 0), pi = REC && US && S ? empata(o.valor, S - pct(tt, pcs), pcs) : 0;
      p.innerHTML = '<section class="ga7"><h2 class="h7">' + (REC ? 'Para onde vai o dinheiro' : so ? 'Quanto custa tudo' : 'Previsão de gastos') + '</h2><p class="s7">' + (S || Object.keys(E.g).length ? 'Toque para mudar um valor.' : REC ? 'Toque no que esse dinheiro precisa pagar.' : so ? 'Toque no que entra por cima do valor ' + T.gu + '.' : K9 ? 'O que esses dólares vão pagar?' : 'Toque no que esses dólares vão pagar.') + '</p>' + (S ? '<div class="bg7" aria-hidden="true">' + seg + '</div>' : '') + '<div class="gg7' + (T.g.length === 6 ? ' tr' : '') + '">' + tl + '</div>'
        + (so ? '<div class="sb7"><small>Tudo somado</small><b>' + gun(tt + S) + '</b><p>' + (S ? 'Cada ' + (gU ? U9 + ' 1' : 'R$ 1') + ' ' + T.gu + ' vira ' + (gU ? U9 + ' ' : 'R$ ') + (1 + S / tt).toFixed(2).replace('.', ',') + ' com tudo.' : 'Hoje, só o valor ' + T.gu + '.') + '</p></div>'
          : li < -1 ? '<div class="sb7 ex"><small>' + (REC ? 'Com o dólar em ' + o.n3(o.preco) + ', faltam' : 'Passou do valor ' + T.dia) + '</small><b>' + gun(-li) + '</b><p>' + (REC ? (pi ? 'Para cobrir tudo, o dólar precisaria estar em ' + o.n3(pi) + '.' : 'O que você marcou passa do que vai entrar.') : 'Os gastos somam ' + gun(S) + '.') + '</p>' + (REC ? '' : '<button class="bt7" data-sobe>Subir o valor para ' + gun(S) + '</button>') + '</div>'
            : '<div class="sb7"><small>' + (li < 1 ? 'Tudo com destino' : 'Falta dar destino a') + '</small><b>' + gun(li) + '</b><p>' + (REC ? (pi ? 'Dá para pagar tudo com o dólar até ' + o.n3(pi) + '.' : S && US ? 'O que é porcentagem acompanha o dólar.' : 'Marque os gastos e veja até que dólar a conta fecha.') : S ? 'Do total de ' + gun(tt) + ' do seu plano.' : 'Nada marcado ainda.') + '</p></div>') + (T.por ? '<div class="n-li dd7"><span class="n-t"><b id="pl7"></b><small><span id="pd7"></span><span id="pr7"></span></small></span><div class="st7" role="group" aria-label="Quantos ' + T.por[1] + '"><button data-dv="-1" aria-label="Menos">−</button><span id="dv7"></span><button data-dv="1" aria-label="Mais">+</button></div></div>' : '') + '</section>';
    }
    function gasto(b, k) {
      var g = T.g.filter(function (x) { return x[0] === k; })[0], x = E.g[k] || {}, pg = !!x.p, pu = (PU[o.tipo] || {})[k], pc = pu && pu.pc, du = DUR[o.tipo], por = pu && (x.u || x.pc) ? 1 : 0, q = x.q || (pu && !pc ? cabem(o.tipo, k, E.dv) || +pu[4] || 1 : 1), L = [x.v ? gVal(x) : 0, (pc ? x.pc : x.u) || 0]; // L = o que foi escrito em cada jeito: [no total, por unidade ou em %]
      var un2 = function (v) { return gun(v).replace(mil(v), doc(v) || '0'); }, qt = function (n) { return n + ' ' + pu[n === 1 ? 0 : 1]; }, p2 = function (v) { return (Math.round(v * 100) / 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }); }, tot = function (v) { return pc ? pct(gTot(), v) : vezes(v, q); };
      o.folha(b, (K9 ? img(g[1], 'ti9') : '') + (k === 'outro' ? 'Outro gasto' : g[2]), function (m, ctl) {
        m.innerHTML = (pu ? '<div class="n-seg sg7" role="radiogroup" aria-label="Como anotar"><button role="radio" data-por="0">No total</button><button role="radio" data-por="1">' + (pc ? 'Em porcentagem' : 'Por ' + pu[0]) + '</button></div>' : '')
          + '<div class="n-nm gg9"><div class="n-num"><small id="gl7"></small><label><span id="gs7"></span><input type="text" inputmode="decimal" id="gv7" autocomplete="off" placeholder="0" aria-labelledby="gl7"></label><p class="s7" id="gc7" role="status"></p></div>' + (K9 ? '' : img(g[1])) + '</div>' + (K9 || pu ? '<div class="n-hz" id="gh7"></div>' : '')
          + (pu && !pc ? '<div class="n-li qt7" id="gq7"><span class="n-t"><b>' + pu[2] + '</b><small id="gd7" role="status"></small></span><div class="st7" role="group" aria-label="' + pu[2] + '"><button data-q="-1" aria-label="Menos">−</button><span id="gn8"></span><button data-q="1" aria-label="Mais">+</button></div><button class="lk7" data-dvm hidden></button></div>' : '')
          + '<div class="ca7">' + (k === 'outro' ? '<label class="cm7"><small>O que é</small><span><input type="text" id="gn7" maxlength="16" autocapitalize="sentences" autocomplete="off" placeholder="Ex.: presente" value="' + limpo(x.n || '') + '"></span></label>' : '') + '</div>' + (!REC && T.gm !== 'soma' ? '<button class="cb7" role="switch" aria-checked="' + pg + '" data-pg><span>Já está pago<small>Não sai dos dólares ' + T.dia + '</small></span><i class="n-sw"></i></button>' : '') + '<button class="bt7" data-g>Guardar</button>' + (x.v ? '<button class="lk7" data-x7>Tirar</button>' : '');
        var $m = function (s) { return m.querySelector(s); }, i = $m('#gv7');
        var c = function () { var v = val(i), lim = REC ? 100 : 999; if (por && pc && v > lim) { v = lim; i.value = lim; } var tt = por ? tot(v) : v, hj = REC ? (US ? 'São ' + us(tt / o.preco) + ' no dólar de agora.' : '') : 'Hoje, ' + outra(tt) + '.'; L[por] = v; i.style.width = por && pc ? Math.max(1, i.value.replace(',', '').length) * .58 + (/,/.test(i.value) ? .26 : 0) + .06 + 'em' : '';
          $m('#gc7').innerHTML = !v ? (por && L[0] ? (pc ? un2(L[0]) + ' no total são ' + p2(L[0] / gTot() * 100) + '% ' + pc + '.' : un2(L[0]) + ' no total dá ' + un2(L[0] / q) + ' por ' + pu[0] + '.') : '') : (por ? '<b>' + un2(tt) + (pc ? ' de ' + gun(gTot()) : ' em ' + qt(q)) + '</b>' : '') + hj;
          if (!por || pc) return; var ca = du ? cabem(o.tipo, k, E.dv) : 0, d = k === 'hotel' ? q + 1 : q, ps = ca && q > ca, l = $m('[data-dvm]'), h = l.hidden; $m('#gn8').textContent = q; $m('[data-q="-1"]').disabled = q <= 1; $m('#gq7').classList.toggle('ps7', !!ps);
          $m('#gd7').textContent = !ca ? '' : ps ? (q - ca) + ' a mais que ' + du[1] : du[0] + ' de ' + E.dv + ' ' + T.por[E.dv === 1 ? 0 : 1]; l.hidden = !ps; if (ps) l.textContent = 'Mudar ' + du[1] + ' para ' + d + ' ' + T.por[d === 1 ? 0 : 1]; if (h !== l.hidden) ctl.ajusta(); };
        var modo = function () { if (pu) { [].forEach.call(m.querySelectorAll('[data-por]'), function (z) { z.setAttribute('aria-checked', +z.dataset.por === por); }); if (!pc) $m('#gq7').hidden = !por; $m('.gg9').classList.toggle('po7', !!por); $m('.gg9').classList.toggle('pc7', !!(por && pc)); }
          $m('#gs7').textContent = por && pc ? '%' : gU ? U9 : 'R$'; $m('#gl7').textContent = por ? (pc ? 'Porcentagem ' + pc : 'Quanto por ' + pu[0]) : T.por && T.por[0] === 'mês' && k !== 'voo' ? 'Quanto, no período todo' : 'Quanto deve custar'; i.value = por && pc ? L[1] ? p2(L[1]) : '' : doc(L[por]);
          var hz = $m('#gh7'); if (hz) { hz.hidden = !!(por && pc); hz.innerHTML = hz.hidden ? '' : (por ? pu[3].map(function (v) { return gU ? v : v * 5; }) : o.valor < 30000 ? [500, 1000, 2000, 3000] : [1000, 5000, 10000, 20000]).map(function (v) { return '<button data-vv="' + v + '">' + (v < 1000 || por ? mil(v) : v / 1000 + ' mil') + '</button>'; }).join(''); } c(); };
        mask(i, c); modo(); ctl.ajusta();
        m.onclick = function (e) { var t = e.target.closest('button'); if (!t) return; if (t.dataset.vv) { i.value = doc(+t.dataset.vv); return c(); } if ('pg' in t.dataset) { pg = !pg; t.setAttribute('aria-checked', pg); return; } if ('x7' in t.dataset) { delete E.g[k]; guarda(); ctl.fecha(); return painel(); }
          if (t.dataset.por) { if (+t.dataset.por === por) return; if (por && L[1]) L[0] = tot(L[1]); por = +t.dataset.por; modo(); return ctl.ajusta(); }
          if (t.dataset.q) { q = Math.max(1, Math.min(365, q + +t.dataset.q)); return c(); }
          if ('dvm' in t.dataset) { E.dv = Math.min(365, k === 'hotel' ? q + 1 : q); guarda(); numeros(); return c(); }
          if ('g' in t.dataset) { var v = val(i), n = $m('#gn7'); if (!v) return i.focus(); E.g[k] = !por ? { v: v } : pc ? { v: tot(v), pc: v } : { v: tot(v), u: v, q: q }; if (pg) E.g[k].p = 1; if (n && n.value.trim()) E.g[k].n = n.value.trim(); guarda(); ctl.fecha(); painel(); } }; });
    }

    el.innerHTML = '<div class="co9 vg7 e7">' + bilhete() + '</div><div class="co9 vg7 d7"><div class="ab7" id="ab7" role="group" aria-label="Partes do plano"></div><div class="ve8" id="ve8"></div><div class="sh8" id="sh8" role="dialog" aria-labelledby="ti8"><div class="cs8"><h2 id="ti8"></h2><button data-volta aria-label="Fechar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="ro8" id="ro8"><div id="pn7"></div></div></div>' + (o.ate ? '<button class="n-li n-1" data-cal>' + (K9 ? o.ic('agenda') : NC('<rect x="4" y="5" width="16" height="15" rx="2.500"/><path d="M4 10h16M8 3v4M16 3v4"/>')) + '<span class="n-t"><b>Datas ' + T.ate + '</b><small>' + o.ate + '</small></span>' + SE + '</button>' : '') + '</div>'; var pede = raizJ.SpotViagem.pede; raizJ.SpotViagem.pede = 0; if (pede && pede !== 'aqui') { E.ab = pede === 'gastos' ? 'ga' : 'co'; FOCO = o.tipo; } painel(); arrasta($('#pn7')); puxa8(); $('#ve8').onclick = function () { foca(0); }; if (pede === 'aqui') registra(el); else if (pede && pede !== 'gastos') setTimeout(function () { var b = $('[data-reg]'); if (!b) return; if (b.scrollIntoView) b.scrollIntoView({ block: 'center' }); if (pede === 'registrar') registra(b); }, o.calmo ? 30 : 260);
    el.onclick = function (e) {
      var b = e.target.closest('button'); if (!b || !el.contains(b)) return; var z = b.dataset;
      if (b.id === 'plv') return mudaData(b); if ('cal' in z) return o.calendario();
      if (z.dv) { E.dv = Math.max(1, Math.min(365, E.dv + +z.dv)); numeros(); guarda(); return; }
      if (z.vn) { E.n = Math.max(E.ok.length + 1, Math.min(E.n + +z.vn, lim())); acerta(1); folhas(1); guarda(); return abas(); }
      if ('volta' in z) return foca(0);
      if (z.ab) { var fo = FOCO === o.tipo || larga(); if (E.ab === z.ab && fo) return; if (!fo) { if (E.ab !== z.ab) sel = desf = vs = conf = null; E.ab = z.ab; guarda(); return foca(1); } E.ab = z.ab; sel = desf = vs = conf = null; guarda(); return painel(1); }
      if ('nu' in z) { var c7 = $('#ab7 [data-ab=co]'); return c7 && c7.click(); } if ('reg' in z) return registra(b); if ('an' in z) return anotado(b); if (z.et) return mudaDia(b, +z.et); if (z.ok) return registra(b, +z.ok);
      if (z.gt) return gasto(b, z.gt); if ('sobe' in z) return o.poeValor(Math.ceil(gSoma()));
      if (z.o) { if ($('#pn7').arrastou) return; return tarefa(b, z.o); } if (z.rv) return tarefa(b, z.rv);
      if ('al' in z) return o.alerta(b); if ('ver' in z) return verDentro(b); if ('lista' in z) return o.lista(b); if (z.fs) { vs = +z.fs; conf = sel = desf = null; return painel(1); } if ('segue' in z) { vs = conf = sel = desf = null; return painel(1); }
      if ('desf' in z) { o.marca(desf, false); sel = desf; desf = conf = null; return painel(); } if ('fechar' in z) return fecha(); if ('abrir' in z) { E.fim = 0; guarda(); return painel(1); }
    };
  }
  raizJ.SpotViagem = { monta: monta, datas: datas, conta: conta, cabem: cabem, vezes: vezes, pct: pct, empata: empata, resumoG: resumoG, trocaMoeda: trocaMoeda, unidades: PU, dia: dia, refaz: refaz, viva: refaz9, lePrint: lePrint, num: num, tipos: TP, recip: RC, pede: 0 }; // pede = 'registrar' (ou 'compras') abre o Plano direto nas compras, 'gastos' nos gastos; 'aqui' só abre a folha de anotar, sobre a tela em que a pessoa está
})(typeof window !== 'undefined' ? window : globalThis);
