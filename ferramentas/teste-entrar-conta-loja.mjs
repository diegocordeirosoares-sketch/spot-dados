// 26/12 (revisão, crítico C2): no app da loja, entrar com o e-mail num celular que já tinha respondido a entrada gravava por
// cima da conta, e a pessoa perdia o perfil, as contas do Meu dólar e os alertas. Agora os dois lados se somam.
// Servidor de verdade (worker/src), com KV e e-mail de mentira, e o app/lib/spot-perfil.js.
// Uso: node ferramentas/teste-entrar-conta-loja.mjs
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import { fileURLToPath } from 'url'; import { webcrypto } from 'crypto';
import { tratar } from '../worker/src/index.js';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), COD = fs.readFileSync(process.env.PERFIL_JS || path.join(RAIZ, 'app/lib/spot-perfil.js'), 'utf8');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const mapa = new Map(), emails = [];
const KV = { get: async (k, t) => { const v = mapa.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => { mapa.set(k, String(v)); }, delete: async k => { mapa.delete(k); }, list: async () => ({ keys: [] }), getWithMetadata: async () => null };
const env = { INSCRICOES: KV, RESEND_API_KEY: 're_teste', FETCH: async (u, o) => { emails.push(JSON.parse(o.body)); return new Response('{}', { status: 200 }); } };
const guardado = email => { for (const [k, v] of mapa) if (k.startsWith('conta:') && JSON.parse(v).email === email) return JSON.parse(v).dados || {}; return {}; };
function celular(ini) {
  const m = new Map(Object.entries(ini || {}).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  const w = { localStorage: { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }, crypto: webcrypto };
  vm.runInNewContext(COD, { window: w, console, JSON, Math, Date, Promise, Uint8Array, fetch: (u, o) => tratar(new Request(u, o), env) });
  const c = { m, ler: k => JSON.parse(m.get(k) || 'null'), SP: w.SpotPerfil };
  c.entrar = async email => { for (const k of [...mapa.keys()]) if (/^(cod|codt|lim):/.test(k)) mapa.delete(k); await w.SpotPerfil.pedirCodigo(email); return w.SpotPerfil.entrar(email, /(\d{6})/.exec(emails[emails.length - 1].subject)[1]); };
  return c;
}
const J = t => JSON.parse(t || 'null'), ids = l => (l || []).map(x => x.id).join(), vals = l => (l || []).map(x => x.valor).join();
const D = 864e5, T0 = Date.now() - 30 * D;
const casa = { id: 'v1', tipo: 'pagar', lado: 'paga', valor: 300000, data: '2027-02-10', desc: 'Casa', em: T0 }, viagem = { id: 'v2', tipo: 'viagem', lado: 'paga', valor: 2000, data: '2027-05-01', em: T0 };
const CONTA = { 'spot-perfil': { lado: 'paga', objetivo: 'imovel', valor: 0, em: T0 }, 'spot-vencs': [casa, viagem], 'spot-alertas': [{ valor: 5.4, dir: 'abaixo' }], 'spot-nome': 'Ana' };
const RESPONDEU = { 'spot-perfil': { lado: 'recebe', valor: 0, em: Date.now() }, 'spot-vencs': [{ id: 'v9', origem: 'inicio', tipo: 'receber', lado: 'recebe', valor: 5000, data: '2027-01-20', em: Date.now() }], 'spot-alertas': [{ valor: 5.9, dir: 'acima' }] };

const a = celular(CONTA); await a.entrar('ana@teste.com');
ok(ids(J(guardado('ana@teste.com')['spot-vencs'])) === 'v1,v2', 'o primeiro celular guarda tudo na conta');
let b = celular(), j = await b.entrar('ana@teste.com');
ok(j.restaurou && ids(b.ler('spot-vencs')) === 'v1,v2' && b.m.get('spot-nome') === 'Ana', 'celular vazio recebe a conta como estava');

// só o lado respondido na entrada: era o bastante para apagar tudo
b = celular({ 'spot-perfil': { lado: 'acompanha', valor: 0 } }); j = await b.entrar('ana@teste.com');
let g = guardado('ana@teste.com');
ok(j.restaurou && ids(b.ler('spot-vencs')) === 'v1,v2' && (b.ler('spot-perfil') || {}).lado === 'paga' && vals(b.ler('spot-alertas')) === '5.4', 'quem só respondeu a entrada recebe o perfil, as contas e o alerta da conta');
ok(ids(J(g['spot-vencs'])) === 'v1,v2' && (J(g['spot-perfil']) || {}).lado === 'paga' && vals(J(g['spot-alertas'])) === '5.4', 'e a conta continua inteira no servidor');

// anotou uma conta e um alerta antes de entrar: somam
b = celular(RESPONDEU); j = await b.entrar('ana@teste.com'); g = guardado('ana@teste.com');
ok(ids(b.ler('spot-vencs')) === 'v1,v2,v9' && vals(b.ler('spot-alertas')) === '5.4,5.9' && (b.ler('spot-perfil') || {}).lado === 'paga', 'o que foi anotado neste celular se soma ao que estava na conta');
ok(ids(J(g['spot-vencs'])) === 'v1,v2,v9' && vals(J(g['spot-alertas'])) === '5.4,5.9', 'e a soma vai para o servidor');
// a mesma conta anotada de novo num celular novo não dobra o total
b = celular({ 'spot-vencs': [{ ...viagem, id: 'v77' }], 'spot-alertas': [{ valor: 5.4, dir: 'abaixo' }] }); await b.entrar('ana@teste.com');
ok(ids(b.ler('spot-vencs')) === 'v1,v2,v9' && vals(b.ler('spot-alertas')) === '5.4,5.9', 'conta e alerta repetidos entram uma vez só');

// a mesma pessoa saiu, mudou o valor e voltou
await b.SP.sair(); let l = b.ler('spot-vencs'); l[0].valor = 250000; l[0].editadoEm = Date.now(); b.m.set('spot-vencs', JSON.stringify(l)); await b.entrar('ana@teste.com');
ok(b.ler('spot-vencs')[0].valor === 250000 && /250000/.test(guardado('ana@teste.com')['spot-vencs']), 'saiu, mudou o valor e voltou: vale a mudança mais nova');
const velho = celular(CONTA); await velho.entrar('ana@teste.com');
ok(velho.ler('spot-vencs')[0].valor === 250000, 'celular atrasado recebe a mudança feita em outro');

// conta nova: vale o que está no celular
b = celular(RESPONDEU); j = await b.entrar('caio@teste.com');
ok(!j.restaurou && ids(b.ler('spot-vencs')) === 'v9' && /v9/.test(guardado('caio@teste.com')['spot-vencs']), 'conta nova guarda o que a pessoa acabou de anotar');
await celular({ 'spot-nome': 'Duda' }).entrar('duda@teste.com'); b = celular(RESPONDEU); await b.entrar('duda@teste.com');
ok((b.ler('spot-perfil') || {}).lado === 'recebe' && ids(b.ler('spot-vencs')) === 'v9' && b.m.get('spot-nome') === 'Duda', 'conta só com o nome: o perfil é o do celular e o nome volta');
console.log(falhas ? falhas + ' FALHA(S)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
