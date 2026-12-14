// Teste de ponta a ponta do Perfil (07/12): o app de verdade no iPhone 390x844 conversando com o servidor de verdade
// (worker/src/index.js), com KV e Resend de mentira. Dois celulares: o segundo recupera o que o primeiro guardou.
// Rodar com o servidor local na raiz: python3 -m http.server 8765 ; node ferramentas/teste-perfil.mjs [pasta-das-imagens]
import { createRequire } from 'module';
import { tratar } from '../worker/src/index.js';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const fs = require('fs');
const PASTA = process.argv[2] || '/tmp/teste-perfil'; fs.mkdirSync(PASTA, { recursive: true });
const APP = process.env.APP || 'http://localhost:8765/app/';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };

const mapa = new Map(), emails = [];
const KV = { get: async (k, t) => { const v = mapa.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => { mapa.set(k, String(v)); }, delete: async (k) => { mapa.delete(k); }, list: async () => ({ keys: [] }), getWithMetadata: async () => null };
const env = { INSCRICOES: KV, RESEND_API_KEY: 're_teste', FETCH: async (url, o) => { emails.push(JSON.parse(o.body)); return new Response('{}', { status: 200 }); } };
const ultimoCodigo = () => /(\d{6})/.exec(emails[emails.length - 1].subject)[1];
const contaGuardada = () => { for (const [k, v] of mapa) if (k.startsWith('conta:')) return JSON.parse(v); return null; };

async function celular(b, nome, inicial) {
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx.route('**/economia.awesomeapi.com.br/**', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: '5.6480', ask: '5.649', pctChange: '-1.05', high: '5.715', low: '5.645', create_date: '2026-12-07 11:16:00' } }) }));
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', async (r) => {
    const q = r.request(), u = new URL(q.url());
    if (!u.pathname.startsWith('/conta/')) return r.fulfill({ contentType: 'application/json', body: u.pathname === '/serie' ? '{"dia":"","pontos":[]}' : '{}' });
    const res = await tratar(new Request(q.url(), { method: q.method(), headers: { 'Content-Type': 'application/json', Origin: q.headers().origin || 'http://localhost:8765', 'CF-Connecting-IP': nome }, body: q.method() === 'POST' ? q.postData() : undefined }), env);
    r.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: await res.text() });
  });
  const p = await ctx.newPage(); p.on('pageerror', (e) => { falhas++; console.log('PAGEERR', nome, e.message); });
  await p.clock.install({ time: new Date('2026-12-07T15:10:00-03:00') });
  await p.addInitScript((ini) => { if (sessionStorage.getItem('iniciado')) return; sessionStorage.setItem('iniciado', '1'); for (const k in ini) localStorage.setItem(k, ini[k]); }, inicial);
  await p.goto(APP); await p.waitForTimeout(3000);
  return p;
}
const base = { 'spot-inicio-visto': '1', 'spot-perfil-perguntou': '1', 'spot-instalar-fechado': '9999999999999', 'spot-usou': '{"tour":1}' };

const b = await chromium.launch();
// ---------- celular 1: pergunta do apelido, perfil, e-mail com código, telefone
const p1 = await celular(b, 'cel1', { ...base, 'spot-perfil': JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 50000 }), 'spot-vencs': JSON.stringify([{ id: 'v1', lado: 'paga', valor: 20000, data: '2027-01-15', desc: 'Fornecedor', em: 1 }]) });
await p1.clock.runFor(12500); await p1.waitForTimeout(600);
ok(await p1.locator('#folha:not([hidden]) h3', { hasText: 'Como você quer ser chamado?' }).count() === 1, 'o $pot pergunta o apelido uma vez, depois de alguns segundos');
await p1.screenshot({ path: PASTA + '/1-pergunta-apelido.png' });
ok(/Passo 1 de 3/.test(await p1.textContent('.pf-prog small')) && await p1.locator('.pf-barra b').count() === 3, 'a pergunta é o passo 1 de 3, com a barra do quanto falta');
await p1.fill('#pf-apelido', '@ana.souza'); await p1.click('#pf-ok'); await p1.waitForTimeout(500);
ok(await p1.evaluate(() => localStorage.getItem('spot-apelido')) === 'ana.souza', 'apelido guardado no celular (sem o @)');
// 14/12 (Diego): depois do apelido, o cadastro segue sozinho para o e-mail, em vez de fechar
ok(await p1.locator('#folha:not([hidden]) #pf-email').count() === 1 && /Passo 2 de 3/.test(await p1.textContent('.pf-prog small')), 'depois do apelido o cadastro segue para o e-mail (passo 2 de 3)');
await p1.screenshot({ path: PASTA + '/1b-passo-email.png' });
await p1.click('#pf-pular'); await p1.waitForTimeout(500);
ok(await p1.locator('#folha:not([hidden]) .pf-medidor', { hasText: '1 de 3' }).count() === 1 && await p1.locator('.pf-item.pf-falta[data-pf="email"]').count() === 1, 'pular o e-mail mostra o resumo com o que falta (1 de 3)');
ok(await p1.locator('.pf-item.pf-falta[data-pf="telefone"]', { hasText: 'Depois do e-mail' }).count() === 1, 'telefone aparece como pendente, depois do e-mail');
ok(await p1.evaluate(() => { const g = JSON.parse(localStorage.getItem('spot-convite-perfil') || '{}'); return g.ult > 0 && !g.n; }), 'pular deixa o lembrete do $pot marcado para depois');
await p1.click('[data-fechar]'); await p1.waitForTimeout(400);
await p1.reload(); await p1.waitForTimeout(2500); await p1.clock.runFor(30000); await p1.waitForTimeout(400);
ok(await p1.locator('#folha:not([hidden])').count() === 0, 'não pergunta de novo');
await p1.click('[data-painel]'); await p1.waitForTimeout(500);
ok(await p1.locator('.pn-lin[data-pn="perfil"]', { hasText: '@ana.souza' }).count() === 1, 'painel da marca mostra @ana.souza');
await p1.screenshot({ path: PASTA + '/2-painel-com-perfil.png' });
ok(await p1.locator('.pn-lin[data-pn="perfil"]', { hasText: 'falta o e-mail' }).count() === 1, 'painel avisa que falta o e-mail');
await p1.click('.pn-lin[data-pn="perfil"]'); await p1.waitForTimeout(500);
await p1.screenshot({ path: PASTA + '/3-perfil-so-celular.png' });
await p1.click('[data-pf="email"]'); await p1.waitForTimeout(500);
await p1.fill('#pf-email', 'Ana@Teste.com'); await p1.click('#pf-ok'); await p1.waitForTimeout(300);
ok(/Termos/.test(await p1.textContent('#pf-msg')) && emails.length === 0, 'sem marcar o aceite não manda código');
await p1.check('#pf-aceite'); await p1.waitForTimeout(200); ok((await p1.textContent('#pf-msg')) === '', 'marcar o aceite limpa o aviso');
await p1.screenshot({ path: PASTA + '/4-guardar-com-email.png' });
await p1.click('#pf-ok'); await p1.waitForTimeout(800);
ok(emails.length === 1 && emails[0].to[0] === 'ana@teste.com', 'código mandado por e-mail');
await p1.screenshot({ path: PASTA + '/5-digite-o-codigo.png' });
await p1.fill('#pf-cod', ultimoCodigo() === '123456' ? '654321' : '123456'); await p1.waitForTimeout(800);
ok(/Código errado/.test(await p1.textContent('#pf-msg')), 'código errado avisa');
await p1.fill('#pf-cod', ultimoCodigo()); await p1.waitForTimeout(1200);
ok(await p1.locator('.pf-ok-msg', { hasText: 'guardado' }).count() === 1, 'código certo entra (sem senha)');
ok(await p1.locator('#pf-tel').count() === 1 && /Passo 3 de 3 · falta pouco/.test(await p1.textContent('.pf-prog small')), 'depois do código segue para o telefone (passo 3 de 3, falta pouco)');
await p1.screenshot({ path: PASTA + '/5b-passo-telefone.png' });
await p1.fill('#pf-tel', '(27) 99999-0000'); await p1.check('#pf-contato'); await p1.click('#pf-ok'); await p1.waitForTimeout(800);
ok(await p1.locator('.pf-medidor', { hasText: 'completo' }).count() === 1 && await p1.locator('.pf-item.pf-falta').count() === 0, 'no fim o resumo mostra o perfil completo');
await p1.screenshot({ path: PASTA + '/6-perfil-guardado.png' });
await p1.click('#pf-ok'); await p1.waitForTimeout(500);
ok(await p1.locator('.pn-lin[data-pn="perfil"]', { hasText: 'completo' }).count() === 1, 'painel mostra o perfil completo');
const nEmails = emails.length; await p1.reload(); await p1.waitForTimeout(3000); await p1.clock.runFor(5000);
ok(await p1.evaluate(() => SpotPerfil.logado()) && emails.length === nEmails, 'ao abrir o app de novo continua conectado, sem pedir código');
await p1.click('[data-painel]'); await p1.waitForTimeout(400); await p1.click('.pn-lin[data-pn="perfil"]'); await p1.waitForTimeout(400);
let c = contaGuardada();
ok(c && c.email === 'ana@teste.com' && c.apelido === 'ana.souza' && c.telefone === '27999990000' && c.aceite && c.aceite.versao === '2026-12-07', 'servidor guardou e-mail, apelido, telefone e o aceite dos termos');
ok(c && c.contato && c.contato.sim && c.contato.em, 'servidor guardou o aceite de contato do Diego, com data');
ok(c && c.dados && /paga/.test(c.dados['spot-perfil']) && /Fornecedor/.test(c.dados['spot-vencs']), 'servidor guardou lado e vencimentos');
ok(!JSON.stringify([...mapa.values()]).includes(ultimoCodigo()), 'código não fica guardado em texto');

// ---------- celular 2: entra com o mesmo e-mail e recupera tudo
const p2 = await celular(b, 'cel2', { ...base });
await p2.evaluate(() => localStorage.setItem('spot-apelido-perguntou', '1'));
await p2.click('[data-painel]'); await p2.waitForTimeout(400); await p2.click('.pn-lin[data-pn="perfil"]'); await p2.waitForTimeout(400);
await p2.click('[data-pf="email"]'); await p2.waitForTimeout(400);
await p2.fill('#pf-email', 'ana@teste.com'); await p2.check('#pf-aceite'); await p2.click('#pf-ok'); await p2.waitForTimeout(800);
await p2.fill('#pf-cod', ultimoCodigo()); await p2.waitForTimeout(1500);
ok(await p2.locator('.pf-ok-msg', { hasText: 'Trouxe' }).count() === 1, 'segundo celular avisa que trouxe o que estava guardado');
const l2 = await p2.evaluate(() => ({ ap: localStorage.getItem('spot-apelido'), pf: localStorage.getItem('spot-perfil'), vc: localStorage.getItem('spot-vencs') }));
ok(l2.ap === 'ana.souza' && /paga/.test(l2.pf || '') && /Fornecedor/.test(l2.vc || ''), 'segundo celular recebeu apelido, lado e vencimentos');
// mudança no celular 2 chega ao celular 1
await p2.evaluate(() => { const v = JSON.parse(localStorage.getItem('spot-vencs')); v.push({ id: 'v2', lado: 'paga', valor: 5000, data: '2027-02-10', desc: 'Viagem', em: 2 }); localStorage.setItem('spot-vencs', JSON.stringify(v)); });
await p2.clock.runFor(61000); await p2.waitForTimeout(800);
ok(/Viagem/.test((contaGuardada().dados || {})['spot-vencs'] || ''), 'mudança no segundo celular sobe sozinha em até 1 minuto');
await p1.evaluate(() => SpotPerfil.sincronizar()); await p1.waitForTimeout(800);
ok(/Viagem/.test(await p1.evaluate(() => localStorage.getItem('spot-vencs'))), 'primeiro celular recebe a mudança ao voltar para o app');
await p1.click('[data-pf="telefone"]'); await p1.waitForTimeout(500);
ok(await p1.isChecked('#pf-contato'), 'caixa de contato aparece marcada');
await p1.screenshot({ path: PASTA + '/8-contato-do-diego.png' });
await p1.uncheck('#pf-contato'); await p1.click('#pf-ok'); await p1.waitForTimeout(800);
ok(contaGuardada().contato.sim === false, 'desmarcar a caixa tira o aceite no servidor');
ok(await p1.locator('#folha:not([hidden]) .pf-medidor').count() === 1, 'mudar o telefone volta ao resumo do Perfil');
// sair e apagar
await p2.click('[data-pf="sair"]'); await p2.waitForTimeout(600);
ok(await p2.evaluate(() => !SpotPerfil.logado() && localStorage.getItem('spot-apelido') === 'ana.souza'), 'sair deste celular mantém as escolhas no aparelho');
await p1.click('[data-pf="apagar"]'); await p1.waitForTimeout(400);
await p1.screenshot({ path: PASTA + '/7-apagar-conta.png' });
await p1.click('#pf-ok'); await p1.waitForTimeout(800);
ok(!contaGuardada(), 'apagar a conta tira tudo do servidor');
ok(await p1.evaluate(() => !SpotPerfil.logado()), 'depois de apagar, o celular fica sem conta');
// links dos termos e da privacidade
const links = await p1.evaluate(() => [...document.querySelectorAll('#folha a')].map((a) => a.getAttribute('href')));
ok(links.includes('../termos/') && links.includes('../privacidade/'), 'perfil tem links para Termos e Privacidade');
for (const pg of ['termos', 'privacidade']) { const r = await p1.request.get(APP.replace(/app\/$/, pg + '/')); ok(r.status() === 200 && /Mesa de Câmbio/.test(await r.text()), 'página ' + pg + ' publicada'); }
// ---------- celular 3 (14/12): perfil pela metade, 4 dias depois o $pot lembra o que falta, uma vez por abertura
const p3 = await celular(b, 'cel3', { ...base, 'spot-apelido': 'bia', 'spot-apelido-perguntou': '1', 'spot-convite-avisos': '{"n":0,"ult":0,"fim":1}', 'spot-convite-perfil': JSON.stringify({ n: 0, ult: new Date('2026-12-03T10:00:00-03:00').getTime() }) });
await p3.clock.runFor(60000); await p3.waitForTimeout(800);
ok(await p3.locator('.pf-lembrete', { hasText: 'só neste celular' }).count() === 1, 'o $pot lembra que falta o e-mail, dias depois de pular');
await p3.screenshot({ path: PASTA + '/9-lembrete-do-spot.png' });
await p3.click('[data-lp-sim]'); await p3.waitForTimeout(700);
ok(await p3.locator('#folha:not([hidden]) #pf-email').count() === 1, 'Completar no lembrete abre o passo do e-mail');
ok(await p3.evaluate(() => JSON.parse(localStorage.getItem('spot-convite-perfil')).n === 1), 'lembrete contado (no máximo 2)');
await p3.reload(); await p3.waitForTimeout(2500); await p3.clock.runFor(60000); await p3.waitForTimeout(500);
ok(await p3.locator('.pf-lembrete').count() === 0, 'não lembra de novo logo em seguida');
await b.close();
console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
