// 01/01/2027 (Diego): "quando clico no ícone para abrir o app sempre aparece essa página que não existe mais".
// O desenho antigo fica por baixo como reserva e aparecia até o novo carregar. Aqui, com internet lenta, cada quadro da
// abertura é conferido: enquanto o novo não chega só a capa de espera pode estar à vista, e ela sempre sai.
const { chromium } = require('playwright'); const { abrir } = require('./agora-nova-cenario.js');
const VIGIA = () => {
  window.__ab = { quadros: 0, velho: [], saiu: null };
  const f = () => {
    const A = window.__ab, b = document.body, e = document.getElementById('espera');
    if (b && e) {
      const capa = document.documentElement.classList.contains('espera'), ENTRADA = '.sroda, .sent, .e3, .e3-abre, .sr-ini';
      A.quadros++;
      if (capa) A.fundo = getComputedStyle(e).backgroundColor; // 01/01: a capa tem as cores da tela que vem, também nas telas grandes
      if (capa) for (const x of b.children) {
        if (x === e || x.matches(ENTRADA + ', script, style, template') || getComputedStyle(x).opacity === '0') continue;
        const r = x.getBoundingClientRect(); if (r.width && r.height && getComputedStyle(x).visibility !== 'hidden') A.velho.push(x.tagName + '.' + x.className);
      }
      if (capa && (r => r.width < innerWidth || r.height < innerHeight)(e.getBoundingClientRect())) A.velho.push('a capa não cobre a tela');
      if (!capa && !A.saiu) A.saiu = { nova: b.classList.contains('ag5'), entrada: !!document.querySelector(ENTRADA) };
    }
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
};
(async () => {
  const b = await chromium.launch(); let falhas = 0, n = 0;
  const ok = (c, t, x) => { n++; if (!c) falhas++; console.log((c ? 'ok    ' : 'FALHA ') + t + (c ? '' : ' ' + JSON.stringify(x))); };
  // mesma abertura dos outros testes, com a internet lenta e a vigia quadro a quadro
  const lento = { newContext: async o => { const c = await b.newContext(o), np = c.newPage.bind(c); c.newPage = async () => { const p = await np(), s = await c.newCDPSession(p); await s.send('Network.enable'); await s.send('Network.emulateNetworkConditions', { offline: false, latency: 120, downloadThroughput: 900e3, uploadThroughput: 300e3 }); await p.addInitScript(VIGIA); return p; }; return c; } };
  const saiu = p => p.waitForFunction(() => window.__ab.saiu, null, { timeout: 20000 }).catch(() => {});
  const caso = async (nome, tam, o, novo) => {
    const { p, ctx } = await abrir(lento, tam, o); await saiu(p); const a = await p.evaluate(() => window.__ab);
    ok(a.quadros > 5 && !a.velho.length, nome + ': nada do desenho antigo à vista enquanto carrega', { quadros: a.quadros, velho: [...new Set(a.velho)] });
    ok(a.fundo === 'rgb(246, 241, 230)', nome + ': a capa já tem o fundo claro da tela que vem', a.fundo);
    ok(a.saiu && (novo ? a.saiu.entrada : a.saiu.nova), nome + (novo ? ': a capa só sai com a entrada já na tela' : ': a capa sai direto para a Agora nova'), a.saiu);
    await ctx.close();
  };
  await Promise.all([caso('iPhone', [402, 874], { conta: true, alertas: [5.6], nome: 'Diego' }), caso('iPhone, primeira vez', [402, 874], { novo: 1 }, true)]);
  await caso('iPad', [820, 1180], { conta: true, alertas: [5.6], touch: true });
  await caso('computador', [1440, 900], { conta: true, alertas: [5.6] });
  // quando algo falha, a capa não pode prender a pessoa
  const ctx = await b.newContext({ viewport: { width: 402, height: 874 }, serviceWorkers: 'block' });
  await Promise.all([['sem os dados', '**/hoje.json*'], ['sem o desenho novo', '**/agora-nova.css*'], ['sem o programa da tela', '**/painel.js*']].map(async ([nome, rota]) => {
    const p = await ctx.newPage(); await p.addInitScript(VIGIA); await p.route(rota, r => r.abort()); await p.route(/workers\.dev|goatcounter|awesomeapi/, r => r.abort());
    await p.goto(process.env.APP || 'http://localhost:8765/app-previa/'); await saiu(p);
    ok(await p.evaluate(() => getComputedStyle(document.getElementById('espera')).display === 'none' && document.body.innerText.trim().length > 20), nome + ': a capa sai e a pessoa lê alguma coisa', await p.evaluate(() => document.documentElement.className)); await p.close();
  }));
  await b.close(); console.log(falhas ? falhas + ' falhas de ' + n : 'tudo certo (' + n + ')'); process.exit(falhas ? 1 : 0);
})();
