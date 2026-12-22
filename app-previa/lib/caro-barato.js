// 21/12 (Diego): "O dólar está caro ou barato?". Compara a PTAX do dia com os últimos 12 meses e acha o menor/maior
// valor em 3 meses. Só diz o que já aconteceu: nunca previsão, nunca "compre". A regra do recorde é a mesma do servidor
// (worker/src/caro.js); ferramentas/teste-caro-barato.mjs confere que as duas dão igual.
(function (raiz) {
  'use strict';
  // pontos: [{ d: 'AAAA-MM-DD', v: PTAX de venda }] em ordem de data (historico/ano.json)
  var JANELA = 63;      // dias úteis: 3 meses
  var INTERVALO = 21;   // dias úteis: no máximo um aviso de cada tipo por mês
  function limpos(p) { return (Array.isArray(p) ? p : []).filter(function (x) { return x && /^\d{4}-\d{2}-\d{2}$/.test(x.d) && x.v > 1; }); }
  // 'menor' ou 'maior' quando o dia passa de todos os 63 dias úteis anteriores; senão null
  function recorde(p, i) {
    if (!(i >= JANELA) || !p[i]) return null;
    var min = Infinity, max = -Infinity;
    for (var k = i - JANELA; k < i; k++) { if (p[k].v < min) min = p[k].v; if (p[k].v > max) max = p[k].v; }
    return p[i].v < min ? 'menor' : p[i].v > max ? 'maior' : null;
  }
  // 22/12 (Diego: "por que caro, se está abaixo da máxima?"): o rótulo é só a comparação com a MÉDIA dos últimos 12 meses,
  // que a tela mostra ao lado de hoje e da máxima. Menos de 1% de distância, já arredondada como aparece, é "na média":
  // assim o rótulo nunca contradiz os números
  var PERTO = 1;
  function pct1(a, b) { return Math.round((a / b - 1) * 1000) / 10; }
  // leitura do último dia (ou de `dia`, quando a pessoa toca no aviso dele). `noAno`: sempre os 12 meses, mesmo em dia de recorde
  function ler(pontos, dia, noAno) {
    var p = limpos(pontos), i = p.length - 1;
    if (dia) { i = -1; p.forEach(function (x, k) { if (x.d === dia) i = k; }); }
    if (i < 0) return null;
    var h = p[i], ini = (+h.d.slice(0, 4) - 1) + h.d.slice(4), ano = p.slice(0, i + 1).filter(function (x) { return x.d > ini; });
    var rec = noAno ? null : recorde(p, i);
    if (ano.length < 200 && !rec) return null; // sem um ano de dados não dá para falar da média
    var serie = rec ? p.slice(i - JANELA, i + 1) : ano, min = serie[0], max = serie[0];
    serie.forEach(function (x) { if (x.v < min.v) min = x; if (x.v > max.v) max = x; });
    var media = ano.reduce(function (s, x) { return s + x.v; }, 0) / ano.length, dif = pct1(h.v, media);
    var nivel = ano.length < 200 ? null : dif >= PERTO ? 'acima' : dif <= -PERTO ? 'abaixo' : 'media';
    return { d: h.d, v: h.v, recorde: rec, nivel: nivel, media: media, dif: dif, serie: serie, min: min, max: max };
  }
  var ROTULO = { acima: 'Acima da média do ano', abaixo: 'Abaixo da média do ano', media: 'Na média do ano' };
  function rotulo(r) { return r && r.nivel ? ROTULO[r.nivel] : ''; }
  function apoio(r) {
    var n = function (x) { return Math.abs(x).toFixed(1).replace('.', ',') + '%'; }, m = pct1(r.v, r.max.v);
    return (r.nivel === 'media' ? 'Quase igual à' : n(r.dif) + ' ' + r.nivel + ' da') + ' média dos últimos 12 meses e ' + (m ? n(m) + ' abaixo da máxima' : 'na máxima');
  }
  // os três números que explicam o rótulo: o dia, a média e a máxima (se o dia é a máxima, a mínima)
  function numeros(r, hoje) {
    var pico = r.max.d === r.d;
    return [[r.d === hoje ? 'Hoje' : 'Em ' + r.d.slice(8, 10) + '/' + r.d.slice(5, 7), r.v], ['Média do ano', r.media], [pico ? 'Mínima' : 'Máxima', (pico ? r.min : r.max).v]];
  }
  // onde escrever "média" no gráfico: o ponto da linha tracejada mais longe da linha do dólar e dos outros textos.
  // linha: [[x, y]]; yM: altura da média; l, a: largura e altura do texto; caixas: [[x0, y0, x1, y1]]; devolve x e y da base
  function lugarMedia(linha, yM, l, a, caixas, x0, x1) {
    var bom = null;
    for (var x = x0; x + l <= x1; x += Math.max(2, (x1 - x0) / 120)) [-1, 1].forEach(function (s) {
      var t = s < 0 ? yM - a * 1.25 : yM + a * .25, b = t + a, livre = 1e9;
      linha.forEach(function (q) { if (q[0] > x - 6 && q[0] < x + l + 6) livre = Math.min(livre, q[1] < t ? t - q[1] : q[1] > b ? q[1] - b : -1); });
      if (caixas.some(function (c) { return x < c[2] + 6 && x + l > c[0] - 6 && t < c[3] + 4 && b > c[1] - 4; })) livre = -2;
      if (!bom || livre > bom.livre) bom = { x: x, y: b - a * .2, livre: livre };
    });
    return bom;
  }
  // resposta do servidor (/consulta) -> pontos do Banco Central: a PTAX final do dia e a do dia útil anterior (parcial não entra)
  function daConsulta(c) {
    var u = c && c.ptax && c.ptax.USD, f = u && (u.boletins || []).filter(function (b) { return b.tipo === 'final'; })[0], l = [];
    if (u && u.anterior) l.push({ d: u.anterior.dia, v: u.anterior.venda });
    if (f) l.push({ d: c.dia, v: f.venda });
    return limpos(l);
  }
  // põe no fim da lista só o que é mais novo que o último dia dela
  function juntar(p, novos) {
    var l = (Array.isArray(p) ? p : []).slice();
    limpos(novos).forEach(function (x) { if (!l.length || x.d > l[l.length - 1].d) l.push(x); });
    return l;
  }
  raiz.SpotCaro = { daConsulta: daConsulta, juntar: juntar, ler: ler, recorde: recorde, limpos: limpos, rotulo: rotulo, apoio: apoio, numeros: numeros, lugarMedia: lugarMedia, JANELA: JANELA, INTERVALO: INTERVALO };
})(typeof globalThis !== 'undefined' ? globalThis : this);
