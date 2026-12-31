// Feriados que mexem com o câmbio (13/12, pedido do Diego): Brasil, EUA e China. Europa desde 28/12, só para quem pede (o calendário).
// Brasil: dias sem câmbio (fixos, Carnaval, Sexta-feira Santa e Corpus Christi, pela data da Páscoa).
// EUA: feriados do Federal Reserve, quando os bancos americanos não liquidam dólar. Caiu no domingo, vale a segunda;
// caiu no sábado, não há folga na sexta (regra do Fed).
// China: o calendário muda todo ano e sai em novembro pelo Conselho de Estado. 2027 conferido em 12/12/2026
// (english.beijing.gov.cn, "2027 Public Holiday Schedule Announced"). Incluir 2028 quando for anunciado (nov/2027).
// Europa: cada país tem os seus; valem os seis dias em que o TARGET, o sistema de pagamentos do euro, fecha. 2027 conferido em 28/12/2026
// na lista do Banco Central Europeu (ecb.europa.eu, "Public holidays", dias com asterisco).
(function (raiz) {
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function utc(y, m, d) { return Date.UTC(y, m - 1, d); }
  function pascoa(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    return utc(y, Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1);
  }
  function brasil(y) {
    var p = pascoa(y), D = 864e5;
    return [['01-01', 'Confraternização Universal'], ['04-21', 'Tiradentes'], ['05-01', 'Dia do Trabalho'], ['09-07', 'Independência'], ['10-12', 'Nossa Senhora Aparecida'],
      ['11-02', 'Finados'], ['11-15', 'Proclamação da República'], ['11-20', 'Consciência Negra'], ['12-25', 'Natal']].map(function (x) { return { ini: y + '-' + x[0], nome: x[1] }; })
      .concat([[-48, 'Carnaval'], [-47, 'Carnaval'], [-2, 'Sexta-feira Santa'], [60, 'Corpus Christi']].map(function (x) { return { ini: iso(p + x[0] * D), nome: x[1] }; }));
  }
  // n-ésimo dia da semana (0 = domingo) do mês; n = -1 é o último
  function enesimo(y, m, dow, n) {
    if (n < 0) { var t = utc(y, m + 1, 0); while (new Date(t).getUTCDay() !== dow) t -= 864e5; return iso(t); }
    var t0 = utc(y, m, 1); while (new Date(t0).getUTCDay() !== dow) t0 += 864e5; return iso(t0 + (n - 1) * 7 * 864e5);
  }
  function eua(y) {
    var fixo = function (m, d, nome) { var t = utc(y, m, d), w = new Date(t).getUTCDay(); if (w === 6) return null; return { ini: iso(w === 0 ? t + 864e5 : t), nome: nome }; };
    return [fixo(1, 1, 'Ano-Novo'), { ini: enesimo(y, 1, 1, 3), nome: 'Martin Luther King Jr.' }, { ini: enesimo(y, 2, 1, 3), nome: 'Dia dos Presidentes' },
      { ini: enesimo(y, 5, 1, -1), nome: 'Memorial Day' }, fixo(6, 19, 'Juneteenth'), fixo(7, 4, 'Independência dos EUA'), { ini: enesimo(y, 9, 1, 1), nome: 'Dia do Trabalho' },
      { ini: enesimo(y, 10, 1, 2), nome: 'Dia de Colombo' }, fixo(11, 11, 'Dia dos Veteranos'), { ini: enesimo(y, 11, 4, 4), nome: 'Ação de Graças' }, fixo(12, 25, 'Natal')].filter(Boolean);
  }
  function europa(y) {
    var p = pascoa(y), D = 864e5;
    return [['01-01', 'Ano-Novo'], ['05-01', 'Dia do Trabalho'], ['12-25', 'Natal'], ['12-26', 'Segundo dia de Natal']].map(function (x) { return { ini: y + '-' + x[0], nome: x[1] }; })
      .concat([[-2, 'Sexta-feira Santa'], [1, 'Segunda de Páscoa']].map(function (x) { return { ini: iso(p + x[0] * D), nome: x[1] }; }));
  }
  var CHINA = {
    2026: [['2026-10-01', '2026-10-07', 'Dia Nacional (Semana Dourada)']],
    2027: [['2027-01-01', '2027-01-03', 'Ano-Novo'], ['2027-02-05', '2027-02-13', 'Ano-Novo Chinês'], ['2027-04-03', '2027-04-05', 'Qingming'],
      ['2027-05-01', '2027-05-05', 'Dia do Trabalho'], ['2027-06-09', '2027-06-09', 'Festival do Barco-Dragão'], ['2027-09-15', '2027-09-15', 'Festival do Meio do Outono'],
      ['2027-10-01', '2027-10-07', 'Dia Nacional (Semana Dourada)']]
  };
  // fins de semana em que a China trabalha para compensar (mesmo comunicado; conferido em duas fontes em 27/12/2026)
  var CHINA_REPOE = { 2027: ['2027-01-31', '2027-02-14', '2027-05-08', '2027-09-26', '2027-10-09'] };
  function china(y) { return (CHINA[y] || []).map(function (x) { return { ini: x[0], fim: x[1], nome: x[2] }; }); }
  // feriados que tocam o intervalo [de, ate] (datas AAAA-MM-DD), em ordem de data
  // a Europa só entra para quem pede, para não mudar os avisos de feriado que já existem
  function entre(de, ate, comEuropa) {
    var y0 = +de.slice(0, 4), y1 = +ate.slice(0, 4), out = [];
    for (var y = y0; y <= y1; y++) {
      brasil(y).forEach(function (f) { out.push({ pais: 'BR', ini: f.ini, fim: f.ini, nome: f.nome }); });
      eua(y).forEach(function (f) { out.push({ pais: 'US', ini: f.ini, fim: f.ini, nome: f.nome }); });
      if (comEuropa) europa(y).forEach(function (f) { out.push({ pais: 'EU', ini: f.ini, fim: f.ini, nome: f.nome }); });
      china(y).forEach(function (f) { out.push({ pais: 'CN', ini: f.ini, fim: f.fim, nome: f.nome }); });
    }
    // Carnaval são dois dias seguidos: vira um período só
    out = out.filter(function (f) { return f.fim >= de && f.ini <= ate; }).sort(function (a, b) { return a.ini < b.ini ? -1 : a.ini > b.ini ? 1 : a.pais < b.pais ? -1 : 1; });
    var j = [];
    out.forEach(function (f) { var u = j[j.length - 1]; if (u && u.pais === f.pais && u.nome === f.nome && iso(Date.parse(u.fim + 'T12:00:00Z') + 864e5) === f.ini) u.fim = f.fim; else j.push(f); });
    return j;
  }
  function eFeriado(data, pais) { return entre(data, data, pais === 'EU').some(function (f) { return f.pais === pais; }); }
  // dia útil de cada país: Brasil (bancos), EUA (Federal Reserve), Europa (TARGET) e China (com os dias de reposição)
  function util(data, pais) {
    if (pais === 'CN' && (CHINA_REPOE[+data.slice(0, 4)] || []).indexOf(data) >= 0) return true;
    var w = new Date(data + 'T12:00:00Z').getUTCDay(); return w !== 0 && w !== 6 && !eFeriado(data, pais);
  }
  // quantos dias do intervalo [de, ate] são úteis em TODOS os países pedidos
  function uteis(de, ate, paises) {
    var n = 0; for (var t = Date.parse(de + 'T12:00:00Z'), f = Date.parse(ate + 'T12:00:00Z'); t <= f; t += 864e5) { var d = iso(t); if ([].concat(paises).every(function (p) { return util(d, p); })) n++; }
    return n;
  }
  // 31/12/2026 (Diego: "como vai chegar preço hoje se o mercado está fechado no Brasil"): dia SEM PREGÃO não é só fim de semana e feriado.
  // A B3 também não abre nas vésperas de Natal e de Ano-Novo (calendário de negociação de 2026, conferido em 31/12/2026) e, na
  // Quarta-feira de Cinzas, abre às 13h. Volta null quando há pregão. O feriado do banco (util) continua o de antes: o calendário e os
  // dias úteis das remessas não mudam por causa da bolsa.
  function semPregao(data) {
    var w = new Date(data + 'T12:00:00Z').getUTCDay(), md = data.slice(5), f = entre(data, data).filter(function (x) { return x.pais === 'BR'; })[0];
    if (f) { var n = f.nome === 'Confraternização Universal' ? 'Ano-Novo' : f.nome; return { q: 'feriado', nome: n }; }
    if (w === 0 || w === 6) return { q: 'fds', nome: w ? 'sábado' : 'domingo' };
    if (md === '12-24') return { q: 'vespera', nome: 'véspera de Natal' };
    if (md === '12-31') return { q: 'vespera', nome: 'véspera de Ano-Novo' };
    return null;
  }
  function pregaoPerto(data, passo) { var t = Date.parse(data + 'T12:00:00Z'), n = 0; do { t += passo * 864e5; n++; } while (semPregao(iso(t)) && n < 15); return iso(t); }
  function abre(data) { return Date.parse(data + 'T00:00:00Z') === pascoa(+data.slice(0, 4)) - 46 * 864e5 ? 13 : 9; }
  raiz.SpotFeriados = { semPregao: semPregao, proxPregao: function (d) { return pregaoPerto(d, 1); }, antPregao: function (d) { return pregaoPerto(d, -1); }, abre: abre, util: util, uteis: uteis, repoe: function (y) { return CHINA_REPOE[y] || []; }, china: function (y) { return !!CHINA_REPOE[y]; },
    entre: entre, eFeriado: eFeriado, temChina: function (y) { return !!CHINA[y]; } };
})(typeof window !== 'undefined' ? window : globalThis);
