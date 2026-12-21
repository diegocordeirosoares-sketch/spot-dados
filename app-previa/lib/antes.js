// "E se fosse antes?" (21/12, aprovado pelo Diego): quanto o mesmo valor custou em cada mês do último ano, pela média da PTAX.
// Só fato passado: não diz para onde o dólar vai. A conta em si (reais, lado, moeda) é a mesma do resto do app (contaDe, painel.js).
(function (raiz) {
  'use strict';
  var NOMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  // os 12 meses fechados antes do mês de hoje. Mês com menos de 15 dias úteis no arquivo (cortado) fica fora;
  // com menos de 6 meses inteiros, melhor não mostrar nada
  function meses(pontos, hoje) {
    var m = {}, a = +hoje.slice(0, 4), q = +hoje.slice(5, 7), de = (a - 1) + hoje.slice(4, 7), r = [];
    (pontos || []).forEach(function (x) { if (!x || !x.d || !(x.v > 0)) return; var k = x.d.slice(0, 7); if (k >= de && k < hoje.slice(0, 7)) (m[k] = m[k] || []).push(x.v); });
    for (var i = 12; i > 0; i--) {
      var n = a * 12 + q - 1 - i, k = Math.floor(n / 12) + '-' + ('0' + (n % 12 + 1)).slice(-2), v = m[k];
      if (v && v.length >= 15) r.push({ m: k, v: v.reduce(function (s, y) { return s + y; }, 0) / v.length });
    }
    return r.length >= 6 ? r : [];
  }
  // o mês para comparar: o melhor para o bolso (dólar mais baixo para quem paga, mais alto para quem recebe);
  // se hoje já está melhor que todos, o pior
  function destaque(ms, hoje, lado) {
    if (!ms.length) return null;
    var s = lado === 'recebe' ? -1 : 1, o = ms.slice().sort(function (x, y) { return (x.v - y.v) * s; });
    return (hoje - o[0].v) * s > 0 ? o[0] : o[o.length - 1];
  }
  function nome(k) { return NOMES[+k.slice(5, 7) - 1]; }
  raiz.SpotAntes = { meses: meses, destaque: destaque, nome: nome };
})(typeof window !== 'undefined' ? window : globalThis);
