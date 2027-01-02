// $pot no celular: o mesmo painel da extensão, lendo o dia direto do spot-dados (hoje.json e diego.json)
// e a cotação ao vivo pelo servidor do $pot. Confere o dia a cada minuto e a cotação a cada 15 s, com o app na tela.
(function () {
  'use strict';
  window.SPOT_WEB = true;
  // 01/01/2027 (Diego, foto: deitou o iPhone, voltou e a folha ficou presa de lado): ao virar, o iPhone muda a tela em etapas e às vezes não
  // avisa a última. Uma régua invisível do tamanho da tela confere: se ela mudou e nenhum aviso veio com esse tamanho, avisamos o app inteiro.
  if (window.ResizeObserver) {
    var regua = document.createElement('i'); regua.id = 'regua9'; regua.setAttribute('aria-hidden', 'true');
    regua.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none;z-index:-1'; document.body.appendChild(regua);
    var tam9 = function () { return regua.offsetWidth + 'x' + regua.offsetHeight; }, avisado9 = tam9();
    addEventListener('resize', function () { avisado9 = tam9(); }, true);
    new ResizeObserver(function () { requestAnimationFrame(function () { if (tam9() !== avisado9) dispatchEvent(new Event('resize')); }); }).observe(regua);
  }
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
      if (folga(data) || (data !== hojeBR() && data !== utilAnterior(hojeBR()))) return null; // nem vai para o widget
      var ant = ler('spot-viva'), pontos = ant && ant.data === data ? ant.pontos || [] : [];
      if (!pontos.length || pontos[pontos.length - 1].em !== em) pontos.push({ em: em, valor: +q.bid });
      if (pontos.length > 600) pontos = pontos.slice(-600);
      var num = function (x) { x = +x; return isFinite(x) && x > 0 ? x : null; }, pc = +q.pctChange;
      var v = { data: data, valor: +q.bid, variacaoPct: isFinite(pc) ? pc : null, minima: num(q.low), maxima: num(q.high), observadoEm: em, fonte: 'Dólar à vista', pontos: pontos };
      guardar('spot-viva', v);
      // 09/12: no app do iPhone, a cotação vai também para o widget da tela de início e para a tela sem internet
      try { if (window.SpotNativo) Promise.resolve(SpotNativo.pedir('cotacao', { valor: v.valor, variacaoPct: v.variacaoPct, minima: v.minima, maxima: v.maxima, em: v.observadoEm })).catch(function () {}); } catch (e) {}
      return v;
    }).catch(function () { return null; });
  }
  // 06/12: a linha do dia inteiro vem do servidor de avisos, que grava o dólar a cada 5 minutos (9h às 18h, dias úteis)
  var URL_SERIE = 'https://spot-avisos.mesadecambio.workers.dev/serie';
  // 27/12 (Diego): euro, dólar canadense, libra, dólar australiano e dirham na fita do alto da Agora. Não segura a tela:
  // chega depois e entra no que já está aberto. Sem rede, vale a última por 30 min; depois a moeda sai da fita.
  var URL_MOEDAS = 'https://spot-avisos.mesadecambio.workers.dev/moedas', moedasT = 0, entregue = null;
  function moedasValidas(g) { return g && g.t && Math.abs(Date.now() - g.t) < 1800000 && g.m && typeof g.m === 'object' ? g.m : null; }
  function buscarMoedas() {
    window.SPOT_MOEDAS = moedasValidas(ler('spot-moedas'));
    if (Date.now() - moedasT < 110000) return; moedasT = Date.now();
    buscarJSON(URL_MOEDAS, 8000).then(function (j) {
      if (!j || !j.moedas || typeof j.moedas !== 'object') return;
      guardar('spot-moedas', { t: Date.now(), m: j.moedas }); var antes = JSON.stringify(window.SPOT_MOEDAS); window.SPOT_MOEDAS = j.moedas;
      if (carregado && entregue && antes !== JSON.stringify(j.moedas)) SpotDados.injetar(entregue.d, entregue.dg || null, entregue.viva);
    }).catch(function () {});
  }
  function serieDoDia() {
    return buscarJSON(URL_SERIE, 8000).catch(function () { return null; });
  }
  // 31/12 (Diego: "o gráfico de um dia não representa a movimentação de um dia"): o servidor entrega a linha do último dia que ele gravou, e ele
  // grava também em dia sem pregão. A edição no ar era a de quarta, as datas não batiam e o gráfico ficava com os 9 preços do resumo. Agora,
  // quando a edição é de um dia que já passou, vem a linha de 5 em 5 minutos desse dia, que não muda mais: basta buscar uma vez.
  var linhaPassada = null;
  function linhaDaEdicao(d, s) {
    var dia = valido(d) && d.edicao.data; if (!dia || dia >= hojeBR() || (s && s.dia === dia)) return s;
    if (linhaPassada && linhaPassada.dia === dia) return linhaPassada;
    return buscarJSON(URL_SERIE + '?dia=' + dia, 8000).then(function (x) { if (!x || x.dia !== dia || !Array.isArray(x.pontos) || x.pontos.length < 3) return s; linhaPassada = x; return x; }).catch(function () { return s; });
  }
  // 17/12 noite (Diego: "o app mostra queda de 1,94%, na internet está 1,59%"): a base da variação era o preço de ontem
  // às 17h que a rotina da manhã guarda como "fechamento" (5,776), mas o dólar anda até as 18h (fechou perto de 5,763).
  // O fechamento de ontem passa a ser o último preço que o nosso servidor gravou ontem (ele grava até as 18h).
  // Ontem não muda mais: fica guardado no aparelho e só é buscado uma vez por dia.
  function fechamentoDeOntem() {
    var dia = utilAnterior(hojeBR()), g = ler('spot-fech-ontem');
    if (g && g.dia === dia && g.valor > 1) return Promise.resolve(g);
    return buscarJSON(URL_SERIE + '?dia=' + dia, 8000).then(function (s) {
      var p = s && s.dia === dia && Array.isArray(s.pontos) ? s.pontos.filter(function (x) { return x && x.valor > 1 && x.em && x.em.slice(11, 16) <= '18:05'; }) : [];
      // só vale com a linha do dia quase inteira (o último ponto depois das 17h30); senão fica a base da edição
      if (!p.length || p[p.length - 1].em.slice(11, 16) < '17:30') return null;
      var f = { dia: dia, valor: +p[p.length - 1].valor, em: p[p.length - 1].em, antes: vizinhos(p, p.length - 1)[0] };
      guardar('spot-fech-ontem', f); return f;
    }).catch(function () { return null; });
  }
  // 31/12 (Diego escolheu "O último preço, das 18h"): um fechamento só no app inteiro. Vale o último preço que o servidor gravou em
  // cada pregão (até as 18h), na Agora, em Notícias e em Cotações. Sem ele (ou sem o do pregão anterior), fica o publicado, nos dois números.
  var FECH18 = ler('spot-fech18') || {}; window.SPOT_FECH18 = FECH18;
  function ultimo18(s, dia, min) {
    var p = s && s.dia === dia && Array.isArray(s.pontos) ? s.pontos.filter(function (x) { return x && x.valor > 1 && x.em && x.em.slice(0, 10) === dia && x.em.slice(11, 16) <= '18:05'; }) : [], u = p[p.length - 1];
    return u && u.em.slice(11, 16) >= min ? Math.round(u.valor * 1000) / 1000 : null;
  }
  function guardar18(dia, v) { if (!(v > 1) || FECH18[dia] === v) return; FECH18[dia] = v; Object.keys(FECH18).sort().slice(0, -12).forEach(function (k) { delete FECH18[k]; }); guardar('spot-fech18', FECH18); }
  function fechamentos18() {
    var a = utilAnterior(hojeBR()), b = utilAnterior(a), c = utilAnterior(b);
    return Promise.all([a, b, c].map(function (dia) {
      if (FECH18[dia] > 1) return null;
      return buscarJSON(URL_SERIE + '?dia=' + dia, 8000).then(function (s) { guardar18(dia, ultimo18(s, dia, '17:30')); }).catch(function () {});
    }));
  }
  function var18(dia) { var v = FECH18[dia], a = FECH18[utilAnterior(dia)]; return v > 1 && a > 1 && Math.abs(v / a - 1) < 0.15 ? { valor: v, ant: a, pct: (v / a - 1) * 100 } : null; }
  function aplicar18(d) {
    var c = d && d.cotacao, f = d && d.fechamento, o = c && String(c.observadoEm || ''), k = o && o.slice(0, 10) < hojeBR() && o.slice(11, 13) >= '17' ? var18(o.slice(0, 10)) : null, x = f && f.data ? var18(f.data) : null, r = d;
    if (k) r = Object.assign({}, r, { cotacao: Object.assign({}, c, { valor: k.valor, variacaoPct: k.pct, fechamentoAnterior: k.ant, observadoEm: o.slice(0, 10) + 'T18:00:00-03:00' }) });
    if (x) r = Object.assign({}, r, { fechamento: Object.assign({}, f, { itens: (f.itens || []).map(function (i) { return i && i.id === 'usd' ? Object.assign({}, i, { valor: x.valor, variacaoPct: x.pct, minima: i.minima > 0 ? Math.min(i.minima, x.valor) : i.minima, maxima: i.maxima > 0 ? Math.max(i.maxima, x.valor) : i.maxima }) : i; }) }) });
    return r;
  }
  // 22/12: antes da abertura, a taxa é a do fechamento de ontem (17h) e a base já é o último preço de ontem (18h); a conta
  // entre as duas mostrava "0,03%" que não é variação de dia nenhum. Aí vale a variação publicada daquele fechamento, e
  // "ontem" na tela é esse mesmo preço (não 5,656 em cima e 5,6541 embaixo). Às 9h a base volta a ser o último preço de ontem.
  function variacaoDaVespera(d) {
    var c = d && d.cotacao, f = d && d.fechamento, dia = c && String(c.observadoEm || '').slice(0, 10);
    if (!c || !d.edicao || d.edicao.data !== hojeBR() || !dia || dia >= d.edicao.data || !f || f.data !== dia) return d;
    var u = (f.itens || []).filter(function (x) { return x && x.id === 'usd' && isFinite(x.variacaoPct) && x.variacaoPct != null; })[0];
    return u ? Object.assign({}, d, { cotacao: Object.assign({}, c, { variacaoPct: +u.variacaoPct, varDe: dia, fechamentoAnterior: c.valor }) }) : d;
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
  // 31/12: o último dia com pregão pula feriado e as vésperas de Natal e de Ano-Novo, não só o fim de semana
  function utilAnterior(iso) { return SpotFeriados.antPregao(iso); }
  // sem pregão aqui, a fonte continua andando com o dólar lá fora: esse preço não é o do Brasil e não entra
  function folga(iso) { return !!SpotFeriados.semPregao(iso); }
  function hojeBR() { return new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10); }
  function doServidor(s, ref) {
    var p = s && s.dia === hojeBR() && !folga(s.dia) && Array.isArray(s.pontos) ? s.pontos.filter(function (x) { return x.valor > 1; }) : [];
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
  // se fugir mais de 3% da última da Mesa, a cotação só entra confirmada (aceita); a do último dia útil só vale se a edição no ar ainda é
  // desse dia (com a edição de hoje, ela atrapalharia a data)
  function conferir(v, d) {
    var ref = d && d.cotacao && (d.cotacao.valor || d.cotacao.fechamentoAnterior);
    if (v && !aceita(v.valor, ref, confirmam(v, ref))) return null;
    if (v && folga(v.data)) return null;
    // dia fechado, ou madrugada antes da edição: vale o fechamento do último pregão, o mesmo número de Notícias, e não o último negócio da fonte
    var ob = d && d.cotacao && String(d.cotacao.observadoEm || '');
    if (v && v.data !== hojeBR() && ob.slice(0, 10) === v.data && ob.slice(11, 13) >= '17') return null;
    if (v && v.data !== hojeBR() && !(d && d.edicao && d.edicao.data === v.data)) return null;
    return v || null;
  }
  var fechOntem = null;
  function contraOntem(v) {
    if (v && v.data === hojeBR() && FECH18[v.data] > 1) v.valor = FECH18[v.data]; // depois das 18h05 o preço de hoje já é o fechamento
    if (v && fechOntem && v.data === hojeBR()) v.variacaoPct = (v.valor / fechOntem.valor - 1) * 100; return v;
  }
  function buscar() {
    buscarMoedas();
    return Promise.all([pegar('hoje.json'), pegar('diego.json'), viva(), serieDoDia(), fechamentoDeOntem(), fechamentos18()]).then(function (r) { return Promise.resolve(linhaDaEdicao(r[0], r[3])).then(function (l) { r.push(l); return r; }); }).then(function (r) {
      if (new Date(Date.now() - 3 * 3600000).toISOString().slice(11, 16) > '18:05' && !folga(hojeBR())) guardar18(hojeBR(), ultimo18(r[3], hojeBR(), '17:55'));
      var d = aplicar18(valido(r[0]) ? mesclar(r[0], r[6]) : ultimo.d), dg = r[1] || ultimo.dg;
      var fo = r[4], c0 = d && d.cotacao, ref0 = c0 && (c0.valor || c0.fechamentoAnterior);
      if (fo && !aceita(fo.valor, ref0, [fo.antes])) fo = null;
      // a edição de hoje passa a ter o fechamento de verdade de ontem (linha "Ontem" do gráfico e base da variação)
      if (fo && d && d.edicao && d.edicao.data === hojeBR() && c0) { d = Object.assign({}, d, { cotacao: Object.assign({}, c0, { fechamentoAnterior: fo.valor }) }); }
      d = variacaoDaVespera(d);
      if (d) { ultimo.d = d; guardar('spot-hoje', d); }
      if (dg) { ultimo.dg = dg; guardar('spot-diego', dg); }
      // 12/12: o diego.json de um dia que já passou vale para aquele dia na Mesa enquanto o histórico não sai
      if (dg && dg.data && extra && dg.data !== hojeBR() && !extra.diegoDias[dg.data]) extra.diegoDias[dg.data] = dg;
      // 01/01: o mesmo com a edição de preços e dados. Na segunda depois das 9h, sem a edição nova, a quarta perdia as bandeiras, o número
      // do fluxo cambial e repetia a ata do Fed, porque o dia era remontado só com a linha de preços
      var de = d && d.edicao && d.edicao.data;
      if (de && extra && de !== hojeBR() && (d.serie || []).length && (!extra.dias[de] || extra.dias[de]._provisorio)) { extra.dias[de] = d; avisarPainel(); }
      // a cotação ao vivo vem de um serviço gratuito: se fugir mais de 3% da última da Mesa, só entra confirmada
      var v = r[2], ref = d && d.cotacao && (d.cotacao.valor || d.cotacao.fechamentoAnterior);
      v = conferir(v, d);
      // 09/12 (Diego: o app dele ficou em "Atualizado às 17h00", o fechamento da véspera): quando a AwesomeAPI
      // não responde (o serviço gratuito recusa o celular que consulta demais), a cotação vem do último ponto
      // que o nosso servidor gravou (de 5 em 5 minutos), e não mais do fechamento de ontem.
      // 13/12 (auditoria): a base é o último fechamento ANTES do dia da série. Se a edição ainda é de um dia
      // anterior (segunda de manhã com a edição de sexta), esse fechamento é o da própria edição (cotacao.valor),
      // não o fechamentoAnterior dela (quinta), que invertia o sinal da variação.
      // 17/12 noite: a variação de hoje é sempre contra o mesmo fechamento de ontem (a AwesomeAPI usa a base dela)
      fechOntem = fo; v = contraOntem(v);
      if (!v) v = doServidor(r[3], fo && r[3] && r[3].dia === hojeBR() ? fo.valor : baseServidor(d, r[3]));
      if (v) v.atrasoMin = v.fonte === 'Dólar à vista' ? 1 : 5;
      // 13/12 (auditoria): sem as duas fontes, fica a última taxa ao vivo de HOJE guardada no aparelho (com o horário
      // dela), em vez de voltar ao ponto da edição de horas atrás. O alerta só dispara com taxa de até 15 min.
      if (!v) { var g = ler('spot-viva'); if (g && g.data === hojeBR() && !folga(g.data) && g.valor > 1 && aceita(g.valor, ref, confirmam(g, ref))) { v = g; v.atrasoMin = null; } }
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
    window.__diego = x.dg || null; entregue = x;
    var s = document.createElement('script'); s.src = 'painel.js?v=140p136';
    s.onload = function () { carregado = true; if (x.d) SpotDados.injetar(x.d, x.dg || null, x.viva); if (pendente) { var y = pendente; pendente = null; entregar(y); } };
    document.body.appendChild(s);
  }
  var pronto = false;
  // 13/12 (auditoria): se a rede demorar mais de 2,5 s e houver o dia guardado no aparelho, ele aparece (com o horário
  // da taxa à vista) e o dado novo entra quando chegar. Sem nada guardado e sem rede, aparece um aviso claro com
  // "Tentar de novo", e não mais o exemplo de 02/12 como se fosse o dólar de agora.
  function vivaGuardada() { var g = ler('spot-viva'); return g && g.data === hojeBR() && !folga(g.data) && g.valor > 1 ? g : null; }
  function semEspera() { if (window.SpotAbre) SpotAbre.sair(); else document.documentElement.classList.remove('espera'); }
  setTimeout(semEspera, 15000);
  function semDados() {
    semEspera();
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
  // 01/01 (Diego: "fica uns 2 segundos assim", com os quadros vazios): a tela esperava o servidor responder para só então buscar o
  // programa dela. Quem já usou o app vê na hora o último preço guardado, com o horário dele, e o de agora entra quando chega.
  // Só vale a edição de hoje ou a do último pregão; no pregão sem preço de hoje guardado, a tela diz que está buscando.
  function guardadoBom() {
    var d = ultimo.d, ed = d && d.edicao && d.edicao.data, hj = hojeBR();
    if (!ed || !(d.cotacao && d.cotacao.valor > 1)) return null;
    if (ed !== hj && ed !== utilAnterior(hj)) return null;
    var fo = ler('spot-fech-ontem'); if (fo && fo.dia === utilAnterior(hj) && fo.valor > 1) fechOntem = fo;
    return { d: d, dg: ultimo.dg, viva: contraOntem(vivaGuardada()) };
  }
  function entregar(x) { if (!x || !x.d) return; entregue = x; if (carregado) SpotDados.injetar(x.d, x.dg || null, x.viva); else pendente = x; }
  window.SPOT_BUSCANDO = true;
  var bom = guardadoBom();
  buscar().then(function (x) { window.SPOT_BUSCANDO = false; primeiro(x); });
  if (bom) primeiro(bom);
  if (ultimo.d) setTimeout(function () { if (!pronto) primeiro({ d: ultimo.d, dg: ultimo.dg, viva: vivaGuardada() }); }, 2500);
  function atualizar() {
    if (!pronto || document.visibilityState === 'hidden') return;
    buscar().then(entregar);
  }
  setInterval(atualizar, 60000);
  // 30/12 (Diego: "o que o usuário quer ver é o preço movimentado"): a loja já lia a cotação a cada 15 s desde 16/12, e esta
  // cópia tinha ficado para trás, perguntando à fonte antiga uma vez por minuto. Entre uma conferência e outra do dia, só a
  // cotação, com o app na tela; desenha de novo apenas quando o número ou o horário mudam.
  var lendoViva = false;
  function rapido() {
    if (!pronto || !carregado || lendoViva || !ultimo.d || document.visibilityState === 'hidden') return;
    lendoViva = true;
    viva().then(function (v) {
      lendoViva = false; v = contraOntem(conferir(v, ultimo.d)); if (!v) return;
      var a = entregue && entregue.viva; if (a && a.valor === v.valor && a.observadoEm === v.observadoEm) return;
      v.atrasoMin = 1; entregar({ d: ultimo.d, dg: ultimo.dg, viva: v });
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
        if (x[2]) extra.diegoDias[x[0]] = x[2]; // os textos valem mesmo quando o arquivo de preços do dia ainda não saiu
        if (!x[1]) return;
        extra.dias[x[0]] = x[1];
        novo[x[0]] = { d: x[1], dg: x[2] || null };
      });
      // dias passados não mudam: ficam no aparelho (só os últimos 22)
      try { localStorage.setItem('spot-dias', JSON.stringify(novo)); } catch (e) {}
      avisarPainel();
      // 07/12: a Semana ganha a linha de 5 em 5 minutos que o servidor gravou em cada dia (só os 5 últimos, uma vez)
      dias.filter(function (iso) { return !folga(iso); }).slice(0, 5).forEach(function (iso) { // dia sem pregão não ganha linha
        var x = novo[iso];
        if (x && x.d && (x.d.serie || []).length >= 30) return;
        if (!x && extra.dias[iso]) return; // já montado nesta sessão, pela edição no ar ou pela série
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
  function faltaDia() { return diasUteis(5).some(function (iso) { return !folga(iso) && (!extra.dias[iso] || extra.dias[iso]._provisorio); }); }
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
