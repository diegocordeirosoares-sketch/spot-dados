/* Compras no caminho (28/12/2026, Diego: "quando a pessoa marcar lá que fez uma compra no meio do caminho, isso vai abater do valor?").
 * Uma conta só para a Agora e o Plano. O valor que a pessoa anotou nunca muda: as compras ficam ao lado dele, em conta.compras, e o que
 * falta é a diferença. É marcação da própria pessoa, o app não compra nada.
 * compra = { id, dia: 'AAAA-MM-DD', usd, rs, iof }: usd = dólares; rs = total em reais, já com o IOF; quem recebe marca o que
 * caiu na conta. iof, r (alíquota) e lido (veio do print) são do Plano e só informam. */
(function (raiz) {
  'use strict';
  function n(x) { x = +x; return x > 0 && isFinite(x) ? x : 0; }
  function lista(c) { return (c && Array.isArray(c.compras) ? c.compras : []).filter(function (x) { return x && n(x.usd) && n(x.rs); }).sort(function (a, b) { return String(a.dia) < String(b.dia) ? -1 : 1; }); }
  function resumo(c) {
    var l = lista(c), usd = 0, rs = 0, total = n(c && c.valor), emReais = !!c && c.moeda === 'BRL';
    l.forEach(function (x) { usd += n(x.usd); rs += n(x.rs); });
    var feito = emReais ? rs : usd, falta = Math.max(0, Math.round((total - feito) * 100) / 100); if (falta < 1 || falta < total * .002) falta = 0; // arredondamento não fica devendo
    return { total: total, comprado: feito, usd: usd, pago: rs, falta: falta, medio: usd ? rs / usd : 0, n: l.length, tudo: !!l.length && total > 0 && !falta, parte: total ? Math.min(1, feito / total) : 0 };
  }
  function falta(c) { return lista(c).length ? resumo(c).falta : n(c && c.valor); }
  function poe(c, x) { var l = lista(c).filter(function (y) { return y.id !== x.id; }); if (n(x.usd) && n(x.rs)) l.push(Object.assign({}, x, { id: x.id || 'c' + Date.now(), usd: n(x.usd), rs: n(x.rs) })); c.compras = l; return c; }
  function tira(c, id) { c.compras = lista(c).filter(function (y) { return y.id !== id; }); return c; }
  raiz.SpotCompras = { resumo: resumo, falta: falta, lista: lista, poe: poe, tira: tira };
  if (typeof module !== 'undefined') module.exports = raiz.SpotCompras;
})(typeof window !== 'undefined' ? window : globalThis);
