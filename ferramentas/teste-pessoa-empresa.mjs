// 18/12 (Diego): na entrada, o nome e o @ (único, reservado no servidor) e Pessoa ou Empresa antes do lado.
// Empresa não vê Família, Mudar de país, Intercâmbio, Viagem nem Imóvel lá fora; para Pessoa, Pago e Recebo falam
// de contas e de salário, não de importação e exportação. Servidor de verdade (worker/src/index.js) com KV de mentira.
// Uso: servidor local na raiz (python3 -m http.server 8765) e node ferramentas/teste-pessoa-empresa.mjs
import { createRequire } from 'module';
import { tratar } from '../worker/src/index.js';
import { limparArroba } from '../worker/src/conta.js';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const mapa = new Map();
const KV = { get: async (k, t) => { const v = mapa.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => { mapa.set(k, String(v)); }, delete: async (k) => { mapa.delete(k); }, list: async () => ({ keys: [] }), getWithMetadata: async () => null };
const env = { INSCRICOES: KV };
const post = async (rota, corpo, ip = '1.1.1.1') => { const r = await tratar(new Request('https://x' + rota, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:8765', 'CF-Connecting-IP': ip }, body: JSON.stringify(corpo) }), env); return [r.status, await r.json()]; };
const K1 = 'a'.repeat(64), K2 = 'b'.repeat(64);

// ---------- servidor
ok(limparArroba('@Diégo Cordeiro') === 'diego.cordeiro' && limparArroba('ab') === null && limparArroba('a'.repeat(30)).length === 20, 'regra do @: sem acento, minúsculo, 3 a 20');
let [st, j] = await post('/conta/arroba/ver', { arroba: 'anasouza' }); ok(st === 200 && j.livre, '@ novo está livre');
[st, j] = await post('/conta/arroba/reservar', { arroba: 'anasouza', chave: K1 }); ok(st === 200 && j.arroba === 'anasouza', 'reserva o @ para o aparelho');
ok(!/a{64}/.test(mapa.get('arroba:anasouza')), 'o servidor guarda só o resumo da chave do aparelho');
[st, j] = await post('/conta/arroba/reservar', { arroba: 'AnaSouza', chave: K2 }); ok(st === 409 && j.erro === 'ocupado' && j.sugestoes.length >= 1 && !j.sugestoes.includes('anasouza'), 'outro aparelho não pega o mesmo @ e recebe sugestões livres');
[st, j] = await post('/conta/arroba/ver', { arroba: 'anasouza', chave: K1 }); ok(j.livre && j.seu, 'para o dono, o @ aparece como seu');
[st, j] = await post('/conta/arroba/ver', { arroba: 'mesadecambio' }); ok(!j.livre, '@ da Mesa fica guardado');
[st, j] = await post('/conta/arroba/reservar', { arroba: 'diegocordeiro', chave: K2 }); ok(st === 409, '@ do Diego fica guardado');
[st, j] = await post('/conta/arroba/reservar', { arroba: 'ana.s', chave: K1, antiga: 'anasouza' }); ok(st === 200 && !mapa.has('arroba:anasouza') && mapa.has('arroba:ana.s'), 'trocar de @ solta o anterior');
[st, j] = await post('/conta/arroba/soltar', { arroba: 'ana.s', chave: K2 }); ok(mapa.has('arroba:ana.s'), 'quem não é dono não solta o @ de outro');
[st, j] = await post('/conta/arroba/reservar', { arroba: 'x', chave: K1 }); ok(st === 400, '@ inválido é recusado');
for (let i = 0; i < 20; i++) await post('/conta/arroba/reservar', { arroba: 'teste' + i, chave: K2 }, '9.9.9.9');
[st] = await post('/conta/arroba/reservar', { arroba: 'mais.um', chave: K2 }, '9.9.9.9'); ok(st === 429, 'freio: no máximo 20 reservas por hora por IP');
mapa.clear(); mapa.set('arroba:anasouza', JSON.stringify({ h: 'outro', em: 1 }));

// ---------- app
const b = await chromium.launch();
async function abrir(ls) {
  const ctx = await b.newContext({ viewport: { width: 393, height: 759 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', async (r) => {
    const q = r.request(), u = new URL(q.url());
    if (u.pathname === '/dolar') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: '5.4210', pctChange: '-0.3', low: '5.41', high: '5.46', create_date: '2026-12-18 10:29:30' } }) });
    if (!u.pathname.startsWith('/conta/')) return r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' });
    const res = await tratar(new Request(q.url(), { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:8765' }, body: q.postData() }), env);
    r.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: await res.text() });
  });
  await ctx.route('**/goatcounter.com/**', r => r.fulfill({ status: 204, body: '' }));
  const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
  await p.clock.install({ time: new Date('2026-12-18T10:30:00-03:00').getTime() });
  if (ls) await p.addInitScript((ls) => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1'); for (const k in ls) localStorage.setItem(k, ls[k]); }, ls);
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(4000);
  return { p, ctx };
}
const opcs = (p) => p.evaluate(() => [...document.querySelectorAll('.sr-opc')].map(o => o.textContent.replace('›', '').trim()));
const opc = (p, t) => p.evaluate((t) => [...document.querySelectorAll('.sr-opc')].find(x => x.textContent.trim().startsWith(t)).click(), t);
const SO_PESSOA = ['Família', 'Mudar de país', 'Intercâmbio', 'Viagem', 'Imóvel lá fora'];

let { p, ctx } = await abrir();
const sp = await p.evaluate(() => { const r = document.querySelector('.sr-spot').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
await p.mouse.click(sp[0], sp[1]); await p.waitForTimeout(1500);
ok(await p.isVisible('[data-t="n"] [data-nome]') && /Como posso te chamar/.test(await p.textContent('[data-t="n"] h2')), 'depois do $pot, a entrada pede o nome');
ok(await p.isDisabled('[data-ok-nome]'), 'sem nome o Continuar fica apagado');
await p.fill('[data-nome]', 'Ana Souza'); await p.waitForTimeout(1200);
ok(await p.inputValue('[data-arr]') === 'anasouza', 'o @ é sugerido a partir do nome');
ok(/já tem dono/.test(await p.textContent('[data-arr-st]')) && await p.locator('[data-sug] button').count() >= 1 && await p.isDisabled('[data-ok-nome]'), '@ ocupado avisa, sugere outros e não deixa seguir');
await p.click('[data-sug] button'); await p.waitForTimeout(1000);
ok(/está livre/.test(await p.textContent('[data-arr-st]')) && !(await p.isDisabled('[data-ok-nome]')), 'tocar numa sugestão escolhe um @ livre');
const escolhido = await p.inputValue('[data-arr]');
await p.click('[data-ok-nome]'); await p.waitForTimeout(1500);
ok(mapa.has('arroba:' + escolhido) && await p.evaluate(() => JSON.parse(localStorage.getItem('spot-arroba')).a) === escolhido, 'Continuar reserva o @ no servidor e guarda no celular');
ok(await p.evaluate(() => localStorage.getItem('spot-nome')) === 'Ana Souza', 'nome guardado no celular');
ok(/^Ana, você é pessoa ou empresa\?$/.test(await p.textContent('[data-q-tit]')), 'Pessoa ou Empresa já chama pelo nome');
await p.click('[data-quem="empresa"]'); await p.waitForTimeout(1500);
let l = await opcs(p);
ok(l.includes('Pago') && l.includes('Recebo') && SO_PESSOA.every(x => !l.includes(x)), 'Empresa não vê Família, Mudar de país, Intercâmbio, Viagem nem Imóvel: ' + l.join(', '));
await p.click('[data-trocar-quem]'); await p.waitForTimeout(1000);
await p.click('[data-quem="pessoa"]'); await p.waitForTimeout(1500);
l = await opcs(p); ok(SO_PESSOA.every(x => l.includes(x)), 'Pessoa vê todas as opções');
await opc(p, 'Recebo'); await p.waitForTimeout(400); await opc(p, 'Recebo'); await p.waitForTimeout(2600);
let fr = await p.textContent('.sr-frase');
ok(/salário/.test(fr) && !/export/i.test(fr), 'Recebo de Pessoa fala de salário, não de exportação');
await p.click('.sr-ficha[data-v="0"]'); await p.waitForTimeout(4000);
const pf = await p.evaluate(() => JSON.parse(localStorage.getItem('spot-perfil')));
ok(pf && pf.quem === 'pessoa' && pf.lado === 'recebe' && pf.objetivo === 'recebe', 'o perfil guarda Pessoa e o lado');
await ctx.close();

// quem já tinha apelido antes do @ único: o app reserva sozinho
({ p, ctx } = await abrir({ 'spot-inicio-visto': '1', 'spot-perfil-perguntou': '1', 'spot-apelido-perguntou': '1', 'spot-instalar-fechado': '9999999999999', 'spot-usou': '{"tour":1,"alerta":1,"menu":1}', 'spot-apelido': 'Bruno Lima', 'spot-perfil': JSON.stringify({ lado: 'paga', objetivo: 'viagem', valor: 0 }) }));
await p.clock.runFor(5000); await p.waitForTimeout(1200);
ok(mapa.has('arroba:bruno.lima') && await p.evaluate(() => localStorage.getItem('spot-apelido')) === 'bruno.lima', 'apelido antigo vira um @ reservado (bruno.lima)');
// perfil antigo de viagem conta como Pessoa: trocar o lado abre com Pessoa marcada
await p.evaluate(() => { const s = document.createElement('span'); s.setAttribute('data-meu-lado', ''); document.body.appendChild(s); s.click(); s.remove(); }); await p.waitForTimeout(1500);
ok(await p.locator('[data-quem="pessoa"].on').count() === 1, 'perfil antigo de Viagem abre com Pessoa marcada');
await ctx.close();
await b.close();
console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
