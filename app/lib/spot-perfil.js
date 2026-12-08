/* Perfil do $pot (07/12/2026, pedido do Diego).
   1) Apelido: só um nome de como a pessoa quer ser chamada, guardado no celular (spot-apelido). Não trava nada.
   2) Opcional: e-mail para guardar o perfil e recuperar em outro aparelho. Sem senha: cada entrada pede um
      código de 6 dígitos que chega por e-mail, só no primeiro cadastro, num celular novo ou depois de "Sair".
      O acesso fica salvo no celular e se renova a cada uso. Por isso não existe "esqueci a senha".
   3) Telefone opcional, só para quem quiser contato da Mesa (fica só no servidor, junto da conta).
   O que vai junto com a conta: lado escolhido, valores, avisos de preço, vencimentos e a última conta feita. */
(function () {
  var URL = 'https://spot-avisos.mesadecambio.workers.dev';
  var VERSAO_TERMOS = '2026-12-07';
  var CHAVES = ['spot-perfil', 'spot-vencs', 'spot-alertas', 'spot-calc', 'spot-alertas-hist', 'spot-venc-avisos']; // 08/12: histórico de alertas e avisos de vencimento calados
  var ls = window.localStorage;
  function ler(k) { try { return ls.getItem(k); } catch (e) { return null; } }
  function por(k, v) { try { if (v == null) ls.removeItem(k); else ls.setItem(k, v); } catch (e) {} }
  function sessao() { try { return JSON.parse(ler('spot-conta')) || null; } catch (e) { return null; } }

  function limparApelido(a) { return String(a || '').trim().replace(/^@+/, '').replace(/\s+/g, ' ').slice(0, 24).replace(/[<>"'`\\]/g, ''); }
  function apelido() { return limparApelido(ler('spot-apelido')); }
  function dadosLocais() { var o = {}; CHAVES.forEach(function (k) { var v = ler(k); if (v != null) o[k] = v; }); return o; }
  function retrato(d) { return JSON.stringify(d || {}); }
  function marcarSinc(dados) { por('spot-conta-sinc', retrato(dados)); }

  function chamar(rota, corpo, opc) {
    return fetch(URL + rota, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), keepalive: !!(opc && opc.keepalive) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._status = r.status; return j; }); });
  }
  function aplicarConta(c) {
    if (!c) return false;
    var s = sessao() || {}; s.email = c.email; s.telefone = c.telefone || ''; s.contato = !!c.contato; por('spot-conta', JSON.stringify(s));
    if (c.apelido && !apelido()) por('spot-apelido', c.apelido);
    return true;
  }
  function aplicarDados(d) {
    if (!d || typeof d !== 'object') return false;
    CHAVES.forEach(function (k) { if (typeof d[k] === 'string') por(k, d[k]); });
    marcarSinc(dadosLocais());
    return true;
  }

  var SpotPerfil = {
    VERSAO_TERMOS: VERSAO_TERMOS,
    apelido: apelido,
    definirApelido: function (a) {
      a = limparApelido(a); por('spot-apelido', a || null);
      if (sessao()) SpotPerfil.salvar({ apelido: a });
      return a;
    },
    logado: function () { var s = sessao(); return !!(s && s.token); },
    email: function () { var s = sessao(); return (s && s.email) || ''; },
    telefone: function () { var s = sessao(); return (s && s.telefone) || ''; },
    aceitaContato: function () { var s = sessao(); return !!(s && s.contato); },
    pedirCodigo: function (email) { return chamar('/conta/codigo', { email: email, aceite: VERSAO_TERMOS }); },
    entrar: function (email, codigo) {
      return chamar('/conta/entrar', { email: email, codigo: codigo }).then(function (j) {
        if (!j.ok) return j;
        por('spot-conta', JSON.stringify({ token: j.token, email: j.conta.email, telefone: j.conta.telefone || '', contato: !!j.conta.contato }));
        if (j.conta.apelido && !apelido()) por('spot-apelido', j.conta.apelido);
        // aparelho novo (nada guardado aqui) recebe o que estava na conta; senão, este celular manda o que tem
        var loc = dadosLocais(), temLocal = Object.keys(loc).length > 0;
        if (j.conta.dados && (!temLocal || (j.conta.dados['spot-perfil'] && !loc['spot-perfil']))) { aplicarDados(j.conta.dados); j.restaurou = true; }
        return SpotPerfil.salvar({ apelido: apelido(), dados: dadosLocais() }).then(function () { return j; });
      });
    },
    salvar: function (extra, opc) {
      var s = sessao(); if (!s || !s.token) return Promise.resolve({ erro: 'sessao' });
      var corpo = { token: s.token }; for (var k in extra) corpo[k] = extra[k];
      return chamar('/conta/salvar', corpo, opc).then(function (j) {
        if (j._status === 401) por('spot-conta', null);
        else if (j.ok) { aplicarConta(j.conta); if (corpo.dados) marcarSinc(corpo.dados); }
        return j;
      }).catch(function () { return { erro: 'rede' }; });
    },
    // chamado ao abrir o app, a cada minuto e ao sair: manda o que mudou aqui ou traz o que mudou em outro aparelho
    sincronizar: function (aoMudar, opc) {
      var s = sessao(); if (!s || !s.token) return Promise.resolve(false);
      var loc = dadosLocais(), ultimo = ler('spot-conta-sinc');
      if (ultimo !== retrato(loc)) return SpotPerfil.salvar({ dados: loc, apelido: apelido() }, opc).then(function () { return false; });
      if (opc && opc.soEnviar) return Promise.resolve(false);
      return chamar('/conta/ler', { token: s.token }).then(function (j) {
        if (j._status === 401) { por('spot-conta', null); return false; }
        if (!j.ok) return false;
        aplicarConta(j.conta);
        if (j.conta.apelido && j.conta.apelido !== apelido()) por('spot-apelido', j.conta.apelido);
        if (j.conta.dados && retrato(j.conta.dados) !== retrato(loc)) { aplicarDados(j.conta.dados); if (aoMudar) aoMudar(); return true; }
        return false;
      }).catch(function () { return false; });
    },
    sair: function () {
      var s = sessao(); por('spot-conta', null); por('spot-conta-sinc', null);
      return s && s.token ? chamar('/conta/sair', { token: s.token }).catch(function () {}) : Promise.resolve();
    },
    apagar: function () {
      var s = sessao(); if (!s || !s.token) return Promise.resolve({ erro: 'sessao' });
      return chamar('/conta/apagar', { token: s.token }).then(function (j) { if (j.ok) { por('spot-conta', null); por('spot-conta-sinc', null); } return j; });
    }
  };
  window.SpotPerfil = SpotPerfil;
})();
