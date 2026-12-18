// 17/12 noite (Diego: "a opção de baixar imagem só vai para o Arquivos. Por que não baixa como imagem na galeria?"):
// no app do iPhone a imagem ia como arquivo e o app não tinha a permissão de gravar no Fotos, então a folha só
// oferecia "Salvar em Arquivos". Agora "Salvar" pede ao iPhone (ponte "salvar-fotos") para gravar direto no Fotos e
// mostra uma nota. Num build antigo (sem a ponte) ou no Safari, abre a folha só com as imagens, SEM o texto.
// Confere com imagem única (Viés para a abertura) e sequência (Ata do Copom), na edição fixa de 15/12.
const { chromium, devices } = require('playwright'); const fs = require('fs'), path = require('path');
const FIX = path.join(__dirname, 'fixtures'); let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
(async () => { const b = await chromium.launch();
  for (const modo of ['ponte nova', 'build antigo']) {
    const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 402, height: 777 }, serviceWorkers: 'block' });
    await ctx.route(/\/(hoje|diego)\.json(\?|$)/, r => { const n = /diego\.json/.test(r.request().url()) ? 'diego' : 'hoje'; r.fulfill({ contentType: 'application/json', body: fs.readFileSync(path.join(FIX, n + '-2026-12-15.json'), 'utf8') }); });
    await ctx.route('**/economia.awesomeapi.com.br/**', r => r.fulfill({ status: 503, body: '' }));
    await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: r.request().url().includes('serie') ? '{"dia":"","pontos":[]}' : '{}' }));
    await ctx.route(/goatcounter/, r => r.fulfill({ body: '' }));
    const p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
    await p.clock.install({ time: new Date('2026-12-15T09:00:00-03:00') });
    await p.addInitScript(nova => { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); localStorage.setItem('spot-instalar-fechado', '9999999999999');
      localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}'); localStorage.setItem('spot-convite-avisos', JSON.stringify({ ult: Date.now(), n: 5 }));
      window.__nat = []; window.__share = [];
      // o app do iPhone: ponte SpotNativo e navigator.share trocado pela folha nativa
      window.SpotNativo = { pedir: function (a, d) { window.__nat.push({ a: a, n: d && d.arquivos ? d.arquivos.length : 0, tipos: d && d.arquivos ? d.arquivos.map(x => x.tipo + ':' + (x.dados || '').length) : [] });
        if (a === 'salvar-fotos') return Promise.resolve(nova ? { ok: true } : { ok: false, erro: 'desconhecido' }); return Promise.resolve({ ok: true }); } };
      navigator.canShare = () => true; navigator.share = d => { window.__share.push({ n: d.files ? d.files.length : 0, texto: !!d.text }); return Promise.resolve(); };
    }, modo === 'ponte nova');
    await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(6000);
    await p.click('#t-mesa'); await p.waitForTimeout(2500);
    for (const alvo of [/Viés para a abertura · 15\/12/i, /Ata do Copom · resultado/i]) {
      const i = await p.evaluate(re => { const l = [...document.querySelectorAll('[data-mesa-enviar]')]; return l.findIndex(e => new RegExp(re, 'i').test((e.closest('li, .mi, article, div') || e).textContent)); }, alvo.source);
      if (i < 0) { ok(false, 'card não achado: ' + alvo); continue; }
      await p.evaluate(i => document.querySelectorAll('[data-mesa-enviar]')[i].click(), i);
      await p.waitForSelector('.pe-seq img', { timeout: 15000 }); await p.waitForTimeout(800);
      await p.evaluate(() => { window.__nat = window.__nat.filter(x => x.a !== 'salvar-fotos'); window.__share = []; });
      await p.locator('#folha button', { hasText: /^Salvar/ }).first().click(); await p.waitForTimeout(800);
      const r = await p.evaluate(() => ({ nat: window.__nat.filter(x => x.a === 'salvar-fotos'), share: window.__share, nota: (document.querySelector('.notinha') || {}).textContent || '' }));
      const nimg = await p.evaluate(() => document.querySelectorAll('.pe-seq:not(.pe-seq-feed) img').length);
      if (modo === 'ponte nova') {
        ok(r.nat.length === 1 && r.nat[0].n === nimg && r.nat[0].tipos.every(t => /^image\/png:\d{3,}/.test(t)), modo + ', ' + alvo.source + ': Salvar grava as ' + nimg + ' imagem(ns) direto no Fotos (' + JSON.stringify(r.nat.map(x => x.n)) + ')');
        ok(!r.share.length && /seu Fotos/.test(r.nota), modo + ': sem folha de compartilhar e com a nota "' + r.nota + '"');
      } else {
        ok(r.share.length === 1 && r.share[0].n === nimg && !r.share[0].texto, modo + ', ' + alvo.source + ': sem a ponte, abre a folha só com as imagens, sem texto (' + JSON.stringify(r.share) + ')');
      }
      await p.click('#folha [data-fechar]'); await p.waitForTimeout(400);
    }
    await ctx.close();
  }
  await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
