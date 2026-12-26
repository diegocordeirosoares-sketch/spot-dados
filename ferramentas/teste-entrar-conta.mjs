// 26/12 (item 1 da análise dos fluxos): entrar com o e-mail num celular que já tinha respondido a entrada gravava por cima
// dos dados da conta, e a pessoa perdia o objetivo, os alertas e o histórico. Agora a conta manda e o que era do celular vai
// para o histórico. Servidor de verdade (worker/src), com KV e e-mail de mentira, e o lib/spot-perfil.js da versão de teste.
// Uso: node ferramentas/teste-entrar-conta.mjs
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import { fileURLToPath } from 'url'; import { webcrypto } from 'crypto';
import { tratar } from '../worker/src/index.js';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), COD = fs.readFileSync(path.join(RAIZ, 'app-previa/lib/spot-perfil.js'), 'utf8');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const mapa = new Map(), emails = [];
const KV = { get: async (k, t) => { const v = mapa.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => { mapa.set(k, String(v)); }, delete: async k => { mapa.delete(k); }, list: async () => ({ keys: [] }), getWithMetadata: async () => null };
const env = { INSCRICOES: KV, RESEND_API_KEY: 're_teste', FETCH: async (u, o) => { emails.push(JSON.parse(o.body)); return new Response('{}', { status: 200 }); } };
const guardado = email => { for (const [k, v] of mapa) if (k.startsWith('conta:') && JSON.parse(v).email === email) return JSON.parse(v).dados || {}; return {}; };
// um celular: memória própria e o SpotPerfil de verdade falando com o servidor
function celular(ini) {
  const m = new Map(Object.entries(ini || {}).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  const w = { localStorage: { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }, crypto: webcrypto };
  vm.runInNewContext(COD, { window: w, console, JSON, Math, Date, Promise, Uint8Array, fetch: (u, o) => tratar(new Request(u, o), env) });
  const c = { m, ler: k => JSON.parse(m.get(k) || 'null'), SP: w.SpotPerfil };
  c.entrar = async email => { for (const k of [...mapa.keys()]) if (/^(cod|codt|lim):/.test(k)) mapa.delete(k); await w.SpotPerfil.pedirCodigo(email); return w.SpotPerfil.entrar(email, /(\d{6})/.exec(emails[emails.length - 1].subject)[1]); };
  return c;
}
const D = 864e5, T0 = Date.now() - 30 * D;
const casa = { id: 'v1', tipo: 'pagar', lado: 'paga', valor: 300000, data: '2027-02-10', desc: 'Casa Miami', obj: 'imovel', em: T0, editadoEm: T0 + D }, velha = { id: 'v0', tipo: 'viagem', lado: 'paga', valor: 2000, data: '2026-05-01', obj: 'viagem', em: T0 - 9 * D, fim: T0 };
const CONTA = { 'spot-perfil': { quem: 'pessoa', lado: 'paga', objetivo: 'imovel', valor: 0, conta: 'v1', em: T0 }, 'spot-vencs': [velha, casa], 'spot-alertas': [{ valor: 5.4, dir: 'abaixo', criadoEm: T0 }], 'spot-nome': 'Ana' };
const nova = { id: 'v9', origem: 'entrada', tipo: 'receber', lado: 'recebe', valor: 5000, data: '', obj: 'recebe', em: Date.now() };
const RESPONDEU = { 'spot-perfil': { quem: 'pessoa', lado: 'recebe', objetivo: 'recebe', valor: 0, conta: 'v9', em: Date.now() }, 'spot-vencs': [nova], 'spot-alertas': [{ valor: 5.9, dir: 'acima', criadoEm: Date.now() }] };

const a = celular(CONTA); await a.entrar('ana@teste.com');
ok(/Casa Miami/.test(guardado('ana@teste.com')['spot-vencs']), 'o primeiro celular guarda tudo na conta');

let b = celular(), j = await b.entrar('ana@teste.com');
ok(j.restaurou && b.ler('spot-vencs').length === 2 && b.m.get('spot-nome') === 'Ana', 'celular vazio recebe a conta como estava');

// o erro: respondeu a entrada antes de entrar
b = celular(RESPONDEU); j = await b.entrar('ana@teste.com');
let v = b.ler('spot-vencs'), p = b.ler('spot-perfil'), g = guardado('ana@teste.com');
ok(j.restaurou && p.conta === 'v1' && p.objetivo === 'imovel' && !v.find(x => x.id === 'v1').fim, 'quem já tinha respondido a entrada volta para o objetivo da conta');
ok(JSON.stringify(b.ler('spot-alertas').map(x => x.valor)) === '[5.4]', 'com o alerta da conta, e só ele');
ok(v.length === 3 && v[2].id === 'v9' && v[2].fim > 0 && v[2].alertas[0] === 5.9, 'o que foi anotado neste celular fica no histórico, com o alerta que tinha');
ok(/Casa Miami/.test(g['spot-vencs']) && JSON.parse(g['spot-perfil']).conta === 'v1' && JSON.parse(g['spot-alertas'])[0].valor === 5.4, 'e a conta continua inteira no servidor');

// conta sem alerta: o alerta do celular não fica valendo para o objetivo errado
const semAl = { ...CONTA }; delete semAl['spot-alertas']; await celular(semAl).entrar('bia@teste.com');
b = celular(RESPONDEU); await b.entrar('bia@teste.com'); ok(b.ler('spot-alertas') === null && b.ler('spot-vencs')[2].alertas[0] === 5.9, 'conta sem alerta: o daqui sai junto com o objetivo daqui');

// conta nova ou sem objetivo: vale o que está no celular
b = celular(RESPONDEU); j = await b.entrar('caio@teste.com');
ok(!j.restaurou && b.ler('spot-perfil').conta === 'v9' && /v9/.test(guardado('caio@teste.com')['spot-vencs']), 'conta nova guarda o que a pessoa acabou de anotar');
await celular({ 'spot-nome': 'Duda' }).entrar('duda@teste.com'); b = celular(RESPONDEU); j = await b.entrar('duda@teste.com');
ok(!j.restaurou && b.ler('spot-perfil').conta === 'v9' && b.m.get('spot-nome') === 'Duda', 'conta só com o nome: o objetivo é o do celular e o nome volta');

// só acompanha: também é uma resposta, e a conta com objetivo manda
b = celular({ 'spot-perfil': { lado: 'acompanha', objetivo: 'acompanha', valor: 0, conta: 'nenhuma', em: Date.now() } }); j = await b.entrar('ana@teste.com');
ok(j.restaurou && b.ler('spot-perfil').conta === 'v1', 'quem tinha marcado "só acompanho" também recebe a conta de volta');

// a mesma pessoa saiu, mudou o valor e entrou de novo no mesmo celular: o mais novo é o daqui
await a.SP.sair(); const l = a.ler('spot-vencs'); l[1].valor = 250000; l[1].editadoEm = Date.now(); a.m.set('spot-vencs', JSON.stringify(l)); j = await a.entrar('ana@teste.com');
ok(!j.restaurou && a.ler('spot-vencs')[1].valor === 250000 && /250000/.test(guardado('ana@teste.com')['spot-vencs']), 'saiu, mudou o valor e voltou no mesmo celular: vale a mudança mais nova');
// o mesmo, mas a mudança mais nova está na conta (feita em outro celular)
const velho = celular({ ...CONTA, 'spot-vencs': [velha, casa] }); j = await velho.entrar('ana@teste.com');
ok(j.restaurou && velho.ler('spot-vencs').find(x => x.id === 'v1').valor === 250000 && velho.ler('spot-vencs').every(x => x.id !== 'v1' || !x.fim), 'celular atrasado recebe a mudança feita em outro');
console.log(falhas ? falhas + ' FALHA(S)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
