/* Compras no caminho (28/12/2026, Diego: "quando a pessoa marcar lá que fez uma compra no meio do caminho, isso vai abater do valor?").
 * Uma conta só para a Agora e o Plano. O valor que a pessoa anotou nunca muda: as compras ficam ao lado dele, em conta.compras, e o que
 * falta é a diferença. É marcação da própria pessoa, o app não compra nada.
 * compra = { id, dia: 'AAAA-MM-DD', usd, rs, iof }: usd = dólares; rs = total em reais, já com o IOF; quem recebe marca o que
 * caiu na conta. iof, r (alíquota) e lido (veio do print) são do Plano e só informam. */
(function (raiz) {
  'use strict';
  function n(x) { x = +x; return x > 0 && isFinite(x) ? x : 0; }
  function inteiro(v) { var a = Math.round(Math.abs(v) + 1e-6); return v < 0 ? -a : a; }
  function lista(c) { return (c && Array.isArray(c.compras) ? c.compras : []).filter(function (x) { return x && n(x.usd) && n(x.rs); }).sort(function (a, b) { return String(a.dia) < String(b.dia) ? -1 : 1; }); }
  function resumo(c) {
    var l = lista(c), usd = 0, rs = 0, total = n(c && c.valor), emReais = !!c && c.moeda === 'BRL';
    l.forEach(function (x) { usd += n(x.usd); rs += n(x.rs); });
    var feito = emReais ? rs : usd, falta = Math.max(0, Math.round((total - feito) * 100) / 100); if (falta < 1 || falta < total * .002) falta = 0; // arredondamento não fica devendo
    return { total: total, comprado: feito, usd: usd, pago: rs, falta: falta, medio: usd ? rs / usd : 0, n: l.length, tudo: !!l.length && total > 0 && !falta, passou: total && feito - total >= 1 && feito - total >= total * .002 ? Math.round((feito - total) * 100) / 100 : 0, // 31/12 (Diego): o objetivo não muda quando a pessoa anota mais do que ele; a tela diz quanto passou
      parte: total ? Math.min(1, feito / total) : 0 };
  }
  function falta(c) { return lista(c).length ? resumo(c).falta : n(c && c.valor); }
  // quanto o IOF pesa nas partes anotadas (1,035 = 3,5%), para pôr o mesmo peso no dólar de hoje. 0 quando alguma parte não diz o IOF
  function fator(c, recebe) {
    var pago = 0, sem = 0, l = lista(c), i;
    for (i = 0; i < l.length; i++) { var x = l[i], r = x.r, rs = n(x.rs), io = n(x.iof) || (r == null || !(r >= 0 && r < 1) ? -1 : recebe ? rs * r / (1 - r) : rs - rs / (1 + r)); if (io < 0) return 0; pago += rs; sem += recebe ? rs + io : rs - io; }
    return sem ? pago / sem : 0;
  }
  // 29/12 (Diego): "não deveria levar em consideração as outras aquisições?" Diferença da operação inteira contra ter feito tudo no
  // primeiro dia: cada parte pelo dólar do dia dela (doDia) e o que falta pelo de agora. Só o dólar: IOF e margem ficam de fora dos dois lados.
  function contando(c, ini, agora, doDia) {
    ini = n(ini); agora = n(agora); if (!ini || !agora) return 0;
    // cada linha é arredondada antes de somar: quem confere a lista na mão chega no mesmo total
    var r = resumo(c), brl = !!c && c.moeda === 'BRL', t = inteiro(brl ? r.falta / agora - r.falta / ini : r.falta * (agora - ini));
    lista(c).forEach(function (x) { var p = n(doDia(x.dia)) || ini; t += inteiro(brl ? n(x.rs) / p - n(x.rs) / ini : n(x.usd) * (p - ini)); });
    return t;
  }
  function poe(c, x) { var l = lista(c).filter(function (y) { return y.id !== x.id; }); if (n(x.usd) && n(x.rs)) l.push(Object.assign({}, x, { id: x.id || 'c' + Date.now(), usd: n(x.usd), rs: n(x.rs) })); c.compras = l; return c; }
  function tira(c, id) { c.compras = lista(c).filter(function (y) { return y.id !== id; }); return c; }
  raiz.SpotCompras = { resumo: resumo, falta: falta, contando: contando, fator: fator, inteiro: inteiro, lista: lista, poe: poe, tira: tira };
  if (typeof module !== 'undefined') module.exports = raiz.SpotCompras;
})(typeof window !== 'undefined' ? window : globalThis);
