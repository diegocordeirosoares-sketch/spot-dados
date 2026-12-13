// Teste de segurança do login (auditoria 13/12/2026): node ferramentas/teste-conta-ataques.mjs
// 1) 2.000 palpites em paralelo no mesmo código não podem entrar; 2) chave antiga não sobrevive a "Apagar minha conta";
// 3) /diag sem o segredo não mostra detalhes; 4) corpo grande sem Content-Length é recusado.
import { tratar } from '../worker/src/index.js';
import { VERSAO_TERMOS } from '../worker/src/conta.js';
let falhas = 0; const conta = (c, n) => { console.log((c ? 'ok ' : 'FALHOU: ') + n); if (!c) falhas++; };
const mapa = new Map(); const tick = () => new Promise((r) => setTimeout(r, 1));
const KV = { get: async (k, t) => { await tick(); const v = mapa.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => { await tick(); mapa.set(k, v); }, delete: async (k) => { await tick(); mapa.delete(k); }, list: async () => ({ keys: [] }), getWithMetadata: async () => null };
let ultimo; const env = { INSCRICOES: KV, RESEND_API_KEY: 'x', DIAG_TOKEN: 'segredo-de-teste', FETCH: async (u, o) => { ultimo = /(\d{6})/.exec(JSON.parse(o.body).subject)[1]; return new Response('{}', { status: 200 }); } };
const post = async (p, b, n = 1) => { const r = await tratar(new Request('https://x' + p, { method: 'POST', headers: { 'CF-Connecting-IP': '9.9.9.' + n }, body: JSON.stringify(b) }), env); return [r.status, await r.json()]; };
const limpa = () => { for (const k of [...mapa.keys()]) if (/^(cod|lim):/.test(k)) mapa.delete(k); };

await post('/conta/codigo', { email: 'vitima@x.com', aceite: VERSAO_TERMOS });
const cod = ultimo, palpites = [];
for (let i = 0; palpites.length < 1999; i++) { const g = String(i).padStart(6, '0'); if (g !== cod) palpites.push(g); }
palpites.push(cod);
const rs = await Promise.all(palpites.map((g, i) => post('/conta/entrar', { email: 'vitima@x.com', codigo: g }, i % 250)));
conta(!rs.some(([s, j]) => s === 200 && j.token), '2.000 palpites em paralelo não entram');

mapa.clear(); const toks = [];
for (let i = 0; i < 11; i++) { limpa(); await post('/conta/codigo', { email: 'ana@x.com', aceite: VERSAO_TERMOS }); const [, j] = await post('/conta/entrar', { email: 'ana@x.com', codigo: ultimo }); toks.push(j.token); }
conta((await post('/conta/ler', { token: toks[0] }))[0] === 401, 'a chave mais antiga (11º acesso) deixa de valer');
conta((await post('/conta/apagar', { token: toks[10] }))[0] === 200, 'apagar a conta');
limpa(); await post('/conta/codigo', { email: 'ana@x.com', aceite: VERSAO_TERMOS }); await post('/conta/entrar', { email: 'ana@x.com', codigo: ultimo });
conta((await post('/conta/ler', { token: toks[0] }))[0] === 401, 'chave antiga não volta a valer após cadastro novo com o mesmo e-mail');
conta((await post('/conta/ler', { token: toks[5] }))[0] === 401, 'chave do meio não volta a valer após cadastro novo');

const d1 = await (await tratar(new Request('https://x/diag'), env)).json();
conta(d1.ok && !('ultimos' in d1) && !('inscritos' in d1), '/diag sem o segredo não mostra detalhes');
const d2 = await (await tratar(new Request('https://x/diag', { headers: { 'x-diag': 'segredo-de-teste' } }), env)).json();
conta('ultimos' in d2, '/diag com o segredo mostra detalhes');
const grande = new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('{"a":"' + 'x'.repeat(50000) + '"}')); c.close(); } });
const rg = await tratar(new Request('https://x/inscrever', { method: 'POST', body: grande, duplex: 'half' }), env);
conta(rg.status === 413, 'corpo grande sem Content-Length é recusado (' + rg.status + ')');
console.log('falhas:', falhas); process.exit(falhas ? 1 : 0);
