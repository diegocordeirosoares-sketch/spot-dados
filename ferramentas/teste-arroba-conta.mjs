// 22/12 (Diego): o app de teste pedia "falta o apelido" a quem já tinha @ no app da loja. O @ era do aparelho e, ao entrar
// com o e-mail num celular que já tinha dados, ficava para trás (e ainda era apagado da conta). Agora o @ é da conta.
// Também: trocar o e-mail com código no e-mail novo, e uma troca de @ a cada 14 dias com o antigo guardado.
// Servidor de verdade com KV e Resend de mentira; dois apps de verdade: /app/ (loja) e /app-previa/ (teste).
// Uso: python3 -m http.server 8765 na raiz; node ferramentas/teste-arroba-conta.mjs [pasta-das-imagens]
import { createRequire } from 'module';
import { tratar } from '../worker/src/index.js';
import { VERSAO_TERMOS } from '../worker/src/conta.js';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const PASTA = process.argv[2] || '', DIA = 86400e3;
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const mapa = new Map(), ttl = new Map(), emails = [];
const KV = { get: async (k, t) => { const v = mapa.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, put: async (k, v, o) => { mapa.set(k, String(v)); ttl.set(k, o && o.expirationTtl); }, delete: async (k) => { mapa.delete(k); }, list: async () => ({ keys: [] }), getWithMetadata: async () => null };
const env = { INSCRICOES: KV, RESEND_API_KEY: 're_teste', FETCH: async (u, o) => { emails.push(JSON.parse(o.body)); return new Response('{}', { status: 200 }); } };
const post = async (rota, corpo) => { const r = await tratar(new Request('https://x' + rota, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }), env); return [r.status, await r.json()]; };
const solta = () => { for (const k of [...mapa.keys()]) if (/^(cod|codt|lim):/.test(k)) mapa.delete(k); };
const codigo = (para) => { const e = emails.filter((x) => x.to[0] === para && /código/.test(x.subject)).pop(); return e && /(\d{6})/.exec(e.subject)[1]; };
const entra = async (email) => { solta(); await post('/conta/codigo', { email, aceite: VERSAO_TERMOS }); const [, j] = await post('/conta/entrar', { email, codigo: codigo(email) }); return j; };
const K = (c) => c.repeat(64), arr = (a, k) => ({ 'spot-perfil': '{}', 'spot-arroba': JSON.stringify({ a, k }) }), reg = (a) => JSON.parse(mapa.get('arroba:' + a) || 'null');
let st, j;

// ---------- 1. o @ é da conta
await post('/conta/arroba/reservar', { arroba: 'ana', chave: K('a') });
let A = (await entra('ana@teste.com')).token;
[st, j] = await post('/conta/salvar', { token: A, dados: arr('ana', K('a')) });
ok(j.conta.arroba === 'ana' && reg('ana').c, 'quem manda a chave que reservou liga o @ à conta (app da loja, sem mudar nada nele)');
let j2 = await entra('ana@teste.com'); const A2 = j2.token;
ok(JSON.parse(j2.conta.dados['spot-arroba']).a === 'ana', 'outro celular, mesmo e-mail: o @ vem junto');
[, j] = await post('/conta/salvar', { token: A2, dados: arr('', K('c')) });
ok(JSON.parse(j.conta.dados['spot-arroba']).k === K('a') && JSON.parse((await post('/conta/ler', { token: A }))[1].conta.dados['spot-arroba']).a === 'ana', 'celular sem @ não apaga o @ da conta nem o do outro celular');
await post('/conta/arroba/reservar', { arroba: 'ana.solta', chave: K('d') });
[, j] = await post('/conta/salvar', { token: A2, dados: arr('ana.solta', K('d')) });
ok(j.conta.arroba === 'ana' && !reg('ana.solta'), 'celular que tinha outro @ solto passa a usar o da conta, e o solto fica livre');

// ---------- 2. ninguém toma o @ de outro
const B = (await entra('bia@teste.com')).token;
[, j] = await post('/conta/salvar', { token: B, apelido: 'ana', dados: arr('ana', K('b')) });
ok(j.conta.arroba === '' && j.arrobaDeOutra && !('spot-arroba' in j.conta.dados), 'escrever "ana" como apelido ou mandar chave errada não dá o @');
[, j] = await post('/conta/salvar', { token: B, dados: arr('ana', K('a')) }); ok(j.conta.arroba === '' && j.arrobaDeOutra, 'nem com a chave do celular emprestado: o @ já é de outra conta');
[st] = await post('/conta/arroba/reservar', { token: B, arroba: 'ana', chave: K('a') }); ok(st === 409, 'e a reserva também é recusada');
await post('/conta/arroba/soltar', { arroba: 'ana', chave: K('a') }); ok(reg('ana'), '@ de conta não se solta por fora dela');
await post('/conta/arroba/reservar', { arroba: 'solto', chave: K('e') });
[, j] = await post('/conta/salvar', { token: B, apelido: 'solto' }); ok(j.conta.arroba === '' && !reg('solto').c, '@ reservado sem conta também não é tomado pelo apelido');
// conta de antes: o @ guardado nos dados, com a chave certa, passa a ser dela na primeira leitura
const C = (await entra('caio@teste.com')).token, kC = [...mapa.keys()].find((k) => k.startsWith('conta:') && /caio@/.test(mapa.get(k)));
await post('/conta/arroba/reservar', { arroba: 'caio', chave: K('f') });
mapa.set(kC, JSON.stringify({ ...JSON.parse(mapa.get(kC)), dados: arr('caio', K('f')) }));
[, j] = await post('/conta/ler', { token: C }); ok(j.conta.arroba === 'caio' && reg('caio').c, 'conta de antes de 22/12 é ligada sozinha, com a chave certa');
// conta de antes que perdeu a chave: não devolve chave vazia, para não apagar a do celular que ainda tem o @
mapa.set(kC, JSON.stringify({ ...JSON.parse(mapa.get(kC)), arr: undefined, dados: arr('', K('9')) }));
[, j] = await post('/conta/ler', { token: C }); ok(!('spot-arroba' in j.conta.dados), 'conta sem @ não apaga a chave de um celular que ainda tem o seu');

// ---------- 3. uma troca a cada 14 dias
const T = (await entra('teo@teste.com')).token, res = (a, extra) => post('/conta/arroba/reservar', { token: T, arroba: a, chave: K('1'), regra: 14, ...extra });
[st] = await res('teo'); ok(st === 200, 'primeiro @ da conta');
[st] = await res('teo.lima'); ok(st === 200 && reg('teo').ate > Date.now() + 13.9 * DIA && ttl.get('arroba:teo') === 14 * 86400, 'primeira troca passa e o @ antigo fica guardado por 14 dias');
[st, j] = await post('/conta/arroba/reservar', { arroba: 'teo', chave: K('2'), regra: 14 }); ok(st === 409 && j.erro === 'ocupado', 'ninguém pega o @ guardado');
[st, j] = await res('teo.tres'); ok(st === 409 && j.erro === 'prazo' && j.dias === 14 && j.arroba === 'teo.lima', 'segunda troca antes de 14 dias espera');
[, j] = await post('/conta/salvar', { token: T, dados: arr('teo', K('1')) }); ok(j.conta.arroba === 'teo.lima', 'celular atrasado mandando o @ antigo não desfaz a troca');
[st] = await res('teo'); ok(st === 200 && !reg('teo').ate && !reg('teo.lima'), 'voltar para o antigo dentro do prazo pode');
[st, j] = await res('teo.lima'); ok(st === 409 && j.erro === 'prazo', 'mas voltar não abre uma troca nova');
mapa.set('arroba:teo', JSON.stringify({ ...reg('teo'), t: Date.now() - 15 * DIA })); [st] = await res('teo.novo'); ok(st === 200, 'depois de 14 dias troca de novo');
// sem conta, o aparelho segue a mesma regra
await post('/conta/arroba/reservar', { arroba: 'gil', chave: K('3'), regra: 14 });
await post('/conta/arroba/reservar', { arroba: 'gil.um', chave: K('3'), antiga: 'gil', regra: 14 });
[st, j] = await post('/conta/arroba/reservar', { arroba: 'gil.dois', chave: K('3'), antiga: 'gil.um', regra: 14 }); ok(reg('gil').ate && j.erro === 'prazo', 'sem conta vale a mesma regra');
// app da loja: não conhece a regra, segue como antes
await post('/conta/arroba/reservar', { arroba: 'lia', chave: K('4') }); await post('/conta/arroba/reservar', { arroba: 'lia.um', chave: K('4'), antiga: 'lia' });
[st] = await post('/conta/arroba/reservar', { arroba: 'lia.dois', chave: K('4'), antiga: 'lia.um' }); ok(st === 200 && !reg('lia') && !reg('lia.um'), 'app da loja troca como antes, até ser atualizado');
const L = (await entra('leo@teste.com')).token; await post('/conta/arroba/reservar', { arroba: 'leo', chave: K('5') }); await post('/conta/salvar', { token: L, dados: arr('leo', K('5')) });
await post('/conta/arroba/reservar', { arroba: 'leo.br', chave: K('5'), antiga: 'leo' }); [, j] = await post('/conta/salvar', { token: L, apelido: 'leo.br', dados: arr('leo.br', K('5')) });
ok(j.conta.arroba === 'leo.br' && !reg('leo'), 'troca feita no app da loja, com conta, também chega à conta');

// ---------- 4. trocar o e-mail
solta(); [st, j] = await post('/conta/email/codigo', { token: T, email: 'teo@teste.com' }); ok(st === 400 && j.erro === 'mesmo-email', 'o mesmo e-mail é recusado');
[st] = await post('/conta/email/codigo', { token: 'f'.repeat(64), email: 'x@teste.com' }); ok(st === 401, 'sem estar na conta não troca');
await post('/conta/salvar', { token: T, telefone: '27999990000' }); const T2 = (await entra('teo@teste.com')).token;
solta(); [st] = await post('/conta/email/codigo', { token: T, email: 'teo.novo@teste.com' }); const cT = codigo('teo.novo@teste.com'); ok(st === 200 && cT, 'o código vai para o e-mail novo');
[st, j] = await post('/conta/entrar', { email: 'teo.novo@teste.com', codigo: cT }); ok(st === 400, 'o código de troca não serve para entrar');
[st, j] = await post('/conta/email/trocar', { token: B, codigo: cT }); ok(st === 400, 'nem para outra conta');
[st, j] = await post('/conta/email/trocar', { token: T, codigo: cT === '000000' ? '111111' : '000000' }); ok(st === 400 && j.restam === 4 && (await post('/conta/ler', { token: T }))[1].conta.email === 'teo@teste.com', 'código errado não troca nada');
[st, j] = await post('/conta/email/trocar', { token: T, codigo: cT }); ok(st === 200 && j.conta.email === 'teo.novo@teste.com' && j.conta.arroba === 'teo.novo' && j.conta.telefone === '27999990000', 'código certo troca; @, telefone e dados continuam');
ok((await post('/conta/ler', { token: T2 }))[1].conta.email === 'teo.novo@teste.com', 'o outro celular da pessoa segue conectado, já com o e-mail novo');
ok(emails.some((e) => e.to[0] === 'teo@teste.com' && /trocado/.test(e.subject) && !/teo\.novo/.test(e.text)), 'o e-mail antigo recebe um aviso, sem mostrar o novo');
ok(![...mapa].some(([k, v]) => k.startsWith('conta:') && /"teo@teste/.test(v)) && reg('teo.novo').c === [...mapa.keys()].find((k) => k.startsWith('conta:') && /teo\.novo@/.test(mapa.get(k))).slice(6), 'a conta antiga some e o @ acompanha a nova');
j = await entra('teo@teste.com'); ok(j.conta.arroba === '' && !j.conta.dados && !j.conta.telefone, 'o e-mail antigo não entra mais naquela conta');
{ // servidor da Cloudflare ainda com a chave antiga do celular
  const kt = [...mapa.keys()].find((k) => k.startsWith('tok:') && JSON.parse(mapa.get(k)).c === reg('teo.novo').c), v = mapa.get('mudou:' + [...mapa.keys()].find((k) => k.startsWith('mudou:')).slice(6));
  mapa.set(kt, JSON.stringify({ ...JSON.parse(mapa.get(kt)), c: 'velha' })); mapa.set('mudou:velha', v);
  const rs = [await post('/conta/ler', { token: T }), await post('/conta/ler', { token: T2 })]; ok(rs.every(([s, x]) => s === 200 && x.conta.email === 'teo.novo@teste.com'), 'atraso de propagação não desconecta ninguém'); }
solta(); await post('/conta/email/codigo', { token: B, email: 'ana@teste.com' }); [st, j] = await post('/conta/email/trocar', { token: B, codigo: codigo('ana@teste.com') });
ok(st === 409 && j.erro === 'email-em-uso' && (await post('/conta/ler', { token: A }))[1].conta.arroba === 'ana', 'e-mail que já tem conta não é sobrescrito');
solta(); await post('/conta/email/codigo', { token: B, email: 'z@teste.com' }); const cz = codigo('z@teste.com');
const rs = await Promise.all(Array.from({ length: 300 }, (_, i) => String(i).padStart(6, '0')).filter((x) => x !== cz).concat(cz).map((x) => post('/conta/email/trocar', { token: B, codigo: x }))); ok(!rs.some(([s]) => s === 200), 'palpites em massa não trocam o e-mail');
await post('/conta/apagar', { token: A }); ok(!reg('ana'), 'apagar a conta solta o @');

// ---------- 5. os dois apps de verdade: o caso do Diego, com um usuário inventado
mapa.clear(); emails.length = 0;
const b = await chromium.launch();
async function celular(app, ls) {
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx.route((u) => !/^(localhost|127\.)/.test(u.hostname), async (r) => {
    const q = r.request(), u = new URL(q.url());
    if (u.pathname === '/dolar') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: '5.4210', pctChange: '-0.3', low: '5.41', high: '5.46', create_date: '2026-12-18 10:29:30' } }) });
    if (!u.pathname.startsWith('/conta/')) return r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' });
    const x = await tratar(new Request(q.url(), { method: q.method(), headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:8765' }, body: q.method() === 'POST' ? q.postData() : undefined }), env);
    r.fulfill({ status: x.status, headers: Object.fromEntries(x.headers), body: await x.text() });
  });
  const p = await ctx.newPage(); p.on('pageerror', (e) => { falhas++; console.log('PAGEERR', app, e.message); });
  await p.clock.install({ time: new Date('2026-12-18T10:30:00-03:00') });
  await p.addInitScript((ls) => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1'); for (const k in ls) localStorage.setItem(k, ls[k]); }, { 'spot-inicio-visto': '1', 'spot-perfil-perguntou': '1', 'spot-apelido-perguntou': '1', 'spot-instalar-fechado': '9999999999999', 'spot-usou': '{"tour":1,"alerta":1,"menu":1}', 'spot-convite-avisos': '{"n":0,"ult":0,"fim":1}', ...ls });
  await p.goto('http://localhost:8765/' + app + '/'); await p.waitForTimeout(3000); await p.clock.runFor(6000); await p.waitForTimeout(700);
  return p;
}
const guarda = (p, k) => p.evaluate((k) => localStorage.getItem(k), k);
const foto = async (p, n) => { if (PASTA) { await p.waitForTimeout(500); await p.screenshot({ path: PASTA + '/' + n + '.png' }); } };
const perfil = JSON.stringify({ lado: 'paga', objetivo: 'viagem', valor: 5000, quem: 'pessoa' });
const entrarNoApp = (p, e) => p.evaluate(async ([e]) => { await SpotPerfil.pedirCodigo(e); }, [e]).then(() => p.evaluate(([e, c]) => SpotPerfil.entrar(e, c), [e, codigo(e)]));
// app da loja: Marina reserva @marina e entra com o e-mail
const loja = await celular('app', { 'spot-nome': 'Marina', 'spot-apelido': 'Marina', 'spot-perfil': perfil });
ok(JSON.parse(await guarda(loja, 'spot-arroba')).a === 'marina', 'loja: @marina reservado');
await entrarNoApp(loja, 'marina@teste.com'); solta();
// app de teste no mesmo celular: já tem nome, lado e o pedido do mesmo @, que o servidor recusa
const teste = await celular('app-previa', { 'spot-nome': 'Marina', 'spot-apelido': 'Marina', 'spot-perfil': perfil });
ok(await teste.evaluate(() => SpotPerfil.precisaEscolherArroba()), 'app de teste, antes de entrar: @marina tem dono (a chave é outra)');
const abrePainel = async (p) => { await p.evaluate(() => { const x = document.querySelector('#folha:not([hidden]) [data-fechar]'); if (x) x.click(); }); await p.waitForTimeout(500); await p.click('[data-painel]'); await p.waitForTimeout(600); };
await abrePainel(teste); let lin = await teste.textContent('.pn-lin[data-pn="perfil"]');
ok(!/@Marina/.test(lin) && /Marina/.test(lin), 'o menu não mostra mais o nome como se fosse @: ' + lin.trim()); await foto(teste, '1-menu-sem-arroba');
await teste.click('.pn-lin[data-pn="perfil"]'); await teste.waitForTimeout(500); await teste.click('[data-pf="apelido"]'); await teste.waitForTimeout(500);
await teste.fill('#pf-apelido', 'marina'); await teste.clock.runFor(600); await teste.waitForTimeout(600);
ok(/já tem dono\. Se é seu, entre com o seu e-mail e ele volta/.test(await teste.textContent('#pf-arr-st')), '@ com dono: diz que ele volta com o e-mail'); await foto(teste, '2-arroba-tem-dono');
const r1 = await entrarNoApp(teste, 'marina@teste.com'); solta();
ok(r1.ok && await teste.evaluate(() => SpotPerfil.arroba()) === 'marina' && !(await teste.evaluate(() => SpotPerfil.precisaEscolherArroba())), 'entrou com o e-mail: o @marina veio junto e nada mais falta');
await teste.evaluate(() => SpotPerfil.salvar({ telefone: '27999990000', contato: false })); await teste.waitForTimeout(300);
await abrePainel(teste); lin = await teste.textContent('.pn-lin[data-pn="perfil"]'); ok(/@marina/.test(lin) && /Completo/.test(lin), 'menu: ' + lin.trim()); await foto(teste, '3-menu-completo');
await teste.click('.pn-lin[data-pn="perfil"]'); await teste.waitForTimeout(600); ok(/completo/.test(await teste.textContent('.pf-medidor')) && /não confirmado/.test(await teste.textContent('[data-pf="telefone"]')), 'perfil 3 de 3, telefone marcado como não confirmado'); await foto(teste, '4-perfil-completo');
// a loja abre de novo e o @ continua lá
await loja.reload(); await loja.waitForTimeout(2500); await loja.clock.runFor(6000); await loja.waitForTimeout(600);
ok(await loja.evaluate(() => SpotPerfil.arroba()) === 'marina', 'loja: o @ continua depois que o outro app entrou na conta');
// trocar o e-mail pela tela
await teste.click('[data-pf="email"]'); await teste.waitForTimeout(500); await foto(teste, '5-trocar-email');
await teste.fill('#pf-email', 'marina@teste.com'); await teste.click('#pf-ok'); ok(/já é o e-mail/.test(await teste.textContent('#pf-msg')), 'mesmo e-mail avisa');
await teste.fill('#pf-email', 'marina.nova@teste.com'); await teste.click('#pf-ok'); await teste.waitForTimeout(800);
ok(await teste.locator('#pf-cod').count() === 1, 'pede o código do e-mail novo'); await foto(teste, '6-codigo-email-novo');
await teste.fill('#pf-cod', codigo('marina.nova@teste.com')); await teste.waitForTimeout(1200);
ok(/E-mail trocado/.test(await teste.textContent('#folha')) && /marina\.nova/.test(await teste.textContent('[data-pf="email"]')) && await teste.evaluate(() => SpotPerfil.arroba()) === 'marina', 'e-mail trocado; o @ e o perfil continuam'); await foto(teste, '7-email-trocado');
// trocar o @ duas vezes
const trocar = async (a) => { await teste.click('[data-pf="apelido"]'); await teste.waitForTimeout(500); await teste.fill('#pf-apelido', a); await teste.clock.runFor(600); await teste.waitForTimeout(500); };
await trocar('marina.lima'); await foto(teste, '8-trocar-arroba'); await teste.click('#pf-ok'); await teste.waitForTimeout(900);
ok(await teste.evaluate(() => SpotPerfil.arroba()) === 'marina.lima' && reg('marina').ate, 'trocou o @; o antigo ficou guardado');
await trocar('marina.tres'); await teste.click('#pf-ok'); await teste.waitForTimeout(900);
ok(/em 14 dias/.test(await teste.textContent('#pf-msg')) && await teste.evaluate(() => SpotPerfil.arroba()) === 'marina.lima', 'segunda troca: explica o prazo e o @ continua'); await foto(teste, '9-espere-14-dias');
// outra pessoa entra neste celular: não fica com o @ da primeira
await teste.evaluate(() => SpotPerfil.sair()); await entrarNoApp(teste, 'outra@teste.com');
ok(await teste.evaluate(() => SpotPerfil.arroba()) === '' && reg('marina.lima'), 'outra conta no mesmo celular não herda o @');
await b.close();
console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
