// 07/12 (Diego): o cartão da aba Mesa vira imagem para enviar, no mesmo visual dos cards aprovados da Agenda do Câmbio
// (1080 x 1350, fundo #121212, cartão #191C20, foto da Agência Brasil em preto e branco escurecida, Plex, assinatura).
(function (raiz) {
  var W = 1080, M = 64, CX = 64, CW = 952, PAD = 48;
  var COR = { fundo: '#121212', cartao: '#191C20', fio: '#34383d', texto: '#F7F7F5', suave: '#d9dbde', cinza: '#8E8E8E', rot: '#c9ccd0', azul: '#4F86C6', up: '#FF5C5C', dn: '#3DDC84', eq: '#d9dbde' };
  var F = { serif: '"Plex Serif", Georgia, serif', sans: '"Plex Sans", system-ui, sans-serif', mono: '"Plex Mono", ui-monospace, monospace' };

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
  function quebrar(ctx, txt, largura) {
    var pal = String(txt || '').split(/\s+/), linhas = [], l = '';
    pal.forEach(function (p) { var t = l ? l + ' ' + p : p; if (ctx.measureText(t).width > largura && l) { linhas.push(l); l = p; } else l = t; });
    if (l) linhas.push(l);
    return linhas;
  }
  function espacado(ctx, txt, x, y, esp, alinhar) {
    // letra de terminal com espaço entre letras (rótulos em maiúsculas)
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
  // foto em preto e branco, escurecida a 62%, sumindo para a cor do cartão
  function fotoPB(img, w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d');
    var esc = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * esc, ih = img.naturalHeight * esc;
    g.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
    try {
      var d = g.getImageData(0, 0, w, h), p = d.data;
      for (var k = 0; k < p.length; k += 4) { var v = (p[k] * 0.299 + p[k + 1] * 0.587 + p[k + 2] * 0.114) * 0.38; p[k] = p[k + 1] = p[k + 2] = v; }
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

  function desenhar(info) {
    return Promise.all([carregarFontes(), imagem(info.foto && info.foto.url), imagem('imagens/diego.jpg')]).then(function (r) {
      var foto = r[1], eu = r[2];
      // 1ª passada mede a altura; 2ª desenha
      function pintar(ctx, so) {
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
        var top = 190; y = top;
        var fh = foto ? 300 : 0;
        y += foto ? 92 : 72;
        // rótulo e manchete
        T('600 24px ' + F.mono, COR.rot); if (!so) espacado(ctx, info.rotulo || '', IX, y, 1.5);
        y += 18;
        T('300 ' + (info.tipo === 'dado' ? 58 : 62) + 'px ' + F.serif, COR.texto);
        quebrar(ctx, info.manchete, IW).forEach(function (l) { y += 74; if (!so) ctx.fillText(l, IX, y); });
        var fio = function () { if (!so) { ctx.fillStyle = COR.fio; ctx.fillRect(IX, y, IW, 2); } };
        if (info.tipo === 'dado') {
          y += 44; fio(); y += 56;
          T('600 24px ' + F.mono, COR.rot); if (!so) espacado(ctx, 'ATUAL', IX, y, 1.5);
          T('300 150px ' + F.serif, COR[info.cor] || COR.eq); var ya = y + 150; if (!so) ctx.fillText(info.atual, IX - 4, ya);
          // etiqueta contornada na mesma cor
          T('600 24px ' + F.mono, COR[info.cor] || COR.eq); var sw = ctx.measureText(info.selo).width + info.selo.length * 1.2 + 36;
          if (!so) { ctx.strokeStyle = COR[info.cor] || COR.eq; ctx.lineWidth = 2.5; redondo(ctx, IX + IW - sw, ya - 78, sw, 48, 24); ctx.stroke(); espacado(ctx, info.selo, IX + IW - 18, ya - 45, 1.2, 'right'); }
          y = ya + 44; fio(); y += 46;
          T('600 24px ' + F.mono, COR.rot); if (!so) { espacado(ctx, 'PROJEÇÃO', IX, y, 1.5); if (info.anterior) espacado(ctx, 'ANTERIOR', IX + IW / 2 + 40, y, 1.5); }
          T('600 44px ' + F.mono, COR.texto); if (!so) { ctx.fillText(info.projecao, IX, y + 58); if (info.anterior) ctx.fillText(info.anterior, IX + IW / 2 + 40, y + 58); }
          if (!so && info.anterior) { ctx.fillStyle = COR.fio; ctx.fillRect(IX + IW / 2, y - 28, 2, 100); }
          y += 100; fio();
          if (info.texto) { T('400 30px ' + F.sans, COR.suave); y += 22; quebrar(ctx, info.texto, IW).forEach(function (l) { y += 44; if (!so) ctx.fillText(l, IX, y); }); }
        } else if (info.tipo === 'texto') {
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
      var H = Math.max(1350, med.fim + abaixo + 230);
      c.height = H; ctx = c.getContext('2d');
      // texto curto do Diego: o cartão desce até perto da assinatura (sem um vão vazio no meio da imagem)
      if (info.tipo === 'texto' && med.fim < H - 230) med.fim = H - 230;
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
      pintar(ctx, false);
      if (abaixo) { ctx.font = '400 20px ' + F.sans; ctx.fillStyle = COR.cinza; ctx.fillText('Fonte: ' + info.fonte, CX + 8, med.fim + 46); }
      // assinatura
      var ay = H - 130;
      if (eu) { ctx.save(); ctx.beginPath(); ctx.arc(120, ay, 48, 0, Math.PI * 2); ctx.clip(); var e2 = Math.max(96 / eu.naturalWidth, 96 / eu.naturalHeight); ctx.drawImage(eu, 120 - eu.naturalWidth * e2 / 2, ay - eu.naturalHeight * e2 / 2, eu.naturalWidth * e2, eu.naturalHeight * e2); ctx.restore(); }
      ctx.strokeStyle = '#2E2E2E'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(120, ay, 48, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = COR.azul; ctx.fillRect(98, ay + 62, 44, 4);
      ctx.font = '600 30px ' + F.sans; ctx.fillStyle = COR.texto; ctx.fillText('diegocordeirosoares', 192, ay + 10);
      var nw = ctx.measureText('diegocordeirosoares').width; ctx.save(); ctx.translate(192 + nw + 34, ay); selo(ctx); ctx.restore();
      ctx.font = '400 24px ' + F.mono; ctx.fillStyle = COR.cinza; ctx.textAlign = 'right'; espacado(ctx, 'GOLDEN XP', W - 72, ay + 8, 2, 'right'); ctx.textAlign = 'left';
      return new Promise(function (ok) { c.toBlob(function (b) { ok(b); }, 'image/png'); });
    });
  }
  raiz.SpotCartaoImagem = { desenhar: desenhar };
})(window);
