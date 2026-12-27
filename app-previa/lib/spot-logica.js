// Regras do $pot: decide estado, olhos, etiqueta e mensagem a partir dos dados.
// Não desenha nada. Usado pela extensão (sites, janelinha e painel) e pelos testes.
(function (raiz) {
  'use strict';

  var LIMITE_FORTE = 0.70;   // acima disso (em módulo) = alta forte / queda forte
  var LIMITE_LADO = 0.30;    // até isso (em módulo) = lateral
  var AMPLITUDE_VOL = 0.70;  // amplitude do dia (máx − mín sobre o fechamento) que marca volatilidade

  // ---------- formatação ----------
  function num(v, casas) {
    var s = (Math.abs(v) + 1e-7).toFixed(casas); // 5,6635 guardado como 5,663499… virava 5,663 na placa do $pot e 5,664 na tela (27/12)
    var p = s.split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (v < 0 ? '−' : '') + p.join(',');
  }
  function brl(v, casas) { return 'R$ ' + num(v, casas == null ? 3 : casas); }
  // 13/12 (auditoria): conta de ponto flutuante dá 0,7000000000000117 para uma alta de 0,70% exata; limpa o ruído
  function limpo(v) { return Math.round(v * 1e6) / 1e6; }
  // casas suficientes para o número não "parecer" estar no limite (0,30% ou 0,70%) quando já passou dele
  function casasLimite(a) {
    var casas = 2;
    [LIMITE_LADO, LIMITE_FORTE].forEach(function (L) { while (casas < 4 && a > L && Number(a.toFixed(casas)) <= L) casas++; });
    return casas;
  }
  function pct(v, comSinal) {
    var a = limpo(Math.abs(v)), s = num(a, 2) + '%';
    if (!comSinal) return s;
    return (v > 0 ? '+' : v < 0 ? '−' : '') + s;
  }
  // Percentual em módulo que nunca "parece" estar no limite quando já cruzou.
  function pctLimite(v) {
    var a = limpo(Math.abs(v));
    return num(a, casasLimite(a)) + '%';
  }
  function mil(n) {
    var a = Math.abs(n);
    if (a >= 1e6) return num(a / 1e6, a % 1e6 ? 1 : 0).replace(',0', '') + ' milhões';
    if (a >= 1000) return num(Math.round(a / 1000), 0) + ' mil';
    return num(a, 0);
  }
  function usd(v) {
    var a = Math.abs(v);
    if (a >= 1e9) return 'US$ ' + num(a / 1e9, a % 1e9 ? 2 : 0).replace(/,?0+$/, '') + (a >= 2e9 ? ' bilhões' : ' bilhão');
    if (a >= 1e6) return 'US$ ' + num(a / 1e6, 0) + ' milhões';
    return 'US$ ' + num(a, 0);
  }

  // ---------- horário de Brasília ----------
  function partesBR(iso) {
    var d = new Date(iso);
    var f = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'long', hour12: false });
    var o = {};
    f.formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
    if (o.hour === '24') o.hour = '00';
    return o;
  }
  function hora(iso) { var p = partesBR(iso); return (+p.hour) + 'h' + p.minute; }
  function dataISO(iso) { var p = partesBR(iso); return p.year + '-' + p.month + '-' + p.day; }

  // ---------- cotação ----------
  function variacao(c) {
    if (!c || c.valor == null) return null;
    if (c.variacaoPct != null) return c.variacaoPct;                 // respeita a base da fonte
    if (c.fechamentoAnterior) return (c.valor / c.fechamentoAnterior - 1) * 100;
    return null;
  }
  function extremos(d) {
    var vs = (d.serie || []).map(function (p) { return p.valor; });
    if (d.cotacao && d.cotacao.valor != null) vs.push(d.cotacao.valor);
    if (d.cotacao && d.cotacao.minima != null) vs.push(d.cotacao.minima);
    if (d.cotacao && d.cotacao.maxima != null) vs.push(d.cotacao.maxima);
    if (!vs.length) return null;
    return { min: Math.min.apply(null, vs), max: Math.max.apply(null, vs) };
  }
  // Faixa de mercado pelas regras de 02/12: ±0,70% forte (exato ainda é comum), ±0,30% lateral.
  function faixa(v) {
    if (v == null || isNaN(v)) return null;
    v = limpo(v);
    if (v > LIMITE_FORTE) return 'altaf';
    if (v > LIMITE_LADO) return 'alta';
    if (v >= -LIMITE_LADO) return 'lateral';
    if (v >= -LIMITE_FORTE) return 'queda';
    return 'quedaf';
  }

  var OLHOS = { alta: 'up', altaf: 'strong-up', queda: 'down', quedaf: 'strong-down', lateral: 'flat', vol: 'volatile',
    sem: 'neutral', copom: 'focus', fed: 'alert', payroll: 'wide', ptax: 'focus', feriado: 'sleep', 'dados-eua': 'alert', leilao: 'alert',
    abertura: 'wink', pensando: 'think', fechou: 'deal', noite: 'sleep' };
  var ETIQUETA = { alta: 'note-us', altaf: 'note-us', queda: 'note-us', quedaf: 'note-us', lateral: 'note-us', vol: 'note-us',
    sem: 'cal-empty', copom: 'cal-br', fed: 'cal-us', payroll: 'cal-us', ptax: 'ptax-badge', feriado: 'closed', 'dados-eua': 'cal-us',
    leilao: 'gavel', abertura: 'note-us', pensando: '', fechou: 'check', noite: 'moon' };
  var NOME = { alta: 'Dólar em alta', altaf: 'Alta forte', queda: 'Dólar em queda', quedaf: 'Queda forte', lateral: 'Dólar de lado', vol: 'Volatilidade',
    sem: 'Agenda vazia', copom: 'Copom', fed: 'Fed', payroll: 'Payroll', ptax: 'Ptax de fim de mês', feriado: 'Feriado', 'dados-eua': 'Dado dos EUA',
    leilao: 'Leilão de dólar do BC', abertura: 'Abertura', pensando: 'Analisando', fechou: 'Operação fechada', noite: 'Mercado fechado' };
  var FALA = {
    sem: 'Agenda vazia. Hoje o mercado anda por conta própria.',
    copom: 'Dia de Copom. Fico quieto até sair a decisão de juros.',
    fed: 'Dia de Fed. O mundo inteiro olha para os juros americanos.',
    payroll: 'Payroll hoje. Na hora do dado eu costumo pular.',
    ptax: 'Fim de mês, dia de briga pela Ptax.',
    feriado: 'Feriado. Mercado fechado, eu também.',
    'dados-eua': 'Estou de olho na divulgação de hoje nos Estados Unidos.',
    leilao: 'Hoje acompanho o leilão de dólar do Banco Central.',
    abertura: 'Seis e pouco. O panorama do dia já saiu.',
    noite: 'Mercado fechado. Até amanhã cedo.'
  };

  // Mensagem = lista de pedaços. {t:'texto'} normal, {n:'0,82%'} número em destaque.
  function T(t) { return { t: t }; }
  function N(n) { return { n: n }; }

  function casasDe(v, min) { var n = (String(v).split('.')[1] || '').length; return Math.min(4, Math.max(min || 2, n)); }
  function fraseMercado(est, c, v, ext) {
    var cot = brl(c.valor, Math.max(c.casas || 0, casasDe(c.valor, 2)));
    switch (est) {
      case 'altaf': return [T('Já subo '), N(pctLimite(v)), T(' hoje. Estou a '), N(cot), T('.')];
      case 'quedaf': return [T('Minha queda chegou a '), N(pctLimite(v)), T(' no dia. Estou a '), N(cot), T('.')];
      case 'alta': return [T('Já subo '), N(pctLimite(v)), T(' no dia e estou a '), N(cot), T('.')];
      case 'queda': return [T('Estou a '), N(cot), T(', em queda de '), N(pctLimite(v)), T(' no dia.')];
      case 'vol': return [T('Hoje já oscilei entre '), N(brl(ext.min, 3)), T(' e '), N(brl(ext.max, 3)), T('. Agora estou a '), N(cot), T('.')];
      default: return [T('Estou a '), N(cot), T(', com variação de '), N(pct(v, true)), T(' no dia.')];
    }
  }
  function fraseCurtaMercado(est, v) {
    if (est === 'altaf' || est === 'alta') return [T(' Eu subo '), N(pctLimite(v)), T('.')];
    if (est === 'quedaf' || est === 'queda') return [T(' Eu caio '), N(pctLimite(v)), T('.')];
    return [];
  }

  // Frase de um evento com resultado divulgado (ou etapa do leilão).
  function fraseEvento(e) {
    var r = e.resultado || {};
    if (e.tipo === 'payroll' && r.realizado != null) {
      var f = [T(r.realizado < 0 ? 'Os EUA eliminaram ' : 'Os EUA criaram '), N(mil(r.realizado)), T(' vagas.')];
      if (r.consenso != null) f.push(T(' A expectativa era de '), N((r.consenso < 0 ? 'corte de ' : '') + mil(r.consenso)), T('.'));
      return f;
    }
    if (e.tipo === 'inflacao' && r.realizado != null) {
      var g = [T('A inflação nos EUA veio em '), N(pct(r.realizado, r.realizado < 0)), T(' ' + (r.periodo || '') + '.')];
      if (r.consenso != null) g.push(T(' A expectativa era de '), N(pct(r.consenso, r.consenso < 0)), T('.'));
      return g;
    }
    if ((e.tipo === 'fed' || e.tipo === 'copom') && r.taxa) {
      var h = [T('O ' + (e.tipo === 'fed' ? 'Fed' : 'Copom') + ' anunciou '), N(r.taxa), T(' para os juros.')];
      if (r.ajustePb != null) h.push(T(r.ajustePb === 0 ? ' Juros mantidos.' : ' Ajuste de ' + (r.ajustePb > 0 ? 'alta' : 'corte') + ' de ' + Math.abs(r.ajustePb) + ' pontos-base.'));
      return h;
    }
    if (e.tipo === 'leilao') {
      var mod = r.modalidade || e.modalidade || 'dólar';
      if (r.etapa === 'resultado' && r.aceito != null) return [T('No leilão de ' + mod + ', o BC aceitou '), N(r.aceitoTexto || usd(r.aceito)), T('.')];
      if (r.etapa === 'anunciado' && r.ofertado != null) return [T('O BC anunciou um leilão de ' + mod + ' de '), N((r.ate === false ? '' : 'até ') + (r.ofertadoTexto || usd(r.ofertado))), T('.')];
      if (r.etapa === 'em_curso') return [T('O leilão de ' + mod + ' do BC está em andamento.')];
    }
    if (e.tipo === 'dados-eua' && r.realizado != null) {
      return [T((e.titulo || 'O dado') + ' veio em '), N(r.realizadoTexto || String(r.realizado)), T('.')]
        .concat(r.consenso != null ? [T(' A expectativa era de '), N(r.consensoTexto || String(r.consenso)), T('.')] : []);
    }
    // Qualquer outro dado (PIB, produção industrial, IPCA, Focus...): a rotina manda a frase pronta e curta.
    if (r.frase) return [T(String(r.frase).replace(/\.?$/, '.'))];
    return null;
  }
  function etapaEvento(e) {
    var r = e.resultado;
    if (!r) return 'agendado';
    if (e.tipo === 'leilao') return r.etapa || 'anunciado';
    return 'divulgado';
  }
  var TIPO_ESTADO = { payroll: 'payroll', inflacao: 'dados-eua', 'dados-eua': 'dados-eua', fed: 'fed', copom: 'copom', ptax: 'ptax', leilao: 'leilao' };
  var ETAPA_NOME = { agendado: 'agendado', divulgado: 'divulgado', anunciado: 'anunciado', em_curso: 'em curso', resultado: 'resultado' };

  // ---------- decisão principal ----------
  function decidir(d) {
    var c = d.cotacao || null;
    var v = variacao(c);
    var ext = extremos(d);
    var fx = faixa(v);
    var hoje = d.edicao && d.edicao.data;
    var r = { faixa: fx, variacao: v, novidade: null, fonte: null, hora: null };

    var mercado = null;
    if (fx) {
      mercado = fx;
      var amp = ext && c.fechamentoAnterior ? (ext.max - ext.min) / c.fechamentoAnterior * 100 : 0;
      if (fx === 'lateral' && amp >= AMPLITUDE_VOL) mercado = 'vol';
    }
    // O evento só manda no $pot perto da hora dele: dos 30 min antes até 90 min depois do resultado.
    // Fora disso vale o mercado. (Antes, o primeiro evento do dia ficava no balão o dia inteiro.)
    var agora = d._agora ? new Date(d._agora).getTime() : Date.now();
    var evento = null, dist = Infinity;
    (d.agenda || []).forEach(function (e) {
      if (!TIPO_ESTADO[e.tipo]) return;
      if (hoje && dataISO(e.em) !== hoje) return;
      var t = new Date(e.resultado && e.resultado.em || e.em).getTime(), dt = (t - agora) / 60000;
      var ativo = e.resultado ? dt <= 1 && dt >= -90 : dt <= 30 && dt >= -20;
      if (!ativo) return;
      var peso = d.destaqueEvento === e.id ? -1 : Math.abs(dt);
      if (peso < dist) { dist = peso; evento = e; }
    });

    if (d.feriado) {
      r.estado = 'feriado'; r.olhos = OLHOS.feriado; r.etiqueta = ETIQUETA.feriado;
      r.legenda = 'Feriado'; r.mensagem = [T(FALA.feriado)];
    } else if (evento) {
      var est = TIPO_ESTADO[evento.tipo], etapa = etapaEvento(evento), fr = fraseEvento(evento);
      r.estado = est; r.etiqueta = ETIQUETA[est];
      r.legenda = (evento.nomeCurto || NOME[est]) + ' · ' + ETAPA_NOME[etapa] + ' ' + hora(evento.resultado && evento.resultado.em || evento.em);
      r.evento = evento.id; r.etapa = etapa;
      if (fr) {
        // resultado na mão: olhos passam a mostrar o movimento observado
        r.olhos = mercado ? OLHOS[mercado] : OLHOS[est];
        var frases = fr.filter(function (x) { return x.t && /\.$/.test(x.t); }).length;
        r.mensagem = frases < 2 && (fx === 'altaf' || fx === 'quedaf') ? fr.concat(fraseCurtaMercado(fx, v)) : fr;
        r.fonte = (evento.resultado && evento.resultado.fonte) || evento.fonte || null;
        r.hora = hora(evento.resultado && evento.resultado.em || evento.em);
        r.novidade = 'evento:' + evento.id + ':' + etapa + (evento.resultado && evento.resultado.retificacao ? ':r' + evento.resultado.retificacao : '');
      } else {
        r.olhos = OLHOS[est];
        r.mensagem = [T(FALA[est])];
        r.agendadoPara = hora(evento.em);
        r.fonte = evento.fonte || null;
      }
      if (fx === 'altaf' || fx === 'quedaf') r.olhos = OLHOS[fx];   // faixa forte tem prioridade no visor
    } else if (mercado) {
      r.estado = mercado; r.olhos = OLHOS[mercado]; r.etiqueta = ETIQUETA[mercado];
      r.legenda = (c.nome || 'Dólar') + ' · ' + NOME[mercado].toLowerCase().replace('dólar ', '');
      r.mensagem = fraseMercado(mercado, c, v, ext);
      r.fonte = c.fonte; r.hora = hora(c.observadoEm);
    } else {
      r.estado = d.mercadoFechado ? 'noite' : 'abertura';
      r.olhos = OLHOS[r.estado]; r.etiqueta = ETIQUETA[r.estado];
      r.legenda = NOME[r.estado]; r.mensagem = [T(FALA[r.estado])];
    }
    if (!r.legenda) r.legenda = NOME[r.estado];
    r.nome = NOME[r.estado];
    return r;
  }

  // Deve abrir o balão e pulsar o cifrão? Só quando a novidade é nova.
  // memoria = { vistos: {chave:true}, ultimaFaixa: 'alta' }
  function novidade(dec, memoria) {
    memoria = memoria || {};
    var vistos = memoria.vistos || {};
    if (dec.novidade && !vistos[dec.novidade]) return dec.novidade;
    var forte = dec.faixa === 'altaf' || dec.faixa === 'quedaf';
    if (forte && memoria.ultimaFaixa !== dec.faixa) return 'faixa:' + dec.faixa;
    return null;
  }
  function textoMensagem(m) { return m.map(function (p) { return p.t != null ? p.t : p.n; }).join(''); }

  raiz.SpotLogica = {
    decidir: decidir, novidade: novidade, fraseEvento: fraseEvento, etapaEvento: etapaEvento, faixa: faixa, variacao: variacao, extremos: extremos, textoMensagem: textoMensagem,
    fmt: { num: num, brl: brl, pct: pct, pctLimite: pctLimite, hora: hora, dataISO: dataISO, partesBR: partesBR, usd: usd, mil: mil },
    NOME: NOME, LIMITE_FORTE: LIMITE_FORTE
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
