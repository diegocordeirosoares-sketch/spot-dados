// Avisos com o app fechado (Fase 3, 05/12/2026): inscreve este aparelho no servidor spot-avisos (Cloudflare)
// e mantém lá os alertas de preço e a escolha de receber os textos novos do Diego.
// No iPhone só funciona com o app instalado na tela de início (iOS 16.4 ou mais novo).
(function () {
  'use strict';
  var URL_AVISOS = 'https://spot-avisos.mesadecambio.workers.dev';
  var CHAVE_PUBLICA = 'BNPMBGPmC41VcA3zKMT8SdPzYT5_BR7VhDQiUsASNC-y7FIne-84oQvsKl9GE2-b-NPLiThAKFRe65w1iShFIFo';
  var ua = navigator.userAgent;
  var iOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  // 09/12: dentro do app nativo do iPhone (App Store) o aviso vem pela Apple (APNs), não pelo Web Push
  var nativo = !!(window.SPOT_NATIVO && window.SPOT_NATIVO.plataforma === 'ios' && window.SpotNativo);

  // 21/12: diz ao servidor que este aparelho está na versão de teste (só ela recebe o aviso do menor/maior valor em 3 meses).
  // Copiado para /app/, vira false sozinho.
  var PREVIA = /\/app-previa\//.test(location.pathname);

  function ler() { try { return JSON.parse(localStorage.getItem('spot-avisos')) || {}; } catch (e) { return {}; } }
  function gravar(o) { try { localStorage.setItem('spot-avisos', JSON.stringify(o)); } catch (e) {} }
  function chave(b64) {
    var s = b64.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out;
  }
  function post(caminho, corpo) {
    return fetch(URL_AVISOS + caminho, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
      .then(function (r) { if (!r.ok) throw new Error('servidor ' + r.status); return r.json(); });
  }
  function subNativa(o) {
    if (!o || !o.token) return null;
    var amb = o.amb === 's' ? 's' : 'p', tk = o.token;
    return { endpoint: 'apns:' + amb + ':' + tk, toJSON: function () { return { apns: tk, amb: amb }; }, unsubscribe: function () { return Promise.resolve(true); } };
  }
  function inscricao() {
    if (nativo) return Promise.resolve(subNativa(ler()));
    if (!('serviceWorker' in navigator)) return Promise.resolve(null);
    return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); });
  }

  // 'pode' | 'instalar' (iPhone fora da tela de início) | 'bloqueado' (negou nos ajustes) | 'nao' (navegador sem suporte)
  function situacao() {
    if (nativo) return ler().bloqueado ? 'bloqueado' : 'pode';
    var temPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    if (iOS && !instalado) return 'instalar';
    if (!temPush) return 'nao';
    if (Notification.permission === 'denied') return 'bloqueado';
    return 'pode';
  }

  // liga: pede permissão (precisa ser no toque do usuário), inscreve e manda os alertas atuais
  function ligar(alertas, textos) {
    if (nativo) {
      return SpotNativo.pedir('avisos-ligar').then(function (r) {
        if (!r || !r.ok) { var o0 = ler(); o0.bloqueado = r && r.erro === 'negado'; gravar(o0); throw new Error(r && r.erro || 'negado'); }
        var s = subNativa({ token: r.token, amb: r.amb });
        return post('/inscrever', { sub: s.toJSON(), alertas: alertas || [], textos: !!textos, testar: true, previa: PREVIA }).then(function (res) {
          gravar({ ligado: true, textos: !!textos, em: Date.now(), token: r.token, amb: r.amb }); return res;
        });
      });
    }
    return Notification.requestPermission().then(function (p) {
      if (p !== 'granted') throw new Error('negado');
      return navigator.serviceWorker.ready;
    }).then(function (reg) {
      return reg.pushManager.getSubscription().then(function (s) {
        return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave(CHAVE_PUBLICA) });
      });
    }).then(function (s) {
      return post('/inscrever', { sub: s.toJSON(), alertas: alertas || [], textos: !!textos, testar: true, previa: PREVIA });
    }).then(function (r) { gravar({ ligado: true, textos: !!textos, em: Date.now() }); return r; });
  }
  function desligar() {
    gravar({ ligado: false });
    return inscricao().then(function (s) {
      if (!s) return;
      var ep = s.endpoint;
      return s.unsubscribe().catch(function () {}).then(function () { return post('/cancelar', { endpoint: ep }); });
    }).catch(function () {});
  }
  // depois de criar ou tirar um alerta: o servidor passa a conferir a lista nova
  function sincronizar(alertas) {
    var o = ler(); if (!o.ligado) return Promise.resolve(null);
    return inscricao().then(function (s) {
      if (!s) { gravar({ ligado: false }); return null; }
      return post('/inscrever', { sub: s.toJSON(), alertas: alertas || [], textos: !!o.textos, previa: PREVIA });
    }).catch(function () { return null; });
  }
  function trocarTextos(textos, alertas) { var o = ler(); o.textos = !!textos; gravar(o); return sincronizar(alertas); }
  // ao abrir: o servidor tira o alerta que já avisou; devolve a lista dele para o app ficar igual
  function puxar() {
    var o = ler(); if (!o.ligado) return Promise.resolve(null);
    return inscricao().then(function (s) {
      if (!s) { gravar({ ligado: false }); return null; }
      return post('/estado', { endpoint: s.endpoint, previa: PREVIA });
    }).then(function (r) {
      if (!r) return null;
      if (!r.inscrito) { gravar({ ligado: false }); return null; }
      return r.alertas;
    }).catch(function () { return null; });
  }

  // 13/12 (auditoria): no iPhone, quem negou e depois liberou em Ajustes ficava para sempre em "Avisos bloqueados".
  // Ao abrir, pergunta ao iPhone como está a permissão e desfaz o bloqueio se foi liberada.
  // 28/12: também o contrário (ligou aqui e depois desligou em Ajustes, o app seguia dizendo que o alerta chegava),
  // e a conferência se repete na volta para o app, sem precisar fechar e abrir. Quando muda, a tela aberta fica sabendo.
  function conferir() {
    if (!nativo) { try { dispatchEvent(new Event('spot-avisos')); } catch (e) {} return; }
    var o0 = ler(); if (!o0.bloqueado && !o0.ligado) return;
    try { SpotNativo.pedir('avisos-estado').then(function (r) {
      if (!r || !r.ok || !r.estado) return;
      var o = ler(), b = r.estado === 'negado'; if (!!o.bloqueado === b) return;
      o.bloqueado = b; gravar(o); dispatchEvent(new Event('spot-avisos'));
    }).catch(function () {}); } catch (e) {}
  }
  conferir();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) conferir(); });
  function abrirAjustes() { if (nativo) { try { SpotNativo.pedir('abrir-ajustes'); } catch (e) {} } }
  window.SpotAvisos = { abrirAjustes: abrirAjustes, nativo: nativo, situacao: situacao, ligado: function () { return !!ler().ligado; }, textos: function () { return !!ler().textos; },
    ligar: ligar, desligar: desligar, sincronizar: sincronizar, trocarTextos: trocarTextos, puxar: puxar };
})();
