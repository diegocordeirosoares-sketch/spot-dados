(function () {
  'use strict';
  var nome = SpotConvite.ler(location.hash);
  if (nome) document.getElementById('tit').textContent = SpotConvite.titulo(nome); // sempre como texto, nunca HTML
  try { var s = document.getElementById('spot'); s.innerHTML = SpotDesenho.svg('cv-'); SpotDesenho.aplicar(s.querySelector('svg'), 'cv-', { olhos: 'wink', etiqueta: null, legenda: '' }); var b = document.getElementById('cv-badge'); if (b) b.style.display = 'none'; } catch (e) {}
  // no iPhone e no iPad o botão principal é a loja; nos outros, o app abre no navegador
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (ios) { var a = document.getElementById('bt1'), c = document.getElementById('bt2'), l = c.href; a.href = l; a.textContent = 'Baixar o $pot'; c.href = '../app/'; c.textContent = 'Ver agora, sem baixar'; }
})();
