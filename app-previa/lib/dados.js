// Camada de dados da extensão. A tela só conversa com isto, nunca com a fonte direto.
// Ordem: arquivo do dia baixado pelo background (chrome.storage.local) -> exemplo embutido.
// Quando o background grava dados novos, quem assinou é avisado e redesenha sozinho.
(function (raiz) {
  'use strict';
  var EXEMPLO = 'dados/exemplo-2026-12-02.json';
  var temChrome = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function lerExemplo() {
    if (raiz.SPOT_DADOS_EMBUTIDOS) return Promise.resolve(clone(raiz.SPOT_DADOS_EMBUTIDOS));
    var url = temChrome ? chrome.runtime.getURL(EXEMPLO) : EXEMPLO;
    return fetch(url).then(function (r) { return r.json(); });
  }

  // 13/12 (qualidade): trava de tom, a mesma de ferramentas/conferir_texto.py e worker/src/trava.js
  // (ferramentas/teste-trava-sincronia.mjs confere que as três batem). Texto da rotina que cai aqui não aparece;
  // texto do Diego só aparece se estiver sem bloqueio ou validado por ele.
  var PROIBIDO = [
    /\b(ACC|ACE|NDF)\b/, /\bD\s?\+\s?\d\b/,
    /\bsem\s+tarifas?\b|\btarifas?\s+(de\s+contrato|banc[áa]rias?|da\s+remessa|do\s+c[âa]mbio)/i,
    /\bfech(e|ar|a)\s+(o\s+|seu\s+|o\s+seu\s+)?c[âa]mbio\b/i,
    /\b(vai|irá|ir[aá])\s+(subir|cair|disparar|despencar|chegar\s+a)\b|\bcom\s+certeza\b|\bcertamente\b|\bgarantid[oa]\b/i
  ];
  function proibido(x) { var t = String(x || '').replace(/[*_]/g, ''); return PROIBIDO.some(function (rx) { return rx.test(t); }); }
  function liberado(t) { if (!t || t.validado) return true; if (t.bloqueio && t.bloqueio.length) return false; return !proibido([t.titulo, t.texto, t.resumo].join('\n')); }

  // Junta a cotação ao vivo (se ligada nas opções) com a edição do dia.
  function juntar(d, viva, fonte) {
    d._fonte = fonte || null;
    if (d.resumo && proibido(d.resumo)) d.resumo = null;
    if (d.analises) d.analises = (Array.isArray(d.analises) ? d.analises : []).filter(function (a) { return a && a.texto && !proibido((a.titulo || '') + '\n' + a.texto + '\n' + (a.mais || '')); }); // respostas do "Por que mexeu?" (21/12)
    if (d.leitura && d.leitura.texto && proibido(d.leitura.texto)) d.leitura = Object.assign({}, d.leitura, { texto: null });
    // 07/12 (Diego: sumiu o histórico no fim de semana): sábado e domingo não há pregão. A AwesomeAPI
    // às vezes manda cotação com data do fim de semana; aí o app achava que era um dia novo e trocava a
    // linha de sexta por um ponto só. No fim de semana a cotação ao vivo é ignorada e fica o fechamento.
    if (viva && viva.data && viva.data !== d.edicao.data && fimDeSemana(viva.data)) viva = null;
    if (viva && viva.valor != null) {
      var mesmaData = viva.data === d.edicao.data;
      var ant = viva.variacaoPct != null ? viva.valor / (1 + viva.variacaoPct / 100) : null;
      d.cotacao = Object.assign({}, d.cotacao, {
        valor: viva.valor, casas: 4, varDe: null, variacaoPct: viva.variacaoPct, fechamentoAnterior: ant,
        minima: viva.minima, maxima: viva.maxima, observadoEm: viva.observadoEm, fonte: viva.fonte, fonteUrl: null, atrasoMin: viva.atrasoMin || null
      });
      d._viva = true;
      d._edicaoAntiga = !mesmaData;
      if (mesmaData && viva.pontos) {
        // 06/12: os pontos ao vivo entram no meio da linha também (antes só depois do último ponto da Mesa)
        var tem = d.serie.map(function (p) { return new Date(p.em).getTime(); });
        viva.pontos.forEach(function (p) {
          var t = new Date(p.em).getTime();
          if (!tem.some(function (x) { return Math.abs(x - t) < 120000; })) { d.serie.push({ id: 'v' + p.em, em: p.em, valor: p.valor, casas: 4, fonte: p.fonte || viva.fonte, url: null, evento: null }); tem.push(t); }
        });
        d.serie.sort(function (a, b) { return new Date(a.em) - new Date(b.em); });
        // 09/12 (Diego): o ponto de agora do gráfico é a taxa mais recente (o servidor grava de 5 em 5 min; a ao vivo pode ser mais nova)
        var tv = new Date(viva.observadoEm).getTime(), ul = d.serie[d.serie.length - 1];
        if (ul && tv >= new Date(ul.em).getTime() - 120000) {
          if (Math.abs(new Date(ul.em).getTime() - tv) < 120000) { ul.valor = viva.valor; ul.em = viva.observadoEm; }
          else d.serie.push({ id: 'v' + viva.observadoEm, em: viva.observadoEm, valor: viva.valor, casas: 4, fonte: viva.fonte, url: null, evento: null });
        }
      }
      if (!mesmaData) {
        // A edição é de outro dia: o gráfico mostra só as cotações ao vivo registradas hoje.
        d.serie = (viva.pontos || []).map(function (p) { return { id: 'v' + p.em, em: p.em, valor: p.valor, casas: 4, fonte: viva.fonte, url: null, evento: null }; });
        d._dataHoje = viva.data;
      }
    }
    return d;
  }

  function fimDeSemana(iso) { var w = new Date(iso + 'T12:00:00-03:00').getUTCDay(); return w === 0 || w === 6; }

  // Data de hoje no horário de Brasília (AAAA-MM-DD).
  function hojeBR() {
    var o = {};
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
    return o.year + '-' + o.month + '-' + o.day;
  }

  // 14/12 (Diego): texto de EXPECTATIVA para um dado (ex.: Focus antes de sair) precisa dizer no título que é expectativa;
  // senão parece repetido com o resultado ("Boletim Focus · 8h25" e "Boletim Focus · resultado"). A hora sai do título
  // (o card já mostra a hora) e entra "· expectativa".
  function tituloClaro(t) {
    var tit = String((t && t.titulo) || '');
    var ehExp = t && (t.tipo === 'expectativa-dado' || (t.tipo !== 'expectativa' && /^\W*expectativa\s*[-–·:]/i.test(String(t.texto || ''))));
    if (!ehExp || /expectativa/i.test(tit)) return tit;
    var base = tit.replace(/\s*[·\-–(]\s*(\d{1,2}h\d{0,2}|\d{1,2}:\d{2})\)?\s*$/i, '').trim();
    return (base || 'Dado do dia') + ' · expectativa';
  }

  // Áudio e textos que o Diego publicou pelo gerencial (diego.json). Só valem no dia em que saíram.
  function juntarDiego(d, dg) {
    // 12/12 (Diego): depois da meia-noite (e no fim de semana) o diego.json ainda é do último dia útil, o mesmo da edição
    // mostrada; antes ele era descartado e as notícias do fim do dia sumiam até o arquivo do histórico sair.
    if (!dg || dg.versao !== 1 || (dg.data !== hojeBR() && dg.data !== (d && (d._dataHoje || (d.edicao && d.edicao.data))))) return d;
    var textos = (dg.textos || []).filter(function (t) { return t && t.id && t.texto && liberado(t); });
    // o mesmo título publicado duas vezes (texto corrigido): fica só o mais novo
    var porTitulo = {};
    textos.forEach(function (t) { var k = String(t.titulo || '').toLowerCase(), q = porTitulo[k]; if (!q || new Date(t.publicadoEm || t.criadoEm) > new Date(q.publicadoEm || q.criadoEm)) porTitulo[k] = t; });
    textos = textos.filter(function (t) { return porTitulo[String(t.titulo || '').toLowerCase()] === t; });
    if (!dg.audio && !textos.length) return d;
    d.diego = { data: dg.data, audio: dg.audio && dg.audio.url ? dg.audio : null, audios: audiosDe(dg), textos: textos };
    if (d.diego.audio) {
      d.leitura = Object.assign({}, d.leitura, { audioUrl: dg.audio.url, audioTitulo: dg.audio.titulo || null, audioDuracao: dg.audio.duracaoSeg || null });
    }
    d.linhaDoTempo = (d.linhaDoTempo || []).filter(function (e) { return e.tipo !== 'diego'; });
    // 07/12: alerta da escada do dólar vem com emoji no título (🔻/🔺); no app vira ▼/▲ e o resto some
    var semEmoji = function (x) { return String(x || '').replace(/\u{1F53B}|\u{1F4C9}/gu, '▼').replace(/\u{1F53A}|\u{1F4C8}/gu, '▲').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim(); };
    textos = textos.map(function (t) { var c = {}; for (var k in t) c[k] = t[k]; c.titulo = semEmoji(tituloClaro(t)); return c; });
    d.diego.textos = textos;
    textos.forEach(function (t) {
      d.linhaDoTempo.push({ id: 'dg-' + t.id, em: t.publicadoEm || t.criadoEm, pais: 'BR', titulo: t.titulo, fonte: 'Mesa de Câmbio', tipo: 'diego', texto: t.texto, resumo: t.resumo || null });
    });
    return d;
  }

  // 27/12 (Diego: "posso colocar mais áudios no dia"): o gerencial guarda todos em `audios`; `audio` continua sendo o mais
  // novo, para o app da loja e o relógio. Arquivo antigo, só com `audio`, vale como um áudio.
  function audiosDe(dg) {
    var l = (dg && Array.isArray(dg.audios) ? dg.audios : []).filter(function (a) { return a && a.url && a.em; }), u = dg && dg.audio;
    if (u && u.url && !l.some(function (a) { return a.url === u.url; })) l = l.concat(u);
    return l.slice().sort(function (a, b) { return new Date(a.em) - new Date(b.em); });
  }

  // Lista do que o Diego publicou hoje, do mais novo para o mais antigo: [{ chave, tipo, titulo, ... }].
  function itensDiego(d) {
    var dg = d && d.diego; if (!dg) return [];
    var r = [];
    audiosDe(dg).forEach(function (a) { r.push({ chave: 'diego:audio:' + (a.id || a.url), tipo: 'audio', titulo: a.titulo || 'Áudio do Diego', resumo: a.resumo || null, duracaoSeg: a.duracaoSeg || null, em: a.em }); });
    (dg.textos || []).forEach(function (t) { r.push({ chave: 'diego:texto:' + t.id, tipo: 'texto', titulo: t.titulo, resumo: t.resumo || null, em: t.publicadoEm || t.criadoEm }); });
    return r.sort(function (a, b) { return new Date(b.em) - new Date(a.em); });
  }

  function carregar() {
    if (!temChrome) return lerExemplo().then(function (d) { return juntarDiego(juntar(d, raiz.SPOT_VIVA || null, null), raiz.__diego || null); });
    return new Promise(function (ok, falha) {
      chrome.storage.local.get(['dados', 'cotacaoViva', 'estadoFonte', 'diego'], function (o) {
        chrome.storage.sync.get({ cotacaoViva: true }, function (cfg) {
          try {
            var viva = cfg.cotacaoViva ? o.cotacaoViva : null;
            if (o.dados) ok(juntarDiego(juntar(clone(o.dados), viva, o.estadoFonte), o.diego));
            else lerExemplo().then(function (d) { ok(juntarDiego(juntar(d, viva, o.estadoFonte), o.diego)); }).catch(falha);
          } catch (e) { falha(e); }
        });
      });
    });
  }

  var ouvintes = [];
  // Usado só fora da extensão (prévia): entrega dados novos a quem assinou, como o background faria.
  function injetar(d, dg, viva) { if (dg !== undefined) raiz.__diego = dg; var x = juntarDiego(juntar(clone(d), viva || null, null), raiz.__diego || null); ouvintes.forEach(function (cb) { cb(clone(x)); }); }
  function assinar(cb) {
    ouvintes.push(cb);
    carregar().then(cb);
    if (!temChrome) return;
    chrome.storage.onChanged.addListener(function (m, area) {
      if ((area === 'local' && (m.dados || m.cotacaoViva || m.estadoFonte || m.diego)) || (area === 'sync' && m.cotacaoViva)) carregar().then(cb);
    });
  }

  // Memória do que o $pot já anunciou (uma novidade por vez, sem repetir).
  function lerMemoria(cb) {
    if (!temChrome) return cb(raiz.__memSpot || {});
    chrome.storage.local.get({ memSpot: {} }, function (o) { cb(o.memSpot); });
  }
  function gravarMemoria(m) {
    if (!temChrome) { raiz.__memSpot = m; return; }
    chrome.storage.local.set({ memSpot: m });
  }

  // Aviso de status para a tela: demonstração, atrasado ou falha da fonte.
  function aviso(d) {
    var f = d._fonte, L = raiz.SpotLogica;
    if (f && f.ok === false) return 'Sem atualização desde ' + (f.ultimoSucesso ? L.fmt.hora(f.ultimoSucesso) : 'a última leitura') + '. Mostrando os últimos dados salvos.';
    if (d._viva && (d._edicaoAntiga || d.edicao.status === 'historical')) return 'Cotação ao vivo. Notícias e agenda da edição de ' + d.edicao.data.split('-').reverse().slice(0, 2).join('/') + '.';
    if (d.edicao.status === 'historical') return d.edicao.rotulo || 'Dados de demonstração.';
    return null;
  }

  raiz.SpotDados = { proibido: proibido, tituloClaro: tituloClaro, _juntarDiego: juntarDiego, liberado: liberado, hojeBR: hojeBR, audiosDe: audiosDe, itensDiego: itensDiego, carregar: carregar, assinar: assinar, injetar: injetar, lerMemoria: lerMemoria, gravarMemoria: gravarMemoria, aviso: aviso };
})(typeof globalThis !== 'undefined' ? globalThis : this);
