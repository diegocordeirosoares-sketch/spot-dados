// 21/12/2026 noite (Diego): "o Por que mexeu deveria falar mais coisas no dia", no estilo do "Em uma frase" do Fechamento.
// Duas origens, que não se misturam:
//   movimento(): o que o dólar fez, contado só pela linha do dia (abriu, chegou a, devolveu, virou). Nunca diz o motivo.
//   escrita(), leituras() e noite(): o motivo, copiado de texto já publicado no dia. O app nunca deduz causa de um dado que
//   saiu perto de um movimento.
// Não prevê preço. Tudo recebe os dados prontos e não lê a tela, para o teste rodar sem navegador.
(function (raiz) {
  'use strict';
  var LADO = 0.30, FORTE = 0.70, ZERO = 0.05; // LADO e FORTE são as faixas do $pot
  function limpar(s) { return String(s || '').replace(/[*_]/g, '').replace(/\s+/g, ' ').trim(); }
  function frase(s) { s = limpar(s); if (!s) return ''; s = s.charAt(0).toUpperCase() + s.slice(1); return /[.!?]$/.test(s) ? s : s + '.'; }
  // primeira frase; ponto de número (1.743) não separa
  function primeira(s) { var m = /^(.*?[.!?])\s+(?=[A-ZÀ-Ý0-9])/.exec(limpar(s)); return frase(m ? m[1] : s); }
  function emTexto(t) { return t.publicadoEm || t.criadoEm || t.em || null; }
  function ordem(ts) { return (ts || []).filter(function (t) { return t && t.texto && emTexto(t); }).sort(function (a, b) { return new Date(emTexto(a)) - new Date(emTexto(b)); }); }

  function agoraTxt(v, ref, fechou) {
    var a = Math.abs(v), verbo = v > 0 ? 'sobe' : 'cai', nome = v > 0 ? 'alta' : 'queda';
    if (a < ZERO) return fechou ? 'fechou quase igual a ' + ref : 'está quase igual a ' + ref;
    if (fechou) return 'fechou em ' + (a <= LADO ? 'leve ' + nome : a > FORTE ? nome + ' forte' : nome);
    return 'agora ' + verbo + (a <= LADO ? ' pouco' : a > FORTE ? ' forte' : '');
  }
  // o = { pontos: [{ em, valor }], valor, base, variacao, ref: 'ontem' | 'sexta', fechou, F }
  function movimento(o) {
    var F = o.F, v = o.variacao, base = o.base;
    var ps = (o.pontos || []).filter(function (p) { return p && p.valor > 1; });
    if (v == null || isNaN(v) || !base || ps.length < 2) return null;
    // a frase usa a mesma base do % da tela; se as duas contas não batem, melhor calar do que contradizer o número
    if (o.valor && Math.abs((o.valor / base - 1) * 100 - v) > 0.1) return null;
    var pc = function (p) { return (p.valor / base - 1) * 100; }, h = function (p) { return F.hora(p.em).replace(/h00$/, 'h'); };
    var ab = pc(ps[0]), mx = ps[0], mn = ps[0];
    ps.forEach(function (p) { if (p.valor > mx.valor) mx = p; if (p.valor < mn.valor) mn = p; });
    var min = (new Date(ps[ps.length - 1].em) - new Date(ps[0].em)) / 60000, fim = agoraTxt(v, o.ref, o.fechou);
    var abriu = Math.abs(ab) < ZERO ? 'abriu quase igual a ' + o.ref : 'abriu em ' + (ab > 0 ? 'alta' : 'queda') + ' de ' + F.pct(Math.abs(ab));
    if (min < 20 && !o.fechou) return 'O dólar ' + abriu + (ab * v < 0 && Math.abs(v) >= ZERO ? ' e ' + fim : '') + '.';
    var U = pc(mx), D = -pc(mn);
    if (U < LADO && D < LADO) return 'Dia de pouca variação: o dólar ' + (o.fechou ? 'ficou' : 'anda') + ' entre R$ ' + F.num(mn.valor, 3) + ' e R$ ' + F.num(mx.valor, 3) + '.';
    if (U >= LADO && D >= LADO) {
      var a = 'subiu até ' + F.pct(U) + ' às ' + h(mx), b = 'caiu até ' + F.pct(D) + ' às ' + h(mn), sobePrimeiro = new Date(mx.em) < new Date(mn.em);
      return 'Dia de vaivém: o dólar ' + (sobePrimeiro ? a + ', ' + b : b + ', ' + a) + ' e ' + fim + '.';
    }
    var sobe = U >= LADO, E = sobe ? U : D, ext = sobe ? mx : mn, s = sobe ? v : -v, volta = E - s, a0 = sobe ? ab : -ab;
    if (volta <= Math.max(0.12, E * 0.2)) {
      var perto = (o.fechou ? 'fechou' : 'está') + ' perto da ' + (sobe ? 'máxima' : 'mínima') + ' do dia';
      return 'O dólar ' + abriu + (E - a0 < 0.15 ? ' e ' : a0 < -ZERO ? ', virou e ' : a0 < ZERO ? (sobe ? ', foi subindo e ' : ', foi caindo e ') : (sobe ? ', ganhou força e ' : ', caiu mais e ')) + perto + '.';
    }
    var quanto = s < ZERO ? 'tudo' : volta > E * 0.7 ? 'quase tudo' : 'parte';
    return 'O dólar chegou a ' + (sobe ? 'subir ' : 'cair ') + F.pct(E) + ' às ' + h(ext) + ', ' + (sobe ? 'devolveu ' : 'recuperou ') + quanto + ' e ' + fim + '.';
  }

  // "Em uma frase" de um texto do dia. No Fechamento vale até o dia seguinte. Num texto do meio do dia vale por 90 min, e só
  // enquanto o dólar não andou mais de 0,30% desde que ele saiu.
  function escrita(o) {
    var ts = ordem(o.textos);
    for (var i = ts.length - 1; i >= 0; i--) {
      var t = ts[i], m = /em uma frase\s*:\s*[*_]*\s*([^\n]+)/i.exec(t.texto); if (!m) continue;
      var tx = frase(m[1]), diz = /fech\w+[^.;]*\b(alta|queda|baixa)\b/i.exec(tx);
      if (diz && Math.abs(o.variacao || 0) > ZERO && (diz[1].toLowerCase() === 'alta') !== (o.variacao > 0)) return null;
      if (t.tipo === 'fechamento') return { txt: tx, em: emTexto(t), fechamento: true };
      if (o.fechou || o.agora - new Date(emTexto(t)) > 90 * 60000) return null;
      var de = o.valorEm && o.valorEm(emTexto(t));
      if (!de || !o.valor || Math.abs(o.valor / de - 1) * 100 > LADO) return null;
      return { txt: tx, em: emTexto(t) };
    }
    return null;
  }
  // a "Leitura" dos resultados do dia, da mais nova para a mais antiga, com o nome do dado e a hora
  function leituras(o) {
    return ordem(o.textos).filter(function (t) { return t.tipo === 'dado'; }).reverse().map(function (t) {
      var m = /^\s*[*_]*leitura\s*:?[*_]*\s*:?\s*(.+)$/im.exec(t.texto); if (!m) return null;
      var nome = limpar(t.titulo).replace(/^resultado\s*[·:-]\s*/i, '').replace(/\s*[·-]\s*resultado.*$/i, '').replace(/\s*-\s*\d{2}\/\d{2}.*$/, '').trim();
      return { rot: nome + ' · ' + o.F.hora(emTexto(t)), txt: primeira(m[1]) };
    }).filter(Boolean);
  }
  // "Da noite para cá", da Expectativa: os fatos da madrugada, para antes do primeiro dado do dia
  function noite(o) {
    var t = ordem(o.textos).filter(function (x) { return x.tipo === 'expectativa'; }).pop(); if (!t) return [];
    var out = [], dentro = false;
    String(t.texto).split('\n').forEach(function (l) {
      if (/^\s*\*+\s*da noite para c[áa]/i.test(l)) { dentro = true; return; }
      var m = /^\s*[•\-]\s*\*([^*:]+):\*\s*(.+)$/.exec(l);
      if (dentro && m) out.push({ rot: limpar(m[1]), txt: frase(m[2]) }); else if (dentro && l.trim()) dentro = false;
    });
    return out;
  }
  // antes da abertura: a linha da Expectativa, enquanto nenhum horário citado nela passou
  function manha(o) {
    var t = ordem(o.textos).filter(function (x) { return x.tipo === 'expectativa' && x.resumo; }).pop(); if (!t) return null;
    var a = o.F.partesBR(new Date(o.agora).toISOString()), m0 = +a.hour * 60 + +a.minute, passou = false;
    String(t.resumo).replace(/\b(\d{1,2})h(\d{2})?\b/g, function (x, hh, mm) { if (+hh * 60 + +(mm || 0) <= m0) passou = true; return x; });
    return passou ? null : { txt: frase(t.resumo), em: emTexto(t) };
  }
  raiz.SpotFraseDia = { movimento: movimento, escrita: escrita, leituras: leituras, noite: noite, manha: manha };
})(typeof window !== 'undefined' ? window : globalThis);
