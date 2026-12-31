// Botão "Instalar o $pot": no Android instala com um toque (aviso do Chrome); no iPhone mostra o caminho
// Compartilhar > Adicionar à Tela de Início, porque a Apple não deixa um site instalar sozinho.
(function () {
  'use strict';
  var instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true || !!window.SPOT_NATIVO;
  var COMPART = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  var MAIS = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  window.SpotGuiaIOS = function () { guiaIOS(); };
  if ('serviceWorker' in navigator) {
    // quando uma versão nova do app assume, a tela recarrega uma vez sozinha
    var tinha = !!navigator.serviceWorker.controller, recarregou = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (tinha && !recarregou) { recarregou = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) { reg.update().catch(function () {}); }).catch(function () {});
  }
  if (instalado) return;
  var ua = navigator.userAgent, iOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var safari = iOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|Instagram|FBAN|FBAV/.test(ua);
  var pedido = null;
  try { var ate = +localStorage.getItem('spot-instalar-fechado'); if (ate && Date.now() < ate) return; } catch (e) {}
  function barra(botao) {
    var b = document.createElement('div'); b.className = 'instalar';
    b.innerHTML = '<img src="../icone-gerencial.png" alt="" width="40" height="40"><div><b>Instale o $pot</b><small>' + (safari ? 'Fica na tela de início, como um app' : 'Um toque e ele fica na tela de início') + '</small></div>' +
      '<button type="button" class="instalar-ok">' + botao + '</button><button type="button" class="instalar-x" aria-label="Agora não">×</button>';
    var alvo = document.getElementById('rolagem'); alvo.insertBefore(b, alvo.firstChild);
    b.querySelector('.instalar-x').onclick = function () { b.remove(); try { localStorage.setItem('spot-instalar-fechado', Date.now() + 7 * 864e5); } catch (e) {} };
    return b;
  }
  function guiaIOS() {
    // no visual claro a guia é uma folha como as outras
    if (document.documentElement.classList.contains('claro') && window.SpotFolha && window.SpotClaro) {
      var k = SpotClaro.k, fo = SpotFolha.abrir('<h3>Instalar no iPhone</h3><p class="n-ap">São dois toques no Safari.</p>' +
        '<ol class="ins9"><li><i>1</i><span>Toque em ' + k('env', 21) + ' <b>Compartilhar</b>, na barra do Safari.</span></li><li><i>2</i><span>Desça, toque em <b>Adicionar à Tela de Início</b> e depois em Adicionar.</span></li></ol>' +
        '<div class="ins9-c"><img src="../icone-gerencial.png" alt=""><span>O $pot fica na tela de início, como qualquer app.</span></div><button class="folha-ok" type="button" data-fechar>Entendi</button>', true); return fo;
    }
    var f = document.createElement('div'); f.className = 'folha-fundo'; f.innerHTML =
      '<div class="folha" role="dialog" aria-modal="true"><span class="folha-pega"></span><h3>Instalar no iPhone</h3>' +
      '<p class="folha-sub">A Apple não deixa o site instalar sozinho. São dois toques:</p>' +
      '<ol class="passos"><li><span class="n">1</span><span>Toque em ' + COMPART + ' <b>Compartilhar</b>, na barra do Safari.</span></li>' +
      '<li><span class="n">2</span><span>Desça e toque em ' + MAIS + ' <b>Adicionar à Tela de Início</b>. Depois, em Adicionar.</span></li></ol>' +
      '<p class="folha-nota">O $pot aparece na tela de início com o ícone do mascote.</p><button class="folha-ok" type="button">Entendi</button></div>' +
      '<div class="seta-baixo" aria-hidden="true"></div>';
    document.body.appendChild(f); requestAnimationFrame(function () { f.classList.add('aberta'); });
    f.onclick = function (e) { if (e.target === f || e.target.closest('.folha-ok')) { f.classList.remove('aberta'); setTimeout(function () { f.remove(); }, 260); } };
  }
  function pronto(fn) { if (document.getElementById('rolagem')) fn(); else addEventListener('DOMContentLoaded', fn); }
  if (safari) pronto(function () { barra('Como instalar').querySelector('.instalar-ok').onclick = function () { if (window.SpotConta) SpotConta('toque/instalar-iphone'); guiaIOS(); }; });
  else if (iOS) pronto(function () { barra('Abrir no Safari').querySelector('.instalar-ok').onclick = function () { alert('No iPhone, só o Safari instala apps da web. Copie o link e abra no Safari.'); }; });
  addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); pedido = e;
    pronto(function () {
      if (document.querySelector('.instalar')) return;
      var b = barra('Instalar');
      b.querySelector('.instalar-ok').onclick = function () { if (window.SpotConta) SpotConta('toque/instalar'); pedido.prompt(); pedido.userChoice.then(function (r) { if (r.outcome === 'accepted') b.remove(); }); };
    });
  });
  addEventListener('appinstalled', function () { var b = document.querySelector('.instalar'); if (b) b.remove(); });
})();
