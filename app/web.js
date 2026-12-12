// $pot no celular: o mesmo painel da extensão, lendo o dia direto do spot-dados (hoje.json e diego.json)
// e a cotação ao vivo da AwesomeAPI. Confere a cada minuto e quando o app volta para a tela.
(function () {
  'use strict';
  window.SPOT_WEB = true;
  var BASE = '../', URL_VIVA = 'https://economia.awesomeapi.com.br/json/last/USD-BRL';
  var ultimo = { d: null, dg: null };
  function pegar(nome) {
    return fetch(BASE + nome + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function valido(d) { return d && d.versao === 1 && d.edicao && /^\d{4}-\d{2}-\d{2}$/.test(d.edicao.data) && Array.isArray(d.serie) && Array.isArray(d.linhaDoTempo); }
  function ler(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  // cotação ao vivo, com os pontos do dia guardados no próprio aparelho para o gráfico
  function viva() {
    return fetch(URL_VIVA, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var q = j && j.USDBRL; if (!q || !q.bid) return null;
      var em = q.create_date.replace(' ', 'T') + '-03:00', data = q.create_date.slice(0, 10);
      var ant = ler('spot-viva'), pontos = ant && ant.data === data ? ant.pontos || [] : [];
      if (!pontos.length || pontos[pontos.length - 1].em !== em) pontos.push({ em: em, valor: +q.bid });
      if (pontos.length > 600) pontos = pontos.slice(-600);
      var v = { data: data, valor: +q.bid, variacaoPct: +q.pctChange, minima: +q.low, maxima: +q.high, observadoEm: em, fonte: 'AwesomeAPI', pontos: pontos };
      guardar('spot-viva', v);
      // 09/12: no app do iPhone, a cotação vai também para o widget da tela de início e para a tela sem internet
      try { if (window.SpotNativo) SpotNativo.pedir('cotacao', { valor: v.valor, variacaoPct: v.variacaoPct, minima: v.minima, maxima: v.maxima, em: v.observadoEm }); } catch (e) {}
      return v;
    }).catch(function () { return null; });
  }
  // 06/12: a linha do dia inteiro vem do servidor de avisos, que grava o dólar a cada 5 minutos (9h às 18h, dias úteis)
  var URL_SERIE = 'https://spot-avisos.mesadecambio.workers.dev/serie';
  function serieDoDia() {
    return fetch(URL_SERIE, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function mesclar(d, s) {
    if (!d || !s || !Array.isArray(s.pontos) || s.dia !== d.edicao.data) return d;
    var ref = d.cotacao && (d.cotacao.valor || d.cotacao.fechamentoAnterior), x = JSON.parse(JSON.stringify(d));
    var tem = x.serie.map(function (p) { return new Date(p.em).getTime(); });
    s.pontos.forEach(function (p) {
      var t = new Date(p.em).getTime();
      if (!(p.valor > 1) || (ref && Math.abs(p.valor / ref - 1) > 0.03) || tem.some(function (y) { return Math.abs(y - t) < 120000; })) return;
      x.serie.push({ id: 's' + p.em, em: p.em, valor: +p.valor, casas: 4, fonte: 'AwesomeAPI', url: null, evento: null }); tem.push(t);
    });
    x.serie.sort(function (a, b) { return new Date(a.em) - new Date(b.em); });
    return x;
  }
  function hojeBR() { return new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10); }
  function doServidor(s, ref) {
    var p = s && s.dia === hojeBR() && Array.isArray(s.pontos) ? s.pontos.filter(function (x) { return x.valor > 1; }) : [];
    if (!p.length) return null;
    var u = p[p.length - 1], vs = p.map(function (x) { return +x.valor; });
    if (ref && Math.abs(u.valor / ref - 1) > 0.03) return null;
    return { data: s.dia, valor: +u.valor, variacaoPct: ref ? (u.valor / ref - 1) * 100 : null, minima: Math.min.apply(null, vs), maxima: Math.max.apply(null, vs),
      observadoEm: u.em, fonte: 'Servidor do $pot', pontos: p.map(function (x) { return { em: x.em, valor: +x.valor }; }) };
  }
  function buscar() {
    return Promise.all([pegar('hoje.json'), pegar('diego.json'), viva(), serieDoDia()]).then(function (r) {
      var d = valido(r[0]) ? mesclar(r[0], r[3]) : ultimo.d, dg = r[1] || ultimo.dg;
      if (d) { ultimo.d = d; guardar('spot-hoje', d); }
      if (dg) { ultimo.dg = dg; guardar('spot-diego', dg); }
      // 12/12: o diego.json de um dia que já passou vale para aquele dia na Mesa enquanto o histórico não sai
      if (dg && dg.data && extra && dg.data !== hojeBR() && !extra.diegoDias[dg.data]) extra.diegoDias[dg.data] = dg;
      // a cotação ao vivo vem de um serviço gratuito: se fugir mais de 3% da última da Mesa, não entra
      var v = r[2], ref = d && d.cotacao && (d.cotacao.valor || d.cotacao.fechamentoAnterior);
      if (v && ref && Math.abs(v.valor / ref - 1) > 0.03) v = null;
      // 09/12 (Diego: o app dele ficou em "Atualizado às 17h00", o fechamento da véspera): quando a AwesomeAPI
      // não responde (o serviço gratuito recusa o celular que consulta demais), a cotação vem do último ponto
      // que o nosso servidor gravou (de 5 em 5 minutos), e não mais do fechamento de ontem.
      if (!v) v = doServidor(r[3], d && d.cotacao && (d.cotacao.fechamentoAnterior || d.cotacao.valor));
      if (v) v.atrasoMin = v.fonte === 'AwesomeAPI' ? 1 : 5;
      return { d: d, dg: dg, viva: v };
    });
  }
  // primeira tela: o que já estava guardado no aparelho aparece na hora, sem esperar a rede
  ultimo.d = ler('spot-hoje'); ultimo.dg = ler('spot-diego');
  function comecar(x) {
    if (x.d) window.SPOT_DADOS_EMBUTIDOS = x.d;
    window.__diego = x.dg || null;
    var s = document.createElement('script'); s.src = 'painel.js?v=115';
    s.onload = function () { if (x.d) SpotDados.injetar(x.d, x.dg || null, x.viva); };
    document.body.appendChild(s);
  }
  var pronto = false;
  buscar().then(function (x) { pronto = true; comecar(x); });
  function atualizar() {
    if (!pronto || document.visibilityState === 'hidden') return;
    buscar().then(function (x) { if (x.d) SpotDados.injetar(x.d, x.dg || null, x.viva); });
  }
  setInterval(atualizar, 60000);
  // Fita e Mesa: vídeos do Diego (videos.json) e os dias guardados em historico/ (desde 03/12/2026, quando começou o arquivo)
  var extra = { videos: (ler('spot-videos') || {}).videos || [], dias: {}, diegoDias: {}, ano: ler('spot-ano') };
  function avisarPainel() { if (window.SpotFita) window.SpotFita(extra); else setTimeout(avisarPainel, 300); }
  function diasUteis(n) {
    var out = [], dt = new Date(Date.now() - 3 * 3600000);
    while (out.length < n) {
      dt = new Date(dt.getTime() - 86400000);
      var iso = dt.toISOString().slice(0, 10), w = dt.getUTCDay();
      if (iso < '2026-12-03') break;
      if (w !== 0 && w !== 6) out.push(iso);
    }
    return out;
  }
  function carregarExtra() {
    pegar('videos.json').then(function (v) {
      if (v && Array.isArray(v.videos)) { extra.videos = v.videos; guardar('spot-videos', v); avisarPainel(); }
    });
    // 07/12 (Diego): foto da Agência Brasil para o cartão de cada dia da Mesa (fotos/mesa.json, gravado pelo GitHub)
    var fotos = function () { pegar('fotos/mesa.json').then(function (f) { if (f && f.versao === 1 && f.dias) { extra.fotosMesa = f.dias; avisarPainel(); } }); };
    fotos(); setInterval(function () { if (document.visibilityState !== 'hidden') fotos(); }, 600000);
    // 12/12 (Diego): Selic e Fed do topo do gráfico vêm de juros.json (GitHub grava de fonte oficial após cada decisão)
    pegar('juros.json').then(function (j) { if (j && j.versao === 1 && j.selic && j.fed) { extra.juros = j; avisarPainel(); } });
    // 09/12 (Diego): a foto do dia chegou ao site minutos depois de ele abrir o app; ao voltar para o app, busca de novo
    var fotosT = Date.now(); document.addEventListener('visibilitychange', function () { if (document.visibilityState !== 'hidden' && Date.now() - fotosT > 60000) { fotosT = Date.now(); fotos(); } });
    // 07/12: botão Ano = PTAX de cada dia dos últimos 13 meses (historico/ano.json, gravado todo dia útil pelo GitHub Actions)
    pegar('historico/ano.json').then(function (a) {
      if (a && a.versao === 1 && Array.isArray(a.pontos) && a.pontos.length) { extra.ano = a; guardar('spot-ano', a); avisarPainel(); }
    });
    carregarDias();
  }
  // 09/12 (Diego): a Semana pulou a terça. O arquivo de ontem (historico/hoje-AAAA-MM-DD.json) só sai por volta das 6h30;
  // quem abriu antes ficava sem o dia até fechar o app. Agora: tenta de novo ao voltar para o app (no máx. a cada 3 min)
  // e, enquanto o arquivo não chega, monta o dia com a linha de 5 em 5 minutos que o servidor gravou.
  var diasT = 0;
  function carregarDias() {
    diasT = Date.now();
    var dias = diasUteis(22), guardados = ler('spot-dias') || {};
    Promise.all(dias.map(function (iso) {
      if (guardados[iso]) return Promise.resolve([iso, guardados[iso].d, guardados[iso].dg]);
      return Promise.all([pegar('historico/hoje-' + iso + '.json'), pegar('historico/' + iso + '.json')]).then(function (r) { return [iso, valido(r[0]) ? r[0] : null, r[1]]; });
    })).then(function (lista) {
      var novo = {};
      lista.forEach(function (x) {
        if (!x[1]) return;
        extra.dias[x[0]] = x[1]; if (x[2]) extra.diegoDias[x[0]] = x[2];
        novo[x[0]] = { d: x[1], dg: x[2] || null };
      });
      // dias passados não mudam: ficam no aparelho (só os últimos 22)
      try { localStorage.setItem('spot-dias', JSON.stringify(novo)); } catch (e) {}
      avisarPainel();
      // 07/12: a Semana ganha a linha de 5 em 5 minutos que o servidor gravou em cada dia (só os 5 últimos, uma vez)
      dias.slice(0, 5).forEach(function (iso) {
        var x = novo[iso];
        if (x && x.d && (x.d.serie || []).length >= 30) return;
        if (!x && extra.dias[iso] && extra.dias[iso]._provisorio) return; // já montado da série nesta sessão
        fetch(URL_SERIE + '?dia=' + iso, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (sr) {
          if (!sr || !Array.isArray(sr.pontos) || sr.pontos.length < 3) return;
          if (x && x.d) {
            x.d = mesclar(x.d, sr); extra.dias[iso] = x.d;
            try { localStorage.setItem('spot-dias', JSON.stringify(novo)); } catch (e) {}
          } else {
            // sem o arquivo do dia: dia provisório só com a linha do servidor (não fica guardado no aparelho)
            var ant = dias.filter(function (k) { return k < iso && extra.dias[k]; })[0], sa = ant && extra.dias[ant].serie || [];
            var base = { versao: 1, _provisorio: true, edicao: { data: iso }, serie: [], linhaDoTempo: [], agenda: [], cotacao: { fechamentoAnterior: sa.length ? sa[sa.length - 1].valor : null } };
            var dd = mesclar(base, sr); if (!dd.serie.length) return;
            dd.cotacao.valor = dd.serie[dd.serie.length - 1].valor; extra.dias[iso] = dd;
          }
          avisarPainel();
        }).catch(function () {});
      });
    });
  }
  function faltaDia() { return diasUteis(5).some(function (iso) { return !extra.dias[iso] || extra.dias[iso]._provisorio; }); }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState !== 'hidden' && faltaDia() && Date.now() - diasT > 180000) carregarDias(); });
  setInterval(function () { if (document.visibilityState !== 'hidden' && faltaDia()) carregarDias(); }, 600000);
  carregarExtra();
  setInterval(function () { if (document.visibilityState !== 'hidden') pegar('videos.json').then(function (v) { if (v && Array.isArray(v.videos)) { extra.videos = v.videos; guardar('spot-videos', v); avisarPainel(); } }); }, 300000);
  document.addEventListener('visibilitychange', atualizar);
  // 07/12: abriu o app, os avisos foram vistos: tira o número do ícone e limpa a central de notificações do $pot
  function vistos() {
    if (document.visibilityState === 'hidden') return;
    try { if (navigator.clearAppBadge) navigator.clearAppBadge().catch(function () {}); } catch (e) {}
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(function (r) { if (r && r.getNotifications) r.getNotifications().then(function (ns) { ns.forEach(function (n) { n.close(); }); }); }).catch(function () {});
  }
  vistos(); document.addEventListener('visibilitychange', vistos);
})();
