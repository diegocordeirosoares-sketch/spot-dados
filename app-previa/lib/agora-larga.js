/* 26/12/2026 (Diego aprovou as prévias de 25/12): a Agora nova no iPad, no iPhone Duo aberto e no Mac.
   Mora dentro da mesma área isolada de lib/agora-nova.js e usa os mesmos dados, folhas e áudio do iPhone: aqui só muda a
   arrumação da tela larga. Números e frases do cartão são lidos da tela do iPhone, para as duas nunca dizerem coisas diferentes. */
(() => {
  const n3 = v => (v + 1e-7).toFixed(3).replace('.', ','), limpo = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const IR = '<svg width="14" height="14" viewBox="0 0 12 12" fill="none" stroke="#9BA9C3" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 2.5 8 6 4.5 9.5"/></svg>';
  const LIVRO = '<svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M10 5.5C8 4 5 3.8 2.5 4.3v11c2.5-.5 5.5-.3 7.5 1.2 2-1.5 5-1.7 7.5-1.2v-11C15 3.8 12 4 10 5.5zM10 5.5v11"/></svg>';
  const TOCAR = '<svg width="11" height="12" viewBox="0 0 11 12" fill="currentColor" aria-hidden="true"><path d="M1 .8v10.4L10.3 6z"/></svg>', PAUSA = '<svg width="11" height="12" viewBox="0 0 11 12" fill="currentColor" aria-hidden="true"><rect x="1" y="1" width="3.2" height="10" rx="1"/><rect x="6.8" y="1" width="3.2" height="10" rx="1"/></svg>';
  const NOMES = ['agora', 'mesa', 'agenda', 'plano'], PER = ['Hoje', 'Semana', 'Mês', 'Ano'], TIT = ['Dólar hoje', 'Dólar na semana', 'Dólar no mês', 'Dólar no ano'];
  const MES3 = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], dm = d => d.slice(8) + '/' + d.slice(5, 7);

  // que arrumação cabe nesta tela. Vazio = a do iPhone
  function modo() {
    if (window.SpotDeitado && SpotDeitado.celular()) return ''; // celular deitado: a faixa das cotações cobre a tela e o app fica como estava em pé
    const W = innerWidth, H = innerHeight, mouse = matchMedia('(hover:hover) and (pointer:fine)').matches;
    if (mouse && W >= 1000 && H >= 420) return 'mac'; // no navegador do computador a janela pode ter qualquer tamanho
    if (mouse && W >= 600 && W < 800) return 'duop';
    if (H < 560 || W < 600) return W >= 440 && H >= 560 && W / H > .64 ? 'duofora' : W >= 600 ? 'duol' : '';
    return H >= W ? (W >= 744 ? 'ipadp' : 'duop') : W >= 1000 ? 'ipadl' : 'duol';
  }

  function montar(o) { // {raiz, casca, P, IMG, nav, logo, acoes}
    const { raiz, casca, P, IMG, A } = o, $ = i => raiz.getElementById(i), el = document.createElement('div');
    el.id = 'larga'; el.hidden = true; // área própria: o desenho do iPhone e o da tela larga não se misturam
    const sh = el.attachShadow({ mode: 'open' }); sh.innerHTML = (o.css || '') + '<div class="T"></div>'; const T = sh.querySelector('.T'); raiz.insertBefore(el, raiz.querySelector('.app'));
    let D = null, m = '', aba = 0, per = 0, lido = 0, tocando = false, escolheu = false, sig = '', dedo = null;
    const spot = (e, p) => { e.innerHTML = SpotDesenho.svg(p); SpotDesenho.aplicar(e.firstElementChild, p, { olhos: 'neutral', etiqueta: null, legenda: '' }); };

    /* ---------- gráfico: direto no fundo, sem quadro ---------- */
    const serie = () => {
      if (per === 0) { const f = D.dia[D.dia.length - 1][0] > 1020 ? 1080 : 1020; return { p: D.dia.map(x => [(x[0] - 540) / (f - 540), x[1], Math.floor(x[0] / 60) + 'h' + (x[0] % 60 ? String(x[0] % 60).padStart(2, 0) : '')]), base: D.ontem, bn: D.ontemRot, e: f === 1080 ? [[0, '9h'], [2 / 9, '11h'], [4 / 9, '13h'], [6 / 9, '15h'], [8 / 9, '17h']] : [[0, '9h'], [.25, '11h'], [.5, '13h'], [.75, '15h'], [1, '17h']], fato: D.fato ? (D.fato.min - 540) / (f - 540) : null }; }
      if (per === 1) { const z = D.semana[D.semana.length - 1][0] || 1; return { p: D.semana.map(x => [x[0] / z, x[1], x[2]]), base: D.semBase, bn: D.semRef, e: D.semE }; }
      const l = per === 2 ? D.mes : D.ano, u = l.concat({ d: D.hoje, v: D.preco }), n = u.length - 1, e = [0, 1 / 3, 2 / 3, 1].map(f => [f, per === 2 ? dm(u[Math.round(f * n)].d) : MES3[+u[Math.round(f * n)].d.slice(5, 7) - 1]]);
      return { p: u.map((x, i) => [i / n, x.v, dm(x.d)]), base: null, e };
    };
    const vale = i => (i === 1 ? D.semana.length > 1 : i === 2 ? D.mes.length > 1 : i === 3 ? D.ano.length > 1 : true);
    const graf = () => {
      const g = T.querySelector('.gg'); if (!g) return; const W = g.clientWidth, H = g.clientHeight; if (W < 80 || H < 60) return;
      const S = serie(), Q = S.p, v = Q.map(p => p[1]).concat(S.base || []), al = D.alerta, a0 = Math.min(...v), b0 = Math.max(...v), perto = al && al > a0 - (b0 - a0) * .5 && al < b0 + (b0 - a0) * .5, a = perto ? Math.min(a0, al) : a0, b = perto ? Math.max(b0, al) : b0, f = Math.max((b - a) * .1, .001);
      const x0 = 2, x1 = W - 52, y0 = 8, y1 = H - 34, X = k => x0 + k * (x1 - x0), Y = q => y0 + (b + f - q) / (b - a + 2 * f) * (y1 - y0), u = Q[Q.length - 1], cor = u[1] >= (S.base || Q[0][1]) ? 'var(--up)' : 'var(--dn)', d = Q.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
      let s = `<defs><linearGradient id="ggl" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${cor}" stop-opacity=".2"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></linearGradient></defs>`;
      const tag = [Y(u[1])]; if (perto) tag.push(Y(al));
      [0, .5, 1].forEach(k => { const q = b0 - (b0 - a0) * k, y = Y(q); s += `<path d="M${x0} ${y}H${x1}" stroke="rgba(200,220,250,.07)"/>`; if (tag.every(t => Math.abs(t - y) > 20)) s += `<text x="${W}" y="${y + 4}" text-anchor="end" font-size="13" fill="#9BA9C3">${n3(q)}</text>`; });
      s += `<path d="${d}L${X(u[0])} ${y1}L${x0} ${y1}Z" fill="url(#ggl)"/>`;
      // o nome da linha de ontem fica no trecho mais livre: depois da última taxa, ou acima ou abaixo dela
      if (S.base) { const y = Y(S.base), livre = x1 - X(u[0]) > 110, cima = livre || Q.filter(p => X(p[0]) > x1 - 110 && Y(p[1]) < y && Y(p[1]) > y - 26).length === 0; s += `<path d="M${x0} ${y}H${x1}" stroke="#9BA9C3" stroke-dasharray="2 5"/><text x="${x1 - 4}" y="${cima ? y - 8 : y + 18}" text-anchor="end" font-size="13" fill="#B2BFD6">${limpo(S.bn)} ${n3(S.base)}</text>`; }
      if (perto) s += `<path d="M${x0} ${Y(al)}H${x1}" stroke="#EFC55E" stroke-opacity=".9" stroke-dasharray="2 5"/><text x="${W}" y="${Y(al) + (Math.abs(Y(al) - Y(u[1])) < 18 ? (al > u[1] ? -10 : 19) : 4.5)}" text-anchor="end" font-size="13" font-weight="500" fill="#EFC55E">${n3(al)}</text>`;
      // longe da faixa, só a seta na borda e o preço: abrir a escala até lá achataria a curva
      else if (al) { const c = al > b0, y = c ? 13 : H - 28, x = W - 42; s += `<g data-al="borda"><path d="${c ? `M${x - 10} ${y - 1}l4-6 4 6z` : `M${x - 10} ${y - 8}l4 6 4-6z`}" fill="#EFC55E"/><text x="${W}" y="${y}" text-anchor="end" font-size="13" font-weight="500" fill="#EFC55E">${n3(al)}</text></g>`; }
      s += `<path d="${d}" fill="none" stroke="${cor}" stroke-width="1.6" stroke-linejoin="round"/>`;
      if (S.fato != null && S.fato <= u[0]) { const q = Q.reduce((z, p) => Math.abs(p[0] - S.fato) < Math.abs(z[0] - S.fato) ? p : z); s += `<g data-fato role="button" aria-label="Abrir a notícia: ${limpo(D.fato.rot)}"><circle cx="${X(q[0])}" cy="${Y(q[1])}" r="20" fill="transparent"/><circle cx="${X(q[0])}" cy="${Y(q[1])}" r="4.5" fill="#0B1322" stroke="#fff" stroke-width="1.7"/></g>`; }
      s += `<circle cx="${X(u[0])}" cy="${Y(u[1])}" r="5" fill="#fff"/><text x="${W}" y="${Y(u[1]) + 4.5}" text-anchor="end" font-size="14" font-weight="600" fill="#FFF8EB">${n3(u[1])}</text>`;
      S.e.forEach((t, j) => { s += `<text x="${Math.min(X(t[0]), x1)}" y="${H - 8}" text-anchor="${j ? t[0] > .97 ? 'end' : 'middle' : 'start'}" font-size="13" fill="#9BA9C3">${limpo(t[1])}</text>`; });
      let leu = '';
      if (dedo != null) { const k = (dedo - x0) / (x1 - x0), q = Q.reduce((z, p) => Math.abs(p[0] - k) < Math.abs(z[0] - k) ? p : z), x = X(q[0]); s += `<path d="M${x} ${y0}V${y1}" stroke="rgba(255,248,235,.4)"/><circle cx="${x}" cy="${Y(q[1])}" r="5" fill="#fff"/>`; leu = n3(q[1]) + (q[2] ? ' ' + (per ? '· ' : 'às ') + q[2] : ''); }
      g.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${TIT[per]}">${s}</svg>`;
      const fx = Q.map(p => p[1]); T.querySelector('.gh b').textContent = TIT[per]; T.querySelector('.gh span').textContent = leu || 'de ' + n3(Math.min(...fx)) + ' a ' + n3(Math.max(...fx)); T.querySelector('[data-p3]').hidden = !per && !!$('g').dataset.aviso;
    };

    /* ---------- telas ---------- */
    const topo = () => `<div class="topo"><button data-a="menu" aria-label="Abrir o menu da Mesa de Câmbio"><img class="m" src="${IMG}marca-mesa.png" alt="Mesa de Câmbio"><svg class="st" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3 4.6l3 3 3-3"/></svg></button><span class="eu">${D.nome ? `Olá, ${limpo(D.nome.split(' ')[0])}` : ''}</span></div>`;
    const fato = (x, i, im) => `<button class="fl${im && i === lido ? ' on' : ''}" data-f="${i}">${im ? `<img src="${limpo(x.foto)}" alt="">` : `<time>${limpo(x.h)}</time>`}<span><b>${limpo(x.t)}</b><small>${im ? limpo(x.h) + ' · ' : ''}${limpo(x.o)}${x.e ? ` · <span class="${x.c || ''}">${limpo(x.e)}</span>` : ''}</small></span>${x.n ? `<i>${limpo(x.n)}</i>` : IR}</button>`;
    const cartao = () => {
      if (!D.conta && !D.rascunho) return `<div class="cv sem"><button class="a" data-a="valor"><p><span>Meu objetivo</span></p><b>Tem um valor em mente?</b><small>Eu mostro quanto ele dá em reais e o que muda a cada dia.</small></button><div class="r"><span>${D.alerta ? `Te aviso quando chegar a <span class="al">${n3(D.alerta)}</span>` : 'Quer um aviso de preço?'}</span><button data-a="alerta"${D.alerta ? '' : ' class="mk"'}>${D.alerta ? 'Mudar' : 'Marcar'}</button></div></div>`;
      const fr = $('hf').querySelector('.fr'), ac = $('hf').querySelector('.ac');
      return `<div class="cv" style="--ft:${($('foto').style.backgroundImage || 'none').replace(/"/g, '').replace(/url\(([^)]+)\)/g, (_, u) => `url('${new URL(u, document.baseURI).href}')`)}"><span class="etq">Acompanhamento</span><button class="a" data-a="valor"><p><span>${$('hl').innerHTML}</span><span>${limpo($('obj9').textContent)}</span></p><div class="v"><small>${$('mo9').textContent}</small>${limpo($('hv').getAttribute('aria-label') || '')}<span class="dt9${$('dt9').classList.contains('sem') ? ' sem' : ''}">${$('dt9').innerHTML}</span></div></button><div class="r"><span>${fr ? (/^duo|ipadp/.test(m) ? fr.innerHTML.replace(/^Você \S+ (?=<b)/, '') : fr.innerHTML) : limpo($('hf').innerText.replace(ac ? ac.innerText : '', ''))}</span>${ac ? `<button data-a="ac">${limpo(ac.innerText)}</button>` : ''}</div><div class="r"><span>${D.alerta ? $('obl').innerHTML : 'Que preço você espera?'}</span><button data-a="alerta"${D.alerta ? '' : ' class="mk"'}>${D.alerta ? 'Mudar' : 'Marcar'}</button></div></div>`;
    };
    const INF9 = '<p class="inf9">Conteúdo informativo. Não constitui recomendação de investimento.</p>'; // 27/12 (Diego): o aviso também no iPad, no Duo e no computador
    const agora = () => `<div class="corpo agora">${topo()}<div class="tx"><div class="l1"><span class="ban">${$('fl').innerHTML}</span><span>USD/BRL</span><time>${limpo(D.tm)}</time></div><div class="l2"><b>${n3(D.preco)}</b><span class="${$('vr').className}">${$('vr').innerHTML}</span></div><button class="sp" data-a="spot" aria-label="Falar com o $pot"></button></div>
<div class="gr"><div class="gh"><b></b><span></span><button class="p3" data-p3 aria-label="Opções do gráfico" aria-haspopup="menu" aria-expanded="false"><i></i><i></i><i></i></button></div><div class="gg"></div><div class="sg">${PER.map((p, i) => `<button data-p="${i}" class="${i === per ? 'on' : ''}" aria-pressed="${i === per}"${vale(i) ? '' : ' hidden'}>${p}</button>`).join('')}</div></div>
${cartao()}
<div class="pq"><div class="h"><h2>${limpo($('pqh').textContent)}</h2>${D.exp || D.audio ? `<div class="lo${D.viu ? '' : ' luz'}">${D.exp ? `<button data-a="ler">${LIVRO}Ler</button>` : ''}${D.audio ? `<button data-a="ouvir">${tocando ? PAUSA + 'Pausar' : TOCAR + 'Ouvir'}</button>` : ''}</div>` : ''}</div><button class="mot" data-a="porque"><p>${D.mot}</p></button>${D.video ? `<button class="vd9" data-m="${limpo(D.video.id)}"><i style="background-image:url('${limpo(D.video.capa)}')">${TOCAR}</i><span><small>Vídeo do Diego, ${limpo(D.video.h)}</small><b>${limpo(D.video.tit)}</b></span>${D.video.dur ? `<em>${limpo(D.video.dur)}</em>` : ''}</button>` : ''}${D.prox ? `<button class="x" ${D.prox.ch ? `data-s="${limpo(D.prox.ch)}"` : 'data-v="2"'}><b>${limpo(D.prox.b)}</b><span>${limpo(D.prox.x)}</span></button>` : ''}</div>
<div class="ft"><h2>${limpo(D.fatosTit)}</h2>${D.fatos.length ? D.fatos.slice(0, 4).map((x, i) => fato(x, i)).join('') : `<p class="c">${limpo(D.semFatos)}</p>`}${INF9}</div></div>`;
    const mesa = () => {
      const L = P.mesa(), x = L[lido = Math.min(lido, Math.max(0, L.length - 1))];
      return `<div class="corpo mesa">${topo()}<div class="li"><div class="dia"><button data-d="1" aria-label="Dia anterior">${IR}</button><h2>${limpo(P.mesaDia())}</h2><button data-d="-1" aria-label="Dia seguinte">${IR}</button></div><div class="rol">${L.map((y, i) => fato(y, i, 1)).join('') || `<p class="c">${limpo(D.semFatos)}</p>`}${INF9}</div></div>
${x ? `<div class="le"><i style="background-image:url('${limpo(x.foto)}')"></i><div class="tl"><small>${limpo(x.h)} · ${limpo(x.o)}</small><h1>${limpo(x.t)}</h1>${x.n ? `<div class="n ${x.c || ''}">${limpo(x.n)}</div>` : ''}${x.e ? `<b class="${x.c || ''}">${limpo(x.e[0].toUpperCase() + x.e.slice(1))}</b>` : ''}${x.l && x.l.length ? `<div class="q">${x.l.map(q => `<span><small>${limpo(q[0])}</small><b>${limpo(q[1])}</b></span>`).join('')}</div>` : ''}${x.x ? `<p>${limpo(x.x)}</p>` : ''}<div class="b">${x.video ? `<button class="bt" data-m="${limpo(x.video)}">Ver o vídeo</button>` : x.audio ? `<button class="bt" data-au="${limpo(x.audio)}">Ouvir</button>` : `<button class="bt" data-s="${limpo(x.ch)}">Abrir inteiro</button>`}</div></div></div>` : ''}</div>`;
    };
    // 29/12 (Diego): a mesma lista do celular à esquerda e o calendário aberto à direita. O calendário não é refeito a cada cotação
    let cal = null, calK = '';
    const agenda = () => `<div class="corpo agenda">${topo()}<div class="ls rol n-pg"><div class="n-tt"><h1>Agenda</h1>${P.temAgenda() ? '<button class="n-env" data-ag-enviar aria-label="Enviar a agenda de hoje">' + P.envN + '</button>' : ''}</div>${P.agenda()}${INF9}</div><div class="cl rol"></div></div>`;
    const poeCal = () => { const v = T.querySelector('.agenda .cl'), o = P.opcCal(); if (!cal || calK !== o.hoje) { cal = document.createElement('div'); cal.className = 'n-cal'; calK = o.hoje; v.append(cal); SpotCalendario.folha(cal, o); } else v.append(cal); };
    const barra = () => `<nav class="nv">${m === 'mac' ? `<button class="mm" data-a="menu" aria-label="Abrir o menu da Mesa de Câmbio"><img class="m" src="${IMG}marca-mesa.png" alt="Mesa de Câmbio"></button>` : ''}${[...$('nav').querySelectorAll('button:not(.mais5)')].map((b, i) => `<button data-v="${i}" class="${i === aba ? 'on' : ''}"${i === aba ? ' aria-current="page"' : ''}>${b.innerHTML}</button>`).join('')}${m === 'mac' ? `<button class="q" data-a="falar"><img src="${IMG}diego.jpg" alt=""><span>Falar com a Mesa<small>Diego Cordeiro</small></span></button>` : ''}</nav>`;

    // valor grande: a frase do cartão encolhe só o necessário para caber em uma linha, como no iPhone
    const cabe = () => { T.querySelectorAll('.cv .a p').forEach(e => { e.style.fontSize = ''; for (let t = parseFloat(getComputedStyle(e).fontSize); t > 11 && e.scrollWidth > e.clientWidth; t -= .5) e.style.fontSize = t + 'px'; }); T.querySelectorAll('.cv .v').forEach(e => { const d = e.querySelector('.dt9'); e.style.fontSize = ''; for (let t = parseFloat(getComputedStyle(e).fontSize); t > 20 && d && d.getBoundingClientRect().right > e.getBoundingClientRect().right + 1; t--) e.style.fontSize = t + 'px'; }); T.querySelectorAll('.cv .r>span:first-child').forEach(e => { e.style.fontSize = ''; for (let t = parseFloat(getComputedStyle(e).fontSize); t > 12 && e.scrollWidth > e.clientWidth; t -= .5) e.style.fontSize = t + 'px'; }); };
    const pinta = () => {
      if (!m || m === 'duofora' || !D) return;
      const pl = $('plano'), rol = [...T.querySelectorAll('.corpo,.rol')].map(e => e.scrollTop), lado = m === 'ipadl' || m === 'mac';
      if (pl.parentNode !== raiz.querySelector('.app')) raiz.querySelector('.app').insertBefore(pl, $('fl2'));
      T.className = 'T ' + m; const c = aba === 1 ? mesa() : aba === 2 ? agenda() : aba === 3 ? `<div class="corpo plano9">${topo()}<slot></slot></div>` : agora();
      T.innerHTML = lado ? barra() + c : c + barra();
      if (aba === 3) el.append(pl); if (aba === 2) poeCal();
      T.querySelectorAll('.corpo,.rol').forEach((e, i) => { if (rol[i]) e.scrollTop = rol[i]; });
      const sp = T.querySelector('.sp'); if (sp) { spot(sp, 'gl-'); const n = D.novas || 0; sp.insertAdjacentHTML('beforeend', `<i class="n5"${n ? '' : ' hidden'}>${n > 9 ? '9+' : n}</i>`); if (n) sp.setAttribute('aria-label', `$pot, ${n} ${n == 1 ? 'novidade' : 'novidades'}. Abrir em Notícias`); if (window.SpotVida) SpotVida.ligar(sp.firstElementChild, 'gl-', { interesse: () => T.querySelector('.gg') }); } graf(); cabe(); const g = T.querySelector('.gg'); ro.disconnect(); if (g) ro.observe(g);
    };
    // o desenho pode chegar depois da primeira pintura, e a janela do Mac muda de tamanho: o gráfico acompanha
    const ro = new ResizeObserver(() => { cabe(); graf(); });
    // 01/01/2027: com o layout novo ligado, a tela larga usa as mesmas telas claras do celular, e só a distribuição muda (lib/claro.css, "telas grandes")
    let roupa = '';
    const veste = k => {
      const lg = k && k !== 'duofora' ? k : ''; if (lg === roupa) return false; roupa = lg;
      [casca, document.documentElement].forEach(e => { e.classList.toggle('lg', !!lg); e.classList.toggle('lg-lado', /^(mac|ipadl|duol)$/.test(lg)); e.classList.toggle('lg-mac', lg === 'mac'); e.classList.toggle('lg-duol', lg === 'duol'); });
      return true;
    };
    const arruma = () => {
      const real = modo(), novo = !!(window.SpotClaro && SpotClaro.quer()), n = novo ? '' : real;
      if (veste(novo ? real : '') && n === m) { o.mudou(false); return; }
      if (n === m) { graf(); return; }
      const de = m; m = n; const larga = !!m && m !== 'duofora';
      casca.classList.toggle('larga', larga); casca.classList.toggle('fora', m === 'duofora'); el.hidden = !larga;
      if (!larga) { const pl = $('plano'), app = raiz.querySelector('.app'); if (pl.parentNode !== app) app.insertBefore(pl, $('fl2')); T.innerHTML = ''; } else pinta();
      if (de || m) o.mudou(larga);
    };
    T.onclick = e => {
      const b = e.target.closest('button,[data-fato]'); if (!b || b.closest('.n-cal')) return; const s = b.dataset;
      if (b.hasAttribute('data-p3')) return P.menuGrafico(b, per); if (b.hasAttribute('data-fato')) return P.story(D.fato.ch);
      if (s.ag3St) return P.story(s.ag3St, 1); if ('agEnviar' in s) return P.enviarAgenda(); if (s.agDia) return P.verCalendario(s.agDia);
      if (s.m) return P.video(s.m); if (s.au) return A.ouvirEste(s.au); if (s.v != null) return A.aba(+s.v); if (s.s) return P.story(s.s);
      if (s.p != null) { per = +s.p; escolheu = true; dedo = null; T.querySelectorAll('[data-p]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); return graf(); }
      if (s.d) { P.mesaAndar(+s.d); lido = 0; return pinta(); }
      if (s.f != null) { if (aba === 0) return P.story(D.fatos[+s.f].ch); lido = +s.f; pinta(); return; }
      if (s.a) A[s.a](b);
    };
    const mexe = e => { const g = e.target.closest && e.target.closest('.gg'); if (!g) { if (dedo != null) { dedo = null; graf(); } return; } dedo = e.clientX - g.getBoundingClientRect().left; graf(); };
    T.addEventListener('pointermove', mexe); T.addEventListener('pointerdown', mexe); ['pointerleave', 'pointerup', 'pointercancel'].forEach(k => T.addEventListener(k, e => { if (dedo != null && (k !== 'pointerup' || e.pointerType !== 'mouse')) { dedo = null; graf(); } }));
    addEventListener('resize', arruma);
    return {
      ativa: () => !!m && m !== 'duofora', arruma, calendario() { cal = null; pinta(); },
      sinc(d) { D = d; if (!escolheu) per = $('g').dataset.aviso && D.semana.length > 2 ? 1 : 0; /* mercado fechado: abre na semana */ const s = JSON.stringify(d) + $('hl').innerHTML + $('hv').getAttribute('aria-label') + $('hf').innerHTML + $('obl').innerHTML; if (!m) return arruma(); if (s !== sig) { sig = s; pinta(); } },
      aba(i) { if (i === aba) return; aba = i; if (i === 1) { lido = 0; P.mesaAndar(0); } pinta(); },
      som(t) { if (t === tocando) return; tocando = t; const b = T.querySelector('.lo [data-a="ouvir"]'); if (b) b.innerHTML = t ? PAUSA + 'Pausar' : TOCAR + 'Ouvir'; }
    };
  }
  window.SpotAgoraLarga = { modo, montar, modo };
})();
