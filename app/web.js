// $pot no celular: o mesmo painel da extensão, lendo o dia direto do spot-dados (hoje.json e diego.json)
// e a cotação ao vivo pelo servidor do $pot. Confere o dia a cada minuto e a cotação a cada 15 s, com o app na tela.
(function () {
  'use strict';
  window.SPOT_WEB = true;
  var BASE = '../', URL_VIVA = 'https://spot-avisos.mesadecambio.workers.dev/dolar';
  var ultimo = { d: null, dg: null };
  // 13/12 (auditoria): toda busca tem prazo. Sem prazo, uma rede presa (Wi-Fi de hotel, 3G fraco) deixava o app
  // parado em "Carregando os dados do dia…" sem fim, mesmo com o dia guardado no aparelho.
  // o prazo vale até o fim da leitura do corpo (revisão: um corpo preso também travava)
  function buscarJSON(url, ms) {
    var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, ms || 8000);
    return fetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { clearTimeout(t); return j; }, function (e) { clearTimeout(t); throw e; });
  }
  function pegar(nome) {
    return buscarJSON(BASE + nome + '?t=' + Date.now(), 10000).catch(function () { return null; });
  }
  // 13/12 (auditoria): sem "cotacao" (ou com data inválida) a aba Agora ficava em branco e o arquivo ruim era
  // guardado no aparelho. Pontos sem valor saem da série (viravam 81 rótulos no eixo do gráfico).
  function valido(d) {
    if (!(d && d.versao === 1 && d.edicao && /^\d{4}-\d{2}-\d{2}$/.test(d.edicao.data) && Array.isArray(d.serie) && Array.isArray(d.linhaDoTempo))) return false;
    var c = d.cotacao;
    if (!c || typeof c !== 'object') return false;
    if (c.valor != null && !(c.valor > 1 && !isNaN(Date.parse(c.observadoEm)))) return false;
    d.serie = d.serie.filter(function (p) { return p && p.valor > 1 && !isNaN(Date.parse(p.em)); });
    return true;
  }
  function ler(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  // cotação ao vivo, com os pontos do dia guardados no próprio aparelho para o gráfico
  function viva() {
    return buscarJSON(URL_VIVA, 8000).then(function (j) {
      // 13/12 (auditoria): bid "abc" passava (NaN escapa da trava de 3%) e quebrava o gráfico
      var q = j && j.USDBRL; if (!q || !(+q.bid > 1) || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(q.create_date || '')) return null;
      var em = q.create_date.replace(' ', 'T') + '-03:00', data = q.create_date.slice(0, 10);
      // 13/12 (auditoria): cotação de dias atrás (serviço parado) não vale. A do último dia útil vale como fechamento
      // (fim de semana, madrugada): o painel escreve "Fechou às", com a data, e não "Atualizado".
      if (data !== hojeBR() && data !== utilAnterior(hojeBR())) return null;
      var ant = ler('spot-viva'), pontos = ant && ant.data === data ? ant.pontos || [] : [];
      if (!pontos.length || pontos[pontos.length - 1].em !== em) pontos.push({ em: em, valor: +q.bid });
      if (pontos.length > 600) pontos = pontos.slice(-600);
      var num = function (x) { x = +x; return isFinite(x) && x > 0 ? x : null; }, pc = +q.pctChange;
      var v = { data: data, valor: +q.bid, variacaoPct: isFinite(pc) ? pc : null, minima: num(q.low), maxima: num(q.high), observadoEm: em, fonte: 'Dólar à vista', pontos: pontos };
      guardar('spot-viva', v);
      // 09/12: no app do iPhone, a cotação vai também para o widget da tela de início e para a tela sem internet
      try { if (window.SpotNativo) SpotNativo.pedir('cotacao', { valor: v.valor, variacaoPct: v.variacaoPct, minima: v.minima, maxima: v.maxima, em: v.observadoEm }); } catch (e) {}
      return v;
    }).catch(function () { return null; });
  }
  // 06/12: a linha do dia inteiro vem do servidor de avisos, que grava o dólar a cada 5 minutos (9h às 18h, dias úteis)
  var URL_SERIE = 'https://spot-avisos.mesadecambio.workers.dev/serie';
  function serieDoDia() {
    return buscarJSON(URL_SERIE, 8000).catch(function () { return null; });
  }
  // 31/12 (Diego: "Aceitar dólar acima 3%"): num dia forte o preço novo era tratado como erro e o app ficava parado no antigo, sem
  // avisar. Agora ele entra quando se confirma: outra leitura do mesmo dia concorda com ele (1%). Acima de 15% continua sendo erro.
  function aceita(valor, ref, outras) {
    var x = ref ? Math.abs(valor / ref - 1) : 0; if (x <= 0.03) return true;
    return x <= 0.15 && (outras || []).some(function (y) { return y > 1 && Math.abs(y / valor - 1) < 0.01; });
  }
  // as confirmações da cotação ao vivo: leituras de pelo menos 40 s antes e a variação que a própria fonte informa (preço de ontem + % = preço de agora)
  function confirmam(v, ref) {
    var t = new Date(v.observadoEm).getTime(), l = (v.pontos || []).filter(function (p) { return t - new Date(p.em).getTime() >= 40000; }).slice(-3).map(function (p) { return +p.valor; });
    if (ref && v.variacaoPct != null) l.push(ref * (1 + v.variacaoPct / 100));
    return l;
  }
  function vizinhos(p, i) { return [p[i - 1], p[i + 1]].filter(Boolean).map(function (x) { return +x.valor; }); }
  function mesclar(d, s) {
    if (!d || !s || !Array.isArray(s.pontos) || s.dia !== d.edicao.data) return d;
    var ref = d.cotacao && (d.cotacao.valor || d.cotacao.fechamentoAnterior), x = JSON.parse(JSON.stringify(d));
    var tem = x.serie.map(function (p) { return new Date(p.em).getTime(); });
    s.pontos.forEach(function (p, i) {
      var t = new Date(p.em).getTime();
      if (!(p.valor > 1) || !aceita(p.valor, ref, vizinhos(s.pontos, i)) || tem.some(function (y) { return Math.abs(y - t) < 120000; })) return;
      x.serie.push({ id: 's' + p.em, em: p.em, valor: +p.valor, casas: 4, fonte: 'Dólar à vista', url: null, evento: null }); tem.push(t);
    });
    x.serie.sort(function (a, b) { return new Date(a.em) - new Date(b.em); });
    return x;
  }
  function utilAnterior(iso) { var t = new Date(iso + 'T12:00:00-03:00'); do { t = new Date(t.getTime() - 86400000); } while (t.getUTCDay() === 0 || t.getUTCDay() === 6); return t.toISOString().slice(0, 10); }
  function hojeBR() { return new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10); }
  function doServidor(s, ref) {
    var p = s && s.dia === hojeBR() && Array.isArray(s.pontos) ? s.pontos.filter(function (x) { return x.valor > 1; }) : [];
    if (!p.length) return null;
    var u = p[p.length - 1], vs = p.map(function (x) { return +x.valor; });
    if (!aceita(u.valor, ref, vizinhos(p, p.length - 1))) return null;
    return { data: s.dia, valor: +u.valor, variacaoPct: ref ? (u.valor / ref - 1) * 100 : null, minima: Math.min.apply(null, vs), maxima: Math.max.apply(null, vs),
      observadoEm: u.em, fonte: 'Servidor do $pot', pontos: p.map(function (x) { return { em: x.em, valor: +x.valor }; }) };
  }
  function baseServidor(d, s) {
    var c = d && d.cotacao; if (!c) return null;
    if (s && s.dia && d.edicao && s.dia !== d.edicao.data) return c.valor || c.fechamentoAnterior || null;
    return c.fechamentoAnterior || c.valor || null;
  }
  // a cotação ao vivo: se fugir mais de 3% da última da Mesa, só entra confirmada (aceita); a do último dia útil só vale se a edição
  // no ar ainda é desse dia (com a edição de hoje, ela atrapalharia a data)
  function conferir(v, d) {
    var ref = d && d.cotacao && (d.cotacao.valor || d.cotacao.fechamentoAnterior);
    if (v && !aceita(v.valor, ref, confirmam(v, ref))) return null;
    if (v && v.data !== hojeBR() && !(d && d.edicao && d.edicao.data === v.data)) return null;
    return v || null;
  }
  function buscar() {
    return Promise.all([pegar('hoje.json'), pegar('diego.json'), viva(), serieDoDia()]).then(function (r) {
      var d = valido(r[0]) ? mesclar(r[0], r[3]) : ultimo.d, dg = r[1] || ultimo.dg;
      if (d) { ultimo.d = d; guardar('spot-hoje', d); }
      if (dg) { ultimo.dg = dg; guardar('spot-diego', dg); }
      // 12/12: o diego.json de um dia que já passou vale para aquele dia na Mesa enquanto o histórico não sai
      if (dg && dg.data && extra && dg.data !== hojeBR() && !extra.diegoDias[dg.data]) extra.diegoDias[dg.data] = dg;
      // a cotação ao vivo vem de um serviço gratuito: se fugir mais de 3% da última da Mesa, só entra confirmada
      var v = conferir(r[2], d), ref = d && d.cotacao && (d.cotacao.valor || d.cotacao.fechamentoAnterior);
      // 09/12 (Diego: o app dele ficou em "Atualizado às 17h00", o fechamento da véspera): quando a AwesomeAPI
      // não responde (o serviço gratuito recusa o celular que consulta demais), a cotação vem do último ponto
      // que o nosso servidor gravou (de 5 em 5 minutos), e não mais do fechamento de ontem.
      // 13/12 (auditoria): a base é o último fechamento ANTES do dia da série. Se a edição ainda é de um dia
      // anterior (segunda de manhã com a edição de sexta), esse fechamento é o da própria edição (cotacao.valor),
      // não o fechamentoAnterior dela (quinta), que invertia o sinal da variação.
      if (!v) v = doServidor(r[3], baseServidor(d, r[3]));
      // 16/12: a cotação ao vivo vem do servidor a cada 15 s; o aviso segue "até 1 min" (a fonte também tem o seu atraso)
      if (v) v.atrasoMin = v.fonte === 'Dólar à vista' ? 1 : 5;
      // 13/12 (auditoria): sem as duas fontes, fica a última taxa ao vivo de HOJE guardada no aparelho (com o horário
      // dela), em vez de voltar ao ponto da edição de horas atrás. O alerta só dispara com taxa de até 15 min.
      if (!v) { var g = ler('spot-viva'); if (g && g.data === hojeBR() && g.valor > 1 && aceita(g.valor, ref, confirmam(g, ref))) { v = g; v.atrasoMin = null; } }
      return { d: d, dg: dg, viva: v };
    }).catch(function () { return { d: ultimo.d, dg: ultimo.dg, viva: null }; });
  }
  // primeira tela: o que já estava guardado no aparelho aparece na hora, sem esperar a rede
  var guardado = ler('spot-hoje'); ultimo.d = valido(guardado) ? guardado : null; ultimo.dg = ler('spot-diego');
  function comecar(x) {
    if (x.d) window.SPOT_DADOS_EMBUTIDOS = x.d;
    // 13/12 (auditoria): o primeiro desenho já leva a cotação ao vivo; antes ele saía com o ponto da edição
    // e o alerta de preço podia disparar (e sumir) com um valor de horas atrás
    window.SPOT_VIVA = x.viva || null;
    window.__diego = x.dg || null;
    var s = document.createElement('script'); s.src = 'painel.js?v=145';
    s.onload = function () { carregado = true; if (x.d) SpotDados.injetar(x.d, x.dg || null, x.viva); if (pendente) { var y = pendente; pendente = null; entregar(y); } };
    document.body.appendChild(s);
  }
  var pronto = false;
  // 13/12 (auditoria): se a rede demorar mais de 2,5 s e houver o dia guardado no aparelho, ele aparece (com o horário
  // da taxa à vista) e o dado novo entra quando chegar. Sem nada guardado e sem rede, aparece um aviso claro com
  // "Tentar de novo", e não mais o exemplo de 02/12 como se fosse o dólar de agora.
  function vivaGuardada() { var g = ler('spot-viva'); return g && g.data === hojeBR() && g.valor > 1 ? g : null; }
  function semDados() {
    var p = document.getElementById('p-agora'); if (!p) return;
    p.innerHTML = '<p class="aviso">Não consegui carregar os dados do dia. Confira a internet. Vou tentar de novo sozinho.</p><p class="aviso"><button type="button" id="tentar-de-novo" class="tentar-de-novo">Tentar de novo</button></p>';
    var b = document.getElementById('tentar-de-novo'); if (b) b.addEventListener('click', function () { location.reload(); });
  }
  function primeiro(x) {
    if (pronto) { if (x && x.d) entregar(x); return; }
    if (!x || !x.d) { semDados(); setTimeout(function () { buscar().then(primeiro); }, 15000); return; }
    pronto = true; comecar(x);
  }
  var carregado = false, pendente = null;
  function entregar(x) { if (!x || !x.d) return; window.SPOT_VIVA = x.viva || null; if (carregado) SpotDados.injetar(x.d, x.dg || null, x.viva); else pendente = x; }
  buscar().then(primeiro);
  if (ultimo.d) setTimeout(function () { if (!pronto) primeiro({ d: ultimo.d, dg: ultimo.dg, viva: vivaGuardada() }); }, 2500);
  function atualizar() {
    if (!pronto || document.visibilityState === 'hidden') return;
    buscar().then(entregar);
  }
  setInterval(atualizar, 60000);
  // 16/12 (Diego: "mais rápida, como a investing.com"): entre uma conferência e outra do dia, só a cotação, a cada 15 s
  // e só com o app na tela. Desenha de novo apenas quando o número ou o horário mudam.
  var lendoViva = false;
  function rapido() {
    if (!pronto || !carregado || lendoViva || !ultimo.d || document.visibilityState === 'hidden') return;
    lendoViva = true;
    viva().then(function (v) {
      lendoViva = false; v = conferir(v, ultimo.d); if (!v) return;
      var a = window.SPOT_VIVA; if (a && a.valor === v.valor && a.observadoEm === v.observadoEm) return;
      v.atrasoMin = 1; window.SPOT_VIVA = v; entregar({ d: ultimo.d, dg: ultimo.dg, viva: v });
    }, function () { lendoViva = false; });
  }
  setInterval(rapido, 15000);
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
    // 14/12 (Diego): os cartões usam o banco de imagens por tipo (app/imagens/banco/); a foto do robô não entra mais
    var fotos = function () {};
    fotos(); setInterval(function () { if (document.visibilityState !== 'hidden') fotos(); }, 600000);
    // 12/12 (Diego): Selic e Fed do topo do gráfico vêm de juros.json (GitHub grava de fonte oficial após cada decisão)
    // 13/12 (auditoria): o último juros.json bom fica guardado no aparelho; sem rede, vale ele (com a data da decisão)
    // e não a reserva fixa do código
    // 14/12 (Diego): Focus da semana para a imagem de compartilhar (focus.json, gravado pelo GitHub de fonte oficial)
    pegar('focus.json').then(function (f) { if (f && f.versao === 1 && Array.isArray(f.itens) && f.itens.length === 4) { extra.focus = f; avisarPainel(); } });
    pegar('juros.json').then(function (j) {
      if (j && j.versao === 1 && j.selic && j.fed) guardar('spot-juros', j); else j = ler('spot-juros');
      if (j && j.versao === 1 && j.selic && j.fed) { extra.juros = j; avisarPainel(); }
    });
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
