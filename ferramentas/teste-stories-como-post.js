// 21/12 (Diego): "Talvez valha deixar o storie como seria o post compartilhado. Pois o post está melhor explicado" e
// "se ele opta por compartilhar um que faz parte de outro na hora de compartilhar o app considera os outros".
//  1. dado com saiu / esperado / antes em destaque (zona do euro tinha virado frase) e foto que não é de Brasília;
//  2. todo dado explica o que é e por que importa; o assunto que não cabe continua na tela seguinte ("2 de 2");
//  3. nenhuma tela rola nem corta (iPhone 16 e SE, edições fixas de 15, 18 e 21/12);
//  4. um tracinho por assunto, que enche a cada tela; o toque passa a tela e o deslizar passa o assunto;
//  4b. a seta de "continua" aparece em todas as telas do assunto, menos na última; também nas imagens do Enviar;
//  5. Enviar, de qualquer tela, leva o conjunto inteiro na ordem, com o mesmo conteúdo do Story;
//  6. a lista "Hoje" (10h30, 12h, 15h) mantém o título no Story e na imagem.
// Uso: APP=http://localhost:8765/app-previa/ node ferramentas/teste-stories-como-post.js (servidor local na raiz, porta 8765)
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const APP = process.env.APP || 'http://localhost:8765/app-previa/', FIX = path.join(__dirname, 'fixtures');
let falhas = 0;
const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
async function abrir(b, dia, tela, larga) {
  const ctx = await b.newContext({ viewport: tela, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  for (const n of ['hoje', 'diego']) await ctx.route('**/' + n + '.json*', r => r.fulfill({ contentType: 'application/json', body: fs.readFileSync(path.join(FIX, n + '-' + dia + '.json')) }));
  await ctx.route(/workers\.dev/, r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
  await ctx.route(/awesomeapi/, r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  await p.clock.install({ time: new Date(dia + 'T18:36:00-03:00') });
  await p.addInitScript(() => { navigator.canShare = () => true; navigator.share = () => Promise.resolve(); // como no iPhone, que envia as imagens juntas
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');
    localStorage.setItem('spot-vencs', JSON.stringify([{ id: 'v1', tipo: 'pagamento', lado: 'paga', valor: 100000, data: '2027-09-25', cotAnotada: 5.65, em: Date.now() }])); });
  // letra um pouco mais larga, como no GitHub e em outros aparelhos: a fala do $pot passa a 3 linhas e não pode empurrar o texto
  if (larga) await p.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const e = document.createElement('style'); e.textContent = '#ag3-st, #ag3-st *{letter-spacing:.35px!important}'; document.head.appendChild(e); }));
  await p.goto(APP); await p.waitForTimeout(3500);
  await p.click('#t-mesa'); await p.waitForTimeout(1000); await p.click('#p-mesa .me3-hero .me3-ver'); await p.waitForTimeout(600);
  return { ctx, p };
}
const ler = p => p.evaluate(() => {
  const e = document.querySelector('#ag3-st'); if (!e) return null; const c = e.querySelector('.st-c'), u = e.querySelector('.st-barras u'), h = e.querySelector('.st-c h3'), rot = e.querySelector('.st-rot').textContent, cx = c.getBoundingClientRect();
  const fim = Math.max(0, ...[...c.querySelectorAll('.st-mesa *')].map(x => x.getBoundingClientRect().bottom)), m = /Mesa · (\d+) de (\d+)/.exec(rot);
  return { n: m ? +m[1] : 0, de: m ? +m[2] : 0, parte: u ? u.dataset.parte : '1/1', cheio: u ? parseFloat(u.style.width) : 100, barras: e.querySelectorAll('.st-barras > i').length, tit: h ? h.textContent : '', cont: (e.querySelector('.st-cont > .st-eti') || {}).textContent || '',
    foto: (e.querySelector('.st-foto') || { style: {} }).style.backgroundImage || '', t: c.innerText.replace(/\s+/g, ' '), saber: !!e.querySelector('.st-saber'), audio: !!e.querySelector('.st-audio'), obj: !!e.querySelector('.ag3-obj'), dado: !!e.querySelector('.st-mesa:not(.st-texto)') && /* com texto do Diego, o texto fica no lugar do objetivo */ /dado divulgado/i.test((e.querySelector('.st-eti') || {}).textContent || ''), seta: !!e.querySelector('.st-segue svg') && e.querySelector('.st-segue').getBoundingClientRect().height > 10, sobra: Math.max(c.scrollHeight - c.clientHeight, Math.round(fim - cx.bottom)), fala: e.querySelector('.st-fala p').textContent };
});
async function andar(p) { const l = []; for (let i = 0; i < 70; i++) { const s = await ler(p); if (!s || !s.n) break; l.push(s); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(60); } return l; }
const assunto = (l, rx) => { const a = l.find(s => rx.test(s.tit) && /^1\//.test(s.parte)); return a ? l.filter(s => s.n === a.n) : []; };
async function irAte(p, rx) { for (let i = 0; i < 70; i++) { const s = await ler(p); if (!s) return null; if (rx.test(s.tit) && /^1\//.test(s.parte)) return s; await p.keyboard.press('ArrowRight'); await p.waitForTimeout(60); } return null; }
const deslizar = (p, dx) => p.evaluate(dx => { const el = document.querySelector('#ag3-st .st-c'), t = x => new Touch({ identifier: 1, target: el, clientX: x, clientY: 300 });
  el.dispatchEvent(new TouchEvent('touchstart', { touches: [t(200)], changedTouches: [t(200)], bubbles: true })); el.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [t(200 + dx)], bubbles: true })); }, dx);
(async () => {
  const b = await chromium.launch(), G = { width: 393, height: 759 }, SE = { width: 375, height: 647 };
  const passeio = async (dia, tela, larga) => { const { ctx, p } = await abrir(b, dia, tela, larga), l = await andar(p); await ctx.close(); return l; };
  // ---------- 1, 2, 4 e 6: a edição de 21/12 ----------
  const l = await passeio('2026-12-21', G);
  const ze = assunto(l, /Zona do euro/), z = ze[0] || { t: '', foto: '' };
  ok(/−16,1/.test(z.t) && /Esperado −17,4/i.test(z.t) && /Antes −16,9/i.test(z.t) && /Acima do esperado/i.test(z.t), 'zona do euro: −16,1 em destaque, com esperado −17,4 e antes −16,9: ' + z.t.slice(0, 110));
  ok(z.foto && !/dado-brasil/.test(z.foto), 'zona do euro: a foto não é do Brasil: ' + z.foto);
  ok(!/ - \d\d\/\d\d$|· \d\d\/\d\d$/.test(z.tit || '-'), 'o título do dado vem sem a data solta: ' + z.tit);
  const bal = assunto(l, /Balança comercial/);
  ok(bal.length && /US\$ 1,872 bi/.test(bal[0].t), 'balança: o número do dia em destaque');
  for (const [nome, rx, o] of [['balança', /Balança comercial/, /diferença entre o que o Brasil vende/], ['zona do euro', /Zona do euro/, /confiança/i], ['índice de atividade', /índice de atividade/, /Fed de Chicago/], ['Focus', /Focus · resultado/, /pesquisa semanal do Banco Central/]]) {
    const t = assunto(l, rx).map(s => s.t).join(' ');
    ok(o.test(t) && /Por que é importante saber\?/.test(t), nome + ': explica o que é e por que é importante saber');
  }
  const so = l.filter(s => !s.audio), tot = l.length ? l[0].de : 0;
  ok(tot >= 10 && l.every(s => s.barras >= tot && s.barras <= tot + 40) && l.some(s => s.barras !== l.length), 'um tracinho por assunto, não por tela (' + tot + ' assuntos, ' + l.length + ' telas)');
  ok(so.every(s => { const [a, n] = s.parte.split('/').map(Number); return Math.abs(s.cheio - a / n * 100) < 1 && (a === 1 ? !s.cont : new RegExp(a + ' de ' + n + '$').test(s.cont)); }), 'o tracinho do assunto enche a cada tela, e a continuação diz "2 de 2"');
  ok(l.some(s => s.seta) && l.every(s => { const [a, n] = s.parte.split('/').map(Number); return s.seta === (a < n); }), 'a seta aparece quando o assunto continua, e nunca na última tela nem no assunto de uma tela só');
  const ex = assunto(l, /Expectativa do dólar/).map(s => s.t).join(' ');
  ok(/China\. Hoje 10h30|Hoje 10h30/.test(ex) && /15h/.test(ex), 'Expectativa: a lista das horas mantém o título "Hoje"');
  // ---------- 3: nada rola nem corta ----------
  // (o Story do áudio não muda aqui e tem o próprio teste em teste-mesa-agenda-stories.js)
  const vs = [['2026-12-21', G, l]]; await Promise.all([['2026-12-21', SE], ['2026-12-18', G], ['2026-12-18', SE], ['2026-12-15', G], ['2026-12-15', SE], ['2026-12-15', SE, 1], ['2026-12-18', SE, 1], ['2026-12-21', SE, 1]].map(async x => { vs.push([x[0] + (x[2] ? ' (letra mais larga)' : ''), x[1], await passeio(x[0], x[1], x[2])]); }));
  vs.forEach(v => { const t = v[2].filter(s => !s.audio), r = t.filter(s => s.sobra > 1); ok(t.length > 8 && !r.length, v[0] + ' em ' + v[1].width + ' px: ' + t.length + ' telas sem rolar nem cortar' + (r.length ? ' · SOBRA: ' + r.map(s => (s.tit || s.cont) + ' ' + s.sobra).join(' | ') : '')); });
  // Story de dado sempre leva o Meu objetivo (regra do Diego), mesmo quando a letra ocupa mais espaço
  vs.forEach(v => { const ds = v[2].filter(s => s.dado && /^1\//.test(s.parte)), sem = ds.filter(d => !v[2].some(s => s.n === d.n && s.obj)); ok(!sem.length, v[0] + ' em ' + v[1].width + ' px: os ' + ds.length + ' dados levam o Meu objetivo' + (sem.length ? ' · SEM: ' + sem.map(s => s.tit).join(' | ') : '')); });
  ok(vs.some(v => v[2].some(s => s.dado && s.obj)), 'há dado sem texto do Diego nas edições fixas, com o Meu objetivo');
  // ---------- 4: o toque passa a tela, o deslizar passa o assunto ----------
  const { ctx, p } = await abrir(b, '2026-12-21', G);
  let a = await irAte(p, /Balança comercial/); ok(a && /^1\/2$/.test(a.parte) && /explico o que é/.test(a.fala), 'na primeira tela, o $pot avisa que a explicação vem ao tocar: ' + (a && a.fala));
  await p.mouse.click(330, 300); await p.waitForTimeout(200); let s = await ler(p);
  ok(s.n === a.n && s.parte === '2/2' && s.saber, 'tocar à direita mostra a tela 2 do mesmo assunto');
  await p.mouse.click(40, 300); await p.waitForTimeout(200); s = await ler(p); ok(s.n === a.n && s.parte === '1/2', 'tocar à esquerda volta à tela 1');
  await deslizar(p, -120); await p.waitForTimeout(200); s = await ler(p); ok(s.n === a.n + 1 && /^1\//.test(s.parte), 'deslizar para o lado pula para o próximo assunto');
  await p.mouse.click(40, 300); await p.waitForTimeout(200); s = await ler(p); ok(s.n === a.n && s.parte === '2/2', 'voltando, cai na última tela do assunto anterior');
  // ---------- 5: Enviar da tela 2 leva o conjunto ----------
  await p.evaluate(() => { const o = SpotCartaoImagem.stories; SpotCartaoImagem.stories = function (info, f) { const r = o.apply(this, arguments); if (f !== 'feed') r.then(() => { window.__seq = window.__spotSeq; }); return r; }; });
  const enviar = async () => { await p.evaluate(() => { window.__seq = null; }); await p.click('#ag3-st [data-st-enviar]'); const q = await p.waitForFunction(() => window.__seq, null, { timeout: 15000 }).then(h => h.jsonValue()).catch(() => null);
    await p.waitForSelector('#folha img[src^="blob:"]', { timeout: 9000 }).catch(() => {}); await p.waitForTimeout(400);
    const f = await p.evaluate(async () => ({ setas: await Promise.all([...document.querySelectorAll('#folha img[src^="blob:"]')].filter(i => i.naturalHeight / i.naturalWidth > 1.5).map(async i => { await i.decode(); // a haste da seta: um traço claro contínuo no pé, à direita
        const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const k = c.width / 1080;
        for (let y = 1600; y < 1680; y++) { const d = g.getImageData(Math.round(850 * k), Math.round(y * k), Math.round(140 * k), 1).data; let ok = true; for (let j = 0; j < d.length; j += 4) if (d[j] < 110 || Math.abs(d[j] - d[j + 2]) > 30) { ok = false; break; } if (ok) return true; } return false; })), n: [...document.querySelectorAll('#folha img[src^="blob:"]')].filter(i => i.naturalHeight / i.naturalWidth > 1.5).length, t: document.querySelector('#folha').innerText.replace(/\s+/g, ' ') })); await p.click('#folha [data-fechar]'); await p.waitForTimeout(500); return { q, f }; };
  let e = await enviar(), T = e.q ? e.q.telas : [];
  ok(e.q && /Balança comercial/.test(e.q.capa) && T.length >= 2 && e.f.n === T.length, 'Enviar na tela 2 da balança leva o conjunto inteiro, da capa em diante (' + e.f.n + ' imagens)');
  ok(new RegExp('Enviar as ' + T.length).test(e.f.t), 'o botão diz quantas vão juntas: ' + (e.f.t.match(/Enviar as \d+/) || [e.f.t.slice(0, 200)])[0]);
  ok(T.length && T.findIndex(t => t.pecas.some(q => q.nova)) === T.length - 1, 'a explicação fecha a sequência, na mesma ordem do Story');
  const setasOk = f => f.setas.length > 1 && f.setas.every((v, i) => v === (i < f.setas.length - 1));
  ok(setasOk(e.f), 'imagens da balança: seta em todas, menos na última: ' + JSON.stringify(e.f.setas));
  s = await ler(p); ok(s && s.n === a.n && s.parte === '2/2', 'fechando o Enviar, o Story continua onde estava');
  await irAte(p, /Focus · resultado/); e = await enviar(); ok(setasOk(e.f), 'imagens do Focus (o quadro das projeções é a capa): seta em todas, menos na última: ' + JSON.stringify(e.f.setas));
  await irAte(p, /Expectativa do dólar/); e = await enviar(); T = e.q ? e.q.telas : [];
  ok(T.some(t => t.pecas.some(q => /^hoje$/i.test((q.tx || '').trim()))), 'imagem da Expectativa: a lista das horas mantém o título "Hoje"');
  await ctx.close(); await b.close();
  console.log(falhas ? '\n' + falhas + ' falha(s)' : '\ntudo ok'); process.exit(falhas ? 1 : 0);
})();
