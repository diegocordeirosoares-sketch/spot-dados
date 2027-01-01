// 07/12 (Diego): o cartão da aba Mesa vira imagem para enviar, no mesmo visual dos cards aprovados da Agenda do Câmbio
// (1080 x 1350, fundo #121212, cartão #191C20, foto da Agência Brasil em preto e branco escurecida, Plex, assinatura).
(function (raiz) {
  var W = 1080, M = 64, CX = 64, CW = 952, PAD = 48;
  var COR = { fundo: '#121212', cartao: '#191C20', fio: '#34383d', texto: '#F7F7F5', suave: '#d9dbde', cinza: '#8E8E8E', rot: '#c9ccd0', azul: '#4F86C6', up: '#FF5C5C', dn: '#3DDC84', eq: '#d9dbde' };
  var F = { serif: '"Plex Serif", Georgia, serif', sans: '"Plex Sans", system-ui, sans-serif', mono: '"Plex Sans", system-ui, sans-serif' };
  // 08/12 (Diego): nada de letra de terminal em caixa alta espaçada nas peças; rótulo em escrita normal
  var SIGLAS = /\b(usd|brl|eua|ipca|pce|cpi|pib|ptax|fed|bc|xp|ibge|dxy|ewz|eem|copom|ppi|jolts|ism|pmi|ue|ocde|fmi)\b/gi;
  function normal(t) { t = String(t || ''); if (/[a-zà-ú]/.test(t)) return t; t = t.toLowerCase().replace(SIGLAS, function (m) { return m === 'copom' ? 'Copom' : m.toUpperCase(); }); t = t.replace(/\bdiego\b/g, 'Diego'); return t.charAt(0).toUpperCase() + t.slice(1); }

  function carregarFontes() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(['300 62px ' + F.serif, '400 30px ' + F.sans, '600 30px ' + F.sans, '400 24px ' + F.mono, '500 24px ' + F.mono, '600 24px ' + F.mono]
      .map(function (f) { return document.fonts.load(f).catch(function () {}); }));
  }
  function imagem(url) {
    return new Promise(function (ok) {
      if (!url) return ok(null);
      var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = url;
    });
  }
  // 17/12 (Diego, TestFlight: "o áudio na hora de compartilhar não está igual ao aprovado"): a foto do Diego ao lado
  // do $pot, como na tela do áudio do app (quadrado de cantos redondos, com sombra leve)
  function fotoDiego(ctx, im, x, y, s) {
    if (!im) return;
    var r = s * .2, e = Math.max(s / im.naturalWidth, s / im.naturalHeight), iw = im.naturalWidth * e, ih = im.naturalHeight * e;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = s * .12; ctx.shadowOffsetY = s * .05; ctx.fillStyle = '#ddd'; redondo(ctx, x, y, s, s, r); ctx.fill(); ctx.restore();
    ctx.save(); redondo(ctx, x, y, s, s, r); ctx.clip(); ctx.drawImage(im, x + (s - iw) / 2, y + (s - ih) * .3, iw, ih); ctx.restore();
  }
  function quebrar(ctx, txt, largura) {
    var pal = String(txt || '').split(/\s+/), linhas = [], l = '';
    pal.forEach(function (p) { var t = l ? l + ' ' + p : p; if (ctx.measureText(t).width > largura && l) { linhas.push(l); l = p; } else l = t; });
    if (l) linhas.push(l);
    return linhas;
  }
  function espacado(ctx, txt, x, y, esp, alinhar) {
    // 08/12: virou escrita normal, sem espaço entre letras
    txt = normal(txt); esp = 0;
    var al = ctx.textAlign; ctx.textAlign = 'left';
    var w = 0, cs = Array.from(txt); cs.forEach(function (c) { w += ctx.measureText(c).width + esp; }); w -= esp;
    var px = alinhar === 'right' ? x - w : x;
    cs.forEach(function (c) { ctx.fillText(c, px, y); px += ctx.measureText(c).width + esp; });
    ctx.textAlign = al;
    return w;
  }
  function redondo(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  // 14/12 (Diego): foto com um pouco de cor (60% da cor, o resto cinza), escurecida, sumindo para a cor do cartão
  // 17/12 (Diego): faixa do Franklin (Dólar em alta/baixa/de lado): sai inteira, na largura da imagem, com as cores dela
  function eFaixa(img) { return !!img && /\/imagens\/faixas\//.test(img.src || ''); }
  function pintarFaixa(g, img, w, y) {
    var bh = Math.round(w * img.naturalHeight / img.naturalWidth); g.drawImage(img, 0, y, w, bh);
    var a = g.createLinearGradient(0, y, 0, y + 40); a.addColorStop(0, '#111315'); a.addColorStop(1, 'rgba(17,19,21,0)'); g.fillStyle = a; g.fillRect(0, y, w, 40);
    var b = g.createLinearGradient(0, y + bh - 70, 0, y + bh); b.addColorStop(0, 'rgba(17,19,21,0)'); b.addColorStop(1, '#111315'); g.fillStyle = b; g.fillRect(0, y + bh - 70, w, 70);
    return bh;
  }
  function fotoPB(img, w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d');
    if (eFaixa(img)) { g.fillStyle = '#111315'; g.fillRect(0, 0, w, h); pintarFaixa(g, img, w, Math.max(0, Math.round((h - w * img.naturalHeight / img.naturalWidth) / 2))); return c; }
    var esc = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * esc, ih = img.naturalHeight * esc;
    g.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
    try {
      var d = g.getImageData(0, 0, w, h), p = d.data;
      for (var k = 0; k < p.length; k += 4) { var v = p[k] * 0.299 + p[k + 1] * 0.587 + p[k + 2] * 0.114; p[k] = (v * 0.4 + p[k] * 0.6) * 0.42; p[k + 1] = (v * 0.4 + p[k + 1] * 0.6) * 0.42; p[k + 2] = (v * 0.4 + p[k + 2] * 0.6) * 0.42; }
      g.putImageData(d, 0, 0);
    } catch (e) { return null; } // foto de outro site sem permissão: sai sem foto
    var gr = g.createLinearGradient(0, h * 0.35, 0, h); gr.addColorStop(0, 'rgba(25,28,32,0)'); gr.addColorStop(1, COR.cartao);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    return c;
  }
  function selo(ctx) {
    // selo de verificado azul (o mesmo desenho do app)
    ctx.save(); ctx.fillStyle = COR.azul; ctx.beginPath();
    for (var k = 0; k < 16; k++) { var a = k / 16 * Math.PI * 2, r = k % 2 ? 15.5 : 18; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-7, 0.5); ctx.lineTo(-2, 5.5); ctx.lineTo(7.5, -4.5); ctx.stroke(); ctx.restore();
  }

  // 12/12 (Diego): nas imagens de compartilhar, a assinatura é da Mesa de Câmbio (marca + @), não a foto do Diego com o verificado.
  // O "Golden XP" saiu; no lugar, o $pot pequeno como marca d'água.
  var ARROBA = '@mesadecambio_';
  function marcaMesa(claro) {
    return imagem('imagens/marca-mesa.png').then(function (im) {
      if (!im || !claro) return im;
      // fundo claro: as letras brancas da marca viram quase pretas; as setas azuis ficam
      try { var k = document.createElement('canvas'); k.width = im.naturalWidth; k.height = im.naturalHeight; var x = k.getContext('2d'); x.drawImage(im, 0, 0);
        var d = x.getImageData(0, 0, k.width, k.height), a = d.data;
        for (var i = 0; i < a.length; i += 4) { var r = a[i], g = a[i + 1], b = a[i + 2]; if (r > 150 && g > 150 && b > 150 && Math.abs(r - b) < 40) { a[i] = 20; a[i + 1] = 20; a[i + 2] = 20; } }
        x.putImageData(d, 0, 0); return k; } catch (e) { return im; }
    });
  }
  // marca com o @ embaixo; (x, y) = canto de cima à esquerda; devolve a largura
  function assinaturaMesa(ctx, mc, x, y, alt, corArroba, fonte) {
    var w = 0; if (mc) { var iw = mc.naturalWidth || mc.width, ih = mc.naturalHeight || mc.height; w = alt * iw / ih; ctx.drawImage(mc, x, y, w, alt); }
    ctx.save(); ctx.font = fonte || ('500 ' + Math.round(alt * .36) + 'px Inter, system-ui, sans-serif'); ctx.fillStyle = corArroba; ctx.textAlign = 'left'; ctx.fillText(ARROBA, x + alt * .1, y + alt + alt * .44); ctx.restore();
    return w;
  }
  function mascoteMarca() {
    return new Promise(function (ok) {
      try {
        if (!raiz.SpotDesenho) return ok(null);
        var sv = new DOMParser().parseFromString(raiz.SpotDesenho.svg('mk-'), 'image/svg+xml').documentElement;
        raiz.SpotDesenho.aplicar(sv, 'mk-', { olhos: 'neutral', etiqueta: null, legenda: '' });
        var xml = new XMLSerializer().serializeToString(sv); if (!/xmlns=/.test(xml)) xml = xml.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
        var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }));
      } catch (e) { ok(null); }
    });
  }
  function marcaDagua(ctx, mk, xDir, yCentro, larg, op) {
    if (!mk) return; var vb = (mk.naturalWidth && mk.naturalHeight) ? mk.naturalHeight / mk.naturalWidth : .86, h = larg * vb;
    ctx.save(); ctx.globalAlpha = op; ctx.drawImage(mk, xDir - larg, yCentro - h / 2, larg, h); ctx.restore();
  }

  // 12/12 (Diego): convite da loja pequeno, como os apps divulgam: ícone, nome e o selo "Baixar na App Store".
  // O selo aqui é provisório; quando a Apple aprovar, entra o oficial (imagens/selo-app-store.png) e o link real no texto.
  var MACA = 'M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.5-1-2.5-3.9zM14 5.5c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z';
  // 12/12: app lançado; selo oficial da Apple (preto, pt-br) que o Diego mandou
  var SELO_P = null; function seloLoja() { return SELO_P || (SELO_P = imagem('imagens/selo-app-store.png')); }
  function linhaDoApp(ctx, ic, selo, x, y, w, claro) {
    var tx = claro ? '#141414' : '#F4F4F2', su = claro ? '#6B6862' : '#9AA0A6', S = 104;
    if (ic) { ctx.save(); redondo(ctx, x, y, S, S, 24); ctx.clip(); ctx.drawImage(ic, x, y, S, S); ctx.restore(); }
    // selo à direita
    var bw = 0, bh = 64;
    if (selo) { bw = bh * (selo.naturalWidth / selo.naturalHeight); ctx.drawImage(selo, x + w - bw, y + (S - bh) / 2, bw, bh); }
    else {
      ctx.font = '600 25px ' + F.sans; bw = ctx.measureText('App Store').width + 86;
      var by = y + (S - bh) / 2, bx = x + w - bw;
      ctx.fillStyle = '#000'; redondo(ctx, bx, by, bw, bh, 13); ctx.fill(); ctx.strokeStyle = '#A6A6A6'; ctx.lineWidth = 1.5; redondo(ctx, bx, by, bw, bh, 13); ctx.stroke();
      try { ctx.save(); ctx.translate(bx + 14, by + 14); ctx.scale(1.5, 1.5); ctx.fillStyle = '#fff'; ctx.fill(new Path2D(MACA)); ctx.restore(); } catch (e) {}
      ctx.fillStyle = '#fff'; ctx.font = '400 14px ' + F.sans; ctx.fillText('Baixar na', bx + 58, by + 25); ctx.font = '600 25px ' + F.sans; ctx.fillText('App Store', bx + 58, by + 51);
    }
    var nx = x + S + 26, nw = w - S - 26 - bw - 20;
    ctx.fillStyle = tx; var tf = 34; ctx.font = '600 ' + tf + 'px ' + F.sans; while (ctx.measureText('Spot · Expectativa do dólar').width > nw && tf > 22) { tf -= 2; ctx.font = '600 ' + tf + 'px ' + F.sans; }
    ctx.fillText('Spot · Expectativa do dólar', nx, y + 48);
    ctx.fillStyle = su; ctx.font = '400 26px ' + F.sans; ctx.fillText('Acompanhe o dólar com o $pot', nx, y + 86);
  }
  // as imagens que já tinham desenho aprovado (recado e áudio) ganham a altura do Story sem mudar o desenho
  function emPe(blob) {
    if (!blob) return Promise.resolve(blob);
    return imagem(URL.createObjectURL(blob)).then(function (im) {
      if (!im || im.naturalHeight >= 1900) return blob;
      var c = document.createElement('canvas'); c.width = W; c.height = 1920; var ctx = c.getContext('2d');
      var k = document.createElement('canvas'); k.width = im.naturalWidth; k.height = im.naturalHeight; var kx = k.getContext('2d'); kx.drawImage(im, 0, 0);
      var dy = Math.round((1920 - im.naturalHeight) / 2);
      // estica a primeira e a última linha da imagem: o fundo continua sem emenda
      var hh = im.naturalHeight; ctx.drawImage(k, 0, 2, W, 1, 0, 0, W, dy + 2); ctx.drawImage(k, 0, hh - 3, W, 1, 0, dy + hh - 2, W, 1920 - dy - hh + 2);
      ctx.drawImage(im, 0, dy);
      return new Promise(function (ok) { c.toBlob(function (b) { ok(b); }, 'image/png'); });
    });
  }

  function desenhar(info) {
    return Promise.all([carregarFontes(), imagem(info.foto && info.foto.url), marcaMesa(false), mascoteMarca()]).then(function (r) {
      var foto = r[1], mc = r[2], mk = r[3];
      // 10/12 (Diego): texto curto do Diego (só parágrafos) sai em letra grande, não perdido embaixo da foto
      var bl = info.blocos || [], grande = info.tipo === 'texto' && bl.length > 0 && bl.length <= 3 && bl.every(function (b) { return b.t === 'p' || b.t === 'frase'; }) &&
        bl.reduce(function (n, b) { return n + String(b.x || '').length + String(b.k || '').length; }, 0) <= 360;
      // 1ª passada mede a altura; 2ª desenha
      function pintar(ctx, so, desloca) {
        desloca = desloca || 0;
        var y = 0, IX = CX + PAD, IW = CW - PAD * 2;
        var T = function (font, cor) { ctx.font = font; ctx.fillStyle = cor; };
        // cabeçalho
        T('300 46px ' + F.serif, COR.texto); if (!so) ctx.fillText('Mesa de Câmbio', M, 108);
        T('400 26px ' + F.sans, COR.cinza); if (!so) ctx.fillText(info.sub || 'Agenda do câmbio', M, 148);
        var dt = new Date(info.data + 'T12:00:00-03:00'), MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], DIA = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
        ctx.textAlign = 'right';
        T('600 30px ' + F.sans, COR.texto); if (!so) ctx.fillText(info.data.slice(8, 10) + ' ' + MES[+info.data.slice(5, 7) - 1] + ' ' + info.data.slice(0, 4), W - M, 98);
        T('400 26px ' + F.sans, COR.cinza); if (!so) ctx.fillText(DIA[dt.getUTCDay()], W - M, 140);
        ctx.textAlign = 'left';
        var top = 190; y = top + desloca;
        // 08/12 (Diego): texto curto não deixa vão escuro embaixo; a foto cresce (ou, sem foto, o texto desce ao meio)
        var fh = foto ? 300 + desloca : 0;
        y += foto ? 92 : 72;
        // rótulo e manchete
        T('600 24px ' + F.mono, COR.rot); if (!so) espacado(ctx, info.rotulo || '', IX, y, 1.5);
        y += 18;
        T('300 ' + (info.tipo === 'dado' ? 58 : 62) + 'px ' + F.serif, COR.texto);
        quebrar(ctx, grande ? String(info.manchete || '').replace(/\s+[-–]\s+\d{1,2}\/\d{1,2}$/, '') : info.manchete, IW).forEach(function (l) { y += 74; if (!so) ctx.fillText(l, IX, y); });
        var fio = function () { if (!so) { ctx.fillStyle = COR.fio; ctx.fillRect(IX, y, IW, 2); } };
        if (info.tipo === 'dado') {
          y += 44; fio(); y += 56;
          T('600 24px ' + F.mono, COR.rot); if (!so) espacado(ctx, 'ATUAL', IX, y, 1.5);
          T('300 150px ' + F.serif, COR[info.cor] || COR.eq); var ya = y + 150; if (!so) ctx.fillText(info.atual, IX - 4, ya);
          // etiqueta contornada na mesma cor
          T('600 24px ' + F.mono, COR[info.cor] || COR.eq); var sw = ctx.measureText(normal(info.selo)).width + 38;
          if (!so && info.selo) { ctx.strokeStyle = COR[info.cor] || COR.eq; ctx.lineWidth = 2.5; redondo(ctx, IX + IW - sw, ya - 78, sw, 48, 24); ctx.stroke(); espacado(ctx, info.selo, IX + IW - 18, ya - 45, 1.2, 'right'); }
          y = ya + 44; fio(); y += 46;
          T('600 24px ' + F.mono, COR.rot); if (!so) { espacado(ctx, 'PROJEÇÃO', IX, y, 1.5); if (info.anterior) espacado(ctx, 'ANTERIOR', IX + IW / 2 + 40, y, 1.5); }
          T('600 44px ' + F.mono, COR.texto); if (!so) { ctx.fillText(info.projecao, IX, y + 58); if (info.anterior) ctx.fillText(info.anterior, IX + IW / 2 + 40, y + 58); }
          if (!so && info.anterior) { ctx.fillStyle = COR.fio; ctx.fillRect(IX + IW / 2, y - 28, 2, 100); }
          y += 100; fio();
          if (info.texto) { T('400 30px ' + F.sans, COR.suave); y += 22; quebrar(ctx, info.texto, IW).forEach(function (l) { y += 44; if (!so) ctx.fillText(l, IX, y); }); }
        } else if (info.tipo === 'texto' || info.tipo === 'motivo') {
          // 10/12 (Diego: "faltou hierarquia"): por que o dólar subiu/caiu abre com a variação grande, como o ATUAL do dado
          if (info.tipo === 'motivo') {
            var cm = COR[info.cor] || COR.eq;
            y += 44; fio(); y += 56;
            T('400 28px ' + F.sans, COR.rot); if (!so) ctx.fillText(info.rotNum || 'Dólar agora', IX, y);
            T('300 150px ' + F.serif, cm); var ym = y + 150; if (!so) ctx.fillText(info.num, IX - 4, ym);
            if (info.selo) {
              T('600 26px ' + F.sans, cm); var smw = ctx.measureText(info.selo).width + 44;
              if (!so) { ctx.strokeStyle = cm; ctx.lineWidth = 2.5; redondo(ctx, IX + IW - smw, ym - 80, smw, 52, 26); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(info.selo, IX + IW - 22, ym - 45); ctx.textAlign = 'left'; }
            }
            y = ym + 44; fio();
            if (info.cotacao || info.ontem) {
              y += 46; var x2 = info.cotacao ? IX + IW / 2 + 40 : IX;
              T('400 26px ' + F.sans, COR.rot); if (!so) { if (info.cotacao) ctx.fillText(info.rotCot || 'Cotação', IX, y); if (info.ontem) ctx.fillText(info.rotOntem || 'Fechamento de ontem', x2, y); }
              T('500 44px ' + F.sans, COR.texto); if (!so) { if (info.cotacao) ctx.fillText(info.cotacao, IX, y + 58); if (info.ontem) ctx.fillText(info.ontem, x2, y + 58); }
              if (!so && info.cotacao && info.ontem) { ctx.fillStyle = COR.fio; ctx.fillRect(IX + IW / 2, y - 28, 2, 100); }
              y += 100; if (!((info.blocos || [])[0] && info.blocos[0].t === 'linhas')) fio(); else y -= 30; // a lista de valores já abre com o próprio fio
            }
          }
          // 07/12 (Diego): texto do Diego (fechamento, alerta, leitura) vira cartão: linhas de valores, listas e a frase
          y += 20;
          (info.blocos || []).forEach(function (b) {
            if (b.t === 'linhas') {
              y += 30; fio();
              b.itens.forEach(function (it) {
                y += 64;
                T('400 30px ' + F.sans, COR.suave); if (!so) ctx.fillText(it.k, IX, y);
                ctx.textAlign = 'right'; var xr = IX + IW;
                if (it.pct) { T('500 30px ' + F.mono, COR[it.sg] || COR.eq); if (!so) ctx.fillText((it.sg === 'up' ? '▲ ' : it.sg === 'dn' ? '▼ ' : '') + it.pct, xr, y); xr -= ctx.measureText((it.sg ? '▲ ' : '') + it.pct).width + 26; }
                T('600 32px ' + F.mono, COR.texto); var vl = it.v;
                while (ctx.measureText(vl).width > xr - IX - 200 && vl.length > 8) vl = vl.slice(0, -2);
                if (vl !== it.v) vl = vl.replace(/\s*\S?$/, '') + '…';
                if (!so) ctx.fillText(vl, xr, y);
                ctx.textAlign = 'left'; y += 30; fio();
              });
            } else if (b.t === 'destaque') {
              // 09/12 (Diego): resultado com o número decisivo grande, apoio em azul, o resto e a fonte (igual ao cartão do app)
              y += 30; fio(); y += 66;
              if (b.rot) { T('400 30px ' + F.sans, COR.rot); if (!so) ctx.fillText(b.rot, IX, y); }
              var tn = 118; T('300 ' + tn + 'px ' + F.serif, COR.texto); while (ctx.measureText(b.num).width > IW && tn > 70) { tn -= 4; T('300 ' + tn + 'px ' + F.serif, COR.texto); }
              y += tn + 6; if (!so) ctx.fillText(b.num, IX - 4, y);
              if (b.apoio) { y += 70; T('600 36px ' + F.sans, COR.azul); if (!so) ctx.fillText(b.apoio, IX, y); }
              if (b.resto) { y += 14; T('400 31px ' + F.sans, COR.suave); quebrar(ctx, b.resto, IW).forEach(function (l) { y += 46; if (!so) ctx.fillText(l, IX, y); }); }
              if (b.fonte) { y += 52; T('400 26px ' + F.sans, COR.cinza); if (!so) ctx.fillText('Fonte: ' + b.fonte, IX, y); }
              y += 6;
            } else if (b.t === 'titulo') {
              y += 76; T('600 24px ' + F.mono, COR.azul); if (!so) espacado(ctx, b.x.toUpperCase(), IX, y, 1.5); y += 4;
            } else if (b.t === 'lista') {
              y += 14;
              b.itens.forEach(function (it) {
                var col = it.k ? 200 : 34;
                T('400 30px ' + F.sans, COR.suave); var ls = quebrar(ctx, it.x, IW - col);
                y += 48; var y0 = y;
                ls.forEach(function (l, k) { if (k) y += 42; if (!so) ctx.fillText(l, IX + col, y); });
                if (!so) { ctx.fillStyle = COR.texto; ctx.beginPath(); ctx.arc(IX + 7, y0 - 10, 6, 0, Math.PI * 2); ctx.fill(); }
                if (it.k) { T('600 26px ' + F.mono, COR.texto); quebrar(ctx, it.k, col - 44).forEach(function (l, k) { if (!so) ctx.fillText(l, IX + 30, y0 + k * 36); }); }
                y += 8;
              });
            } else if (b.t === 'frase') {
              y += 50; var yf = y; T('300 42px ' + F.serif, COR.texto);
              quebrar(ctx, b.x, IW - 40).forEach(function (l, k) { y += k ? 54 : 30; if (!so) ctx.fillText(l, IX + 34, y); });
              if (!so) { ctx.fillStyle = COR.azul; ctx.fillRect(IX, yf - 6, 5, y - yf + 22); }
              y += 10;
            } else if (grande && b.partes && b.partes.length) {
              // texto curto: parágrafo grande em serifa, negrito onde o Diego marcou, seta na cor da alta/queda
              y += 40; var pal = [];
              b.partes.forEach(function (pt) { String(pt.t).replace(/([▲▼])(?=\S)/g, '$1 ').split(/\s+/).filter(Boolean).forEach(function (w) { pal.push({ w: w, b: pt.b }); }); });
              var fG = function (bb) { return (bb ? '600 ' : '300 ') + '50px ' + F.serif; }, LG = 68, lw = 0, lin = [[]];
              pal.forEach(function (p) {
                ctx.font = fG(p.b); var ww = ctx.measureText(p.w + ' ').width, cola = /^[:,.;!?]/.test(p.w) && lin[lin.length - 1].length;
                if (cola) lw -= ctx.measureText(' ').width; else if (lw + ww > IW && lin[lin.length - 1].length) { lin.push([]); lw = 0; }
                lin[lin.length - 1].push({ w: p.w, b: p.b, x: lw }); lw += ww;
              });
              lin.forEach(function (l, i) { y += i ? LG : 46; l.forEach(function (p) { ctx.font = fG(p.b); ctx.fillStyle = /^▲/.test(p.w) ? COR.up : /^▼/.test(p.w) ? COR.dn : COR.texto; if (!so) ctx.fillText(p.w, IX + p.x, y); }); });
              y += 8;
            } else {
              y += b.k ? 64 : 40;
              if (b.k) { T('600 24px ' + F.mono, COR.rot); if (!so) espacado(ctx, b.k.toUpperCase(), IX, y, 1.5); y += 12; }
              T('400 30px ' + F.sans, COR.suave); quebrar(ctx, b.x, IW).forEach(function (l) { y += 44; if (!so) ctx.fillText(l, IX, y); });
            }
          });
        } else {
          y += 36;
          (info.itens || []).forEach(function (it) {
            T((it.dest ? '600' : '400') + ' 30px ' + F.sans, it.dest ? '#fff' : COR.suave);
            var ls = quebrar(ctx, it.texto, IW - 130);
            ls.forEach(function (l, k) { y += k ? 40 : 48; if (!so) ctx.fillText(l, IX + 130, y); });
            T('400 26px ' + F.mono, it.dest ? COR.azul : COR.cinza); if (!so) ctx.fillText(it.hora, IX, y - (ls.length - 1) * 40);
            y += 18;
          });
        }
        // pé: dólar no dia (o texto do Diego já traz os números, então fica sem pé)
        if (!info.peRot) { y += 56; return { top: top, fim: y, fh: fh }; }
        y += 30; fio(); y += 70;
        T('500 26px ' + F.mono, COR.rot); if (!so) espacado(ctx, info.peRot || '', IX, y, 1.5);
        if (!so && info.peValor) {
          var cp = COR[info.peSg] || COR.eq; ctx.textAlign = 'right';
          T('400 46px ' + F.mono, cp); ctx.fillText(info.pePct, IX + IW, y + 4); var pw = ctx.measureText(info.pePct).width;
          var tx = IX + IW - pw - 46; ctx.fillStyle = cp; ctx.beginPath();
          if (info.peSg === 'dn') { ctx.moveTo(tx - 14, y - 26); ctx.lineTo(tx + 14, y - 26); ctx.lineTo(tx, y - 2); } else { ctx.moveTo(tx - 14, y - 2); ctx.lineTo(tx + 14, y - 2); ctx.lineTo(tx, y - 26); }
          ctx.fill();
          T('500 28px ' + F.mono, COR.suave); ctx.fillText(info.peValor, tx - 32, y); ctx.textAlign = 'left';
        }
        y += 48;
        var fim = y;
        return { top: top, fim: fim, fh: fh };
      }
      var c = document.createElement('canvas'), ctx = c.getContext('2d');
      c.width = W; c.height = 10;
      var med = pintar(ctx, true);
      var abaixo = info.tipo === 'dado' && info.fonte ? 60 : 0;
      var sobra = 1350 - 230 - abaixo - med.fim, desl = sobra > 0 ? Math.round(foto ? sobra : sobra / 2) : 0;
      if (desl) { med = pintar(ctx, true, desl); if (!foto) med.top = 190; }
      var H = Math.max(1350, med.fim + abaixo + 230);
      c.height = H; ctx = c.getContext('2d');
      // texto curto do Diego: o cartão desce até perto da assinatura (sem um vão vazio no meio da imagem)
      if (med.fim < H - 230 - abaixo) med.fim = H - 230 - abaixo;
      ctx.fillStyle = COR.fundo; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = COR.cartao; redondo(ctx, CX, med.top, CW, med.fim - med.top, 44); ctx.fill();
      if (foto) {
        var pb = fotoPB(foto, CW, med.fh);
        if (pb) {
          ctx.save(); redondo(ctx, CX, med.top, CW, med.fim - med.top, 44); ctx.clip(); ctx.drawImage(pb, CX, med.top); ctx.restore();
          var cred = info.foto.credito || '';
          if (cred) { ctx.font = '400 19px ' + F.mono; var cw = ctx.measureText(cred).width + cred.length * 0.6 + 26; ctx.fillStyle = 'rgba(18,18,18,.86)'; redondo(ctx, CX + CW - 40 - cw, med.top + 28, cw, 36, 7); ctx.fill(); ctx.fillStyle = '#e6e8ea'; espacado(ctx, cred, CX + CW - 53, med.top + 53, 0.6, 'right'); }
        }
      }
      pintar(ctx, false, desl);
      if (abaixo) { ctx.font = '400 20px ' + F.sans; ctx.fillStyle = COR.cinza; ctx.fillText('Fonte: ' + info.fonte, CX + 8, med.fim + 46); }
      // assinatura: marca da Mesa com o @ e o $pot de marca d'água
      var ay = H - 130;
      assinaturaMesa(ctx, mc, 84, ay - 46, 66, COR.cinza);
      marcaDagua(ctx, mk, W - 64, ay - 4, 120, .38);
      return new Promise(function (ok) { c.toBlob(function (b) { ok(b); }, 'image/png'); });
    });
  }
  // 08/12 (Diego escolheu o estilo B): o recado do $pot vira imagem. Foto da notícia em preto e branco no alto,
  // o $pot sobre a foto, o balão branco com o recado e a assinatura. Subtextos em Inter (nada de letra de terminal).
  function recado(info) {
    var I = '"Inter", SpotInter, system-ui, sans-serif';
    var fontes = document.fonts && document.fonts.load ? Promise.all(['300 56px ' + F.serif, '400 30px ' + I, '500 30px ' + I, '600 34px ' + I].map(function (f) { return document.fonts.load(f).catch(function () {}); })) : Promise.resolve();
    var svgImg = new Promise(function (ok) {
      if (!info.svg) return ok(null);
      try {
        var xml = new XMLSerializer().serializeToString(info.svg);
        if (!/xmlns=/.test(xml)) xml = xml.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
        var u = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' })), im = new Image();
        im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = u;
      } catch (e) { ok(null); }
    });
    return Promise.all([fontes, imagem(info.foto && info.foto.url), marcaMesa(false), svgImg, mascoteMarca()]).then(function (r) {
      var foto = r[1], mc = r[2], sp = r[3], mk = r[4], H = 1350;
      var c = document.createElement('canvas'); c.width = W; c.height = H; var ctx = c.getContext('2d');
      ctx.fillStyle = COR.cartao; ctx.fillRect(0, 0, W, H);
      var FH = 780;
      if (foto) { var pb = fotoPB(foto, W, FH); if (pb) ctx.drawImage(pb, 0, 0); }
      else { var g0 = ctx.createRadialGradient(W * .75, 260, 40, W * .75, 260, 700); g0.addColorStop(0, '#2a2f35'); g0.addColorStop(1, COR.cartao); ctx.fillStyle = g0; ctx.fillRect(0, 0, W, FH); }
      // topo
      ctx.fillStyle = COR.texto; ctx.font = '600 34px ' + I; ctx.fillText('O $pot avisou', 72, 104); // 12/12: a marca já está no pé
      ctx.textAlign = 'right'; ctx.fillStyle = COR.texto; ctx.font = '600 34px ' + I; ctx.fillText(info.dataTxt || '', W - 72, 104);
      ctx.fillStyle = 'rgba(247,247,245,.62)'; ctx.font = '400 25px ' + I; ctx.fillText(info.hora || '', W - 72, 142); ctx.textAlign = 'left';
      // balão: mede o texto (negrito e normal na mesma linha)
      var BX = 72, BW = W - 144, BP = 56, LH = 72, maxW = BW - BP * 2;
      var pal = []; (info.partes || []).forEach(function (pt) { String(pt.t).split(/\s+/).filter(Boolean).forEach(function (w) { pal.push({ w: w, b: !!pt.b }); }); });
      var fonte = function (b) { return (b ? '600 54px ' : '300 56px ') + F.serif; };
      var linhas = [[]], lw = 0;
      pal.forEach(function (p) {
        ctx.font = fonte(p.b); var ww = ctx.measureText(p.w + ' ').width, cola = /^[:,.;!?]/.test(p.w) && linhas[linhas.length - 1].length;
        if (cola) { lw -= ctx.measureText(' ').width; } // pontuação gruda na palavra anterior
        else if (lw + ww > maxW && linhas[linhas.length - 1].length) { linhas.push([]); lw = 0; }
        linhas[linhas.length - 1].push({ w: p.w, b: p.b, x: lw }); lw += ww;
      });
      if (linhas.length > 6) { linhas = linhas.slice(0, 6); var ul = linhas[5]; ul[ul.length - 1].w += '…'; }
      var BH = BP + linhas.length * LH + (info.meta ? 62 : 0) + BP - 14, BY = Math.min(FH - 150, H - 250 - BH);
      // $pot sobre a foto, acima do balão
      if (sp) { var sw = 300, sh = sw * 296 / 346; ctx.drawImage(sp, W - 72 - sw - 20, BY - sh - 18, sw, sh); }
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 24; ctx.fillStyle = '#FBFAF7'; redondo(ctx, BX, BY, BW, BH, 44); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#FBFAF7'; ctx.save(); ctx.translate(W - 72 - 170, BY); ctx.rotate(Math.PI / 4); redondo(ctx, -20, -20, 40, 40, 8); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#17191B';
      linhas.forEach(function (l, i) { l.forEach(function (p) { ctx.font = fonte(p.b); ctx.fillText(p.w, BX + BP + p.x, BY + BP + 44 + i * LH); }); });
      if (info.meta) { ctx.font = '400 30px ' + I; ctx.fillStyle = '#7A766E'; ctx.fillText(info.meta, BX + BP, BY + BP + linhas.length * LH + 34); }
      // crédito da foto
      var cred = foto && info.foto.credito; if (cred) { ctx.font = '400 20px ' + I; var cw = ctx.measureText(cred).width + 28; ctx.fillStyle = 'rgba(18,18,18,.8)'; redondo(ctx, 72, 176, cw, 38, 19); ctx.fill(); ctx.fillStyle = '#e6e8ea'; ctx.fillText(cred, 86, 202); }
      // assinatura
      var ay = H - 112;
      ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(72, ay - 72); ctx.lineTo(W - 72, ay - 72); ctx.stroke();
      assinaturaMesa(ctx, mc, 78, ay - 44, 62, 'rgba(247,247,245,.6)', '500 23px ' + I);
      marcaDagua(ctx, mk, W - 64, ay - 2, 112, .38);
      return new Promise(function (ok) { c.toBlob(function (b) { ok(b); }, 'image/png'); });
    });
  }

  // 08/12 (Diego): o áudio vira imagem com a cara da tela do áudio e o link do app
  function audio(info) {
    var I = '"Plex Sans", SpotInter, system-ui, sans-serif';
    var fontes = document.fonts && document.fonts.load ? Promise.all(['500 58px ' + I, '400 30px ' + I, '500 30px ' + I, '600 34px ' + I].map(function (f) { return document.fonts.load(f).catch(function () {}); })) : Promise.resolve();
    var svgImg = new Promise(function (ok) {
      if (!info.svg) return ok(null);
      try {
        var cl = info.svg.cloneNode(true); cl.removeAttribute('style'); cl.style.animation = 'none';
        var xml = new XMLSerializer().serializeToString(cl);
        if (!/xmlns=/.test(xml)) xml = xml.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
        var u = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' })), im = new Image();
        im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = u;
      } catch (e) { ok(null); }
    });
    return Promise.all([fontes, svgImg, imagem('imagens/atalho-nota.jpg'), imagem('imagens/nota-100-grande.jpg'), marcaMesa(true), imagem('icone-512.png'), seloLoja(), imagem('imagens/diego.jpg')]).then(function (r) { var SL = r[6], foto = r[7];
      var sp = r[1], capa = r[2], nota = r[3], mc = r[4], ic = r[5], H = 1350;
      var c = document.createElement('canvas'); c.width = W; c.height = H; var ctx = c.getContext('2d');
      var g0 = ctx.createLinearGradient(0, 0, 0, H); g0.addColorStop(0, '#1b1e22'); g0.addColorStop(1, '#0e1012'); ctx.fillStyle = g0; ctx.fillRect(0, 0, W, H);
      // cartão claro, como na tela do áudio
      var CX0 = 90, CY = 96, CW0 = W - 180, CH = 1000, P = 64;
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 70; ctx.shadowOffsetY = 26; ctx.fillStyle = '#F5F4F0'; redondo(ctx, CX0, CY, CW0, CH, 64); ctx.fill(); ctx.restore();
      // 08/12 (Diego): no alto, a foto, o Instagram com o selo de verificado e depois a data e a hora
      var ay = CY + 84, ax = CX0 + P - 4;
      assinaturaMesa(ctx, mc, ax, ay - 40, 56, '#6B6862', '500 21px ' + I);
      if (info.dataTxt) { ctx.fillStyle = '#6B6862'; ctx.font = '400 28px ' + I; ctx.textAlign = 'right'; ctx.fillText(info.dataTxt, CX0 + CW0 - P, ay + 10); ctx.textAlign = 'left'; }
      var vb = sp ? (info.svg.getAttribute('viewBox') || '0 12 346 296').split(/\s+/).map(Number) : null;
      // a foto do Diego à esquerda e o $pot à direita, o par centrado (igual à tela do áudio)
      // 17/12 (Diego): com a foto dele, o $pot fica menor (chamava muita atenção); o pé dos dois continua alinhado
      var sw = foto ? 230 : 300, sh = vb ? sw * vb[3] / vb[2] : 0, alt0 = 330 * 308 / 346, pe0 = CY + 150 + alt0, sy = pe0 - sh;
      var fs0 = foto ? 250 : 0, gap = foto ? 36 : 0, x0 = (W - (fs0 + gap + sw)) / 2;
      if (foto) fotoDiego(ctx, foto, x0, pe0 - fs0 - 30, fs0);
      if (sp) ctx.drawImage(sp, x0 + fs0 + gap, sy, sw, sh);
      var ty = CY + 150 + alt0 + 96;
      ctx.fillStyle = '#141414'; ctx.textAlign = 'center';
      // 17/12 (Diego): título na mesma letra da tela do áudio do app (sem serifa)
      var tf = 58; ctx.font = '500 ' + tf + 'px ' + I; while (ctx.measureText(info.titulo || '').width > CW0 - P * 2 && tf > 40) { tf -= 2; ctx.font = '500 ' + tf + 'px ' + I; }
      ctx.fillText(info.titulo || '', W / 2, ty); ctx.textAlign = 'left';
      // linha do áudio oscilando e a nota de US$ 100 no começo
      var LX = CX0 + P, LW = CW0 - P * 2, LY = ty + 70, LH = 100;
      if (info.onda) {
        var pts = info.onda.match(/[ML]\s*[\d.]+\s+[\d.]+/g) || [];
        ctx.strokeStyle = '#D3CFC6'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath();
        var p0 = null;
        pts.forEach(function (t, k) { var n = t.slice(1).trim().split(/\s+/).map(Number), x = LX + n[0] / 300 * LW, y = LY + n[1] / 44 * LH; if (!k) { ctx.moveTo(x, y); p0 = [x, y]; } else ctx.lineTo(x, y); });
        ctx.stroke();
        if (p0 && nota) { var nw = 108, nh = nw * nota.naturalHeight / nota.naturalWidth; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4; ctx.drawImage(nota, p0[0] - 10, p0[1] - nh / 2, nw, nh); ctx.restore(); }
      }
      ctx.fillStyle = '#6B6862'; ctx.font = '400 30px ' + I; ctx.fillText('0:00', LX, LY + LH + 56);
      if (info.dur) { ctx.textAlign = 'right'; ctx.fillText(info.dur, LX + LW, LY + LH + 56); ctx.textAlign = 'left'; }
      // play sobre a nota de dólar
      var PX = W / 2, PY = LY + LH + 150, PR = 84;
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10; ctx.fillStyle = '#1d2a2a'; ctx.beginPath(); ctx.arc(PX, PY, PR, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      if (capa) { ctx.save(); ctx.beginPath(); ctx.arc(PX, PY, PR, 0, Math.PI * 2); ctx.clip(); var e = PR * 2 * 2.4 / capa.naturalWidth, iw = capa.naturalWidth * e, ih = capa.naturalHeight * e; ctx.drawImage(capa, PX - PR - (iw - PR * 2) * .42, PY - PR - (ih - PR * 2) * .30, iw, ih); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(PX - PR, PY - PR, PR * 2, PR * 2); ctx.restore(); }
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(PX, PY, PR - 2.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(PX - 22, PY - 34); ctx.lineTo(PX + 36, PY); ctx.lineTo(PX - 22, PY + 34); ctx.closePath(); ctx.fill();
      // link do app
      linhaDoApp(ctx, ic, SL, CX0, CY + CH + 56, CW0, false);
      return new Promise(function (ok) { c.toBlob(function (b) { ok(b); }, 'image/png'); });
    });
  }

  // 08/12 (Diego): vídeo do áudio para Reels, Stories e grupos (1080 x 1920). Devolve o quadro pronto para
  // desenhar cada instante: a nota de US$ 100 anda na linha, a parte ouvida escurece e o tempo corre.
  // 14/12 (Diego): no vídeo do áudio a plaquinha do $pot alterna a cada 10 s entre a taxa e o "$" do desenho;
  // dentro dos 10 s da taxa, os olhos alternam entre o humor e a variação do dia (pedido de 09/12);
  // nos últimos 5 s fica o "$" com a nota e a bandeira dos EUA. desde = segundos desde o começo da fase.
  var AQ = { TROCA: 10, FIM: 5, ENTRA: 20 }; // ENTRA: segundo em que o $pot entra no botão (igual ao app, 16/12)
  function faseSpot(t, dur) {
    if (dur > AQ.FIM * 2 && t >= dur - AQ.FIM) return { nome: 'fim', desde: t - (dur - AQ.FIM) };
    var c = t % (AQ.TROCA * 2);
    if (c < AQ.TROCA) return { nome: 'taxa', desde: c, olhos2: c >= AQ.TROCA / 2 };
    return { nome: 'cifrao', desde: c - AQ.TROCA };
  }
  // 31/12 (Diego aprovou: "saiu melhor que eu esperava"): o vídeo do áudio no layout novo. O amanhecer se apaga no marinho, o quadro é
  // creme, o título em serifa vem antes da data, e a linha mexe com a voz de verdade (info.voz, 30 medidas por segundo). SEM taxa.
  // O $pot é pequeno, apoiado no canto da foto; respira, pisca e, aos 20 s, entra no botão. A foto já fica no centro.
  // O conteúdo fica entre as faixas de 250 px de cima e de baixo (Stories).
  var AQV = { CX: 80, CY: 250, CW: 920, CH: 1220, FUNDO: 'imagens/banco/expectativa/03.jpg' };
  function dataDoAudio(info) {
    var em = info.em ? new Date(info.em) : null; if (!em || isNaN(em)) return info.dataTxt || '';
    var DS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], MS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    var p = {}; try { new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit', weekday: 'short', hourCycle: 'h23' }).formatToParts(em).forEach(function (x) { p[x.type] = x.value; }); } catch (e) { return info.dataTxt || ''; }
    var wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
    return DS[wd] + ', ' + (+p.day) + ' de ' + MS[+p.month - 1] + ', ' + (+p.hour) + 'h' + p.minute;
  }
  function audioQuadro(info) {
    var M = 'ManropeV, Manrope, system-ui, sans-serif', S9 = '"Plex Serif Texto", "Plex Serif", Georgia, serif', W2 = 1080, H2 = 1920;
    var fontes = document.fonts && document.fonts.load ? Promise.all(['400 66px ' + S9, '500 25px ' + M, '600 33px ' + M, '700 31px ' + M].map(function (f) { return document.fonts.load(f).catch(function () {}); })) : Promise.resolve();
    var tinge = function (im) { // no quadro claro, a parte branca da marca vira tinta marinho; as setas azuis ficam
      if (!im) return null; try { var k = document.createElement('canvas'); k.width = im.naturalWidth; k.height = im.naturalHeight; var x = k.getContext('2d'); x.drawImage(im, 0, 0); var d = x.getImageData(0, 0, k.width, k.height), a = d.data;
        for (var i = 0; i < a.length; i += 4) if (a[i] > 150 && a[i + 1] > 150 && a[i + 2] > 150 && Math.abs(a[i] - a[i + 2]) < 40) { a[i] = 11; a[i + 1] = 31; a[i + 2] = 59; } x.putImageData(d, 0, 0); return k; } catch (e) { return im; } };
    // a voz: o robô mede no FFmpeg e manda pronta; no celular o próprio app lê o arquivo. Sem ela, a linha fica quieta
    return Promise.all([fontes].concat([AQV.FUNDO, 'imagens/agora/diego.jpg', 'imagens/nota-100-grande.jpg', 'imagens/atalho-nota.jpg', 'imagens/marca-mesa.png', 'imagens/audio/icone.png', 'imagens/entrada/spot-parado.webp'].map(imagem), seloLoja())).then(function (r) {
      var fundo = r[1], foto = r[2], nota = r[3], olho = r[4], mc = tinge(r[5]), ic = r[6], sp = r[7], SL = r[8], VZ = info.voz || [];
      var CX0 = AQV.CX, CY = AQV.CY, CW0 = AQV.CW, CH = AQV.CH, dur = info.durSeg || 0, titulo = String(info.titulo || '').replace(/ · (.)/, function (_, l) { return ', ' + l.toLowerCase(); });
      var FS = 290, XF = (W2 - FS) / 2, YF = CY + 166, X0 = CX0 + 64, WW = CW0 - 128, Y0 = CY + 722, WH = 130, N = 520, PX = W2 / 2, PY = CY + 1062, PR = 86;
      var base = document.createElement('canvas'); base.width = W2; base.height = H2; var g = base.getContext('2d'), q;
      g.fillStyle = '#0B1F3B'; g.fillRect(0, 0, W2, H2);
      if (fundo) { var fw = fundo.naturalWidth * 1.45, fh = fundo.naturalHeight * 1.45, pe = Math.min(fh - 470, 1500); g.drawImage(fundo, (W2 - fw) / 2 - 60, -470, fw, fh);
        q = g.createLinearGradient(0, pe - 700, 0, pe); q.addColorStop(0, 'rgba(11,31,59,0)'); q.addColorStop(1, '#0B1F3B'); g.fillStyle = q; g.fillRect(0, pe - 700, W2, 701); g.fillStyle = '#0B1F3B'; g.fillRect(0, pe, W2, H2); }
      q = g.createLinearGradient(0, 0, 0, H2); q.addColorStop(0, 'rgba(11,31,59,.12)'); q.addColorStop(.6, 'rgba(11,31,59,.55)'); q.addColorStop(1, 'rgba(11,31,59,.7)'); g.fillStyle = q; g.fillRect(0, 0, W2, H2);
      g.save(); g.shadowColor = 'rgba(4,12,26,.45)'; g.shadowBlur = 60; g.shadowOffsetY = 18; g.fillStyle = '#FFFDF8'; redondo(g, CX0, CY, CW0, CH, 64); g.fill(); g.restore();
      if (mc) g.drawImage(mc, CX0 + 56, CY + 52, 58 * mc.width / mc.height, 58); g.font = '550 24px ' + M; g.fillStyle = '#5A5F69'; g.textAlign = 'right'; g.fillText(ARROBA, CX0 + CW0 - 56, CY + 92);
      if (foto) { g.save(); redondo(g, XF, YF, FS, FS, 60); g.clip(); var es = FS / Math.min(foto.naturalWidth, foto.naturalHeight); g.drawImage(foto, XF + FS / 2 - foto.naturalWidth * es / 2, YF + FS / 2 - foto.naturalHeight * es / 2, foto.naturalWidth * es, foto.naturalHeight * es); g.restore(); }
      var cabe = function (tx, peso, tam, min, fam, y) { do g.font = peso + ' ' + tam + 'px ' + fam; while (g.measureText(tx).width > CW0 - 112 && (tam -= 2) >= min); g.fillText(tx, W2 / 2, y); };
      g.textAlign = 'center'; g.fillStyle = '#0B1F3B'; cabe(titulo, 400, 66, 40, S9, CY + 566); g.fillStyle = '#5A5F69'; cabe(dataDoAudio(info), 600, 33, 24, M, CY + 626);
      // o botão com o olho do Franklin
      g.save(); g.shadowColor = 'rgba(4,12,26,.3)'; g.shadowBlur = 24; g.beginPath(); g.arc(PX, PY, PR, 0, 7); g.fillStyle = '#123A63'; g.fill(); g.restore();
      if (olho) { g.save(); g.beginPath(); g.arc(PX, PY, PR, 0, 7); g.clip(); var oe = PR * 2 * 2.4 / olho.naturalWidth; g.drawImage(olho, PX - olho.naturalWidth * oe * .42, PY - olho.naturalHeight * oe * .5, olho.naturalWidth * oe, olho.naturalHeight * oe); g.fillStyle = 'rgba(11,31,59,.25)'; g.fillRect(PX - PR, PY - PR, PR * 2, PR * 2); g.restore(); }
      g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(PX, PY, PR - 2.5, 0, 7); g.stroke();
      // o convite pequeno da loja, fora do quadro
      var cy = CY + CH + 60; g.textAlign = 'left'; if (ic) { g.save(); redondo(g, CX0, cy, 76, 76, 19); g.clip(); g.drawImage(ic, CX0, cy, 76, 76); g.restore(); }
      g.font = '700 31px ' + M; g.fillStyle = '#F6ECD9'; g.fillText('Spot · Expectativa do dólar', 178, cy + 33); g.font = '500 25px ' + M; g.fillStyle = '#D5CEC0'; g.fillText('Acompanhe o dólar com o $pot', 178, cy + 68);
      if (SL) { var bw = 62 * SL.naturalWidth / SL.naturalHeight; g.drawImage(SL, W2 - 80 - bw, cy + 7, bw, 62); }
      var c = document.createElement('canvas'); c.width = W2; c.height = H2; g = c.getContext('2d');
      var ON = ((info.onda || '').match(/[ML]\s*[\d.]+\s+[\d.]+/g) || []).map(function (t) { return (+t.slice(1).trim().split(/\s+/)[1] - 6) / 32; }), n1 = ON.length - 1;
      var voz = function (s) { var i = s * 30, a = Math.floor(i), u = i - a; return (VZ[a] || 0) * (1 - u) + (VZ[a + 1] || 0) * u; };
      var onda = function (f) { var x = f * n1, k = Math.min(n1 - 1, Math.floor(x)); return ON[k] + (ON[k + 1] - ON[k]) * (x - k); };
      var mm = function (s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
      return { canvas: c, desenhar: function (fr, parado) { // parado: a imagem solta, com o triângulo de tocar
        fr = Math.max(0, Math.min(1, fr)); var t = fr * dur, v = voz(t); g.drawImage(base, 0, 0);
        if (n1 > 0) {
          var y = function (f) { var d = (f - fr) / (f < fr ? .28 : .2), e = voz(Math.max(0, t - Math.abs(f - fr) * 1.1)); return Y0 + WH * (onda(f) + .85 * (.3 + .7 * Math.exp(-d * d * 1.4)) * Math.pow(e, .8) * Math.sin(f * 380 - t * 17) * (.6 + .4 * Math.sin(f * 97 + t * 9)) * Math.min(1, f * 30, (1 - f) * 30)); };
          var risca = function (a, b) { g.beginPath(); var n = Math.max(1, Math.round((b - a) * N)); for (var i = 0; i <= n; i++) { var f = a + (b - a) * i / n; if (i) g.lineTo(X0 + f * WW, y(f)); else g.moveTo(X0 + f * WW, y(f)); } };
          g.lineJoin = g.lineCap = 'round'; g.strokeStyle = 'rgba(11,31,59,.2)'; g.lineWidth = 5; risca(fr, 1); g.stroke();
          q = g.createLinearGradient(0, Y0 - 60, 0, Y0 + WH + 70); q.addColorStop(0, 'rgba(47,93,140,.24)'); q.addColorStop(1, 'rgba(47,93,140,0)'); risca(0, fr); g.lineTo(X0 + fr * WW, Y0 + WH + 70); g.lineTo(X0, Y0 + WH + 70); g.fillStyle = q; g.fill();
          g.strokeStyle = '#0B1F3B'; g.lineWidth = 6.5; risca(0, fr); g.stroke();
          if (nota) { var nw = 88, nh = nw * nota.naturalHeight / nota.naturalWidth, by = onda(fr) * WH + Y0 - v * 10; g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 14; g.drawImage(nota, X0 + fr * WW - nw / 2, by - nh / 2, nw, nh); g.restore(); }
        }
        g.font = '600 30px ' + M; g.fillStyle = '#0B1F3B'; g.textAlign = 'left'; g.fillText(mm(t), X0, CY + 968); if (dur) { g.textAlign = 'right'; g.fillStyle = '#5A5F69'; g.fillText(mm(dur), X0 + WW, CY + 968); g.textAlign = 'left'; }
        g.fillStyle = '#fff'; if (parado) { g.beginPath(); g.moveTo(PX - 20, PY - 32); g.lineTo(PX + 34, PY); g.lineTo(PX - 20, PY + 32); g.closePath(); g.fill(); } else { redondo(g, PX - 24, PY - 30, 16, 60, 5); g.fill(); redondo(g, PX + 8, PY - 30, 16, 60, 5); g.fill(); }
        // aos 20 s o $pot entra no botão (áudio curtinho: ele fica até o fim)
        var u = dur >= AQ.ENTRA + 5 ? Math.min(1, Math.max(0, (t - AQ.ENTRA) / .9)) : 0, u3 = u * u * u, al = 1 - u3 * u; if (!sp || al <= 0) return;
        var sw = 128, sh = sw * sp.naturalHeight / sp.naturalWidth, xa = XF + FS - 14, ya = YF + FS - sh + 10, z = sw / 692;
        g.save(); g.globalAlpha = al; g.translate(xa + (PX - sw / 2 - xa) * u3 + sw / 2, ya + (PY - sh / 2 - ya) * u3 + Math.sin(t * 2.1) * 3.5 - v * 3 + sh / 2); g.rotate(Math.sin(t * 1.3) * .025); g.scale(1 - .8 * u3, 1 - .8 * u3);
        g.shadowColor = 'rgba(4,14,30,.25)'; g.shadowBlur = 12; g.shadowOffsetY = 6; g.drawImage(sp, -sw / 2, -sh / 2, sw, sh); g.shadowColor = 'transparent';
        if (!parado && t % 3.7 < .16) [264, 398].forEach(function (ex) { g.fillStyle = '#1A1D1C'; g.fillRect(-sw / 2 + (ex - 14) * z, -sh / 2 + 314 * z, 28 * z, 66 * z); g.fillStyle = '#D8FFF0'; g.fillRect(-sw / 2 + (ex - 12) * z, -sh / 2 + 344 * z, 24 * z, 6 * z); });
        g.restore();
      } };
    });
  }
  // 14/12 (Diego escolheu o estilo B): o vídeo que ele posta no app vira vídeo para compartilhar, em tela cheia (1080 x 1920).
  // Esta é a camada transparente que vai por cima do vídeo (o robô ferramentas/video_compartilhar.js junta no FFmpeg):
  // marca e @ no alto; título e data só nos primeiros 5 segundos (Diego: "para não encobrir alguma informação");
  // no pé, a linha do tempo com a nota de US$ 100 andando, o tempo e o dólar da hora embaixo; o $pot de marca d'água.
  // O convite do app (ícone + selo da App Store, no alto à direita) é uma camada à parte (videoConvite): ele escolhe na hora de enviar.
  // As faixas de 250 px de cima e de baixo ficam livres (Stories). info: { titulo, dataTxt, durSeg, dolar: { valor, pct, sentido, rot } }
  var VQ = { W: 1080, H: 1920, X: 64, BARRA: 1582, TITULO_SEG: 5, SUMIR_SEG: 0.6 };
  function videoQuadro(info) {
    var I = '"Plex Sans", SpotInter, system-ui, sans-serif', W2 = VQ.W, H2 = VQ.H, X = VQ.X, IW = W2 - X * 2;
    var fontes = document.fonts && document.fonts.load ? Promise.all(['300 66px ' + F.serif, '400 26px ' + I, '500 28px ' + I, '600 26px ' + I].map(function (f) { return document.fonts.load(f).catch(function () {}); })) : Promise.resolve();
    return Promise.all([fontes, marcaMesa(false), mascoteMarca(), imagem('imagens/nota-100-grande.jpg')]).then(function (r) {
      var mc = r[1], mk = r[2], nota = r[3], dur = Math.max(0, +info.durSeg || 0), d = info.dolar || null;
      var c = document.createElement('canvas'); c.width = W2; c.height = H2; var g = c.getContext('2d');
      function mmss(t) { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }
      function seta(x, y, s, sobe) { g.beginPath(); if (sobe) { g.moveTo(x, y + s * .8); g.lineTo(x + s, y + s * .8); g.lineTo(x + s / 2, y); } else { g.moveTo(x, y); g.lineTo(x + s, y); g.lineTo(x + s / 2, y + s * .8); } g.closePath(); g.fill(); }
      // quanto do título aparece no instante t (1 nos primeiros 5 s, some em 0,6 s)
      function vis(t) { return t <= VQ.TITULO_SEG ? 1 : Math.max(0, 1 - (t - VQ.TITULO_SEG) / VQ.SUMIR_SEG); }
      return {
        canvas: c, tituloAte: VQ.TITULO_SEG + VQ.SUMIR_SEG,
        desenhar: function (t) {
          t = Math.max(0, Math.min(dur || t, t)); var a = vis(t), fr = dur ? t / dur : 0, by = VQ.BARRA, xf = X + IW * fr;
          g.clearRect(0, 0, W2, H2);
          // sombra no alto: forte enquanto o título está na tela, depois só o bastante para a marca
          var gr = g.createLinearGradient(0, 0, 0, 680); gr.addColorStop(0, 'rgba(0,0,0,' + (.5 + .2 * a) + ')'); gr.addColorStop(.6, 'rgba(0,0,0,' + (.35 * a) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gr; g.fillRect(0, 0, W2, 680);
          gr = g.createLinearGradient(0, 1500, 0, H2); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.4, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,.85)'); g.fillStyle = gr; g.fillRect(0, 1500, W2, H2 - 1500);
          assinaturaMesa(g, mc, X, 276, 56, 'rgba(247,247,245,.8)', '500 21px ' + I);
          if (a > 0) {
            g.save(); g.globalAlpha = a; g.textAlign = 'left';
            if (info.dataTxt) { g.fillStyle = '#d9dbde'; g.font = '600 26px ' + I; g.fillText(info.dataTxt, X, 430); }
            var tf = 66; g.font = '300 ' + tf + 'px ' + F.serif; while (g.measureText(info.titulo || '').width > IW && tf > 44) { tf -= 2; g.font = '300 ' + tf + 'px ' + F.serif; }
            var linhas = quebrar(g, info.titulo || '', IW).slice(0, 2); g.fillStyle = '#FFFFFF';
            linhas.forEach(function (l, i) { g.fillText(l, X, 508 + i * Math.round(tf * 1.15)); });
            g.restore();
          }
          marcaDagua(g, mk, W2 - 56, by - 62, 96, .55);
          // linha do tempo, com a nota de US$ 100 andando (como no vídeo do áudio)
          g.fillStyle = 'rgba(255,255,255,.28)'; redondo(g, X, by, IW, 6, 3); g.fill(); g.fillStyle = '#fff'; redondo(g, X, by, Math.max(6, IW * fr), 6, 3); g.fill();
          if (nota) { var nw = 104, nh = nw * nota.naturalHeight / nota.naturalWidth, nx = Math.min(X + IW - nw / 2, Math.max(X + nw / 2, xf)); g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 14; g.shadowOffsetY = 4; g.drawImage(nota, nx - nw / 2, by + 3 - nh / 2, nw, nh); g.restore(); }
          else { g.beginPath(); g.arc(xf, by + 3, 11, 0, 7); g.fill(); }
          var ty = by + 54;
          g.fillStyle = 'rgba(247,247,245,.7)'; g.font = '400 26px ' + I; g.textAlign = 'left'; g.fillText(mmss(t), X, ty);
          if (dur) { g.textAlign = 'right'; g.fillText(mmss(dur), X + IW, ty); }
          // o dólar da hora do vídeo, no meio, embaixo da linha (Diego: "igual no A"); subindo vermelho, caindo verde
          if (d && d.valor) {
            g.font = '500 28px ' + I; var txt = (d.rot || 'Dólar') + ' ' + d.valor + (d.pct ? '  ' : ''), w1 = g.measureText(txt).width, w2 = d.pct ? g.measureText(d.pct).width + (d.sentido === 'up' || d.sentido === 'dn' ? 30 : 0) : 0, x0 = X + IW / 2 - (w1 + w2) / 2;
            g.textAlign = 'left'; g.fillStyle = '#F7F7F5'; g.fillText(txt, x0, ty);
            if (d.pct) { var cor = d.sentido === 'up' ? '#FF7A7A' : d.sentido === 'dn' ? '#5EE0A0' : '#d9dbde'; g.fillStyle = cor; var px = x0 + w1;
              if (d.sentido === 'up' || d.sentido === 'dn') { seta(px, ty - 19, 22, d.sentido === 'up'); px += 30; } g.fillText(d.pct, px, ty); }
          }
        }
      };
    });
  }
  // convite pequeno do app no alto à direita (ícone + selo oficial), para a versão "com o convite"
  function videoConvite() {
    return Promise.all([imagem('icone-512.png'), seloLoja()]).then(function (r) {
      var ic = r[0], selo = r[1], c = document.createElement('canvas'); c.width = VQ.W; c.height = VQ.H; var g = c.getContext('2d');
      var bh = 58, S = 58, y = 282, bw = selo ? bh * selo.naturalWidth / selo.naturalHeight : 0, xs = VQ.W - VQ.X - bw;
      if (selo) g.drawImage(selo, xs, y, bw, bh);
      if (ic) { g.save(); redondo(g, xs - 16 - S, y, S, S, 14); g.clip(); g.drawImage(ic, xs - 16 - S, y, S, S); g.restore(); }
      return c;
    });
  }
  // 09/12 (Diego): o trecho do gráfico vira imagem para postar, com a foto do Instagram, uma frase e o link do app.
  // Dia: fundo branco, com o áudio pendurado na linha e o $pot no rodapé (opcional). Semana: fundo escuro, no estilo da tela da Semana.
  function svgParaImagem(svg) {
    return new Promise(function (ok) {
      if (!svg) return ok(null);
      try {
        var cl = svg.cloneNode(true); cl.removeAttribute('style'); cl.style.animation = 'none';
        var xml = new XMLSerializer().serializeToString(cl);
        if (!/xmlns=/.test(xml)) xml = xml.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
        var u = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' })), im = new Image();
        im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = u;
      } catch (e) { ok(null); }
    });
  }
  // 26/12 (Diego: os três pontinhos do gráfico, com Compartilhar): a imagem repete o gráfico que está na tela, nas cores do
  // app. Mesmos números, mesmo período. O alerta e o valor da pessoa nunca entram: são dela.
  function graficoDaTela(info, formato) {
    var FEED = formato === 'feed', H = FEED ? 1350 : 1920, M = 'Manrope, system-ui, sans-serif', X0 = 80, IW = W - 160, TOPO = FEED ? 72 : TOPO_LIVRE, PE = (FEED ? 1350 - 72 : PE_LIVRE) - 104;
    var TX = '#F3F6FB', TX2 = '#A3AFC0', TX3 = '#8E9BB0', COR = { up: '#EE7C7C', dn: '#79D9A0', ld: TX2 }, linha = COR[info.sobe ? 'up' : 'dn'];
    var fontes = document.fonts && document.fonts.load ? Promise.all(['400', '500', '600'].map(function (p) { return document.fonts.load(p + ' 40px ' + M).catch(function () {}); })) : Promise.resolve();
    return Promise.all([fontes, marcaMesa(false), imagem('icone-512.png'), seloLoja()]).then(function (r) {
      var c = document.createElement('canvas'), g; c.width = W; c.height = H; g = c.getContext('2d');
      var fu = g.createLinearGradient(0, 0, 0, H); fu.addColorStop(0, '#0B1322'); fu.addColorStop(1, '#060A13'); g.fillStyle = fu; g.fillRect(0, 0, W, H);
      var esc = function (t, x, y, cor, fonte, lado) { g.fillStyle = cor; g.font = fonte + 'px ' + M; g.textAlign = lado || 'left'; g.fillText(t, x, y); var w = g.measureText(t).width; g.textAlign = 'left'; return w; };
      var marca = function (x, y, s) { // triângulo desenhado: letra de seta muda de cara em cada aparelho
        g.fillStyle = COR[s]; g.beginPath();
        if (s === 'ld') { g.moveTo(x + 13, y - 24); g.lineTo(x + 13, y); g.lineTo(x, y - 12); g.closePath(); g.moveTo(x + 19, y - 24); g.lineTo(x + 19, y); g.lineTo(x + 32, y - 12); }
        else if (s === 'up') { g.moveTo(x + 14, y - 24); g.lineTo(x + 28, y); g.lineTo(x, y); } else { g.moveTo(x, y - 24); g.lineTo(x + 28, y - 24); g.lineTo(x + 14, y); }
        g.closePath(); g.fill();
      };
      assinaturaMesa(g, r[1], X0, TOPO, 60, TX3, '500 23px ' + M);
      var y = TOPO + (FEED ? 172 : 206), w = esc(info.manchete, X0, y, TX, '500 50');
      if (info.estado) { marca(X0 + w + 28, y - 4, info.s); esc(info.estado, X0 + w + 74, y, COR[info.s], '500 38'); }
      y += FEED ? 112 : 136; esc('R$ ' + info.valorTxt, X0 - 4, y, TX, '600 ' + (FEED ? 104 : 124));
      y += 66; w = esc(info.pctTxt, X0, y, COR[info.s], '600 34'); esc(info.sobre, X0 + w + 12, y, TX2, '400 34');
      y += 46; esc(info.quando, X0, y, TX3, '400 28');
      // o motivo do dia fica embaixo do gráfico, em até 5 linhas
      g.font = '400 36px ' + M; var ls = info.motivo ? quebrar(g, info.motivo, IW) : []; if (ls.length > 5) ls = [];
      var altM = ls.length ? 74 + ls.length * 50 : 0, G0 = y + (FEED ? 44 : 64), G1 = PE - (FEED ? 56 : 76) - (altM ? altM + (FEED ? 34 : 50) : 0);
      var P = info.pontos, v = P.map(function (p) { return p.v; }), mi = Math.min.apply(null, v), ma = Math.max.apply(null, v), lo = info.base ? Math.min(mi, info.base) : mi, hi = info.base ? Math.max(ma, info.base) : ma, d = Math.max(hi - lo, .002);
      var y0 = G0 + 52, y1 = G1 - 104, X = function (f) { return X0 + f * IW; }, Y = function (q) { return y0 + (hi - q) / d * (y1 - y0); };
      var cam = function () { g.beginPath(); P.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](X(p.f), Y(p.v)); }); }, u = P[P.length - 1];
      var ar = g.createLinearGradient(0, y0, 0, G1 - 48); ar.addColorStop(0, linha + '40'); ar.addColorStop(1, linha + '00');
      cam(); g.lineTo(X(u.f), G1 - 48); g.lineTo(X(P[0].f), G1 - 48); g.closePath(); g.fillStyle = ar; g.fill();
      var iM = v.indexOf(ma), im = v.indexOf(mi), rot = [];
      [[iM, 'máx ', -22], [im, 'mín ', 46]].forEach(function (m) { g.font = '500 28px ' + M; var t = m[1] + (v[m[0]] + 1e-7).toFixed(3).replace('.', ','), tw = g.measureText(t).width, x = Math.max(X0, Math.min(X0 + IW - tw, X(P[m[0]].f) - tw / 2)); rot.push({ t: t, x: x, y: Y(v[m[0]]) + m[2], w: tw }); });
      if (info.base) {
        var yb = Y(info.base); g.save(); g.strokeStyle = TX3; g.globalAlpha = .7; g.lineWidth = 2; g.setLineDash([4, 10]); g.beginPath(); g.moveTo(X0, yb); g.lineTo(X0 + IW, yb); g.stroke(); g.restore();
        // o nome da linha vai para o canto onde não encosta no gráfico nem no máx/mín
        var tb = info.baseRot + ' ' + (info.base + 1e-7).toFixed(3).replace('.', ','); g.font = '400 27px ' + M; var wb = g.measureText(tb).width, livre = [[X0 + IW - wb, yb - 14], [X0 + IW - wb, yb + 34], [X0, yb - 14], [X0, yb + 34]].filter(function (q) {
          return !P.some(function (p) { var px = X(p.f), py = Y(p.v); return px > q[0] - 12 && px < q[0] + wb + 12 && py > q[1] - 34 && py < q[1] + 14; }) && !rot.some(function (z) { return z.x < q[0] + wb + 12 && z.x + z.w > q[0] - 12 && Math.abs(z.y - q[1]) < 36; });
        })[0]; if (livre) esc(tb, livre[0], livre[1], TX3, '400 27');
      }
      cam(); g.strokeStyle = linha; g.lineWidth = 5; g.lineJoin = g.lineCap = 'round'; g.stroke();
      rot.forEach(function (z) { esc(z.t, z.x, z.y, TX, '500 28'); });
      g.fillStyle = '#fff'; g.beginPath(); g.arc(X(u.f), Y(u.v), 11, 0, 7); g.fill();
      var fim = -99; info.eixo.forEach(function (e, i, l) { g.font = '400 27px ' + M; var tw = g.measureText(e.rot).width, x = Math.max(X0, Math.min(X0 + IW - tw, X(e.f) - (i ? tw / 2 : 0))); if (x < fim + 18) return; esc(e.rot, x, G1 - 4, TX3, '400 27'); fim = x + tw; });
      if (altM) { var ym = G1 + (FEED ? 34 : 50) + 34; esc('Por que mexeu?', X0, ym, TX, '500 38'); ls.forEach(function (l, i) { esc(l, X0, ym + 62 + i * 50, TX2, '400 36'); }); }
      linhaDoApp(g, r[2], r[3], X0, PE, IW, false);
      return new Promise(function (ok) { c.toBlob(ok, 'image/png'); });
    });
  }
  function grafico(info, formato) {
    if (info.daTela) return graficoDaTela(info, formato);
    var FEED = formato === 'feed', PE_G = FEED ? 1350 - 6 : 1670, M = 'Manrope, system-ui, sans-serif', H = FEED ? 1350 : 1920, sem = info.periodo === 'semana' || info.periodo === 'mes' || info.periodo === 'ano'; // Mês e Ano (17/12) seguem o desenho escuro da Semana
    var C = sem ? { fundo: '#121416', tx: '#F2F3F5', suave: '#C9CCD0', cinza: '#8E9297', fio: '#3A3F45', linha: '#6FA3E8', area: '111,163,232', up: '#FF7A7A', dn: '#5EE0A0', ponto: '#121416' }
      : { fundo: '#FFFFFF', tx: '#141414', suave: '#3A3833', cinza: '#77736B', fio: '#E4E1DA', linha: '#2F6FBF', area: '47,111,191', up: '#D9363E', dn: '#1E9E55', ponto: '#FFFFFF' };
    var fontes = document.fonts && document.fonts.load ? Promise.all(['400 30px ' + M, '500 44px ' + M, '600 30px ' + M, '700 64px ' + M].map(function (f) { return document.fonts.load(f).catch(function () {}); })) : Promise.resolve();
    return Promise.all([fontes, marcaMesa(!sem), info.midias && info.midias.length ? imagem('imagens/atalho-microfone.jpg') : null, null, imagem('icone-512.png'), seloLoja()]).then(function (r) { var SL = r[r.length - 1];
      var mc = r[1], mic = r[2], sp = r[3], c = document.createElement('canvas'); c.width = W; c.height = H; var ctx = c.getContext('2d');
      ctx.fillStyle = C.fundo; ctx.fillRect(0, 0, W, H);
      var X0 = 80, IW = W - 160, ay = FEED ? 112 : 290, ic = r[4];
      // foto, Instagram com selo e a data
      assinaturaMesa(ctx, mc, X0, ay - 40, 56, C.cinza, '500 21px ' + M);
      // frase
      var y = ay + 112; ctx.fillStyle = C.tx; ctx.font = '500 46px ' + M;
      var fl = quebrar(ctx, info.frase || '', IW); if (fl.length > 4) { ctx.font = '500 40px ' + M; fl = quebrar(ctx, info.frase || '', IW).slice(0, 5); }
      var lh = fl.length > 4 ? 52 : 60; fl.forEach(function (l, k) { if (k) y += lh; ctx.fillText(l, X0, y); });
      // valor
      y += 92; ctx.fillStyle = C.cinza; ctx.font = '400 28px ' + M; ctx.fillText(info.rotulo || 'Dólar à vista', X0, y);
      y += 74; ctx.fillStyle = C.tx; ctx.font = '700 66px ' + M; var vt = 'R$ ' + info.valorTxt; ctx.fillText(vt, X0, y);
      if (info.pctTxt) { var vx = X0 + ctx.measureText(vt).width + 26; ctx.fillStyle = info.sentido === 'up' ? C.up : info.sentido === 'dn' ? C.dn : C.cinza; ctx.font = '600 34px ' + M; ctx.fillText((info.sentido === 'up' ? '▲ ' : info.sentido === 'dn' ? '▼ ' : '') + info.pctTxt + (info.sobre ? ' ' + info.sobre : ''), vx, y); }
      // gráfico
      var GX = X0, GW = IW, GY = y + 46, GB = PE_G - 170 - 40 - (info.lei ? 150 : 30), pts = info.pontos || [];
      // 09/12 (Diego): a capa do áudio cobria o "máx"; a linha começa abaixo da capa, então rótulo e capa nunca se cruzam
      // Semana com áudio: capas menores numa faixa logo abaixo dos dias, e a linha começa abaixo delas
      var temMd = info.midias && info.midias.length, mdY = sem ? GY + 102 : GY + 4, mdW = sem ? 62 : 84, mdH = sem ? 82 : 112;
      var topoLinha = sem ? (temMd ? mdY + mdH + 50 : GY + 150) : (temMd ? 172 + GY : GY + 40), baseLinha = GB - (sem ? 48 : 70);
      if (pts.length > 1) {
        var vs = pts.map(function (q) { return q.v; }); (info.avisos || []).forEach(function (a) { vs.push(a); });
        var lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs), rg = Math.max(hi - lo, 0.01); lo -= rg * .06; hi += rg * .06;
        var Xf = function (f) { return GX + f * GW; }, Yv = function (v) { return topoLinha + (hi - v) / (hi - lo) * (baseLinha - topoLinha); };
        var vl = pts.map(function (q) { return q.v; });
        // Semana: colunas com o dia, o fechamento e a variação (como na tela)
        (info.seps || []).forEach(function (sp2, k) {
          var sx = Xf(sp2.f), cw = GW / info.seps.length;
          if (k) { ctx.save(); ctx.strokeStyle = C.fio; ctx.lineWidth = 2; ctx.setLineDash([7, 9]); ctx.beginPath(); ctx.moveTo(sx, sp2.direita ? GY + 108 : GY); ctx.lineTo(sx, GB - 30); ctx.stroke(); ctx.restore(); }
          var lx = sx + (k ? 14 : 0), dir = !!sp2.direita; if (dir) { lx = GX + GW; ctx.textAlign = 'right'; }
          ctx.fillStyle = C.cinza; ctx.font = '500 25px ' + M; ctx.fillText(sp2.rot, lx, GY + 26);
          if (sp2.valor) { ctx.fillStyle = C.tx; ctx.font = '600 30px ' + M; ctx.fillText(sp2.valor, lx, GY + 66); var w1 = ctx.measureText(sp2.valor).width;
            if (sp2.pct) { ctx.fillStyle = sp2.s === 'up' ? C.up : sp2.s === 'dn' ? C.dn : C.cinza; ctx.font = '600 22px ' + M; var pt2 = (sp2.s === 'up' ? '▲' : sp2.s === 'dn' ? '▼' : '') + sp2.pct; if (!dir && w1 + 10 + ctx.measureText(pt2).width < cw - 20) ctx.fillText(pt2, lx + w1 + 8, GY + 66); else ctx.fillText(pt2, lx, GY + 94); } }
          ctx.textAlign = 'left';
        });
        (info.eixo || []).forEach(function (ex) { ctx.fillStyle = C.cinza; ctx.font = '500 24px ' + M; ctx.textAlign = 'center'; ctx.fillText(ex.rot, Xf(ex.f), GB - 4); ctx.textAlign = 'left'; });
        // linha do aviso
        (info.avisos || []).forEach(function (a) { var ya = Yv(a); ctx.save(); ctx.strokeStyle = '#E0B23A'; ctx.globalAlpha = .8; ctx.lineWidth = 2.5; ctx.setLineDash([3, 9]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(GX, ya); ctx.lineTo(GX + GW, ya); ctx.stroke(); ctx.restore(); });
        var caminho = function () { ctx.beginPath(); pts.forEach(function (q, k) { var px = Xf(q.f), py = Yv(q.v); if (!k) ctx.moveTo(px, py); else ctx.lineTo(px, py); }); };
        var ga = ctx.createLinearGradient(0, topoLinha, 0, baseLinha + 30); ga.addColorStop(0, 'rgba(' + C.area + ',' + (sem ? .26 : .16) + ')'); ga.addColorStop(1, 'rgba(' + C.area + ',0)');
        caminho(); ctx.lineTo(Xf(pts[pts.length - 1].f), baseLinha + 30); ctx.lineTo(Xf(pts[0].f), baseLinha + 30); ctx.closePath(); ctx.fillStyle = ga; ctx.fill();
        caminho(); ctx.strokeStyle = C.linha; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
        // máxima e mínima
        var iMx = vl.indexOf(Math.max.apply(null, vl)), iMn = vl.indexOf(Math.min.apply(null, vl));
        [[iMx, 'máx ', -24], [iMn, 'mín ', 46]].forEach(function (m) {
          var q = pts[m[0]], px = Xf(q.f), py = Yv(q.v); ctx.fillStyle = C.ponto; ctx.strokeStyle = C.linha; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = C.suave; ctx.font = '600 26px ' + M; var t = m[1] + q.v.toFixed(3).replace('.', ','), tw = ctx.measureText(t).width;
          ctx.fillText(t, Math.max(GX, Math.min(GX + GW - tw, px - tw / 2)), py + m[2]);
        });
        var u = pts[pts.length - 1]; ctx.fillStyle = C.linha; ctx.beginPath(); ctx.arc(Xf(u.f), Yv(u.v), 10, 0, Math.PI * 2); ctx.fill();
        // Dia: o áudio pendurado na hora em que foi gravado (gera curiosidade)
        (info.midias || []).forEach(function (md) {
          var tw2 = mdW, th = mdH, px = Math.max(GX + tw2 / 2 + 4, Math.min(GX + GW - tw2 / 2 - 4, Xf(md.f))), py = Yv(md.v), tx = px - tw2 / 2, ty = mdY, kk = tw2 / 84;
          ctx.save(); ctx.strokeStyle = sem ? '#C9CCD0' : '#141414'; ctx.globalAlpha = .55; ctx.lineWidth = 2; if (sem) ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(Xf(md.f), ty + th); ctx.lineTo(Xf(md.f), py); ctx.stroke(); ctx.restore();
          ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6; ctx.fillStyle = '#1c2024'; redondo(ctx, tx, ty, tw2, th, 14); ctx.fill(); ctx.restore();
          ctx.save(); redondo(ctx, tx, ty, tw2, th, 14); ctx.clip(); if (mic) { var e3 = Math.max(tw2 / mic.naturalWidth, th / mic.naturalHeight); ctx.drawImage(mic, tx + tw2 / 2 - mic.naturalWidth * e3 / 2, ty + th / 2 - mic.naturalHeight * e3 / 2, mic.naturalWidth * e3, mic.naturalHeight * e3); }
          ctx.fillStyle = '#4F86C6'; ctx.fillRect(tx, ty, tw2, 28 * kk); ctx.restore();
          ctx.fillStyle = '#fff'; ctx.font = '700 ' + Math.round(17 * kk) + 'px ' + M; ctx.textAlign = 'center'; ctx.fillText('Áudio', px, ty + 20 * kk); ctx.textAlign = 'left';
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(px - 12 * kk, ty + 52 * kk); ctx.lineTo(px + 18 * kk, ty + 70 * kk); ctx.lineTo(px - 12 * kk, ty + 88 * kk); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = sem ? '#3A3F45' : '#141414'; ctx.lineWidth = 2.5; redondo(ctx, tx, ty, tw2, th, 14); ctx.stroke();
        });
      }
      if (info.lei) { ctx.fillStyle = C.fio; ctx.fillRect(X0, GB + 34, IW, 2); ctx.fillStyle = C.cinza; ctx.font = '500 29px ' + M; quebrar(ctx, info.lei, IW).slice(0, 2).forEach(function (l, k) { ctx.fillText(l, X0, GB + 84 + k * 38); }); }
      // rodapé: o app na loja, pequeno (12/12, Diego)
      linhaDoApp(ctx, ic, SL, X0, PE_G - 170, IW, !sem);
      return new Promise(function (ok) { c.toBlob(function (b) { ok(b); }, 'image/png'); });
    });
  }

  // ---------- 12/12 (Diego): imagens em pé (1080 x 1920) para Story do Instagram e Status do WhatsApp ----------
  // Sem nada repetido: nada de "Mesa de Câmbio" e data no topo, nem rodapé com o site. A marca da Mesa com o @ fica
  // dentro da foto, no alto à esquerda, e o $pot de marca d'água no pé da foto. Texto longo vira 2 ou 3 imagens
  // (uma por bloco), com letra grande; as faixas de cima e de baixo ficam livres (o Instagram cobre ali).
  var SH = 1920, TOPO_LIVRE = 250, PE_LIVRE = 1920 - 250, SX = 72, SW = 1080 - 144;
  function quebrarPartes(ctx, partes, largura, fonte) {
    var pal = [], lin = [[]], lw = 0;
    (partes || []).forEach(function (pt) { String(pt.t).replace(/([▲▼])(?=\S)/g, '$1 ').split(/\s+/).filter(Boolean).forEach(function (w) { pal.push({ w: w, b: !!pt.b }); }); });
    pal.forEach(function (p) {
      ctx.font = fonte(p.b); var ww = ctx.measureText(p.w + ' ').width, cola = /^[:,.;!?]/.test(p.w) && lin[lin.length - 1].length;
      if (cola) lw -= ctx.measureText(' ').width; else if (lw + ww > largura && lin[lin.length - 1].length) { lin.push([]); lw = 0; }
      lin[lin.length - 1].push({ w: p.w, b: p.b, x: lw }); lw += ww;
    });
    return lin.filter(function (l) { return l.length; });
  }
  function kickerDe(info) {
    var p = String(info.rotulo || '').split('·').map(function (x) { return x.trim(); }).filter(Boolean);
    var dia = p[0] ? normal(p[0]).replace(/^(\w)/, function (m) { return m.toUpperCase(); }) : '', hora = p[1] ? p[1].toLowerCase() : '', quem = p[2] ? p.slice(2).map(normal).join(' · ') : (info.sub || ''); if (/diego/i.test(quem)) quem = ''; // 12/12 (Diego): o nome dele não vai nas imagens
    dia = dia.replace(/\b(Jan|Fev|Mar|Abr|Mai|Jun|Jul|Ago|Set|Out|Nov|Dez)\b/, function (m) { return m.toLowerCase(); });
    return { forte: [dia, hora].filter(Boolean).join(' · '), resto: quem };
  }
  // cada peça sabe medir a própria altura e se desenhar; as peças se distribuem pelas telas
  function pecasDoCartao(ctx0, info) {
    var Z = { c: ctx0 }, P = [];
    P.Z = Z; var T = function (f, c) { Z.c.font = f; Z.c.fillStyle = c; };
    var txt = function (fonte, cor, texto, lh, antes) {
      return { h: function () { Z.c.font = fonte; return antes + quebrar(Z.c, texto, SW).length * lh; }, d: function (y) { T(fonte, cor); y += antes; quebrar(Z.c, texto, SW).forEach(function (l, k) { Z.c.fillText(l, SX, y + (k + 1) * lh - lh * .24); }); } };
    };
    // 12/12 (Diego): fonte e referência são pequenas e nunca viram tela própria (ver a distribuição em stories)
    var fonteP = function (texto) {
      var ft = String(texto).replace(/^\s*(fonte|refer[êe]ncias?)\s*:\s*/i, function (m, a) { return a.charAt(0).toUpperCase() + a.slice(1).toLowerCase() + ': '; });
      return { pe: true, ft: ft.replace(/^(Fonte|Refer[êe]ncias?):\s*/i, ''), h: function () { Z.c.font = '400 26px ' + F.sans; return 26 + quebrar(Z.c, ft, SW).length * 36; }, d: function (y) { T('400 26px ' + F.sans, '#7d8288'); quebrar(Z.c, ft, SW).forEach(function (l, k) { Z.c.fillText(l, SX, y + 26 + (k + 1) * 36 - 9); }); } };
    };
    var REF = /^\s*(fonte|refer[êe]ncias?)\s*:?\s*$/i, REFX = /^\s*(fonte|refer[êe]ncias?)\s*:/i;
    var par = function (lista, antes) { // colunas lado a lado: [rótulo, valor]
      return { h: function () { return antes + 120; }, d: function (y) { var col = SW / Math.max(2, lista.length); lista.forEach(function (it, i) { T('400 32px ' + F.sans, COR.cinza); Z.c.fillText(it[0], SX + i * col, y + antes + 34); T('600 54px ' + F.sans, COR.texto); Z.c.fillText(it[1], SX + i * col, y + antes + 100); }); } };
    };
    // 13/12 (Diego): "Copom mantém a Selic em" e "Decisão do Fed" em letra maior e branca (grande)
    var numero = function (rot, num, cor, selo, grande) {
      var RH = grande && rot ? 84 : rot ? 60 : 20;
      return { h: function () { return RH + 230 + (selo ? 60 : 0); }, d: function (y) {
        if (rot) { if (grande) { var tr = 50; T('500 ' + tr + 'px ' + F.sans, COR.texto); while (Z.c.measureText(rot).width > SW && tr > 34) { tr -= 2; Z.c.font = '500 ' + tr + 'px ' + F.sans; } Z.c.fillText(rot, SX, y + 58); } else { T('400 34px ' + F.sans, COR.cinza); Z.c.fillText(rot, SX, y + 44); } }
        var tn = 230; T('300 ' + tn + 'px ' + F.serif, cor); while (Z.c.measureText(num).width > SW && tn > 100) { tn -= 6; Z.c.font = '300 ' + tn + 'px ' + F.serif; }
        Z.c.fillText(num, SX - 6, y + RH + 200);
        if (selo) { T('500 40px ' + F.sans, cor); Z.c.fillText(normal(selo), SX, y + RH + 230 + 40); }
      } };
    };
    // 12/12 (Diego): dado técnico termina numa tela própria "Por que é importante saber?" (o que é e por que mexe com o dólar)
    var saber = function (sb) {
      var q1 = sb.q || ('O que é o ' + sb.k + '?');
      return { nova: true, bloco: true, h: function () { Z.c.font = '300 76px ' + F.serif; var a = quebrar(Z.c, q1, SW).length; Z.c.font = '400 44px ' + F.sans; return 20 + a * 86 + 20 + quebrar(Z.c, sb.o, SW).length * 62 + 70 + 2 + 40 + 60 + 20 + quebrar(Z.c, sb.p, SW).length * 62; }, d: function (y) {
        var yy = y + 20; T('300 76px ' + F.serif, COR.texto); quebrar(Z.c, q1, SW).forEach(function (l) { yy += 86; Z.c.fillText(l, SX, yy - 18); });
        yy += 20; T('400 44px ' + F.sans, COR.suave); quebrar(Z.c, sb.o, SW).forEach(function (l) { yy += 62; Z.c.fillText(l, SX, yy - 16); });
        yy += 70; Z.c.fillStyle = COR.azul; Z.c.fillRect(SX, yy, 64, 4); yy += 2 + 40;
        T('600 46px ' + F.sans, COR.texto); Z.c.fillText('Por que é importante saber?', SX, yy + 44); yy += 60 + 20;
        T('400 44px ' + F.sans, COR.texto); quebrar(Z.c, sb.p, SW).forEach(function (l) { yy += 62; Z.c.fillText(l, SX, yy - 16); });
      } };
    };
    var P0 = P; P = { push: function (x) { P0.push(x); } };
    // 13/12 (Diego): última tela do post da Agenda, para se organizar (dado forte e feriados), sem previsão e sem produto
    // 13/12 (Diego: "o texto para se organizar ficou muito grande"): uma tela por assunto (dado forte numa, feriados em outra)
    var orientar = function (o) {
      var med = function () { var h = 20; Z.c.font = '300 76px ' + F.serif; h += quebrar(Z.c, o.titulo, SW).length * 86 + 10; Z.c.font = '400 44px ' + F.sans; o.pars.forEach(function (x) { h += 40 + quebrar(Z.c, x, SW).length * 62; }); if (o.fecho) { Z.c.font = '600 44px ' + F.sans; h += 60 + quebrar(Z.c, o.fecho, SW).length * 62; } if (o.pe) { Z.c.font = '400 26px ' + F.sans; h += 40 + quebrar(Z.c, o.pe, SW).length * 36; } return h; };
      return { nova: true, bloco: true, h: med, d: function (y) {
        var yy = y + 20; T('300 76px ' + F.serif, COR.texto); quebrar(Z.c, o.titulo, SW).forEach(function (l) { yy += 86; Z.c.fillText(l, SX, yy - 18); }); yy += 10;
        o.pars.forEach(function (x) { yy += 40; T('400 44px ' + F.sans, COR.suave); quebrar(Z.c, x, SW).forEach(function (l) { yy += 62; Z.c.fillText(l, SX, yy - 16); }); });
        if (o.fecho) { yy += 60; T('600 44px ' + F.sans, COR.texto); quebrar(Z.c, o.fecho, SW).forEach(function (l) { yy += 62; Z.c.fillText(l, SX, yy - 16); }); }
        if (o.pe) { yy += 40; T('400 26px ' + F.sans, COR.cinza); quebrar(Z.c, o.pe, SW).forEach(function (l) { yy += 36; Z.c.fillText(l, SX, yy - 10); }); }
      } };
    };
    var juntar = function (i0, nome) { var g = P0.slice(i0); g.forEach(function (q) { q.grp = nome + i0; }); if (g.length > 1) g[0].gh = function () { var t = 0; g.forEach(function (q) { t += q.h(); }); return t; }; };
    // 15/12 (Diego): "Conteúdo informativo. Não constitui recomendação de investimento." pequeno no pé (Viés e expectativa)
    var avisoP = function (texto) { return { pe: true, aviso: true, ft: texto, h: function () { Z.c.font = '400 26px ' + F.sans; return 40 + quebrar(Z.c, texto, SW).length * 36; }, d: function (y) { T('400 26px ' + F.sans, '#7d8288'); quebrar(Z.c, texto, SW).forEach(function (l, k) { Z.c.fillText(l, SX, y + 40 + (k + 1) * 36 - 9); }); } }; };
    var fim = function () { if (info.aviso) P0.push(avisoP(info.aviso)); if (info.saber) P0.push(saber(info.saber)); if (info.orientacao) [].concat(info.orientacao).forEach(function (o) { P0.push(orientar(o)); }); return P0; };
    if (info.tipo === 'dado') {
      var n0 = P0.length; P.push(numero(info.rotAtual || 'Atual', info.atual, COR[info.cor] || COR.texto, info.selo));
      var pp = info.projecao ? [['Esperado', info.projecao]] : []; if (info.anterior) pp.push(['Antes', info.anterior]); if (pp.length) P.push(par(pp, 40)); juntar(n0, 'nu');
      if (info.texto) P.push(txt('400 40px ' + F.sans, COR.suave, info.texto, 56, 40));
      // 21/12: o dado com o texto do Diego junto (tabela, leitura) segue com os blocos e termina na fonte
      if (!(info.blocos && info.blocos.length)) { if (info.fonte) P.push(fonteP('Fonte: ' + info.fonte)); return fim(); }
    }
    if (info.tipo === 'motivo') {
      var m0 = P0.length; P.push(numero(info.rotNum || 'Dólar agora', info.num, COR[info.cor] || COR.texto, info.selo));
      var pm = []; if (info.cotacao) pm.push([info.rotCot || 'Cotação', info.cotacao]); if (info.ontem) pm.push([info.rotOntem || 'Fechamento de ontem', info.ontem]); if (pm.length) P.push(par(pm, 40)); juntar(m0, 'mo');
    }
    var ASSIN = /^\s*(mesa de c[âa]mbio|informa[çc][ãa]o para decis[õo]es financeiras)\.?\s*$/i;
    if (info.tipo === 'texto' || info.tipo === 'motivo' || info.tipo === 'dado') {
      (info.blocos || []).filter(function (b) { var t = b.x || (b.partes || []).map(function (q) { return q.t; }).join(''); return !(t && ASSIN.test(t)); }).forEach(function (b) {
        // 12/12 (Diego: "falta hierarquia"): expectativa ("No mês: esperado +0,35%") vira números grandes lado a lado
        var ESP = /^esperad[oa]:?\s+/i;
        if (b.t === 'linhas' && b.itens.length <= 3 && b.itens.every(function (it) { return ESP.test(it.v); })) {
          var temAnt = b.itens.some(function (it) { return it.ant; }), col = SW / Math.max(2, b.itens.length);
          P.push({ h: function () { return 50 + 44 + 150 + (temAnt ? 60 : 20); }, d: function (y) {
            var yy = y + 50; T('400 34px ' + F.sans, '#9AA0A6'); Z.c.fillText('Esperado', SX, yy + 10); yy += 44;
            b.itens.forEach(function (it, i) {
              var x = SX + i * col, n = it.v.replace(ESP, ''); T('600 34px ' + F.sans, COR.texto); Z.c.fillText(it.k, x, yy + 20);
              var tn = 140; T('300 ' + tn + 'px ' + F.serif, COR.texto); while (Z.c.measureText(n).width > col - 24 && tn > 80) { tn -= 6; Z.c.font = '300 ' + tn + 'px ' + F.serif; }
              Z.c.fillText(n, x - 4, yy + 20 + 130);
              if (it.ant) { T('400 30px ' + F.sans, '#7d8288'); Z.c.fillText('anterior ' + it.ant, x, yy + 20 + 130 + 54); }
            });
          } });
        }
        else if (b.t === 'linhas') { var l0 = P0.length;
          // 22/12: nome e valor compridos quebram em linhas (antes um caía em cima do outro, ou o valor saía cortado)
          var medeL = function (it) {
            var pw = 0; if (it.pct) { Z.c.font = '500 36px ' + F.sans; pw = Z.c.measureText('▲ ' + it.pct).width + 28; }
            Z.c.font = '400 36px ' + F.sans; var kw = Z.c.measureText(it.k).width; Z.c.font = '600 38px ' + F.sans; var vw = Z.c.measureText(it.v).width, livre = SW - pw - 30;
            if (it.so || kw + vw <= livre) return { k: [it.k], v: [it.v] };
            var maxV = Math.max(livre * .5, Math.min(vw, livre - kw)), v = quebrar(Z.c, it.v, maxV), lv = v.reduce(function (n, l) { return Math.max(n, Z.c.measureText(l).width); }, 0);
            Z.c.font = '400 36px ' + F.sans; return { k: quebrar(Z.c, it.k, livre - lv), v: v };
          }, altL = function (it) { var q = medeL(it); return 92 + (Math.max(q.k.length, q.v.length) - 1) * 48; };
          b.itens.forEach(function (it, ii) {
          // 12/12: a tabela não se parte entre telas (o primeiro item mede a tabela inteira)
          P.push({ gh: ii === 0 && b.itens.length <= 8 ? function () { return b.itens.reduce(function (n, q) { return n + altL(q); }, 0); } : null, h: function () { return altL(it); }, d: function (y) {
            var ql = medeL(it);
            Z.c.fillStyle = COR.fio; Z.c.fillRect(SX, y + 6, SW, 2);
            T('400 36px ' + F.sans, COR.suave); ql.k.forEach(function (l, i) { Z.c.fillText(l, SX, y + 66 + i * 48); });
            Z.c.textAlign = 'right'; var xr = SX + SW;
            if (it.pct) { T('500 36px ' + F.sans, COR[it.sg] || COR.eq); var tp = (it.sg === 'up' ? '▲ ' : it.sg === 'dn' ? '▼ ' : '') + it.pct; Z.c.fillText(tp, xr, y + 66); xr -= Z.c.measureText(tp).width + 28; }
            if (it.so) { T('500 36px ' + F.sans, COR[it.sg] || COR.texto); Z.c.fillText((it.sg === 'up' ? '▲ ' : it.sg === 'dn' ? '▼ ' : '') + it.v, xr, y + 66); Z.c.textAlign = 'left'; return; }
            T('600 38px ' + F.sans, COR.texto); ql.v.forEach(function (l, i) { Z.c.fillText(l, xr, y + 66 + i * 48); }); Z.c.textAlign = 'left';
          } });
        }); P0.slice(l0).forEach(function (q) { q.grp = 'ln' + l0; }); }
        else if (b.t === 'destaque') {
          var d0 = P0.length;
          P.push(numero(b.rot, b.num, COR.texto, null, b.grande));
          if (b.apoio) P.push(txt('600 42px ' + F.sans, COR.azul, b.apoio, 58, 24));
          if (b.resto) P.push(txt('400 40px ' + F.sans, COR.suave, b.resto, 56, 30));
          // 13/12 (Diego): número, "Subiu/Caiu" e a frase ficam juntos (antes o número ia na capa e o "Subiu" sozinho na tela 2)
          var dq = P0.slice(d0); dq.forEach(function (q) { q.grp = 'dq' + d0; }); if (dq.length > 1) dq[0].gh = function () { var t = 0; dq.forEach(function (q) { t += q.h(); }); return t; };
          if (b.fonte) P.push(fonteP('Fonte: ' + b.fonte));
        } else if (b.t === 'vies') {
          // 15/12 (Diego: "falta hierarquia" no Viés): o sentido da abertura é o dado forte, grande, com a cor e a seta
          var corV = b.sg === 'up' ? SUAVE.up : b.sg === 'dn' ? SUAVE.dn : COR.texto, setaV = b.sg === 'up' ? ' ▲' : b.sg === 'dn' ? ' ▼' : '';
          var tamV = function () { var t = 120; Z.c.font = '300 ' + t + 'px ' + F.serif; while (Z.c.measureText(b.x + setaV).width > SW && t > 70) { t -= 4; Z.c.font = '300 ' + t + 'px ' + F.serif; } return t; };
          P.push({ vies: true, h: function () { var t = tamV(), ls = quebrar(Z.c, b.x + setaV, SW).length; return 30 + 44 + ls * t * 1.05 + 10; }, d: function (y) {
            var yy = y + 30; T('400 34px ' + F.sans, '#9AA0A6'); Z.c.fillText(b.rot || 'Na abertura', SX, yy + 30); yy += 44;
            var t = tamV(); Z.c.font = '300 ' + t + 'px ' + F.serif; Z.c.fillStyle = corV; quebrar(Z.c, b.x + setaV, SW).forEach(function (l) { yy += t * 1.05; Z.c.fillText(l, SX - 4, yy - t * .2); });
          } });
        } else if (b.t === 'titulo') { var tx0 = /[a-zà-ú]/.test(b.x) ? b.x : normal(b.x); tx0 = tx0.charAt(0).toUpperCase() + tx0.slice(1); P.push(Object.assign(txt('600 40px ' + F.sans, COR.texto, tx0, 54, 56), { junto: true, titulo: true, tx: tx0 })); }
        // 13/12 (Diego): agenda (itens com horário) em linhas compactas, horário à esquerda e o evento ao lado, para caber numa tela
        else if (b.t === 'lista' && (b.itens.length > 1 || b.agenda) && b.itens.every(function (it) { return it.k && /^(\d{1,2}[:h]\d{2}|\d{1,2}h|sem hora|hoje)$/i.test(it.k.trim()); })) {
          var j0 = P0.length, CL = 0; Z.c.font = '300 46px ' + F.serif; b.itens.forEach(function (it) { CL = Math.max(CL, Z.c.measureText(it.k.trim()).width + 40); }); CL = Math.max(170, Math.ceil(CL));
          b.itens.forEach(function (it, ii) {
            var corpo = String(it.x || '').replace(/^\s*[-–•]\s*/, ''); corpo = corpo.charAt(0).toUpperCase() + corpo.slice(1);
            P.push({ h: function () { Z.c.font = '400 42px ' + F.sans; return 34 + quebrar(Z.c, corpo, SW - CL).length * 58 + 14; }, d: function (y) {
              if (ii) { Z.c.fillStyle = COR.fio; Z.c.fillRect(SX, y + 6, SW, 2); }
              T('300 46px ' + F.serif, COR.texto); Z.c.fillText(it.k.trim().replace(/^sem hora$/i, 'Sem hora').replace(/^hoje$/i, 'Hoje'), SX, y + 34 + 44);
              T('400 42px ' + F.sans, COR.suave); quebrar(Z.c, corpo, SW - CL).forEach(function (l, k) { Z.c.fillText(l, SX + CL, y + 34 + (k + 1) * 58 - 14); });
            } });
          });
          var ag = P0.slice(j0); ag.forEach(function (q) { q.grp = 'ag' + j0; }); ag[0].gh = function () { var t = 0; ag.forEach(function (q) { t += q.h(); }); return t > 1100 ? ag[0].h() + ag[1].h() : t; };
        }
        else if (b.t === 'lista') { var i0 = P0.length; b.itens.forEach(function (it) {
          // um item por bloco: o nome (banco, país...) em destaque e o texto embaixo
          // 12/12 (Diego aprovou esta hierarquia): relatório com projeções vira fonte · data, título curto, números grandes lado a lado e o texto curto
          var rel = it.k ? relatorio(it) : null;
          if (rel) P.push({ bloco: true, h: function () { Z.c.font = '300 70px ' + F.serif; var nt = quebrar(Z.c, rel.titulo, SW).length; Z.c.font = '400 44px ' + F.sans; return 40 + 40 + 24 + nt * 78 + 60 + 40 + 150 + (rel.temAntes ? 56 : 10) + (rel.resto ? 40 + quebrar(Z.c, rel.resto, SW).length * 62 : 0); }, d: function (y) {
            var yy = y + 40; T('600 34px ' + F.sans, COR.texto); Z.c.fillText(it.k, SX, yy + 30); var kw = Z.c.measureText(it.k).width;
            if (rel.sub) { T('400 34px ' + F.sans, '#9AA0A6'); Z.c.fillText(' · ' + rel.sub, SX + kw, yy + 30); }
            yy += 40 + 24; T('300 70px ' + F.serif, COR.texto); quebrar(Z.c, rel.titulo, SW).forEach(function (l) { yy += 78; Z.c.fillText(l, SX, yy - 16); });
            yy += 60; var col = Math.min(SW / rel.nums.length, 420);
            rel.nums.forEach(function (n, i) {
              var x = SX + i * col; T('400 32px ' + F.sans, '#9AA0A6'); Z.c.fillText('Fim de ' + n.ano, x, yy + 10);
              T('300 150px ' + F.serif, COR.texto); Z.c.fillText(n.v, x - 4, yy + 40 + 128);
              if (n.antes) { T('400 30px ' + F.sans, '#7d8288'); Z.c.fillText('antes R$ ' + n.antes, x, yy + 40 + 150 + 44); }
            });
            yy += 40 + 150 + (rel.temAntes ? 56 : 10);
            if (rel.resto) { yy += 40; T('400 44px ' + F.sans, COR.suave); quebrar(Z.c, rel.resto, SW).forEach(function (l) { yy += 62; Z.c.fillText(l, SX, yy - 16); }); }
          } });
          else if (it.k) { var mq = /^\s*\(([^)]{3,60})\)\s*:?\s*/.exec(it.x || ''), sub = mq ? mq[1] : '', corpo = (mq ? it.x.slice(mq[0].length) : it.x).replace(/^\s*[-–•]\s*/, ''); corpo = corpo.charAt(0).toUpperCase() + corpo.slice(1); var longo = corpo.length > 140, tk = longo ? 76 : 56, ant = longo ? 40 : 44;
            var nomeL = function () { Z.c.font = '300 ' + tk + 'px ' + F.serif; return quebrar(Z.c, it.k, SW); }; // nome comprido quebra (saía cortado na borda)
            P.push(Object.assign({ h: function () { var xk = (nomeL().length - 1) * tk * 1.12; Z.c.font = '400 46px ' + F.sans; return xk + ant + tk + 6 + (sub ? 50 : 0) + 20 + quebrar(Z.c, corpo, SW).length * 64; }, d: function (y) {
              T('300 ' + tk + 'px ' + F.serif, COR.texto); var nl = nomeL(); T('300 ' + tk + 'px ' + F.serif, COR.texto); nl.forEach(function (l, i) { Z.c.fillText(l, SX, y + ant + tk * .84 + i * tk * 1.12); }); var yy = y + ant + tk + 6 + (nl.length - 1) * tk * 1.12;
              if (sub) { T('400 34px ' + F.sans, COR.cinza); Z.c.fillText(sub.charAt(0).toUpperCase() + sub.slice(1), SX, yy + 30); yy += 50; }
              yy += 20; T('400 46px ' + F.sans, COR.suave); quebrar(Z.c, corpo, SW).forEach(function (l, k) { Z.c.fillText(l, SX, yy + (k + 1) * 64 - 16); });
            } }, {})); } // 13/12: item longo não força tela própria; a lista inteira anda junta (ver grp)
          else P.push({ h: function () { Z.c.font = '400 40px ' + F.sans; return 30 + quebrar(Z.c, it.x, SW - 40).length * 56; }, d: function (y) {
            T('400 40px ' + F.sans, COR.suave); var ls = quebrar(Z.c, it.x, SW - 40); ls.forEach(function (l, k) { Z.c.fillText(l, SX + 40, y + 30 + (k + 1) * 56 - 14); });
            Z.c.fillStyle = COR.texto; Z.c.beginPath(); Z.c.arc(SX + 9, y + 30 + 30, 7, 0, Math.PI * 2); Z.c.fill();
          } });
        });
          // 13/12 (Diego): a lista (agenda, bancos, tópicos) não se parte entre telas. Se cabe numa tela, vai inteira;
          // se não cabe, começa numa tela nova com pelo menos dois itens juntos.
          var grp = P0.slice(i0); grp.forEach(function (q) { q.grp = 'li' + i0; }); if (grp.length > 1 && !grp.some(function (q) { return q.bloco; })) grp[0].gh = function () {
            var t = 0; grp.forEach(function (q) { t += q.h(); }); return t > 1100 ? grp[0].h() + grp[1].h() : t; };
        }
        else if (b.t === 'frase') P.push({ tx: b.x, h: function () { Z.c.font = '300 50px ' + F.serif; return 60 + quebrar(Z.c, b.x, SW - 40).length * 64; }, d: function (y) {
          T('300 50px ' + F.serif, COR.texto); var ls = quebrar(Z.c, b.x, SW - 40); ls.forEach(function (l, k) { Z.c.fillText(l, SX + 40, y + 60 + (k + 1) * 64 - 16); });
          Z.c.fillStyle = COR.azul; Z.c.fillRect(SX, y + 60 + 6, 6, ls.length * 64);
        } });
        else if (b.partes && b.partes.length && !/^\s*(?:→|->)?\s*leitura geral\s*:/i.test(b.partes.map(function (q) { return q.t; }).join(''))) {
          var fP = function (bb) { return (bb ? '600 ' : '400 ') + '44px ' + F.sans; };
          P.push({ h: function () { return 40 + quebrarPartes(Z.c, b.partes, SW, fP).length * 60; }, d: function (y) {
            quebrarPartes(Z.c, b.partes, SW, fP).forEach(function (l, i) { l.forEach(function (p) { Z.c.font = fP(p.b); Z.c.fillStyle = /^▲/.test(p.w) ? COR.up : /^▼/.test(p.w) ? COR.dn : p.b ? COR.texto : COR.suave; Z.c.fillText(p.w, SX + p.x, y + 40 + (i + 1) * 60 - 16); }); });
          } });
        } else if ((b.k && REF.test(b.k) && (b.x || '').length < 200) || (!b.k && REFX.test(b.x || (b.partes || []).map(function (q) { return q.t; }).join('')) && (b.x || (b.partes || []).map(function (q) { return q.t; }).join('')).length < 200)) {
          P.push(fonteP(b.k ? b.k.replace(/:?\s*$/, ': ') + (b.x || '') : (b.x || (b.partes || []).map(function (q) { return q.t; }).join(''))));
        } else {
          if (b.k) P.push(txt('400 32px ' + F.sans, COR.cinza, normal(b.k), 44, 44));
          var bx = b.x || (b.partes || []).map(function (q) { return q.t; }).join(''), lg = /^\s*(?:→|->)?\s*leitura geral\s*:\s*/i.exec(bx);
          if (lg) { var tl = bx.slice(lg[0].length); tl = tl.charAt(0).toUpperCase() + tl.slice(1);
            P.push({ h: function () { Z.c.font = '400 46px ' + F.sans; return 70 + 50 + quebrar(Z.c, tl, SW).length * 64; }, d: function (y) {
              Z.c.fillStyle = '#2c3035'; Z.c.fillRect(SX, y + 30, SW, 2); T('400 32px ' + F.sans, '#9AA0A6'); Z.c.fillText('Leitura geral', SX, y + 70 + 30);
              T('400 46px ' + F.sans, COR.texto); quebrar(Z.c, tl, SW).forEach(function (l, k) { Z.c.fillText(l, SX, y + 70 + 50 + (k + 1) * 64 - 16); });
            } }); }
          else if (b.x) P.push(txt('400 44px ' + F.sans, COR.suave, b.x, 62, b.k ? 6 : 40));
        }
      });
      if (info.tipo === 'dado' && info.fonte) P.push(fonteP('Fonte: ' + info.fonte));
      return fim();
    }
    var k0 = P0.length;
    (info.itens || []).forEach(function (it) {
      P.push({ h: function () { Z.c.font = '400 40px ' + F.sans; return 34 + quebrar(Z.c, it.texto, SW - 150).length * 54; }, d: function (y) {
        T('500 32px ' + F.sans, it.dest ? COR.azul : COR.cinza); Z.c.fillText(it.hora, SX, y + 34 + 40);
        T((it.dest ? '600' : '400') + ' 40px ' + F.sans, it.dest ? COR.texto : COR.suave); quebrar(Z.c, it.texto, SW - 150).forEach(function (l, k) { Z.c.fillText(l, SX + 150, y + 34 + (k + 1) * 54 - 14); });
      } });
    });
    // 13/12 (Diego: "falta hierarquia"): o dólar do dia é o número principal do card: grande, com a seta e a cor do sentido,
    // e fica inteiro numa tela (antes era uma linha pequena e solta, sem cor)
    if (info.peRot && info.peValor) P.push({ h: function () { return 60 + 44 + 130 + 20; }, d: function (y) {
      var yy = y + 60; Z.c.fillStyle = COR.fio; Z.c.fillRect(SX, y + 20, SW, 2);
      T('400 34px ' + F.sans, '#9AA0A6'); Z.c.fillText(normal(info.peRot), SX, yy + 24); yy += 44;
      T('300 120px ' + F.serif, COR.texto); Z.c.fillText(info.peValor, SX - 4, yy + 110); var vw = Z.c.measureText(info.peValor).width;
      if (info.pePct) { var cp = COR[info.peSg] || COR.eq, seta = info.peSg === 'up' ? '▲ ' : info.peSg === 'dn' ? '▼ ' : ''; T('500 56px ' + F.sans, cp); Z.c.fillText(seta + info.pePct, SX + vw + 34, yy + 104); }
    } });
    // a lista de horários e o dólar do dia ficam juntos numa tela (se cabem); a capa não leva só um pedaço deles
    var gi = P0.slice(k0); gi.forEach(function (q) { q.grp = 'it' + k0; }); if (gi.length > 1) gi[0].gh = function () { var t = 0; gi.forEach(function (q) { t += q.h(); }); return t > 1100 ? gi[0].h() + gi[1].h() : t; };
    return fim();
  }

  // "(relatório de 10/12): reduziu a projeção do dólar para R$ 5,75 no fim de 2026 (antes R$ 6,00) e R$ 5,60 no fim de 2027 (antes R$ 5,75), após..."
  function relatorio(it) {
    var x = String(it.x || ''), mq = /^\s*\(([^)]{3,60})\)\s*:?\s*/.exec(x), sub = mq ? mq[1] : ''; if (mq) x = x.slice(mq[0].length);
    var rx = /R\$\s*(\d+,\d{2,4})\s+(?:no|ao|para o)\s+fim\s+de\s+(\d{4})(?:\s*\(antes\s+R\$\s*(\d+,\d{2,4})\))?/gi, m, nums = [], ult = 0, pri = -1;
    while ((m = rx.exec(x))) { nums.push({ v: m[1], ano: m[2], antes: m[3] || '' }); if (pri < 0) pri = m.index; ult = m.index + m[0].length; }
    if (!nums.length || nums.length > 3) return null;
    var tit = x.slice(0, pri).replace(/\s+(?:para|em|a)\s*$/i, '').replace(/[,:;\s]+$/, '').trim();
    if (!tit || tit.length > 70) return null;
    var resto = x.slice(ult).replace(/^[\s,;.]+/, '').replace(/^(e|,)\s+/i, '').trim();
    var sg = /^segundo\s+(?:o|a|os|as)?\s*([^.,;]{2,40})[.,;]\s*/i.exec(resto); if (sg) { resto = resto.slice(sg[0].length); sub = (sub ? sub + ' · ' : '') + 'via ' + sg[1].trim(); }
    var up = function (t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; };
    return { sub: sub ? up(sub) : '', titulo: up(tit), nums: nums, temAntes: nums.some(function (n) { return n.antes; }), resto: up(resto) };
  }
  function pecasCtx(p, c) { p.Z.c = c; }
  // 12/12 (Diego, referência): seta longa, fina e aberta, sem texto e sem contador, no pé à direita
  function continua(ctx, xd, y) {
    ctx.save(); ctx.strokeStyle = 'rgba(244,244,242,.8)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var L = 170, P = 26, ay = y - 12; ctx.beginPath(); ctx.moveTo(xd - L, ay); ctx.lineTo(xd, ay); ctx.moveTo(xd - P, ay - P); ctx.lineTo(xd, ay); ctx.lineTo(xd - P, ay + P); ctx.stroke();
    ctx.restore();
  }
  // 12/12 (Diego): formato 'feed' = 1080x1350 (4:5, carrossel do feed); sem faixas livres, só a margem
  function stories(info, formato) {
    return Promise.all([carregarFontes(), imagem(info.foto && info.foto.url), marcaMesa(false), mascoteMarca()]).then(function (r) {
      var FEED = formato === 'feed', SH = FEED ? 1350 : 1920, TOPO_LIVRE = FEED ? 72 : 250, PE_LIVRE = FEED ? 1350 - 72 : 1920 - 250;
      var foto = r[1], mc = r[2], mk = r[3], telas = [];
      var nova = function () { var c = document.createElement('canvas'); c.width = W; c.height = SH; var x = c.getContext('2d'); x.fillStyle = '#111315'; x.fillRect(0, 0, W, SH); return { c: c, ctx: x }; };
      var meio = nova(), ctx = meio.ctx, pecas = pecasDoCartao(ctx, info);
      // capa: foto no alto com a marca e o $pot dentro dela; embaixo o dia, o título e o que couber
      var t = nova(), cx = t.ctx, FH = foto ? (FEED ? 700 : 1120) : 0, k = kickerDe(info); var KIK = k;
      // 17/12 (Diego): com a faixa do Franklin, ela fica inteira logo abaixo da marca e o título vem logo depois dela
      var FX = eFaixa(foto), FXY = TOPO_LIVRE + (FEED ? 96 : 110), FXH = FX ? Math.round(W * foto.naturalHeight / foto.naturalWidth) : 0;
      if (FX) FH = FXY + FXH + 70;
      cx.font = '300 92px ' + F.serif; var tit = quebrar(cx, info.manchete || '', SW), tam = 92;
      while (tit.length > 3 && tam > 66) { tam -= 6; cx.font = '300 ' + tam + 'px ' + F.serif; tit = quebrar(cx, info.manchete || '', SW); }
      var altTit = 60 + tit.length * tam * 1.08;
      var assinar = function (x2) { x2.save(); x2.globalAlpha = .92; assinaturaMesa(x2, mc, SX, TOPO_LIVRE, 74, 'rgba(244,244,242,.78)', '500 27px ' + F.sans); x2.restore(); };
      var y = foto ? FH - 60 : (FEED ? 260 : 420);
      // 13/12 (Diego): post da Agenda: a capa leva o destaque do dia e os feriados; a lista começa na tela 2.
      // O título sobe um pouco para dar lugar a eles.
      var CD = info.capaDestaque || [], soCapa = !!info.agenda || CD.length > 0;
      // 13/12 (Diego: "o texto abaixo do IPCA ficou muito pequeno e colado"): letra maior, respiro, resultado em número grande
      var medeCD = function () { var h = 0; CD.forEach(function (it, i) { h += (i ? 64 : 40) + 44 + 62; if (it.num) h += 150; if (it.sub) { cx.font = '500 38px ' + F.sans; h += 10 + quebrar(cx, it.sub, SW).length * 50; } if (it.x) { cx.font = '400 38px ' + F.sans; h += 10 + quebrar(cx, it.x, SW).length * 50; } }); return h; };
      if (soCapa) { var hCD = medeCD(); y = foto ? Math.min(FH - 170, PE_LIVRE - 40 - altTit - hCD) : Math.min(FEED ? 260 : 420, PE_LIVRE - 40 - altTit - hCD); }
      function pintarCD(y0) {
        var yy = y0; CD.forEach(function (it, i) {
          if (i) { yy += 30; cx.fillStyle = '#2c3035'; cx.fillRect(SX, yy, SW, 2); yy += 34; } else yy += 40;
          cx.font = '500 32px ' + F.sans; cx.fillStyle = '#9AA0A6'; cx.fillText(it.rot, SX, yy + 32); yy += 44;
          cx.font = '600 50px ' + F.sans; cx.fillStyle = COR.texto; cx.fillText(it.t, SX, yy + 50); yy += 62;
          if (it.num) { cx.font = '300 140px ' + F.serif; cx.fillStyle = COR.texto; cx.fillText(it.num, SX - 4, yy + 128); yy += 150; }
          if (it.sub) { yy += 10; cx.font = '500 38px ' + F.sans; cx.fillStyle = COR.azul; quebrar(cx, it.sub, SW).forEach(function (l) { yy += 50; cx.fillText(l, SX, yy - 12); }); }
          if (it.x) { yy += 10; cx.font = '400 38px ' + F.sans; cx.fillStyle = COR.suave; quebrar(cx, it.x, SW).forEach(function (l) { yy += 50; cx.fillText(l, SX, yy - 12); }); }
        });
      }
      function pintarCapa() {
      if (FX) { pintarFaixa(cx, foto, W, FXY); marcaDagua(cx, mk, W - 64, TOPO_LIVRE + 40, FEED ? 110 : 120, .5); }
      else if (foto) {
        var pb = fotoPB(foto, W, FH); if (pb) cx.drawImage(pb, 0, 0);
        var g = cx.createLinearGradient(0, FH - 460, 0, FH); g.addColorStop(0, 'rgba(17,19,21,0)'); g.addColorStop(1, '#111315'); cx.fillStyle = g; cx.fillRect(0, FH - 460, W, 460);
        if (info.foto.credito) { cx.font = '400 22px ' + F.sans; cx.fillStyle = 'rgba(244,244,242,.62)'; cx.textAlign = 'right'; cx.fillText(info.foto.credito, W - SX, TOPO_LIVRE + 30); cx.textAlign = 'left'; }
        marcaDagua(cx, mk, W - 64, soCapa ? Math.min(FH - 160, yTit - 40) : FH - 160, 150, .5);
      }
      assinar(cx);
      cx.font = '600 32px ' + F.sans; cx.fillStyle = COR.texto; cx.fillText(k.forte, SX, yTit + 32); var kw = cx.measureText(k.forte).width;
      if (k.resto) { cx.font = '500 32px ' + F.sans; cx.fillStyle = '#9AA0A6'; cx.fillText((k.forte ? ' · ' : '') + k.resto, SX + kw, yTit + 32); }
      cx.font = '300 ' + tam + 'px ' + F.serif; cx.fillStyle = COR.texto; tit.forEach(function (l, i) { cx.fillText(l, SX, yTit + 60 + (i + 1) * tam * 1.08 - tam * .2); });
      if (CD.length) pintarCD(yTit + altTit + 10);
      }
      // 15/12 (Diego: "Ata do Copom" ficou sozinho numa tela inteira; o post cabia em menos telas). Regra permanente da
      // distribuição (docs/QUALIDADE.md, "Distribuição das telas"): (1) o que repete a capa sai; (2) título anda sempre com o
      // que vem depois, e grupo (lista, tabela, número + frase) anda inteiro; (3) cada tela é preenchida antes de abrir outra;
      // (4) nenhuma tela fica só com título ou com uma frase solta: a última tela pega o último bloco da anterior se precisar.
      var palavras = function (t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9%,]+/g, ' ').trim().split(' ').filter(function (w) { return w.length > 1; }); };
      var capaP = palavras(info.manchete);
      var repete = function (q) { if (!q.tx || /^\s*hoje\s*:?\s*$/i.test(q.tx)) return false; /* "Hoje" abre a lista com as horas do dia: não é repetição da capa */ var w = palavras(q.tx); if (!w.length || !capaP.length) return false; var dentro = w.every(function (x) { return capaP.indexOf(x) >= 0; }); return q.titulo ? dentro : dentro && w.length >= capaP.length - 1; };
      var Z0 = pecas.Z; pecas = pecas.filter(function (q) { return !repete(q); }); pecas.Z = Z0;
      // unidades: pedaços que nunca se separam
      var unid = [];
      for (var iu0 = 0; iu0 < pecas.length;) {
        var q0 = pecas[iu0];
        if (q0.pe) { unid.push({ pe: true, ps: [q0] }); iu0++; continue; }
        var un = { ps: [], nova: false, bloco: false };
        while (iu0 < pecas.length - 1 && pecas[iu0].junto && !pecas[iu0 + 1].pe && !pecas[iu0 + 1].nova) { un.ps.push(pecas[iu0]); iu0++; }
        var q2 = pecas[iu0]; un.ps.push(q2); iu0++; un.bloco = !!q2.bloco; un.nova = !!q2.nova || !!un.ps[0].nova;
        if (q2.grp && !q2.bloco) while (iu0 < pecas.length && pecas[iu0].grp === q2.grp && !pecas[iu0].pe && !pecas[iu0].bloco) { un.ps.push(pecas[iu0]); iu0++; }
        unid.push(un);
      }
      var hU = function (u) { return u.ps.reduce(function (n, q) { return n + q.h(); }, 0); };
      var INI = TOPO_LIVRE + 200, lim = function (k) { return k === 0 && foto ? PE_LIVRE - 70 : PE_LIVRE - 150; }, CHEIA = lim(1) - INI;
      // a folga do pé (um pouco da faixa de baixo) só vale para o último bloco antes de uma tela própria ou do fim
      var ultimoDaParte = function (iu) { for (var j = iu + 1; j < unid.length; j++) { if (unid[j].pe) continue; return unid[j].nova ? 60 : 0; } return 110; }; // antes de tela própria a seta do pé limita a folga
      var y0 = y, FH0 = FH, KR0 = KIK.resto;
      // monta tudo com no máximo maxCapa blocos na capa (null = quantos couberem)
      function montar(maxCapa) {
        var yv = y0, FHv = FH0, nCapa = 0; KIK.resto = KR0;
        // 13/12 (Diego: "dado importante como do Fed e Selic deve ficar no primeiro post"): o primeiro bloco (número da decisão,
        // resultado do dado, agenda curta com o dólar do dia) vai para a capa; a foto encolhe até um mínimo para ele caber.
        // Junta também o que vem logo depois (texto curto, fonte) enquanto couber, para não sobrar uma tela quase vazia.
        if (!soCapa && unid.length && !unid[0].nova && !unid[0].pe) {
          pecasCtx(pecas, cx); var yMin = FX ? FH0 - 60 : foto ? (FEED ? 330 : 480) : TOPO_LIVRE + 200, base = (foto ? PE_LIVRE - 70 : PE_LIVRE - 150) - altTit - 30, gs = 0, yBom = null, blC = false, nb = 0;
          for (var iq = 0; iq < unid.length; iq++) {
            var uq = unid[iq]; if (uq.nova || (uq.bloco && blC)) break; if (!uq.pe && maxCapa != null && nb >= maxCapa) break;
            gs += hU(uq); if (uq.bloco) blC = true;
            if (base - gs >= yMin) { yBom = base - gs; if (!uq.pe) nb++; } else break;
          }
          if (yBom != null && yBom < yv) { yv = yBom; if (foto) FHv = yv + 60; }
        }
        var yDepois = yv + altTit + 10, cap = function (k) { return lim(k) - (k === 0 ? yDepois : INI); };
        var pags = [[]], usado = [0], temBl = [false];
        var abrir = function () { pags.push([]); usado.push(0); temBl.push(false); return pags.length - 1; };
        if (soCapa) abrir();
        var por = function (k, pc, iu) { var h = pc.h(); pags[k].push({ pc: pc, h: h, u: iu }); usado[k] += h; };
        unid.forEach(function (u, iu) {
          pecasCtx(pecas, cx); var k = pags.length - 1;
          if (u.pe) { // fonte/referência: fica na tela atual (pode usar um pouco da folga); se não couber, sobe para a linha do dia na capa
            var hp = u.ps[0].h();
            if ((pags[k].length && usado[k] + hp <= cap(k) + 90) || u.ps[0].aviso) por(k, u.ps[0], iu); else KIK.resto = [KIK.resto, u.ps[0].ft].filter(Boolean).join(' · ');
            return;
          }
          var h = hU(u), folga = u.bloco ? 0 : ultimoDaParte(iu), grande = h > CHEIA + folga && u.ps.length > 1;
          if (k === 0 && maxCapa != null && nCapa >= maxCapa) k = abrir();
          else if (pags[k].length && (u.nova || (u.bloco && temBl[k]))) k = abrir();
          else if (!grande && usado[k] + h > cap(k) + folga && (pags[k].length || k === 0)) k = abrir();
          if (grande) { // não cabe nem numa tela vazia: vai peça por peça; começa onde estiver se os dois primeiros itens couberem juntos
            var nT = 0; while (nT < u.ps.length - 1 && u.ps[nT].junto) nT++;
            var h2 = u.ps.slice(0, nT + 2).reduce(function (n, q) { return n + q.h(); }, 0);
            if (pags[k].length && usado[k] + h2 > cap(k)) k = abrir();
            u.ps.forEach(function (pc, j) { var hj = pc.h() + (pc.junto && u.ps[j + 1] ? u.ps[j + 1].h() : 0); if (pags[k].length && usado[k] + hj > cap(k)) k = abrir(); por(k, pc, iu); });
          } else u.ps.forEach(function (pc) { por(k, pc, iu); });
          if (u.bloco) temBl[k] = true; if (k === 0) nCapa++;
        });
        return { pags: pags, usado: usado, y: yv, FH: FHv, cap: cap, nCapa: nCapa, resto: KIK.resto };
      }
      var quaseVazia = function (m, k) { var l = m.pags[k]; return k > 0 && l.length && m.usado[k] < CHEIA * .3 && !unid[l[0].u].nova && !unid[l[0].u].bloco; };
      // nenhuma tela com uma frase solta (15/12): testa a capa com menos blocos (a foto volta a crescer) e fica com a montagem
      // de menos telas; empatou, a que não deixa tela quase vazia e depois a mais equilibrada
      var vazias = function (m) { return m.pags.filter(function (l, k) { return quaseVazia(m, k); }).length; };
      var menor = function (m) { var v = Infinity; m.pags.forEach(function (l, k) { if (k && l.length && !unid[l[0].u].nova) v = Math.min(v, m.usado[k]); }); return v; };
      var M = montar(null);
      if (vazias(M)) for (var nc = M.nCapa - 1; nc >= (/^(dado|motivo)$/.test(info.tipo) ? 1 : 0); nc--) { // 22/12: o número do dado nunca sai da capa
        var M2 = montar(nc), n1 = M.pags.filter(function (l) { return l.length; }).length, n2 = M2.pags.filter(function (l) { return l.length; }).length;
        if (n2 < n1 || (n2 === n1 && (vazias(M2) < vazias(M) || (vazias(M2) === vazias(M) && menor(M2) > menor(M))))) M = M2;
      }
      // tela de conteúdo ainda quase vazia: pega o último bloco da tela anterior (que não seja a capa), se isso equilibrar as duas
      M.pags.forEach(function (l, L2) {
        var P2 = L2 - 1, pags = M.pags, usado = M.usado;
        if (P2 < 1 || !quaseVazia(M, L2) || !pags[P2].length) return;
        var uP = unid[pags[P2][pags[P2].length - 1].u]; if (uP.nova || uP.bloco) return;
        var unsP = pags[P2].map(function (q) { return q.u; }).filter(function (v, i, a) { return a.indexOf(v) === i && !unid[v].pe; }); if (unsP.length < 2) return;
        var ult = unsP[unsP.length - 1], mv = pags[P2].filter(function (q) { return q.u >= ult; }), hm = mv.reduce(function (n, q) { return n + q.h; }, 0);
        if (usado[L2] + hm > M.cap(L2) || Math.min(usado[P2] - hm, usado[L2] + hm) <= usado[L2]) return;
        pags[P2] = pags[P2].slice(0, pags[P2].length - mv.length); usado[P2] -= hm; pags[L2] = mv.concat(pags[L2]); usado[L2] += hm;
      });
      var pags = M.pags, cap = M.cap; y = M.y; FH = M.FH; KIK.resto = M.resto;
      // com a faixa: o que sobra embaixo na capa se divide em cima e embaixo (faixa e título descem juntos)
      if (FX && M.pags[0].length) { var sobraF = Math.round((M.cap(0) - M.usado[0]) / 2); if (sobraF > 0) { y += sobraF; FXY += sobraF; FH += sobraF; } }
      var yTit = y; y += altTit + 10;
      if (!pags[0].length && !soCapa) { var desce = (foto ? PE_LIVRE - (pags.length > 1 ? 100 : 20) : (FEED ? 800 : 1100)) - y; if (desce > 0) { yTit += desce; FH += desce; } }
      pags = pags.filter(function (l, i) { return i === 0 || l.length; });
      raiz.__spotPags = pags.map(function (l) { return l.map(function (q) { return q.pc.grp || ''; }); }); // para os testes: que grupo ficou em que tela
      // para o teste das telas (teste-distribuicao-telas.js): quanto cada tela ocupa, o que tem e o que repete a capa
      raiz.__spotSeq = { capa: info.manchete || '', cheia: CHEIA, telas: pags.map(function (l, i) { return { usado: l.reduce(function (n, q) { return n + q.h; }, 0), cap: i === 0 ? cap(0) : CHEIA, pecas: l.map(function (q) { return { titulo: !!q.pc.titulo, aviso: !!q.pc.aviso, vies: !!q.pc.vies, pe: !!q.pc.pe, nova: !!q.pc.nova, bloco: !!q.pc.bloco, tx: q.pc.tx || '', h: q.h }; }) }; }) };
      pintarCapa();
      pags.forEach(function (lista, k) {
        var tl = k === 0 ? t : nova(); if (k) assinar(tl.ctx);
        var tot = lista.reduce(function (n, q) { return n + q.h; }, 0);
        // capa sem nada embaixo do título: o título desce para perto do pé e a foto cresce junto (desenhada antes)
        var yy = k === 0 ? y : Math.max(TOPO_LIVRE + 200, Math.round((TOPO_LIVRE + 140 + PE_LIVRE - 150) / 2 - tot / 2));
        pecasCtx(pecas, tl.ctx); lista.forEach(function (q) { q.pc.d(yy); yy += q.h; });
        // 12/12 (Diego): com mais telas, um sinal discreto no pé de cada uma (menos na última) de que a história continua.
        // Nessas telas o $pot vai para o canto de cima; na última, ele fecha no pé.
        var mais = k < pags.length - 1;
        // 15/12: tela que usou a folga do pé leva o $pot no canto de cima, para ele não cobrir o texto
        if (!(k === 0 && foto)) { if (FEED || mais || info.orientacao || yy > PE_LIVRE - 160) marcaDagua(tl.ctx, mk, W - 64, TOPO_LIVRE + 40, FEED ? 110 : 120, .5); else marcaDagua(tl.ctx, mk, W - 64, PE_LIVRE - 70, 140, .5); }
        if (mais) continua(tl.ctx, W - SX, PE_LIVRE - 18);
        telas.push(tl.c);
      });
      return Promise.all(telas.map(function (c) { return new Promise(function (ok) { c.toBlob(function (b) { ok(b); }, 'image/png'); }); }));
    });
  }

  // ---------- 14/12 (Diego): decisão do Copom (Meta Selic) e Boletim Focus, com a cara da Mesa ----------
  // Ideia tirada dos posts do Banco Central, sem copiar: fundo escuro, foto do banco de imagens com pouca cor, título em
  // serifa, número grande, rótulos em escrita normal, ponto azul da Mesa, fonte no pé. Cores suaves (nada fluorescente).
  var MESES_C = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var SUAVE = { up: '#E07A7A', dn: '#6FBF8E', eq: '#B8BDC3', azul: '#2F6BFF', azulTx: '#4F86C6', linha: '#C9CCD0', fio: '#2c3035', cinza: '#9AA0A6' };
  function numBR(v, c) { return Number(v).toFixed(c == null ? 2 : c).replace('.', ','); }
  function diaMes(iso) { return (+iso.slice(8, 10)) + '/' + (+iso.slice(5, 7)); }
  function menosDia(iso) { var t = new Date(iso + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() - 1); return t.toISOString().slice(0, 10); }
  function fundoStory(foto, mc, mk, FH) {
    var c = document.createElement('canvas'); c.width = W; c.height = SH; var x = c.getContext('2d'); x.fillStyle = '#111315'; x.fillRect(0, 0, W, SH);
    if (foto) { var pb = fotoPB(foto, W, FH); if (pb) x.drawImage(pb, 0, 0); var g = x.createLinearGradient(0, FH - 420, 0, FH); g.addColorStop(0, 'rgba(17,19,21,0)'); g.addColorStop(1, '#111315'); x.fillStyle = g; x.fillRect(0, FH - 420, W, 420); }
    x.save(); x.globalAlpha = .92; assinaturaMesa(x, mc, SX, TOPO_LIVRE, 74, 'rgba(244,244,242,.78)', '500 27px ' + F.sans); x.restore();
    if (mk) marcaDagua(x, mk, W - 64, TOPO_LIVRE + 40, 120, .5);
    return { c: c, x: x };
  }
  function linhaDia(x, forte, resto, y) {
    x.font = '600 32px ' + F.sans; x.fillStyle = COR.texto; x.fillText(forte, SX, y); var w = x.measureText(forte).width;
    if (resto) { x.font = '500 32px ' + F.sans; x.fillStyle = SUAVE.cinza; x.fillText(' · ' + resto, SX + w, y); }
  }
  function pePonto(x, txt, y) { // fonte no pé, com o ponto azul da Mesa
    x.fillStyle = SUAVE.azul; x.beginPath(); x.arc(SX + 7, y - 9, 7, 0, Math.PI * 2); x.fill();
    x.font = '400 26px ' + F.sans; x.fillStyle = '#7d8288'; quebrar(x, txt, SW - 30).forEach(function (l, k) { x.fillText(l, SX + 26, y + k * 36); });
  }
  // info: { data (dia da reunião), v, hist: [{desde, v}], frase, fonte, foto, dia ("Qua 09 dez") }
  function selic(info) {
    return Promise.all([carregarFontes(), imagem(info.foto && info.foto.url), marcaMesa(false), mascoteMarca()]).then(function (r) {
      var FH = 660, b = fundoStory(r[1], r[2], r[3], FH), x = b.x, data = info.data, hist = (info.hist || []).slice().sort(function (p, q) { return p.desde < q.desde ? -1 : 1; });
      var vale = function (iso) { var v = null; hist.forEach(function (h) { if (h.desde <= iso) v = h.v; }); return v; };
      var antes = vale(data), dif = antes == null ? 0 : Math.round((info.v - antes) * 100) / 100;
      var acao = !dif ? 'Selic mantida' : (dif > 0 ? 'Alta de ' : 'Corte de ') + numBR(Math.abs(dif)) + ' ponto';
      var y = FH - 70;
      linhaDia(x, info.dia || diaMes(data), 'Reunião do Copom', y); y += 40;
      x.font = '300 92px ' + F.serif; x.fillStyle = COR.texto; x.fillText('Meta Selic', SX, y + 80); y += 110;
      x.font = '300 220px ' + F.serif; x.fillStyle = COR.texto; var nt = numBR(info.v); x.fillText(nt, SX - 8, y + 195); var nw = x.measureText(nt).width;
      x.font = '300 100px ' + F.serif; x.fillText('%', SX - 8 + nw + 4, y + 195); var pw = x.measureText('%').width;
      x.font = '400 34px ' + F.sans; x.fillStyle = SUAVE.cinza; x.fillText('ao ano', SX - 8 + nw + 4 + pw + 16, y + 195);
      y += 290;
      x.font = '600 40px ' + F.sans; x.fillStyle = SUAVE.azulTx; x.fillText(acao, SX, y); y += 24;
      if (info.frase) { x.font = '400 36px ' + F.sans; x.fillStyle = COR.suave; quebrar(x, info.frase, SW).slice(0, 2).forEach(function (l) { y += 50; x.fillText(l, SX, y); }); }
      // escada da Selic nos últimos 12 meses
      var fim = new Date(data + 'T12:00:00Z'), ini = new Date(fim); ini.setUTCMonth(ini.getUTCMonth() - 11); ini.setUTCDate(1);
      var iniIso = ini.toISOString().slice(0, 10), pts = [];
      var v0 = vale(iniIso); if (v0 == null && hist.length) v0 = hist[0].v;
      if (v0 != null) pts.push({ d: iniIso, v: v0 });
      hist.forEach(function (h) { if (h.desde > iniIso && h.desde <= data) pts.push({ d: h.desde, v: h.v, muda: true }); });
      pts.push({ d: data, v: info.v, fim: true });
      var GX = SX + 110, GW = SW - 130, GT = y + 80, GH = 260, GB = GT + GH;
      if (pts.length >= 2 && GB + 60 < PE_LIVRE - 80) {
        var vs = pts.map(function (p) { return p.v; }), mn = Math.min.apply(null, vs), mx = Math.max.apply(null, vs); if (mx - mn < 0.5) { mn -= 0.25; mx += 0.25; }
        var t0 = Date.parse(iniIso + 'T12:00:00Z'), t1 = Date.parse(data + 'T12:00:00Z');
        var X = function (iso) { return GX + (Date.parse(iso + 'T12:00:00Z') - t0) / (t1 - t0) * GW; }, Y = function (v) { return GB - (v - mn) / (mx - mn) * GH * .8 - GH * .1; };
        // eixos finos e meses
        x.fillStyle = SUAVE.fio; x.fillRect(GX, GB + 10, GW, 2);
        x.font = '400 24px ' + F.sans; x.fillStyle = '#7d8288'; x.textAlign = 'center';
        for (var m = 0; m < 12; m += 2) { var dm = new Date(ini); dm.setUTCMonth(ini.getUTCMonth() + m); var di = dm.toISOString().slice(0, 10); if (di <= data) x.fillText(MESES_C[dm.getUTCMonth()], X(di) + 20, GB + 48); }
        x.textAlign = 'left';
        // valores à esquerda (só os que aparecem)
        var vist = []; pts.forEach(function (p) { if (vist.indexOf(p.v) < 0) vist.push(p.v); });
        x.font = '500 24px ' + F.sans; x.fillStyle = SUAVE.cinza; vist.forEach(function (v) { x.fillText(numBR(v) + '%', SX, Y(v) + 8); x.fillStyle = 'rgba(201,204,208,.10)'; x.fillRect(GX, Y(v), GW, 1); x.fillStyle = SUAVE.cinza; });
        // a escada
        x.strokeStyle = SUAVE.linha; x.lineWidth = 3; x.lineJoin = 'round'; x.beginPath(); x.moveTo(X(pts[0].d), Y(pts[0].v));
        for (var i = 1; i < pts.length; i++) { x.lineTo(X(pts[i].d), Y(pts[i - 1].v)); x.lineTo(X(pts[i].d), Y(pts[i].v)); }
        x.stroke();
        // cada mudança: ponto e o dia da reunião (véspera da vigência)
        x.font = '500 24px ' + F.sans;
        pts.forEach(function (p) { if (!p.muda) return; var px = X(p.d), py = Y(p.v); x.fillStyle = '#111315'; x.strokeStyle = SUAVE.linha; x.lineWidth = 3; x.beginPath(); x.arc(px, py, 8, 0, Math.PI * 2); x.fill(); x.stroke(); x.fillStyle = SUAVE.cinza; x.fillText(diaMes(menosDia(p.d)), px + 16, py - 16); });
        var u = pts[pts.length - 1], ux = X(u.d), uy = Y(u.v);
        x.fillStyle = SUAVE.azul; x.beginPath(); x.arc(ux, uy, 13, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke();
        x.font = '600 26px ' + F.sans; x.fillStyle = COR.texto; x.textAlign = 'right'; if (dif) x.fillText(diaMes(data), ux - 28, uy + 9); else x.fillText(diaMes(data), ux, uy - 28); x.textAlign = 'left'; // 28/12: no dia em que a taxa muda, o degrau passava por cima da data
        y = GB + 60;
      }
      pePonto(x, 'Fonte: ' + (info.fonte || 'Banco Central do Brasil') + '.', PE_LIVRE - 40);
      return Promise.resolve(info.segue).then(function (seg) { if (seg) continua(x, W - SX, PE_LIVRE - 18); return new Promise(function (ok) { b.c.toBlob(function (bl) { ok([bl]); }, 'image/png'); }); });
    });
  }
  // info: { focus (focus.json), dia ("Seg 14 dez"), foto }
  function focus(info) {
    var fo = info.focus;
    return Promise.all([carregarFontes(), imagem(info.foto && info.foto.url), marcaMesa(false), mascoteMarca()]).then(function (r) {
      var FH = 560, b = fundoStory(r[1], r[2], r[3], FH), x = b.x, y = FH - 90;
      linhaDia(x, info.dia || '', 'Boletim Focus', y); y += 40;
      x.font = '300 84px ' + F.serif; x.fillStyle = COR.texto; quebrar(x, 'O que o mercado espera', SW).forEach(function (l) { y += 92; x.fillText(l, SX, y - 18); });
      x.font = '400 32px ' + F.sans; x.fillStyle = SUAVE.cinza; y += 46; x.fillText('Mediana das projeções para o fim de cada ano', SX, y);
      y += 50;
      var anos = fo.anos, GAP = 20, CWd = (SW - GAP) / 2, CH = 360;
      fo.itens.forEach(function (it, i) {
        var cx0 = SX + (i % 2) * (CWd + GAP), cy0 = y + Math.floor(i / 2) * (CH + GAP);
        x.fillStyle = '#191C20'; redondo(x, cx0, cy0, CWd, CH, 24); x.fill();
        x.font = '600 38px ' + F.sans; x.fillStyle = COR.texto; x.fillText(it.k, cx0 + 32, cy0 + 64); var kw = x.measureText(it.k).width;
        x.font = '400 26px ' + F.sans; x.fillStyle = SUAVE.cinza; x.fillText(it.u, cx0 + 32 + kw + 12, cy0 + 64);
        anos.filter(function (a) { return it.anos[a]; }).forEach(function (a, j) { // 28/12: projeção que não veio no texto não deixa buraco
          var q = it.anos[a]; var ax = cx0 + 32 + j * (CWd - 64) / 2;
          x.font = '500 28px ' + F.sans; x.fillStyle = SUAVE.cinza; x.fillText(a, ax, cy0 + 138);
          var colW = (CWd - 64) / 2 - 14, fs = 76; x.font = '300 76px ' + F.serif; while (x.measureText(numBR(q.v)).width > colW && fs > 44) { fs -= 4; x.font = '300 ' + fs + 'px ' + F.serif; } // 13,75 cabe ao lado de 13,00
          x.fillStyle = COR.texto; x.fillText(numBR(q.v), ax - 3, cy0 + 222);
          // mudou desde a semana anterior? câmbio segue a cor do app (dólar subindo vermelho); os outros ficam neutros
          var d = q.ant == null ? null : Math.round(q.v * 100) - Math.round(q.ant * 100), cor = SUAVE.eq, txt = 'igual';
          if (d) { txt = (d > 0 ? '▲ ' : '▼ ') + 'antes ' + numBR(q.ant); if (it.k === 'Câmbio') cor = d > 0 ? SUAVE.up : SUAVE.dn; else cor = SUAVE.azulTx; }
          if (d == null) txt = '';
          x.font = '500 26px ' + F.sans; x.fillStyle = cor; x.fillText(txt, ax, cy0 + 272);
        });
      });
      y += 2 * CH + GAP;
      var dt = fo.data || ''; pePonto(x, 'Fonte: Banco Central do Brasil, Focus ' + (fo.divulgado ? 'divulgado em ' + fo.divulgado.split('-').reverse().join('/') : 'de ') + (dt && !fo.divulgado ? dt.slice(8, 10) + '/' + dt.slice(5, 7) + '/' + dt.slice(0, 4) : '') + '. Comparação com a semana anterior.', Math.min(PE_LIVRE - 40, y + 80));
      return Promise.resolve(info.segue).then(function (seg) { if (seg) continua(x, W - SX, PE_LIVRE - 18); return new Promise(function (ok) { b.c.toBlob(function (bl) { ok([bl]); }, 'image/png'); }); });
    });
  }
  // 21/12 (Diego aprovou): "O dólar está caro ou barato?" / "O menor dólar em 3 meses". Papel claro da Mesa, com a linha da
  // PTAX e US$ 1.000 como exemplo (nunca o valor da pessoa). r = SpotCaro.ler(...); hoje = data de hoje
  function caro(info, formato) {
    var I = 'Manrope, system-ui, sans-serif', r = info.leitura, FEED = formato === 'feed', H = FEED ? 1350 : 1920;
    var fontes = Promise.all(['300 100px ' + F.serif, '400 30px ' + I, '500 40px ' + I, '600 60px ' + I].map(function (f) { return document.fonts.load(f).catch(function () {}); }));
    return Promise.all([fontes, marcaMesa(true), mascoteMarca()]).then(function (z) {
      var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), T = '#111417', S = '#4A4D50', G = '#66686A', FIO = 'rgba(17,20,23,.16)';
      x.fillStyle = '#F3F0E8'; x.fillRect(0, 0, W, H);
      var topo = FEED ? 72 : 250, pe = FEED ? 1350 - 60 : 1920 - 250, y = topo;
      assinaturaMesa(x, z[1], SX, y, 74, G, '500 27px ' + I);
      y += FEED ? 210 : 260;
      var tam = r.recorde ? (FEED ? 88 : 104) : (FEED ? 56 : 64); x.fillStyle = T; x.font = '300 ' + tam + 'px ' + F.serif;
      quebrar(x, info.titulo, FEED ? 780 : SW).forEach(function (l) { x.fillText(l, SX, y); y += tam * 1.1; });
      y += r.recorde ? (FEED ? 44 : 60) : (FEED ? 30 : 44);
      if (r.recorde) {
        x.font = '400 50px ' + I; x.fillStyle = G; x.fillText('R$', SX, y - (FEED ? 46 : 58)); var rw = x.measureText('R$').width + 18;
        x.font = '300 ' + (FEED ? 140 : 176) + 'px ' + F.serif; x.fillStyle = T; x.fillText(numBR(r.v, 3), SX + rw, y + (FEED ? 34 : 44)); y += FEED ? 96 : 120;
      } else {
        // 22/12: a resposta numa linha só, do tamanho que a largura deixa
        var tn = FEED ? 100 : 112; do { x.font = '300 ' + tn + 'px ' + F.serif; tn -= 2; } while (x.measureText(info.numero).width > SW && tn > 60);
        x.fillStyle = T; x.fillText(info.numero, SX - 4, y + 24); y += FEED ? 86 : 100;
      }
      x.font = '500 40px ' + I; x.fillStyle = S; quebrar(x, info.apoio, SW).forEach(function (l) { x.fillText(l, SX, y); y += 52; });
      // o pé primeiro: a linha ocupa o que sobra
      var ypar = pe - (FEED ? 234 : 290), gt = y + 46, gb = ypar - 74, s = r.serie, mn = r.min.v, mx = r.max.v, X = function (k) { return SX + 6 + k / (s.length - 1) * (SW - 24); }, Y = function (v) { return gb - (v - mn) / ((mx - mn) || 1) * (gb - gt); };
      if (!r.recorde) { // a média tracejada, com o nome onde a linha do dólar não passa
        var yM = Y(r.media); x.font = '500 30px ' + I; var lm = x.measureText('média').width, cx = [[r.max, -24], [r.min, 46]].map(function (q) { var m = Math.max(SX + 125, Math.min(X(s.indexOf(q[0])), SX + SW - 125)), b = Y(q[0].v) + q[1]; return [m - 125, b - 26, m + 125, b + 8]; });
        x.strokeStyle = G; x.lineWidth = 3; x.setLineDash([9, 11]); x.beginPath(); x.moveTo(SX, yM); x.lineTo(SX + SW, yM); x.stroke(); x.setLineDash([]);
        var lg = SpotCaro.lugarMedia(s.map(function (p, k) { return [X(k), Y(p.v)]; }), yM, lm, 34, cx, SX, SX + SW - 30); x.fillStyle = S; x.fillText('média', lg.x, lg.y);
      }
      x.strokeStyle = r.recorde === 'menor' ? '#17805A' : r.recorde === 'maior' ? '#C23B3B' : T; x.lineWidth = 5; x.lineJoin = 'round'; x.beginPath(); s.forEach(function (p, k) { x[k ? 'lineTo' : 'moveTo'](X(k), Y(p.v)); }); x.stroke();
      [[r.max, -24], [r.min, 46]].forEach(function (q) {
        if (q[0].d === r.d) return; var k = s.indexOf(q[0]), px = X(k), py = Y(q[0].v), t = numBR(q[0].v, 3) + ' em ' + diaDois(q[0].d);
        x.fillStyle = '#F3F0E8'; x.strokeStyle = T; x.lineWidth = 4; x.beginPath(); x.arc(px, py, 9, 0, Math.PI * 2); x.fill(); x.stroke();
        x.font = '500 30px ' + I; x.fillStyle = S; var w = x.measureText(t).width; x.fillText(t, Math.max(SX, Math.min(px - w / 2, SX + SW - w)), py + q[1]);
      });
      x.fillStyle = '#2F6BFF'; x.beginPath(); x.arc(X(s.length - 1), Y(r.v), 15, 0, Math.PI * 2); x.fill();
      // US$ 1.000: no dia e no ponto mais distante (o pico; se o dia é o pico, o menor valor)
      var o = r.max.d === r.d ? r.min : r.max, mil = function (v) { return 'R$ ' + String(Math.round(v * 1000)).replace(/\B(?=(\d{3})+$)/g, '.'); };
      x.fillStyle = FIO; x.fillRect(SX, ypar, SW, 2);
      // 22/12 (Diego): hoje, média e máxima explicam o rótulo; US$ 1.000 fica só no menor/maior em 3 meses
      if (!r.recorde) SpotCaro.numeros(r, info.hoje).forEach(function (q, k) {
        var cx0 = SX + k * SW / 3 + (k ? 34 : 0); if (k) { x.fillStyle = FIO; x.fillRect(SX + k * SW / 3, ypar + 26, 2, 112); }
        x.font = '500 33px ' + I; x.fillStyle = G; x.fillText(q[0] === 'Hoje' ? 'Hoje, ' + diaDois(r.d) : q[0], cx0, ypar + 60); x.font = '600 56px ' + I; x.fillStyle = T; x.fillText('R$ ' + numBR(q[1], 3), cx0, ypar + 130);
      });
      else x.fillRect(SX + SW / 2, ypar + 26, 2, 112);
      if (r.recorde) [[SX, 'US$ 1.000 ' + (r.d === info.hoje ? 'hoje' : 'em ' + diaDois(r.d)), r.v], [SX + SW / 2 + 40, (o === r.max ? 'no pico, em ' : 'no menor valor, em ') + diaDois(o.d), o.v]].forEach(function (q) {
        x.font = '500 33px ' + I; x.fillStyle = G; x.fillText(q[1], q[0], ypar + 60); x.font = '600 56px ' + I; x.fillStyle = T; x.fillText(mil(q[2]), q[0], ypar + 130);
      });
      x.font = '400 25px ' + I; x.fillStyle = G; var pl = quebrar(x, 'PTAX, Banco Central. Conteúdo informativo. Não constitui recomendação de investimento.', SW - 230), py0 = pe - (pl.length - 1) * 34;
      pl.forEach(function (l, k) { x.fillText(l, SX, py0 + k * 34); });
      marcaDagua(x, z[2], W - 64, FEED ? topo + 56 : pe - 46, FEED ? 140 : 170, 1);
      return new Promise(function (ok) { c.toBlob(function (b) { ok([b]); }, 'image/png'); });
    });
  }
  function diaDois(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7); }
  raiz.SpotCartaoImagem = { rotulo: kickerDe, caro: caro, stories: stories, selic: selic, focus: focus, emPe: emPe, desenhar: desenhar, recado: recado, audio: audio, audioQuadro: audioQuadro, faseSpot: faseSpot, dataDoAudio: dataDoAudio, videoQuadro: videoQuadro, videoConvite: videoConvite, grafico: grafico };
})(window);
