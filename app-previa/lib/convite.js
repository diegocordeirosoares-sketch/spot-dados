// Convite do $pot em nome de quem chama (21/12, pedido do Diego). Usado pela página /convite/ e pelo app de teste.
// O nome vai só DEPOIS do # do link. O navegador não manda esse trecho ao servidor, então nem o GitHub nem a Mesa recebem o nome.
// Não leva valor, data nem objetivo: quem recebe anota o dele.
(function (raiz) {
  'use strict';
  var URL_CONVITE = 'https://app.mesadecambio.com.br/convite/', MAX = 24;
  // o nome do link pode ser trocado à mão: passa pela mesma regra de quem digita (nome.js); reprovado, o convite abre sem nome
  function limpar(n) { return raiz.SpotNome.ver(n, MAX).nome; }
  function link(n) { n = limpar(n); return URL_CONVITE + (n ? '#de=' + encodeURIComponent(n) : ''); }
  function ler(hash) { var m = /(?:^#|&)de=([^&]*)/.exec(String(hash || '')); if (!m) return ''; try { return limpar(decodeURIComponent(m[1])); } catch (e) { return ''; } }
  function titulo(n) { n = limpar(n); return n ? n + ' te chamou para acompanhar o dólar' : 'Te chamaram para acompanhar o dólar'; }
  // quem manda é a própria pessoa: a mensagem fala por ela, e o nome aparece no título quando o convite abre
  function texto(n) { return 'Vem acompanhar o dólar comigo? O $pot, da Mesa de Câmbio, mostra quanto o seu dólar dá em reais e explica o que mexeu no dia. É grátis:\n' + link(n); }
  raiz.SpotConvite = { limpar: limpar, link: link, ler: ler, titulo: titulo, texto: texto, MAX: MAX };
})(typeof window !== 'undefined' ? window : globalThis);
