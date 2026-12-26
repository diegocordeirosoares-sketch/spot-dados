/* Perfil do $pot (07/12/2026, pedido do Diego).
   1) Apelido: só um nome de como a pessoa quer ser chamada, guardado no celular (spot-apelido). Não trava nada.
   2) Opcional: e-mail para guardar o perfil e recuperar em outro aparelho. Sem senha: cada entrada pede um
      código de 6 dígitos que chega por e-mail, só no primeiro cadastro, num celular novo ou depois de "Sair".
      O acesso fica salvo no celular e se renova a cada uso. Por isso não existe "esqueci a senha".
   3) Telefone opcional, só para quem quiser contato da Mesa (fica só no servidor, junto da conta).
   O que vai junto com a conta: lado escolhido, valores, avisos de preço, vencimentos e a última conta feita.
   18/12 (Diego): o nome é pedido logo na entrada (o app chama a pessoa pelo nome, spot-nome) e o @ passa a ser
   único: o servidor reserva cada @ para um aparelho (spot-arroba = {a, k}; k é a chave secreta do aparelho, que
   vai junto com a conta para o @ continuar dela num celular novo). spot-apelido segue com o @ para o código antigo.
   22/12 (Diego): com e-mail confirmado, o @ é da conta. O servidor diz qual é o @ dela e o app adota, no lugar do que
   estiver neste celular; antes, entrar num celular que já tinha dados deixava o @ para trás e ainda o apagava da conta. */
(function () {
  var URL = 'https://spot-avisos.mesadecambio.workers.dev';
  var VERSAO_TERMOS = '2026-12-07';
  var CHAVES = ['spot-perfil', 'spot-vencs', 'spot-alertas', 'spot-calc', 'spot-alertas-hist', 'spot-venc-avisos', 'spot-nome', 'spot-arroba']; // 08/12: histórico de alertas e avisos de vencimento calados
  var ls = window.localStorage;
  function ler(k) { try { return ls.getItem(k); } catch (e) { return null; } }
  function por(k, v) { try { if (v == null) ls.removeItem(k); else ls.setItem(k, v); } catch (e) {} }
  function sessao() { try { return JSON.parse(ler('spot-conta')) || null; } catch (e) { return null; } }

  function limparApelido(a) { return String(a || '').trim().replace(/^@+/, '').replace(/\s+/g, ' ').slice(0, 24).replace(/[<>"'`\\]/g, ''); }
  function apelido() { var r = lerArroba(); return r && r.a ? r.a : limparApelido(ler('spot-apelido')); }
  // ---------- nome e @ (18/12) ----------
  function limparNome(n) { return String(n || '').replace(/[’´`]/g, "'").replace(/[<>"\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40); }
  function semAcento(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  // @ de 3 a 20 letras: a-z, 0-9, ponto e sublinhado, sem começar ou terminar com ponto (o servidor usa a mesma regra)
  function normArroba(a) {
    return semAcento(a).toLowerCase().replace(/^@+/, '').replace(/\s+/g, '.').replace(/[^a-z0-9._]/g, '').replace(/[._]{2,}/g, function (m) { return m[0]; })
      .replace(/^[._]+/, '').slice(0, 20).replace(/[._]+$/, '');
  }
  function arrobaValido(a) { return /^[a-z0-9][a-z0-9._]{1,18}[a-z0-9]$/.test(a || ''); }
  var DE = /^(de|da|do|das|dos|e)$/i;
  function sugerirArroba(nome) {
    var p = semAcento(limparNome(nome)).toLowerCase().split(' ').map(function (w) { return w.replace(/[^a-z0-9]/g, ''); }).filter(function (w) { return w && !DE.test(w); });
    if (!p.length) return '';
    return normArroba(p.length > 1 ? p[0] + p[p.length - 1] : p[0]);
  }
  function lerArroba() { try { var r = JSON.parse(ler('spot-arroba')); return r && r.k ? r : null; } catch (e) { return null; } }
  function chaveAparelho() {
    var r = lerArroba(); if (r && /^[0-9a-f]{64}$/.test(r.k)) return r.k;
    var b = new Uint8Array(32); (window.crypto || window.msCrypto).getRandomValues(b);
    var k = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    por('spot-arroba', JSON.stringify({ a: '', k: k })); return k;
  }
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
  // o @ da conta vale neste celular (devolve true se mudou algo)
  function adotarArroba(c) {
    var v = c && c.dados && c.dados['spot-arroba'], r = null; try { r = JSON.parse(v); } catch (e) {}
    if (!r || !r.a || !r.k) return false;
    por('spot-apelido', r.a); por('spot-arroba-escolher', null); por('spot-arroba-pedido', null);
    if (ler('spot-arroba') === v) return false;
    por('spot-arroba', v); return true;
  }
  // o @ guardado aqui não é desta pessoa (outra conta usou este celular, ou a conta foi apagada)
  function esquecerArroba() { por('spot-arroba', null); por('spot-apelido', null); por('spot-arroba-pedido', null); por('spot-arroba-migrou', '1'); }
  function aplicarDados(d) {
    if (!d || typeof d !== 'object') return false;
    CHAVES.forEach(function (k) { if (k !== 'spot-arroba' && typeof d[k] === 'string') por(k, d[k]); });
    adotarArroba({ dados: d });
    marcarSinc(dadosLocais());
    return true;
  }

  // ---------- entrar com o e-mail (26/12): a conta ou este celular? ----------
  function lerJSON(t, v) { try { return JSON.parse(t) || v; } catch (e) { return v; } }
  function contasDe(d) { var l = lerJSON(d && d['spot-vencs'], []); return Array.isArray(l) ? l.filter(Boolean) : []; }
  function alertasDe(d) { var l = lerJSON(d && d['spot-alertas'], []); return Array.isArray(l) ? l.filter(Boolean) : []; }
  function temObjetivo(d) { return !!(d && (lerJSON(d['spot-perfil'], {}).lado || contasDe(d).length || alertasDe(d).length)); }
  function ultimaMudanca(d) {
    return Math.max.apply(null, [lerJSON(d['spot-perfil'], {}).em || 0].concat(contasDe(d).map(function (v) { return Math.max(v.em || 0, v.editadoEm || 0, v.fim || 0); }), alertasDe(d).map(function (a) { return a.criadoEm || 0; })));
  }
  // A conta manda. A exceção é a mesma pessoa voltando ao mesmo celular (as duas listas têm uma conta em comum) com algo mais
  // novo aqui. Quando a conta manda, o que foi anotado neste celular antes de entrar vai para o histórico, com o alerta que tinha.
  // Devolve true quando os dados da conta vieram para este celular
  function juntar(dc) {
    var loc = dadosLocais();
    if (!dc || typeof dc !== 'object') return false;
    var daConta = contasDe(dc), ids = daConta.map(function (v) { return v.id; }), daqui = contasDe(loc);
    var minhas = daqui.some(function (v) { return ids.indexOf(v.id) >= 0; });
    if (temObjetivo(loc) && (!temObjetivo(dc) || (minhas && ultimaMudanca(loc) >= ultimaMudanca(dc)))) {
      CHAVES.forEach(function (k) { if (k !== 'spot-arroba' && loc[k] == null && typeof dc[k] === 'string') por(k, dc[k]); }); // só o que falta aqui (nome, última conta feita)
      return false;
    }
    if (!Object.keys(dc).some(function (k) { return k !== 'spot-arroba' && CHAVES.indexOf(k) >= 0; })) return false;
    var agora = Date.now(), al = alertasDe(loc).map(function (a) { return a.valor; }), p = lerJSON(loc['spot-perfil'], {}), sobra = daqui.filter(function (v) { return v.valor && ids.indexOf(v.id) < 0; });
    sobra.forEach(function (v) { if (!v.fim) { v.fim = agora; if (al.length) v.alertas = al; if (!v.obj && p.objetivo && p.objetivo !== 'acompanha') v.obj = p.objetivo; } });
    aplicarDados(dc);
    if (dc['spot-alertas'] == null) por('spot-alertas', null); // o alerta daqui era do objetivo que saiu
    if (sobra.length) por('spot-vencs', JSON.stringify(daConta.concat(sobra)));
    return true;
  }

  var SpotPerfil = {
    VERSAO_TERMOS: VERSAO_TERMOS,
    apelido: apelido,
    nome: function () { return limparNome(ler('spot-nome')); },
    // 21/12 (Diego): só nome de pessoa ou apelido (lib/nome.js); símbolo, número ou palavrão não é guardado
    definirNome: function (n) { n = limparNome(n); if (n && window.SpotNome && SpotNome.ver(n).motivo) return ''; por('spot-nome', n || null); return n; },
    normArroba: normArroba, arrobaValido: arrobaValido, sugerirArroba: sugerirArroba,
    // @ reservado no servidor ('' se ainda não tem)
    arroba: function () { var r = lerArroba(); return r && r.a ? r.a : ''; },
    // confere se o @ está livre; devolve {livre, seu, sugestoes} ou {erro: 'rede'}
    verArroba: function (a) {
      a = normArroba(a); if (!arrobaValido(a)) return Promise.resolve({ valido: false });
      var r = lerArroba();
      return chamar('/conta/arroba/ver', { arroba: a, chave: r ? r.k : '', token: (sessao() || {}).token }).catch(function () { return { erro: 'rede' }; });
    },
    // reserva o @ para este aparelho e solta o anterior; sem internet, guarda o pedido para tentar depois
    reservarArroba: function (a) {
      a = normArroba(a); if (!arrobaValido(a)) return Promise.resolve({ erro: 'arroba' });
      var k = chaveAparelho(), antiga = SpotPerfil.arroba();
      return chamar('/conta/arroba/reservar', { arroba: a, chave: k, antiga: antiga, regra: 14, token: (sessao() || {}).token }).then(function (j) {
        if (j.ok) {
          por('spot-arroba', JSON.stringify({ a: j.arroba, k: j.chave || k })); por('spot-apelido', j.arroba); por('spot-arroba-pedido', null); por('spot-arroba-escolher', null);
          if (sessao()) SpotPerfil.salvar({ apelido: j.arroba, dados: dadosLocais() });
        }
        return j;
      }).catch(function () { por('spot-arroba-pedido', a); return { erro: 'rede' }; });
    },
    // ao abrir o app: tenta de novo o @ pedido sem internet e reserva o apelido de quem já tinha um antes do @ único
    conferirArroba: function () {
      if (SpotPerfil.arroba()) return Promise.resolve(null);
      var ped = ler('spot-arroba-pedido');
      if (!ped && !ler('spot-arroba-migrou')) { ped = normArroba(ler('spot-apelido')); if (!arrobaValido(ped)) ped = ''; }
      if (!ped) return Promise.resolve(null);
      return SpotPerfil.reservarArroba(ped).then(function (j) {
        if (j.erro !== 'rede') por('spot-arroba-migrou', '1');
        if (j.erro === 'ocupado') { por('spot-arroba-pedido', null); por('spot-arroba-escolher', '1'); }
        return j;
      });
    },
    precisaEscolherArroba: function () { return !SpotPerfil.arroba() && !!ler('spot-arroba-escolher'); },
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
        // 26/12: um celular que só respondeu a entrada apagava o objetivo, os alertas e o histórico da conta. Agora juntar() decide
        j.restaurou = juntar(j.conta.dados);
        return SpotPerfil.salvar({ apelido: apelido(), dados: dadosLocais() }).then(function () { return j; });
      });
    },
    salvar: function (extra, opc) {
      var s = sessao(); if (!s || !s.token) return Promise.resolve({ erro: 'sessao' });
      var corpo = { token: s.token }; for (var k in extra) corpo[k] = extra[k];
      return chamar('/conta/salvar', corpo, opc).then(function (j) {
        if (j._status === 401) por('spot-conta', null);
        else if (j.ok) {
          aplicarConta(j.conta);
          if (j.arrobaDeOutra && corpo.dados && corpo.dados['spot-arroba'] === ler('spot-arroba')) { esquecerArroba(); por('spot-arroba-escolher', '1'); }
          // só adota se o @ não mudou aqui enquanto o pedido ia e voltava
          else if (corpo.dados && (corpo.dados['spot-arroba'] || null) === ler('spot-arroba')) adotarArroba(j.conta);
          if (corpo.dados) { var env = {}, arr = ler('spot-arroba'); CHAVES.forEach(function (k) { var v = k === 'spot-arroba' ? arr : corpo.dados[k]; if (v != null) env[k] = v; }); marcarSinc(env); }
        }
        return j;
      }).catch(function () { return { erro: 'rede' }; });
    },
    // 22/12 (Diego): trocar o e-mail da conta. O código vai para o e-mail novo; a conta, o @ e os dados continuam
    pedirTrocaEmail: function (email) { return chamar('/conta/email/codigo', { token: (sessao() || {}).token, email: email }); },
    trocarEmail: function (codigo) {
      return chamar('/conta/email/trocar', { token: (sessao() || {}).token, codigo: codigo }).then(function (j) { if (j.ok) aplicarConta(j.conta); return j; });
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
        // conta sem @: a deste celular não some, e o que ele tiver sobe
        if (j.conta.arroba === '' && lerArroba()) { if (SpotPerfil.arroba()) SpotPerfil.salvar({ dados: loc }); delete loc['spot-arroba']; }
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
      return chamar('/conta/apagar', { token: s.token }).then(function (j) { if (j.ok) { por('spot-conta', null); por('spot-conta-sinc', null); esquecerArroba(); } return j; });
    }
  };
  window.SpotPerfil = SpotPerfil;
})();
