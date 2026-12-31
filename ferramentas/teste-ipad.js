// App do $pot no iPad (14/12): um amigo do Diego abriu o app no iPad e ele apareceu pequeno, em modo
// de compatibilidade (janela de iPhone no meio da tela), e o app não aparecia na busca da loja do iPad.
// Confere: (1) o projeto do iPhone sai também para iPad (família 1,2 no app e no widget), com as quatro
// posições no iPad, sem a chave antiga UIRequiresFullScreen, e o app abre as páginas como celular;
// (2) a Moldura (Navegador.swift) dá o tamanho certo para cada iPad, em pé e deitado, e não muda nada
// no iPhone nem no iPhone Duo (já aprovados); (3) o app da web, no tamanho que a Moldura entrega,
// cabe na largura (nada vazando para o lado), a doca aparece inteira e as três abas abrem.
// Rodar com o servidor local: (python3 -m http.server 8765 &) ; node ferramentas/teste-ipad.js
const fs = require('fs'), path = require('path');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const raiz = path.join(__dirname, '..');

// 1) projeto
const yml = fs.readFileSync(path.join(raiz, 'ios/project.yml'), 'utf8');
// 25/12: as partes do Apple Watch são da família 4 (teste-relogio.mjs confere); aqui valem só as do iPhone e iPad
const fam = yml.slice(0, yml.indexOf('\n  SpotRelogio:')).match(/TARGETED_DEVICE_FAMILY: "([^"]+)"/g) || [];
ok(fam.length >= 3 && fam.every(f => /"1,2"/.test(f)), 'app e widget saem para iPhone e iPad (família 1,2): ' + fam.join(' | '));
ok(/UISupportedInterfaceOrientations~ipad:[^\n]*Portrait[^\n]*PortraitUpsideDown[^\n]*LandscapeLeft[^\n]*LandscapeRight/.test(yml), 'no iPad o app aceita as quatro posições');
ok(!/^\s*UIRequiresFullScreen/m.test(yml), 'sem UIRequiresFullScreen (a Apple tirou essa chave no iPadOS 26)');
const nav = fs.readFileSync(path.join(raiz, 'ios/Spot/Navegador.swift'), 'utf8');
// 31/12 (Diego aprovou as cotações passando com o celular deitado): o iPhone pode deitar, mas só quando a página pede. A loja não pede, então segue em pé
const dele = fs.readFileSync(path.join(raiz, 'ios/Spot/SpotApp.swift'), 'utf8'), pede = d => fs.readdirSync(path.join(raiz, d), { recursive: true }).filter(f => /\.js$/.test(f) && /pedir\('girar'/.test(fs.readFileSync(path.join(raiz, d, f), 'utf8')));
ok(/UISupportedInterfaceOrientations: \[UIInterfaceOrientationPortrait, UIInterfaceOrientationLandscapeLeft, UIInterfaceOrientationLandscapeRight\]/.test(yml) && /supportedInterfaceOrientationsFor[\s\S]{0,200}podeGirar \? \.allButUpsideDown : \.portrait/.test(dele) && /var podeGirar = false/.test(nav), 'no iPhone continua em pé, a não ser que a página tenha a tela deitada');
ok(pede('app').length === 0 && pede('app-previa').join() === path.join('lib', 'deitado.js'), 'só a faixa das cotações do app de teste pede para girar; a loja segue em pé');
ok(/preferredContentMode = \.mobile/.test(nav), 'no iPad a página abre como celular, não como computador');
// 14/12: na 1ª montagem o pageZoom só aumentava o desenho e a página ficava com a largura do iPad inteiro
// (app cortado à direita, doca pela metade, foto do simulador). A ampliação é pela viewport da página.
ok(/v\.pageZoom = 1/.test(nav) && !/v\.pageZoom = zoom/.test(nav), 'a ampliação não usa o pageZoom (só aumentava o desenho, sem mudar a largura da página)');
ok(/width=\\\(w\),initial-scale=\\\(z\)/.test(nav) && /ajustarMolde\(zoom: zoom, largura: largura\)/.test(nav), 'a ampliação troca a viewport (largura de celular + escala) e vale também depois de recarregar');
const wf = fs.readFileSync(path.join(raiz, '.github/workflows/ios.yml'), 'utf8');
// 25/12: a família saiu do comando, porque lá ela mudaria também o relógio; vale a do projeto, e o envio para se faltar o iPad ou o iPhone
ok(!/^[^#]*TARGETED_DEVICE_FAMILY=/m.test(wf) && /UIDeviceFamily/.test(wf) && /O app saiu sem o iPad"; exit 1/.test(wf) && /O app saiu sem o iPhone"; exit 1/.test(wf), 'o envio ao TestFlight monta para iPhone e iPad');

// 2) Moldura: lê as constantes do Swift e refaz a conta
const k = n => +(nav.match(new RegExp('static let ' + n + ': CGFloat = ([0-9.]+)')) || [])[1];
const B = k('larguraBase'), A = k('alturaMinima'), ZM = k('zoomMaximo');
ok([B, A, ZM].every(x => x > 0), 'constantes da Moldura lidas do Navegador.swift');
const baixo = z => Math.floor(z * 100) / 100;
function moldura(w, h) {
  if (w <= 500 || (w > h && h < 500)) return { z: 1, l: w };
  if (h >= w) return { z: Math.max(1, baixo(Math.min(w / B, h / A, ZM))), l: w };
  const z = Math.max(1, baixo(Math.min(h / A, ZM)));
  return { z, l: w }; // 16/12 (Diego aprovou): deitado, a tela inteira (antes, coluna de 640 no meio com faixas dos lados)
}
const casos = [
  ['iPhone 16', 393, 852, 1, 393], ['iPhone 16 Pro Max', 440, 956, 1, 440], ['iPhone deitado', 852, 393, 1, 852],
  ['Duo fora', 466, 678, 1, 466], ['Duo dentro em pé', 669, 951, 1.35, 669], ['Duo dentro deitado', 951, 669, 1, 951],
];
casos.forEach(([n, w, h, z, l]) => { const m = moldura(w, h); ok(m.z === z && m.l === l, n + ': igual ao aprovado (' + m.z + 'x, ' + m.l + ' pt)'); });
const ipads = [
  ['iPad mini em pé', 744, 1133], ['iPad 11" em pé', 820, 1180], ['iPad Pro 13" em pé', 1032, 1376],
  ['iPad mini deitado', 1133, 744], ['iPad 11" deitado', 1180, 820], ['iPad Pro 13" deitado', 1376, 1032],
  ['iPad Split View metade', 590, 1180], ['iPad Split View estreito', 375, 1180], ['Stage Manager janela', 700, 600],
];
if (process.env.IPHONE) ipads.push(['iPhone 390 (comparação)', 390, 844]);
const telas = ipads.map(([n, w, h]) => { const m = moldura(w, h); return { n, w, h, z: m.z, l: m.l, cw: Math.round(m.l / m.z), ch: Math.round(h / m.z) }; });
telas.forEach(t => {
  if (t.w > t.h) ok(t.l === t.w, t.n + ': deitado usa a tela inteira; a página enxerga ' + t.cw + ' x ' + t.ch + ' (' + t.z + 'x)');
  else ok(t.cw >= 375 && t.cw <= 640, t.n + ': a página enxerga ' + t.cw + ' x ' + t.ch + ' (largura de celular, ' + t.z + 'x)');
  ok(t.ch >= 600 || t.h < 700, t.n + ': altura suficiente para o app');
  ok(t.l <= t.w, t.n + ': coluna cabe na tela');
});

// 3) app da web no tamanho que a Moldura entrega
(async () => {
  const { chromium } = require('playwright');
  const FIX = fs.readFileSync(path.join(__dirname, 'fixtures/hoje-2026-12-14-pregao.json'), 'utf8');
  const b = await chromium.launch();
  for (const t of telas.filter(t => /em pé|deitado|metade|comparação/.test(t.n))) {
    const ctx = await b.newContext({ viewport: { width: t.cw, height: t.ch }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route('**/hoje.json*', r => r.fulfill({ contentType: 'application/json', body: FIX }));
    await ctx.route('https://spot-avisos.mesadecambio.workers.dev/dolar', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: '5.7758', pctChange: '0.42', low: '5.741', high: '5.781', create_date: '2026-12-14 16:50:00' } }) }));
    await ctx.route(/^https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/(?!dolar)/, r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
    const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', t.n, e.message); });
    await p.clock.install({ time: new Date('2026-12-14T16:50:00-03:00').getTime() });
    await p.addInitScript(() => { window.SPOT_NATIVO = { plataforma: 'ios' }; if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
      ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
      localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}'); });
    // deitado, a página que se rearruma na largura é a da versão de teste (a da loja ainda é a coluna de celular)
    await p.goto(process.env.APP || 'http://localhost:8765/' + (t.w > t.h ? 'app-previa' : 'app') + '/'); await p.waitForTimeout(2500); await p.clock.runFor(8000); await p.waitForTimeout(400);
    for (const [i, aba] of [['t-agora', 'Agora'], ['t-mesa', 'Mesa'], ['t-check', 'Checklist']]) {
      await p.evaluate(i => { const x = document.getElementById(i); x && x.click(); }, i); await p.waitForTimeout(300); await p.clock.runFor(1500); await p.waitForTimeout(700); /* deixa a doca terminar de pular */
      const r = await p.evaluate(() => {
        const W = innerWidth, H = innerHeight, d = document.querySelector('.doca');
        const q = d && d.getBoundingClientRect();
        const vaza = [...document.querySelectorAll('body *')].filter(e => { if (!e.offsetParent) return false; if (e.closest('.mesa-cards, .mesa-chips, .sw-perg, .cartao-seq')) return false; /* carrosséis que deslizam de lado de propósito */ for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; const ar = a.getBoundingClientRect(); if ((o === 'hidden' || o === 'clip') && ar.right <= W + 2 && ar.width < W * 0.95) return false; } /* moldura da tela inteira (popup) não conta: o que passa dela some cortado */ const s = getComputedStyle(e); if (s.position === 'fixed' && s.visibility === 'hidden') return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.right > W + 2 && r.left < W; }).slice(0, 3).map(e => (e.className || e.tagName).toString().slice(0, 40));
        return { rolaLado: document.documentElement.scrollWidth > W + 1, doca: !!q && q.left >= 0 && q.right <= W && q.bottom <= H + 1 && q.top > H / 2, vaza };
      });
      ok(!r.rolaLado && !r.vaza.length, t.n + ' / ' + aba + ': nada vaza para o lado' + (r.vaza.length ? ': ' + r.vaza.join(', ') : ''));
      ok(r.doca, t.n + ' / ' + aba + ': doca inteira embaixo');
    }
    await ctx.close();
  }
  await b.close();
  console.log(falhas ? falhas + ' falha(s)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
})();
