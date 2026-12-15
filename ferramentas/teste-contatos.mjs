// Teste da área Contatos do gerencial (worker/src/admin.js) com KV e GitHub de mentira.
// Rodar: node ferramentas/teste-contatos.mjs
import { tratar } from '../worker/src/index.js';
import { contatoDe } from '../worker/src/admin.js';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const mapa = new Map();
const KV = {
  get: async (k, t) => { const v = mapa.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; },
  put: async (k, v) => { mapa.set(k, v); }, delete: async (k) => { mapa.delete(k); },
  list: async ({ prefix }) => ({ keys: [...mapa.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true })
};
const DONOS = { 'github_pat_do_diego_1234567890': 'DiegoCordeiroSoares-Sketch', 'github_pat_de_outra_pessoa_123': 'outra-pessoa' };
const pedidosGH = [];
const env = { INSCRICOES: KV, FETCH: async (url, o) => {
  pedidosGH.push(url);
  const t = (o.headers.Authorization || '').replace('Bearer ', '');
  return DONOS[t] ? new Response(JSON.stringify({ login: DONOS[t] }), { status: 200 }) : new Response('{"message":"Bad credentials"}', { status: 401 });
} };
const ip = (n) => ({ 'CF-Connecting-IP': '5.6.7.' + n });
async function post(body, h = ip(1)) { const r = await tratar(new Request('https://x/admin/contatos', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://diegocordeirosoares-sketch.github.io', ...h }, body: JSON.stringify(body) }), env); return [r.status, await r.json(), r]; }
const conta = (k, c) => mapa.set('conta:' + k, JSON.stringify(c));
conta('a', { email: 'ana@teste.com', apelido: 'ana', telefone: '27999990000', contato: { sim: true, em: '2026-12-10T12:00:00Z' }, criadaEm: '2026-12-08T10:00:00Z' });
conta('b', { email: 'bia@teste.com', apelido: 'bia', telefone: '11988887777', contato: { sim: true, em: '2026-12-14T09:00:00Z' } });
conta('c', { email: 'caio@teste.com', apelido: 'caio', telefone: '21977776666', contato: { sim: false, em: '2026-12-11T09:00:00Z' } });
conta('d', { email: 'dani@teste.com', apelido: 'dani', telefone: '', contato: { sim: true, em: '2026-12-12T09:00:00Z' } });
conta('e', { email: 'edu@teste.com', apelido: 'edu' });
mapa.set('tok:xyz', JSON.stringify({ c: 'a' }));

let [s, j] = await post({}); ok(s === 401 && !j.contatos, 'sem chave não abre a lista');
[s, j] = await post({ gh: 'github_pat_de_outra_pessoa_123' }); ok(s === 401 && !j.contatos, 'chave do GitHub de outra pessoa não abre');
[s, j] = await post({ gh: 'github_pat_falsa_000000000000' }); ok(s === 401, 'chave falsa não abre');
[s, j] = await post({ gh: 'github_pat_do_diego_1234567890' }); ok(s === 200 && Array.isArray(j.contatos), 'chave do Diego abre a lista');
ok(j.contatos.length === 2 && j.contas === 5, 'só quem autorizou e tem telefone (2 de 5 contas)');
ok(j.contatos[0].apelido === 'bia' && j.contatos[1].apelido === 'ana', 'mais recente primeiro');
ok(j.contatos[1].telefone === '27999990000' && j.contatos[1].email === 'ana@teste.com' && j.contatos[1].autorizouEm === '2026-12-10T12:00:00Z', 'traz telefone, e-mail e data do aceite');
ok(!JSON.stringify(j).includes('dados') && !JSON.stringify(j).includes('tok'), 'não devolve preferências nem chaves de aparelho');
ok(pedidosGH.every((u) => u === 'https://api.github.com/user'), 'confere a chave só no GitHub');
ok(contatoDe({ contato: { sim: true }, telefone: '' }) === null && contatoDe(null) === null, 'contatoDe ignora sem telefone ou vazio');
// freio: 10 tentativas erradas por hora no mesmo IP
let ult; for (let i = 0; i < 11; i++) [ult] = await post({ gh: 'github_pat_falsa_' + i + '00000000000' }, ip(9));
ok(ult === 429, 'muitas chaves erradas do mesmo IP são freadas');
const n = pedidosGH.length; [s] = await post({ gh: 'github_pat_falsa_x00000000000' }, ip(9)); ok(s === 429 && pedidosGH.length === n, 'freado nem pergunta ao GitHub');
[s] = await post({ gh: 'github_pat_do_diego_1234567890' }, ip(2)); ok(s === 200, 'outro IP com a chave certa continua abrindo');
const [, , r] = await post({ gh: 'x' }, ip(3)); ok(r.headers.get('Access-Control-Allow-Origin') === 'https://diegocordeirosoares-sketch.github.io', 'gerencial (github.io) pode chamar');
console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
