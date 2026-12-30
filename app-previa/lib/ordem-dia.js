/* Ordem do dia (29/12/2026, aprovado pelo Diego): Notícias mostra só o que já saiu, um dado por linha; a Agenda mostra só o que vem.
 * Aqui fica a regra, sem desenho: quem desenha é painel.js. Datas em AAAA-MM-DD, no horário de Brasília.
 * SpotOrdem.proximos(textos, hoje)        os próximos dias, lidos de "Amanhã (29/12): ..." e "Na semana: ..." dos textos da Mesa
 * SpotOrdem.destaque(agenda, id, agora)   o dado que fica no alto da Agenda
 * SpotOrdem.feriados(hoje)                os próximos feriados, com os países do mesmo dia juntos
 * SpotOrdem.adiante(hoje, juros, n)       feriados e decisões de juros mais à frente
 * SpotOrdem.linhas(textos, agenda, liga)  junta a expectativa e o resultado do mesmo dado numa linha só */
(function (raiz) {
  'use strict';
  var DIA = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'], D = 864e5;
  function dd(n) { return (n < 10 ? '0' : '') + n; }
  function soma(d, n) { return new Date(Date.parse(d + 'T12:00:00Z') + n * D).toISOString().slice(0, 10); }
  function sem(d) { return new Date(d + 'T12:00:00Z').getUTCDay(); }
  function dist(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / D); }
  function diaBR(em) { return new Date(new Date(em).getTime() - 3 * 36e5).toISOString().slice(0, 10); }
  function plano(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function maiuscula(t) { t = String(t || '').trim(); return t.charAt(0).toUpperCase() + t.slice(1); }

  // ---------- os próximos dias ----------
  var SEMANA = '(amanh[ãa]|segunda|ter[çc]a|quarta|quinta|sexta|s[áa]bado|domingo)(?:-feira)?', DATA = '(\\d{1,2})[ºo°]?\\/(\\d{1,2})';
  function comData(base, dia, mes) { var a = +base.slice(0, 4), d = a + '-' + dd(mes) + '-' + dd(dia); if (dist(base, d) < -180) d = (a + 1) + d.slice(4); return d; }
  function resolve(base, nome, dia, mes) {
    if (dia) return comData(base, +dia, +mes);
    nome = plano(nome); if (/^amanha/.test(nome)) return soma(base, 1);
    var w = DIA.indexOf(nome.replace(/-feira$/, '')); if (w < 0) return null; return soma(base, ((w - sem(base) + 6) % 7) + 1);
  }
  function paisDe(t) {
    var p = plano(t), l = [];
    if (/\bfed\b|\bfomc\b|\beua\b|estados unidos|payroll|\bpce\b|\bcpi\b|\bppi\b|nova york/.test(p)) l.push('US');
    if (/china|chines/.test(p)) l.push('CN'); if (/zona do euro|\bbce\b|europ|alemanha/.test(p)) l.push('EU');
    if (!l.length || /\bbrasil\b|copom|selic|ipca|igp|pnad|caged|focus/.test(p)) l.unshift('BR');
    return l;
  }
  var FERIADO = /feriado|natal|ano-?novo|carnaval|n[ãa]o abre|fechad[ao]|fecha mais cedo/i;
  function itensDe(t) {
    // separa por ponto e vírgula, vírgula e "e", mas "nos EUA e no Brasil" e o que está entre parênteses ficam inteiros
    var guarda = [], x = t.replace(/\([^)]*\)/g, function (m) { guarda.push(m); return '\u0001' + (guarda.length - 1) + '\u0002'; });
    return x.split(/\s*;\s*|,\s+|\s+e\s+(?!n[oa]s?\s|d[oea]s?\s|em\s)/).map(function (p) { return p.replace(/\u0001(\d+)\u0002/g, function (m, i) { return guarda[+i]; }); }).map(function (p) {
      var h = /\(?(?:[àa]s\s+)?\b(\d{1,2})h(\d{2})?\)?/.exec(p), n = p.replace(/\s*\((?:[àa]s\s+)?\d{1,2}h\d{0,2}\)/g, '').replace(/,?\s*[àa]s\s+\d{1,2}h\d{0,2}/g, '');
      n = n.replace(/^\s*(?:tem|com|sai|saem|é|e|h[áa]|sai o|sai a)\s+/i, '').replace(/[.:\s]+$/, '').trim();
      return { hora: h ? +h[1] + 'h' + (h[2] || '00') : '', nome: maiuscula(n), paises: paisDe(n) };
    }).filter(function (i) { return i.nome.length > 2 && !/^que\s/i.test(i.nome) && !FERIADO.test(i.nome); }); // o feriado tem cartão próprio, com data oficial
  }
  function proximos(textos, hoje) {
    var dias = {}, ord = (textos || []).slice().sort(function (a, b) { return new Date(a.publicadoEm || a.criadoEm) - new Date(b.publicadoEm || b.criadoEm); });
    function poe(data, itens, forte) {
      if (!data || data <= hoje || dist(hoje, data) > 14 || !itens.length) return; var v = dias[data];
      // a linha do próprio dia ("Amanhã (29/12): IGP-M (8h)...") vale mais do que o resumo da semana
      if (!v || forte >= v.forte) dias[data] = { data: data, itens: itens, forte: forte };
    }
    ord.forEach(function (t) {
      if (!/^(agenda|fechamento|expectativa)$/.test(t.tipo || '')) return; var base = diaBR(t.publicadoEm || t.criadoEm);
      String(t.texto || '').replace(/[*_\r]/g, '').split('\n').forEach(function (l) {
        l = l.trim(); if (/R\$\s*\d|PTAX/.test(l)) return; // "Sexta: dólar R$ 5,750 | PTAX ..." conta o que passou
        var m = new RegExp('^[•\\-]?\\s*' + SEMANA + '\\s*(?:\\(' + DATA + '\\))?\\s*:\\s*(.+)$', 'i').exec(l);
        if (m) {
          // "Amanhã: ... Sexta: IPCA (9h)." traz outro dia na frase seguinte; "Hoje, às 23h, ..." não é de outro dia
          var fr = m[4].split(/\.\s+(?=[A-ZÀ-Ú])/), atual = resolve(base, m[1], m[2], m[3]), por = {};
          fr.forEach(function (f, i) {
            var o = new RegExp('^' + SEMANA + '\\s*(?:\\(' + DATA + '\\))?\\s*:\\s*(.+)$', 'i').exec(f), dt = atual;
            if (o) { dt = resolve(base, o[1], o[2], o[3]); f = o[4]; } else if (i || /^hoje\b/i.test(f)) return;
            f.split(/\s*;\s*/).forEach(function (p) { // "...; Fed e Copom na quarta (09/12)"
              p = p.replace(/(?:,|\s+e)\s+(?:o\s+)?(?:feriado|natal|ano-?novo|carnaval)[^,;]*$/i, ''); // "PIB (10h30) e feriado na sexta": o PIB continua sendo de amanhã
              var q = noDia(p, base), k = q ? q.data : dt; (por[k] = por[k] || []).push.apply(por[k], itensDe(q ? q.t : p)); });
          });
          Object.keys(por).forEach(function (k) { poe(k, por[k], k === atual ? 2 : 1); }); return;
        }
        m = /^[•\-]?\s*Na semana\s*:\s*(.+)$/i.exec(l); if (!m || /d[óo]lar (caiu|subiu)/i.test(m[1])) return;
        var por2 = {};
        m[1].split(/\s*;\s*/).forEach(function (p) { var q = noDia(p, base); if (q) (por2[q.data] = por2[q.data] || []).push.apply(por2[q.data], itensDe(q.t)); });
        Object.keys(por2).forEach(function (k) { poe(k, por2[k], 1); });
      });
    });
    return Object.keys(dias).sort().map(function (k) { return { data: k, itens: dias[k].itens, comHora: dias[k].itens.some(function (i) { return i.hora; }) }; });
  }
  // acha o dia dentro do pedaço: "Caged e ata do Fed na quarta", "quarta (09/12), decisão de juros", "amanhã tem PCE"
  function noDia(p, base) {
    var m = new RegExp('(?:^|\\s)(?:n[ao]\\s+)?' + SEMANA + '(?:,?\\s*\\(?' + DATA + '\\)?)?,?(?=\\s|$|\\.)', 'i').exec(p); if (!m) return null;
    return { data: resolve(base, m[1], m[2], m[3]), t: (p.slice(0, m.index) + ' ' + p.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim() };
  }

  // ---------- o destaque ----------
  // 1) o dado mais forte do dia, enquanto não sai; 2) depois dele, o próximo dado de hoje ou o que está atrasado
  function destaque(agenda, id, agora) {
    var hoje = diaBR(agora), t = new Date(agora).getTime(), pend = (agenda || []).filter(function (e) { return !e.resultado && diaBR(e.em) === hoje; }).sort(function (a, b) { return new Date(a.em) - new Date(b.em); });
    var passou = function (e) { return new Date(e.em).getTime() <= t; }, res = function (e, tipo) { return e ? { ev: e, tipo: tipo, atrasado: passou(e) } : null; };
    var f = pend.filter(function (e) { return e.id === id; })[0]; if (f && (!passou(f) || horaBR(agora) < 18)) return res(f, 'dia');
    var frente = pend.filter(function (e) { return !passou(e); })[0]; if (frente) return res(frente, 'proximo');
    return horaBR(agora) < 18 ? res(pend[0], 'proximo') : null; // de noite, o que não veio fica na lista, e o alto é do próximo dia
  }
  function horaBR(em) { var d = new Date(new Date(em).getTime() - 3 * 36e5); return d.getUTCHours() + d.getUTCMinutes() / 60; }

  // ---------- feriados e juros ----------
  function mudaCambio(f) { var w = sem(f.ini); return f.ini !== f.fim || (w !== 0 && w !== 6); } // um dia só, no fim de semana, não muda nada
  function feriados(hoje, ate) {
    var F = raiz.SpotFeriados, out = []; if (!F) return out;
    var NOME = { 'Confraternização Universal': 'Ano-Novo' }; // o mesmo dia, com dois nomes oficiais
    F.entre(hoje, soma(hoje, ate || 90), 1).filter(mudaCambio).forEach(function (f) {
      f = { pais: f.pais, ini: f.ini, fim: f.fim, nome: NOME[f.nome] || f.nome.replace(/ Jr\.$/, '') };
      var u = out.filter(function (g) { return g.ini === f.ini && plano(g.nome) === plano(f.nome); })[0];
      if (u) { u.paises.push(f.pais); return; } out.push({ ini: f.ini, fim: f.fim, nome: f.nome, paises: [f.pais], hoje: f.ini <= hoje && f.fim >= hoje });
    });
    out.forEach(function (f) { if (f.paises.indexOf('BR') >= 0) f.fim = f.ini > hoje || F.eFeriado(hoje, 'BR') ? diasBR(f) : f.fim; f.paises.sort(function (a, b) { return 'BR US EU CN'.indexOf(a) - 'BR US EU CN'.indexOf(b); }); });
    return out;
  }
  function diasBR(f) { var F = raiz.SpotFeriados, d = f.ini; while (F.eFeriado(soma(d, 1), 'BR')) d = soma(d, 1); return d; }
  // o feriado que vira o segundo cartão: Brasil, EUA e Europa a 7 dias; só na China, a 15, porque lá param vários dias seguidos
  function feriadoPerto(hoje) { return feriados(hoje, 15).filter(function (f) { return f.hoje || dist(hoje, f.ini) <= (f.paises[0] === 'CN' ? 15 : 7); })[0] || null; }
  var EM = { BR: 'no Brasil', US: 'nos EUA', CN: 'na China', EU: 'na Europa' };
  function lista(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]; }
  function efeitoFeriado(f) {
    var fora = f.paises.filter(function (p) { return p !== 'BR'; }), br = f.paises.indexOf('BR') >= 0;
    return br ? fora.length ? 'Sem câmbio no Brasil e lá fora' : 'Sem câmbio no Brasil' : 'Crédito ' + lista(fora.map(function (p) { return EM[p]; })) + ' pode atrasar';
  }
  var BC = { BR: 'Copom', US: 'Fed', EU: 'BCE' };
  function adiante(hoje, juros, n, fora) {
    var l = feriados(hoje, 90).filter(function (f) { return f.ini > hoje && !(fora && fora.ini === f.ini && fora.nome === f.nome); }).map(function (f) { return { data: f.ini, nome: f.nome.replace(/ Jr\.$/, ''), paises: f.paises, x: efeitoFeriado(f), feriado: true }; }), dj = {};
    Object.keys(juros || {}).forEach(function (p) { (juros[p] || []).forEach(function (d) { if (d > hoje && dist(hoje, d) <= 90) (dj[d] = dj[d] || []).push(p); }); });
    Object.keys(dj).forEach(function (d) { l.push({ data: d, nome: dj[d].length === 1 && dj[d][0] === 'EU' ? 'Juros da Europa' : 'Juros: ' + lista(dj[d].map(function (p) { return BC[p]; })), paises: dj[d], x: dj[d].length === 1 && dj[d][0] === 'EU' ? 'Decisão do BCE' : 'Dólar pode oscilar mais' }); });
    return l.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; }).slice(0, n || 3);
  }

  // ---------- um dado por linha ----------
  // liga(texto) devolve o evento da agenda de que o texto fala. Volta: linhas (o que já saiu), espera (a expectativa de dado que não saiu, por
  // evento), par (chave: id do resultado, valor: id da expectativa que entra no mesmo Story) e agenda (o texto "Agenda do câmbio", que é o enviar da aba Agenda)
  function assunto(t) { return plano(t.titulo).replace(/\b(resultado|expectativa)\b/g, '').replace(/\s*-?\s*\d{1,2}\/\d{1,2}.*$/, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function linhas(textos, liga) {
    var r = { textos: [], espera: {}, par: {}, agenda: null }, por = {}, exp = [];
    (textos || []).forEach(function (t) {
      if (t.tipo === 'agenda') { r.agenda = t; return; }
      if (t.tipo === 'expectativa-dado') { exp.push(t); return; }
      r.textos.push(t); if (t.tipo === 'dado') { var e = liga(t), k = e ? 'ev:' + e.id : 'as:' + assunto(t); por[k] = t; por['as:' + assunto(t)] = t; }
    });
    exp.forEach(function (t) {
      var e = liga(t), d = (e && por['ev:' + e.id]) || por['as:' + assunto(t)];
      if (d) r.par[d.id] = t; else if (e && !e.resultado) r.espera[e.id] = t; else if (e) r.par['ev:' + e.id] = t; else r.textos.push(t); // sem dado na agenda para acompanhar, continua sendo uma notícia
    });
    return r;
  }
  raiz.SpotOrdem = { proximos: proximos, destaque: destaque, feriados: feriados, feriadoPerto: feriadoPerto, efeitoFeriado: efeitoFeriado, adiante: adiante, linhas: linhas, paisDe: paisDe, dist: dist, soma: soma };
})(typeof window !== 'undefined' ? window : globalThis);
