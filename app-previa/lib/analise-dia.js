// 21/12/2026 noite (Diego): "Preciso responder ali o que diz a pergunta: Por que mexeu? Falas soltas não resolvem, precisa ter
// contexto e dados". A resposta é escrita por análise em alguns momentos do pregão e publicada no hoje.json (campo analises:
// { em, texto, mais, fontes: [{ nome, url }], fechamento }). O app só mostra, com a hora dela, e tira da tela quando o dólar vira.
// Aqui ninguém deduz motivo nem monta frase. Não lê a tela, para o teste rodar sem navegador.
(function (raiz) {
  'use strict';
  var HORAS = 4, CONTRA = 0.30, A_FAVOR = 0.70; // CONTRA e A_FAVOR em pontos da variação do dia (faixas do $pot)
  function validas(l, agora, dia) {
    return (Array.isArray(l) ? l : []).filter(function (a) { return a && a.texto && a.em && new Date(a.em) <= agora && (!dia || dia(a.em)); })
      .sort(function (a, b) { return new Date(a.em) - new Date(b.em); });
  }
  // o dólar virou depois da análise? de = % do dia na hora dela, x = % agora. Andar mais no mesmo sentido não desmente o motivo,
  // até o ponto em que o movimento já é outro
  function virou(de, x) {
    if (Math.abs(de) < 0.15) return Math.abs(x - de) > CONTRA;
    var lado = de > 0 ? 1 : -1, anda = (x - de) * lado;
    return anda < -CONTRA || anda > A_FAVOR || (x * lado < -0.05);
  }
  // o = { analises (já do dia), agora, valor, base, valorEm(em), fechou } -> { a } | { virou: a } | {}
  function atual(o) {
    var l = validas(o.analises, o.agora);
    if (o.fechou) { var f = l.filter(function (a) { return a.fechamento === true; }).pop(); return f ? { a: f } : {}; }
    var a = l.filter(function (y) { return y.fechamento !== true; }).pop();
    if (!a || o.agora - new Date(a.em) > HORAS * 3600000) return {};
    var de = o.valorEm(a.em); if (!de || !o.valor || !o.base) return {};
    return virou((de / o.base - 1) * 100, (o.valor / o.base - 1) * 100) ? { virou: a } : { a: a };
  }
  raiz.SpotAnaliseDia = { atual: atual, virou: virou, validas: validas };
})(typeof window !== 'undefined' ? window : globalThis);
