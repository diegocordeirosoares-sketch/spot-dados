/* Lembrar a senha neste aparelho por 30 dias.
   Depois que a senha abre o cofre, a chave do GitHub é cifrada de novo com uma chave aleatória
   que o navegador guarda como "não exportável" (IndexedDB): nenhum código consegue copiá-la,
   ela só serve para abrir a chave aqui, neste navegador. Vence em 30 dias ou em "Sair deste aparelho". */
(function () {
  'use strict';
  var BANCO = 'spot-sessao', LOJA = 'k', ITEM = 'spot-sessao', DIAS = 30;
  var b64 = function (u) { var s = '', a = new Uint8Array(u); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); };
  var deB64 = function (t) { return Uint8Array.from(atob(t), function (c) { return c.charCodeAt(0); }); };
  function banco() {
    return new Promise(function (ok, falha) {
      var r = indexedDB.open(BANCO, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(LOJA); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { falha(r.error); };
    });
  }
  function op(modo, f) {
    return banco().then(function (db) {
      return new Promise(function (ok, falha) {
        var tx = db.transaction(LOJA, modo), req = f(tx.objectStore(LOJA));
        tx.oncomplete = function () { db.close(); ok(req && req.result); }; tx.onerror = function () { db.close(); falha(tx.error); };
      });
    });
  }
  function guardar(token) {
    if (!token || !window.indexedDB || !crypto.subtle) return Promise.resolve(false);
    var iv = crypto.getRandomValues(new Uint8Array(12)), k;
    return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']).then(function (key) {
      k = key; return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(token));
    }).then(function (ct) {
      return op('readwrite', function (s) { return s.put(k, 'chave'); }).then(function () {
        localStorage.setItem(ITEM, JSON.stringify({ iv: b64(iv), ct: b64(ct), ate: Date.now() + DIAS * 864e5, cofre: (localStorage.getItem('spot-cofre') || '').slice(-24) }));
        return true;
      });
    }).catch(function () { return false; });
  }
  function ler() {
    var s; try { s = JSON.parse(localStorage.getItem(ITEM)); } catch (e) {}
    if (!s || !window.indexedDB) return Promise.resolve('');
    // vencida, ou o cofre foi trocado ("Esqueci a senha"): apaga
    if (Date.now() > s.ate || s.cofre !== (localStorage.getItem('spot-cofre') || '').slice(-24)) { sair(); return Promise.resolve(''); }
    return op('readonly', function (st) { return st.get('chave'); }).then(function (key) {
      if (!key) return '';
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(s.iv) }, key, deB64(s.ct)).then(function (pt) { return new TextDecoder().decode(pt); });
    }).catch(function () { return ''; });
  }
  function sair() {
    try { localStorage.removeItem(ITEM); } catch (e) {}
    return op('readwrite', function (s) { return s.delete('chave'); }).catch(function () {});
  }
  window.SpotSessao = { guardar: guardar, ler: ler, sair: sair, DIAS: DIAS };
})();
