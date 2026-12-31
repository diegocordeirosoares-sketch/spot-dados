/* Avisos das 9h marcados no próprio iPhone (31/12/2026, Diego aprovou os textos): dia do objetivo, checklist e calendário.
 * O primeiro nome da pessoa entra só aqui e no alerta de preço dela; os avisos que vão para todo mundo nunca levam nome.
 * O nome não sai do celular: a página de privacidade promete isso.
 * No texto, {I} é o nome no começo ("Diego, o seu pagamento...") e {V} é o nome no meio ou no fim ("..., Diego."). Sem nome, a frase fica inteira.
 * Regras: no máximo um aviso das 9h com nome por dia; no dia do objetivo, vencimento e checklist viram um aviso só. */
(function (raiz) {
  'use strict';
  var K = 'spot-lemb', TIT = 'Mesa de Câmbio • $pot avisa', HORA = 9, TRATO = /^(dr|dra|sr|sra|srta|dona|seu|prof|profa)$/i;
  function primeiro(n) {
    var ps = String(n || '').trim().split(/\s+/).filter(Boolean), p = ps.length > 1 && TRATO.test(ps[0]) ? ps[1] : ps[0] || '';
    if (!p || p.length > 20 || TRATO.test(p) || !/^\p{L}[\p{L}\p{M}'-]*$/u.test(p)) return '';
    if (raiz.SpotNome && raiz.SpotNome.ver(p).motivo) return '';
    return p.length > 1 && (p === p.toUpperCase() || p === p.toLowerCase()) ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : p;
  }
  function escreve(t, nome) { t = t.replace(/\{I\}/g, function () { return nome ? nome + ', ' : ''; }).replace(/\{V\}/g, function () { return nome ? ', ' + nome : ''; }); return t.charAt(0).toUpperCase() + t.slice(1); }

  // ---------- textos do objetivo e da checklist (tipo: viagem, receber ou pagar) ----------
  var DIA = {
    viagem: 'Chegou o dia da viagem{V}. Antes de sair, confira o passaporte e o cartão. Boa viagem!',
    pagar: '{I}o seu pagamento lá fora vence hoje. Se ainda falta enviar, fale com a Mesa para assessorar você na sua operação.',
    receber: 'Hoje é o dia do seu recebimento{V}. Confira se o dinheiro chegou e quanto entrou em reais.'
  };
  function noDia(tipo) { return DIA[tipo] || DIA.pagar; }
  // n = dias entre o aviso e a data (a etapa marcada depois da hora avisa no mesmo dia, com os dias que faltam de verdade)
  function etapa(tipo, n) {
    var v = tipo === 'viagem', c = v ? 'viagem' : tipo === 'receber' ? 'recebimento' : 'pagamento';
    if (n <= 0) return noDia(tipo);
    if (n === 1) return '{I}' + (v ? 'a ' : 'o ') + c + ' é amanhã. Dê uma última olhada na lista ainda hoje.';
    if (n <= 7) return (v ? 'A ' : 'O ') + c + ' é daqui a ' + (n === 7 ? 'uma semana' : n + ' dias') + '{V}. Veja o que ainda está aberto na sua lista.';
    return '{I}' + (n === 30 ? 'falta um mês' : 'faltam ' + n + ' dias') + ' para ' + (v ? 'a sua ' : 'o seu ') + c + '. Dá para ver a primeira parte da lista com calma.';
  }

  // ---------- marcação ----------
  function ler() { try { var o = JSON.parse(raiz.localStorage.getItem(K)); return o && o.l ? o : { n: '', l: {} }; } catch (e) { return { n: '', l: {} }; } }
  function guardar(o) { try { raiz.localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} }
  function agora() { var p = new Date(Date.now() - 3 * 36e5).toISOString(); return { dia: p.slice(0, 10), h: +p.slice(11, 13) }; }
  function nomeAgora() { var P = raiz.SpotPerfil; return primeiro(P && P.nome ? P.nome() : ''); }
  function ponte() { var N = raiz.SpotNativo; return N && N.pedir ? N : null; }
  function ordem(id) { return id.indexOf('venc-') === 0 ? 0 : id.indexOf('check-') === 0 ? 1 : 2; }
  // o texto de cada aviso daquele dia; null = não toca (a checklist do dia, quando o vencimento da mesma conta já avisa)
  function doDia(o, dia) {
    var ids = Object.keys(o.l).filter(function (i) { return o.l[i].d === dia; }).sort(function (a, b) { return ordem(a) - ordem(b) || (a < b ? -1 : 1); }), r = {}, usou = false;
    ids.forEach(function (i) {
      var m = /^check-(.+)-0$/.exec(i);
      if (m && o.l['venc-' + m[1]] && o.l['venc-' + m[1]].d === dia) { r[i] = null; return; }
      r[i] = escreve(o.l[i].t, usou ? '' : o.n); usou = true;
    });
    return r;
  }
  function limpa(o, hoje) { Object.keys(o.l).forEach(function (i) { if (o.l[i].d < hoje) delete o.l[i]; }); }
  // manda para o iPhone o que mudou naquele dia. O aviso cuja hora já passou não é mandado de novo: o iPhone tocaria outra vez
  function acerta(o, dia, menos) {
    var N = ponte(), a = agora(), r = doDia(o, dia); if (!N || dia < a.dia || (dia === a.dia && a.h >= HORA)) return;
    Object.keys(r).forEach(function (i) {
      if (i === menos || o.l[i].x === r[i]) return; o.l[i].x = r[i];
      (r[i] === null ? N.pedir('lembrete-tirar', { lembrete: i }) : N.pedir('lembrete', { lembrete: i, dia: dia, hora: HORA, titulo: TIT, texto: r[i] })).catch(function () {});
    });
  }
  function marca(id, dia, texto) {
    var N = ponte(); if (!N) return Promise.resolve(null);
    var o = ler(), antes = o.l[id] && o.l[id].d; limpa(o, agora().dia); o.n = nomeAgora(); o.l[id] = { d: dia, t: texto };
    var x = doDia(o, dia)[id]; o.l[id].x = x; acerta(o, dia, id); if (antes && antes !== dia) acerta(o, antes); guardar(o);
    if (x === null) return N.pedir('lembrete-tirar', { lembrete: id }).then(function () { return { ok: true }; });
    return N.pedir('lembrete', { lembrete: id, dia: dia, hora: HORA, titulo: TIT, texto: x });
  }
  function tira(id) {
    var N = ponte(), o = ler(), d = o.l[id] && o.l[id].d; delete o.l[id]; if (d) acerta(o, d); guardar(o);
    return N ? N.pedir('lembrete-tirar', { lembrete: id }) : Promise.resolve(null);
  }
  // o nome mudou (ou foi apagado): os avisos que ainda vão tocar saem com o nome novo, e o do alerta de preço também
  function renomeia() {
    var o = ler(), n = nomeAgora(), N = ponte(), a = agora(); 
    if (N) N.pedir('nome', { nome: n }).catch(function () {});
    else if (raiz.caches && raiz.caches.open) raiz.caches.open('spot-eu').then(function (c) { return n ? c.put('/spot-eu-nome', new Response(n)) : c.delete('/spot-eu-nome'); }).catch(function () {});
    if (o.n === n) return; o.n = n; limpa(o, a.dia);
    var ds = {}; Object.keys(o.l).forEach(function (i) { ds[o.l[i].d] = 1; }); Object.keys(ds).forEach(function (d) { acerta(o, d); }); guardar(o);
  }
  raiz.SpotAviso9 = { primeiro: primeiro, escreve: escreve, noDia: noDia, etapa: etapa, marca: marca, tira: tira, renomeia: renomeia };
})(typeof window !== 'undefined' ? window : globalThis);
