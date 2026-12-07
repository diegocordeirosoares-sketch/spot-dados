// Teste do perfil no servidor (worker/src/conta.js) com KV e Resend de mentira. Rodar: node ferramentas/teste-conta-servidor.mjs
import { tratar } from '../worker/src/index.js';
import { VERSAO_TERMOS } from '../worker/src/conta.js';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const mapa = new Map();
const KV = { get: async (k, t) => { const v = mapa.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => { mapa.set(k, v); }, delete: async (k) => { mapa.delete(k); }, list: async () => ({ keys: [] }), getWithMetadata: async () => null };
const enviados = [];
const env = { INSCRICOES: KV, RESEND_API_KEY: 're_teste', FETCH: async (url, o) => { const b = JSON.parse(o.body); enviados.push(b); return new Response('{}', { status: 200 }); } };
const ip = (n) => ({ 'CF-Connecting-IP': '1.2.3.' + n });
async function post(path, body, h = ip(1)) { const r = await tratar(new Request('https://x' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://app.mesadecambio.com.br', ...h }, body: JSON.stringify(body) }), env); return [r.status, await r.json()]; }
const codigoDe = (i) => /(\d{6})/.exec(enviados[i].subject)[1];

let [s, j] = await post('/conta/codigo', { email: 'x@y.com' }); ok(s === 400 && j.erro === 'aceite', 'sem aceite dos termos não manda código');
[s, j] = await post('/conta/codigo', { email: 'nao-e-email', aceite: VERSAO_TERMOS }); ok(s === 400, 'e-mail inválido recusado');
[s, j] = await post('/conta/codigo', { email: ' Ana@Teste.com ', aceite: VERSAO_TERMOS }); ok(s === 200 && enviados.length === 1 && enviados[0].to[0] === 'ana@teste.com', 'código enviado para o e-mail limpo');
ok(![...mapa.values()].some((v) => v.includes(codigoDe(0))), 'código não fica guardado em texto');
[s, j] = await post('/conta/codigo', { email: 'ana@teste.com', aceite: VERSAO_TERMOS }); ok(s === 429 && j.erro === 'espere', 'pedir de novo antes de 1 minuto espera');
[s, j] = await post('/conta/entrar', { email: 'ana@teste.com', codigo: '000000' === codigoDe(0) ? '111111' : '000000' }); ok(s === 400 && j.restam === 4, 'código errado conta tentativa');
[s, j] = await post('/conta/entrar', { email: 'ana@teste.com', codigo: codigoDe(0) }); ok(s === 200 && j.token && j.token.length === 64 && j.conta.email === 'ana@teste.com' && j.conta.aceite.versao === VERSAO_TERMOS, 'código certo entra e guarda o aceite');
const tok = j.token;
// acesso salvo: o prazo da chave se renova com o uso (sem pedir código de novo)
{ const k = [...mapa.keys()].find((x) => x.startsWith('tok:')); const t = JSON.parse(mapa.get(k)); t.r = Date.now() - 8 * 86400e3; mapa.set(k, JSON.stringify(t));
  const [s2] = await post('/conta/ler', { token: tok }); ok(s2 === 200 && JSON.parse(mapa.get(k)).r > Date.now() - 60e3, 'usar o app renova o acesso salvo, sem código'); }
[s, j] = await post('/conta/entrar', { email: 'ana@teste.com', codigo: codigoDe(0) }); ok(s === 400 && j.erro === 'expirou', 'código não vale duas vezes');
[s, j] = await post('/conta/salvar', { token: tok, apelido: '@ana<b>', telefone: '(27) 99999-0000', dados: { perfil: { lado: 'paga' } } }); ok(s === 200 && j.conta.apelido === 'anab' && j.conta.telefone === '27999990000' && j.conta.dados.perfil.lado === 'paga', 'salva apelido, telefone e dados');
[s, j] = await post('/conta/salvar', { token: tok, dados: { x: 'a'.repeat(13000) } }); ok(s === 413, 'dados grandes recusados');
[s, j] = await post('/conta/ler', { token: 'f'.repeat(64) }); ok(s === 401, 'chave falsa não lê');
[s, j] = await post('/conta/ler', { token: tok }); ok(s === 200 && j.conta.apelido === 'anab', 'lê o perfil');
// outro aparelho: entra de novo e encontra os mesmos dados
mapa.delete([...mapa.keys()].find((k) => k.startsWith('cod:')) || '');
for (const k of [...mapa.keys()]) if (k.startsWith('cod:')) mapa.delete(k);
[s, j] = await post('/conta/codigo', { email: 'ana@teste.com', aceite: VERSAO_TERMOS }, ip(2)); ok(s === 200, 'segundo aparelho pede código');
[s, j] = await post('/conta/entrar', { email: 'ana@teste.com', codigo: codigoDe(1) }, ip(2)); ok(s === 200 && j.conta.dados.perfil.lado === 'paga', 'segundo aparelho recupera os dados');
const tok2 = j.token;
// 5 erros apagam o código
await post('/conta/codigo', { email: 'bia@teste.com', aceite: VERSAO_TERMOS }, ip(3));
for (let i = 0; i < 5; i++) [s, j] = await post('/conta/entrar', { email: 'bia@teste.com', codigo: '00000' + i === codigoDe(2) ? '999999' : '00000' + i }, ip(3));
[s, j] = await post('/conta/entrar', { email: 'bia@teste.com', codigo: codigoDe(2) }, ip(3)); ok(s === 400 && j.erro === 'expirou', 'depois de 5 erros o código morre');
// limite por IP
let n429 = 0; for (let i = 0; i < 12; i++) { const [st] = await post('/conta/codigo', { email: 'p' + i + '@teste.com', aceite: VERSAO_TERMOS }, ip(9)); if (st === 429) n429++; }
ok(n429 >= 4, 'mesmo IP pedindo muitos códigos é freado (' + n429 + ' recusados)');
[s, j] = await post('/conta/sair', { token: tok }); ok(s === 200, 'sair deste aparelho');
[s, j] = await post('/conta/ler', { token: tok }); ok(s === 401, 'aparelho que saiu não lê mais');
[s, j] = await post('/conta/ler', { token: tok2 }); ok(s === 200, 'outro aparelho continua dentro');
[s, j] = await post('/conta/apagar', { token: tok2 }); ok(s === 200 && j.apagada, 'apagar a conta');
ok(![...mapa.keys()].some((k) => k.startsWith('conta:') && mapa.get(k).includes('ana@teste.com')), 'nada da conta ficou guardado');
[s, j] = await post('/conta/ler', { token: tok2 }); ok(s === 401, 'depois de apagar, nenhum aparelho lê');
delete env.RESEND_API_KEY; [s, j] = await post('/conta/codigo', { email: 'c@teste.com', aceite: VERSAO_TERMOS }); ok(s === 503 && j.erro === 'email-desligado', 'sem a chave do Resend responde desligado');
console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
