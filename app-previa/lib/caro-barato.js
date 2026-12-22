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
  // leitura do último dia (ou de `dia`, quando a pessoa toca no aviso dele)
  function ler(pontos, dia) {
    var p = limpos(pontos), i = p.length - 1;
    if (dia) { i = -1; p.forEach(function (x, k) { if (x.d === dia) i = k; }); }
    if (i < 0) return null;
    var h = p[i], ini = (+h.d.slice(0, 4) - 1) + h.d.slice(4), ano = p.slice(0, i + 1).filter(function (x) { return x.d > ini; });
    var rec = recorde(p, i);
    if (ano.length < 200 && !rec) return null; // sem um ano de dados não dá para dizer se está caro
    var serie = rec ? p.slice(i - JANELA, i + 1) : ano, min = serie[0], max = serie[0];
    serie.forEach(function (x) { if (x.v < min.v) min = x; if (x.v > max.v) max = x; });
    var pos = ano.filter(function (x) { return x.v < h.v; }).length / ano.length;
    var nivel = ano.length < 200 ? null : pos >= 2 / 3 ? 'caro' : pos <= 1 / 3 ? 'barato' : 'normal';
    return { d: h.d, v: h.v, recorde: rec, nivel: nivel, pos: pos, serie: serie, min: min, max: max };
  }
  var ROTULO = { caro: 'Caro no ano', barato: 'Barato no ano', normal: 'Normal no ano' };
  function rotulo(r) { return r && r.nivel ? ROTULO[r.nivel] : ''; }
  function apoio(r) {
    var baixo = r.nivel === 'barato', n = Math.round((baixo ? 1 - r.pos : r.pos) * 10);
    return 'Mais ' + (baixo ? 'baixo' : 'alto') + ' que em ' + (n >= 10 ? 'quase todos os' : n + ' de cada 10') + ' dias dos últimos 12 meses';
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
  raiz.SpotCaro = { daConsulta: daConsulta, juntar: juntar, ler: ler, recorde: recorde, limpos: limpos, rotulo: rotulo, apoio: apoio, JANELA: JANELA, INTERVALO: INTERVALO };
})(typeof globalThis !== 'undefined' ? globalThis : this);
