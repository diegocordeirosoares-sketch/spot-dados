/* Perfil do $pot (07/12/2026, pedido do Diego).
   1) Apelido: só um nome de como a pessoa quer ser chamada, guardado no celular (spot-apelido). Não trava nada.
   2) Opcional: e-mail para guardar o perfil e recuperar em outro aparelho. Sem senha: cada entrada pede um
      código de 6 dígitos que chega por e-mail, só no primeiro cadastro, num celular novo ou depois de "Sair".
      O acesso fica salvo no celular e se renova a cada uso. Por isso não existe "esqueci a senha".
   3) Telefone opcional, só para quem quiser contato da Mesa (fica só no servidor, junto da conta).
   O que vai junto com a conta: lado escolhido, valores, avisos de preço, vencimentos e a última conta feita.
   18/12 (Diego): o nome é pedido logo na entrada (o app chama a pessoa pelo nome, spot-nome) e o @ passa a ser
   único: o servidor reserva cada @ para um aparelho (spot-arroba = {a, k}; k é a chave secreta do aparelho, que
   vai junto com a conta para o @ continuar dela num celular novo). spot-apelido segue com o @ para o código antigo. */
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
  function limparNome(n) { return String(n || '').replace(/[<>"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40); }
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
  function aplicarDados(d) {
    if (!d || typeof d !== 'object') return false;
    CHAVES.forEach(function (k) { if (typeof d[k] === 'string') por(k, d[k]); });
    marcarSinc(dadosLocais());
    return true;
  }

  // ---------- entrar com o e-mail (26/12): nada se perde, nem da conta nem deste celular ----------
  // O perfil, o nome e o @ são os da conta. As contas do Meu dólar e os alertas dos dois lugares se somam (repetido entra uma
  // vez só; a mesma conta mudada nos dois lados fica com a mudança mais nova). Devolve true quando a conta trouxe algo.
  function lerJSON(t, v) { try { return JSON.parse(t) || v; } catch (e) { return v; } }
  function lista(d, k) { var l = lerJSON(d[k], []); return Array.isArray(l) ? l.filter(function (x) { return x && typeof x === 'object'; }) : []; }
  function mudouEm(v) { return Math.max(v.em || 0, v.editadoEm || 0, v.fim || 0); }
  function juntar(dc) {
    if (!dc || typeof dc !== 'object' || !CHAVES.some(function (k) { return typeof dc[k] === 'string'; })) return false;
    var loc = dadosLocais(), novo = {}, minhas = false;
    CHAVES.forEach(function (k) { var v = typeof dc[k] === 'string' ? dc[k] : loc[k]; if (v != null) novo[k] = v; });
    var vs = lista(dc, 'spot-vencs'), igual = function (v) { return [v.tipo, v.lado, v.moeda || 'USD', v.valor, v.data].join('|'); };
    lista(loc, 'spot-vencs').forEach(function (v) {
      var i = -1; vs.forEach(function (x, n) { if (x.id === v.id) i = n; });
      if (i >= 0) { minhas = true; if (mudouEm(v) > mudouEm(vs[i])) vs[i] = v; }
      else if (!vs.some(function (x) { return igual(x) === igual(v); })) vs.push(v);
    });
    if (vs.length) novo['spot-vencs'] = JSON.stringify(vs);
    var als = lista(dc, 'spot-alertas');
    lista(loc, 'spot-alertas').forEach(function (a) { if (!als.some(function (x) { return +x.valor === +a.valor; })) als.push(a); });
    if (als.length) novo['spot-alertas'] = JSON.stringify(als);
    // perfil: o da conta; o daqui só quando a conta não tem um, ou quando é a mesma pessoa de volta e o daqui é mais novo
    var pc = lerJSON(dc['spot-perfil'], {}), pl = lerJSON(loc['spot-perfil'], {});
    if (pl.lado && (!pc.lado || (minhas && mudouEm(pl) > mudouEm(pc)))) novo['spot-perfil'] = loc['spot-perfil'];
    aplicarDados(novo);
    return true;
  }

  var SpotPerfil = {
    VERSAO_TERMOS: VERSAO_TERMOS,
    apelido: apelido,
    nome: function () { return limparNome(ler('spot-nome')); },
    definirNome: function (n) { n = limparNome(n); por('spot-nome', n || null); return n; },
    normArroba: normArroba, arrobaValido: arrobaValido, sugerirArroba: sugerirArroba,
    // @ reservado no servidor ('' se ainda não tem)
    arroba: function () { var r = lerArroba(); return r && r.a ? r.a : ''; },
    // confere se o @ está livre; devolve {livre, seu, sugestoes} ou {erro: 'rede'}
    verArroba: function (a) {
      a = normArroba(a); if (!arrobaValido(a)) return Promise.resolve({ valido: false });
      var r = lerArroba();
      return chamar('/conta/arroba/ver', { arroba: a, chave: r ? r.k : '' }).catch(function () { return { erro: 'rede' }; });
    },
    // reserva o @ para este aparelho e solta o anterior; sem internet, guarda o pedido para tentar depois
    reservarArroba: function (a) {
      a = normArroba(a); if (!arrobaValido(a)) return Promise.resolve({ erro: 'arroba' });
      var k = chaveAparelho(), antiga = SpotPerfil.arroba();
      return chamar('/conta/arroba/reservar', { arroba: a, chave: k, antiga: antiga }).then(function (j) {
        if (j.ok) {
          por('spot-arroba', JSON.stringify({ a: j.arroba, k: k })); por('spot-apelido', j.arroba); por('spot-arroba-pedido', null);
          if (sessao()) SpotPerfil.salvar({ apelido: j.arroba });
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
        // 26/12: um celular que só respondeu a entrada apagava o perfil, as contas e os alertas da conta. Agora juntar() soma os dois
        j.restaurou = juntar(j.conta.dados);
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
