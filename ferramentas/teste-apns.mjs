// Teste dos avisos do app do iPhone (APNs) no servidor, com KV e Apple de mentira. Rodar: node ferramentas/teste-apns.mjs
import { tratar, enviar } from '../worker/src/index.js';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const mapa = new Map();
const KV = {
  get: async (k, t) => { const v = mapa.get(k); return v == null ? null : t === 'json' ? JSON.parse(v.v) : v.v; },
  put: async (k, v, o) => { mapa.set(k, { v, m: o && o.metadata }); }, delete: async (k) => { mapa.delete(k); },
  list: async () => ({ keys: [...mapa.keys()].map((name) => ({ name, metadata: mapa.get(name).m })), list_complete: true }),
  getWithMetadata: async (k) => { const x = mapa.get(k); return x ? { value: x.v, metadata: x.m } : { value: null, metadata: null }; }
};
const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const der = Buffer.from(await crypto.subtle.exportKey('pkcs8', par.privateKey)).toString('base64');
const p8 = '-----BEGIN PRIVATE KEY-----\n' + der.match(/.{1,64}/g).join('\n') + '\n-----END PRIVATE KEY-----';
const pedidos = [];
let resposta = () => new Response('', { status: 200 });
const fake = async (url, o) => { pedidos.push({ url, o }); return resposta(); };
const env = { INSCRICOES: KV, APNS_KEY_P8: p8, APNS_KEY_ID: 'ABC123DEFG', APNS_TEAM_ID: 'TEAM123456', APNS_TOPIC: 'br.com.mesadecambio.spot', APP_URL: 'https://app.mesadecambio.com.br/app/' };
async function post(path, body) { const r = await tratar(new Request('https://x' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://app.mesadecambio.com.br' }, body: JSON.stringify(body) }), env); return [r.status, await r.json()]; }
const token = 'a1'.repeat(32);

let [s, j] = await post('/inscrever', { sub: { apns: 'nao-hex' }, alertas: [] }); ok(s === 400, 'token inválido recusado');
[s, j] = await post('/inscrever', { sub: { apns: token, amb: 's' }, alertas: [{ valor: 6.2, dir: 'acima' }], textos: true });
ok(s === 200 && j.ok && j.alertas.length === 1, 'inscreve o iPhone com alerta');
const ep = 'apns:s:' + token;
[s, j] = await post('/estado', { endpoint: ep }); ok(s === 200 && j.inscrito && j.textos === true, 'estado do iPhone lido pelo endpoint apns');
[s, j] = await post('/inscrever', { sub: { apns: token, amb: 's' }, alertas: [{ valor: 6.2, dir: 'acima' }], textos: true }); ok(s === 200, 'inscrever igual de novo não quebra');

const sub = { endpoint: ep, apns: token, amb: 's' };
let st = await enviar(env, sub, { titulo: '$pot', corpo: 'O dólar chegou em R$ 6,20.', tag: 'alerta', ttl: 600 }, fake);
const p = pedidos.at(-1);
ok(st === 200 && p.url === 'https://api.sandbox.push.apple.com/3/device/' + token, 'manda para o sandbox da Apple');
ok(p.o.headers['apns-topic'] === 'br.com.mesadecambio.spot' && p.o.headers['apns-push-type'] === 'alert', 'cabeçalhos da Apple');
const [h, c, sig] = p.o.headers.authorization.replace('bearer ', '').split('.');
const cab = JSON.parse(Buffer.from(h, 'base64url')), corpo = JSON.parse(Buffer.from(c, 'base64url'));
ok(cab.alg === 'ES256' && cab.kid === 'ABC123DEFG' && corpo.iss === 'TEAM123456', 'JWT com chave e equipe');
const valida = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, par.publicKey, Buffer.from(sig, 'base64url'), new TextEncoder().encode(h + '.' + c));
ok(valida, 'assinatura ES256 confere');
const b = JSON.parse(p.o.body); ok(b.aps.alert.title === '$pot' && b.aps.alert.body.includes('6,20') && b.url === env.APP_URL, 'corpo da notificação');
ok(b.aps.category === 'spot-preco', 'aviso de preço leva a categoria do Apple Watch');
await enviar(env, { ...sub, amb: 'p' }, { titulo: 'x', corpo: 'y' }, fake); ok(pedidos.at(-1).url.startsWith('https://api.push.apple.com/'), 'produção vai para api.push.apple.com');
ok(!('category' in JSON.parse(pedidos.at(-1).o.body).aps), 'os outros avisos vão sem a categoria de preço');
resposta = () => new Response('{"reason":"BadDeviceToken"}', { status: 400 });
st = await enviar(env, sub, { titulo: 'x', corpo: 'y' }, fake); ok(st === 410, 'token ruim vira inscrição morta');
st = await enviar({ ...env, APNS_KEY_P8: '' }, sub, { titulo: 'x', corpo: 'y' }, fake); ok(st === 503, 'sem a chave da Apple não envia');
[s, j] = await post('/cancelar', { endpoint: ep }); [s, j] = await post('/estado', { endpoint: ep }); ok(!j.inscrito, 'cancelar apaga o iPhone');
console.log(falhas ? falhas + ' falha(s)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
