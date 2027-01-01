// Servidor de avisos do $pot (Fase 3, 05/12/2026).
// Guarda quem quer receber aviso com o app fechado (KV INSCRICOES) e, a cada 5 minutos:
//  - confere o dólar e avisa quem pediu alerta de preço (dias úteis, 9h às 18h30 de Brasília);
//  - confere os textos e o áudio do Diego (diego.json) e avisa quem pediu.
// O aviso usa Web Push (RFC 8030/8291/8292) só com WebCrypto, sem biblioteca externa.

import { tratarConta } from './conta.js';
import { listarContatos } from './admin.js';
import { consultaGuardada, ptaxMoeda } from './consulta.js';

const ORIGENS = ['https://app.mesadecambio.com.br', 'https://diegocordeirosoares-sketch.github.io'];
const SERVICOS_PUSH = /^(fcm\.googleapis\.com|android\.googleapis\.com|web\.push\.apple\.com|[a-z0-9.-]+\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)$/;
const URL_DOLAR = 'https://economia.awesomeapi.com.br/json/last/USD-BRL';
// 07/12: a AwesomeAPI responde 429 (cota) para os IPs da Cloudflare; o Yahoo (BRL=X) entra como reserva e também
// preenche a linha do dia de 5 em 5 minutos desde as 9h quando o servidor ficou sem gravar.
const URL_YAHOO = 'https://query1.finance.yahoo.com/v8/finance/chart/BRL=X?interval=5m&range=1d';
import { liberado } from './trava.js';
import { conferirCaro, completar } from './caro.js';
const URL_ANO = 'https://raw.githubusercontent.com/diegocordeirosoares-sketch/spot-dados/main/historico/ano.json';
const URL_HOJE = 'https://raw.githubusercontent.com/diegocordeirosoares-sketch/spot-dados/main/hoje.json';
// 14/12 (Diego): título dos avisos de texto novo, áudio novo e vários textos juntos (o corpo segue com o título, ex.: "Fechamento do câmbio - 14/12")
export const TITULO_AVISO = 'Mesa de Câmbio • $pot avisa';
const URL_DIEGO = 'https://raw.githubusercontent.com/diegocordeirosoares-sketch/spot-dados/main/diego.json';
const URL_VIDEOS = 'https://raw.githubusercontent.com/diegocordeirosoares-sketch/spot-dados/main/videos.json';

// 15/12 (Diego): para não incomodar, só estes viram aviso no topo do celular. O resto (agenda, dados, textos avulsos,
// "por que caiu/subiu") continua no $pot e no app, sem aviso. Alertas de taxa (do usuário e da escada) seguem à parte.
export const AVISA_COPOM_FED = true; // decisão de juros do Copom e do Fed no dia (escolha do Diego)
export function viraAviso(x) {
  if (x.audio || x.video) return true;
  const tipo = String(x.tipo || ''), tit = String(x.titulo || '');
  if (tipo === 'expectativa' || tipo === 'vies' || tipo === 'fechamento') return true;
  if (!tipo || tipo === 'texto' || tipo === 'outro') {
    if (/^\W*(expectativa do d[oó]lar|vi[eé]s para a abertura|fechamento do c[aâ]mbio)/i.test(tit)) return true;
  }
  if (AVISA_COPOM_FED && tipo !== 'expectativa-dado' && tipo !== 'agenda' && /\b(copom|fed|fomc)\b/i.test(tit) && !/\bata\b|expectativa/i.test(tit)) return true;
  return false;
}
const MAX_ALERTAS = 4;

// ---------------------------------------------------------------- utilidades
const te = new TextEncoder();
function b64u(buf) {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function deB64u(s) {
  s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
  const bin = atob(s), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function juntar(...partes) {
  const n = partes.reduce((t, p) => t + p.length, 0), out = new Uint8Array(n); let o = 0;
  for (const p of partes) { out.set(p, o); o += p.length; }
  return out;
}
async function sha256hex(txt) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(txt)));
  return Array.from(h).map((x) => x.toString(16).padStart(2, '0')).join('');
}
async function hkdf(salt, ikm, info, tam) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, tam * 8));
}
function num(v, casas) { return Number(v).toFixed(casas).replace('.', ','); }

// ---------------------------------------------------------------- Web Push
async function chaveVapid(env) {
  const pub = deB64u(env.VAPID_PUBLIC_KEY);
  const jwk = { kty: 'EC', crv: 'P-256', d: env.VAPID_PRIVATE_KEY, x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), ext: true };
  return crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
}
async function jwtVapid(env, aud) {
  const cab = b64u(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const corpo = b64u(te.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.VAPID_SUBJECT })));
  const k = await chaveVapid(env);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(cab + '.' + corpo));
  return cab + '.' + corpo + '.' + b64u(sig);
}
// cifra a mensagem para o aparelho (RFC 8291, aes128gcm, um registro só)
export async function cifrar(sub, texto) {
  const uaPub = deB64u(sub.keys.p256dh), auth = deB64u(sub.keys.auth);
  const local = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', local.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const segredo = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, local.privateKey, 256));
  const ikm = await hkdf(auth, segredo, juntar(te.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const claro = juntar(te.encode(texto), new Uint8Array([2]));
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, claro));
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return juntar(salt, rs, new Uint8Array([asPub.length]), asPub, cifrado);
}
// devolve o status HTTP do serviço de push (201 = entregue; 404/410 = inscrição morta)
async function registrar(env, item) {
  try {
    const l = (await env.INSCRICOES.get('log:push', 'json')) || [];
    l.unshift({ em: new Date().toISOString(), ...item }); await env.INSCRICOES.put('log:push', JSON.stringify(l.slice(0, 30)));
  } catch (e) {}
}
// ---------------------------------------------------------------- APNs (app do iPhone, 09/12/2026)
// O app nativo do iPhone não usa Web Push: manda o token do aparelho e o servidor fala direto com a Apple.
// Segredo APNS_KEY_P8 (conteúdo do .p8) e variáveis APNS_KEY_ID, APNS_TEAM_ID e APNS_TOPIC. Sem eles, não envia.
let tokApns = null;
async function jwtApns(env) {
  if (tokApns && tokApns.kid === env.APNS_KEY_ID && Date.now() - tokApns.em < 40 * 60e3) return tokApns.t;
  const pem = String(env.APNS_KEY_P8).replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const k = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const cab = b64u(te.encode(JSON.stringify({ alg: 'ES256', kid: env.APNS_KEY_ID })));
  const corpo = b64u(te.encode(JSON.stringify({ iss: env.APNS_TEAM_ID, iat: Math.floor(Date.now() / 1000) })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(cab + '.' + corpo));
  tokApns = { t: cab + '.' + corpo + '.' + b64u(sig), em: Date.now(), kid: env.APNS_KEY_ID };
  return tokApns.t;
}
// 25/12: o aviso de preço leva a categoria, para o Apple Watch mostrar a conta e o botão "Falar com a Mesa"
export async function enviarApns(env, sub, msg, fetcher = fetch) {
  if (!env.APNS_KEY_P8 || !env.APNS_KEY_ID || !env.APNS_TEAM_ID) return 503;
  let jwt; try { jwt = await jwtApns(env); } catch (e) { await registrar(env, { host: 'apns', etapa: 'chave APNs', erro: String(e && e.message || e) }); throw e; }
  const host = sub.amb === 's' ? 'api.sandbox.push.apple.com' : 'api.push.apple.com';
  const cab = {
    authorization: 'bearer ' + jwt, 'apns-topic': env.APNS_TOPIC || 'br.com.mesadecambio.spot', 'apns-push-type': 'alert', 'apns-priority': '10',
    'apns-expiration': String(Math.floor(Date.now() / 1000) + (msg.ttl || 3600)), 'content-type': 'application/json'
  };
  if (msg.tag) cab['apns-collapse-id'] = String(msg.tag).slice(0, 60);
  const r = await fetcher('https://' + host + '/3/device/' + sub.apns, {
    method: 'POST', headers: cab,
    body: JSON.stringify({ aps: { alert: { title: msg.titulo || '$pot', body: msg.corpo || '' }, sound: 'default', 'thread-id': msg.tag || 'spot', ...(msg.tag === 'alerta' ? { category: 'spot-preco' } : {}), ...(msg.corpoNome ? { 'mutable-content': 1 } : {}) }, url: msg.url || env.APP_URL, ...(msg.corpoNome ? { corpoNome: msg.corpoNome } : {}) })
  });
  let st = r.status;
  if (st >= 300 || msg.tag === 'teste') {
    let txt = ''; try { txt = (await r.text()).slice(0, 300); } catch (e) {}
    // token que a Apple não reconhece mais: tratar como inscrição morta (apagada pela rotina)
    if (st === 400 && /BadDeviceToken|DeviceTokenNotForTopic/.test(txt)) st = 410;
    await registrar(env, { host, tag: msg.tag || '', status: r.status, resposta: txt });
  }
  return st;
}

export async function enviar(env, sub, msg, fetcher = fetch) {
  if (sub && sub.apns) return enviarApns(env, sub, msg, fetcher);
  const u = new URL(sub.endpoint);
  let jwt, corpo;
  try { jwt = await jwtVapid(env, u.origin); } catch (e) { await registrar(env, { host: u.hostname, etapa: 'chave VAPID', erro: String(e && e.message || e) }); throw e; }
  try { corpo = await cifrar(sub, JSON.stringify(msg)); } catch (e) { await registrar(env, { host: u.hostname, etapa: 'cifrar', erro: String(e && e.message || e) }); throw e; }
  const r = await fetcher(sub.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/octet-stream', 'Content-Encoding': 'aes128gcm', TTL: String(msg.ttl || 3600), Urgency: 'high',
      Authorization: 'vapid t=' + jwt + ', k=' + env.VAPID_PUBLIC_KEY
    },
    body: corpo
  });
  if (r.status >= 300 || msg.tag === 'teste') {
    let txt = ''; try { txt = (await r.text()).slice(0, 300); } catch (e) {}
    await registrar(env, { host: u.hostname, tag: msg.tag || '', status: r.status, resposta: txt });
  }
  return r.status;
}

// ---------------------------------------------------------------- inscrições
function validarSub(s) {
  // app nativo do iPhone: token APNs em hexadecimal e ambiente (p = produção, s = sandbox)
  if (s && typeof s.apns === 'string') {
    if (!/^[0-9a-f]{64,200}$/i.test(s.apns)) return null;
    const amb = s.amb === 's' ? 's' : 'p';
    return { endpoint: 'apns:' + amb + ':' + s.apns.toLowerCase(), apns: s.apns.toLowerCase(), amb };
  }
  if (!s || typeof s.endpoint !== 'string' || !s.keys || typeof s.keys.p256dh !== 'string' || typeof s.keys.auth !== 'string') return null;
  let u; try { u = new URL(s.endpoint); } catch (e) { return null; }
  if (u.protocol !== 'https:' || !SERVICOS_PUSH.test(u.hostname)) return null;
  if (s.endpoint.length > 600 || s.keys.p256dh.length > 120 || s.keys.auth.length > 40) return null;
  return { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } };
}
// 31/12 (textos aprovados pelo Diego): o servidor não sabe o nome de ninguém. Manda a frase sem nome e o molde com {nome};
// quem escreve o nome é o celular, na chegada (ios/SpotAviso e app-previa/sw.js). O app da loja mostra a frase sem nome.
export function textoAlerta(x) {
  const c = Math.round(x.v * 1000) % 10 ? 3 : 2, r = 'R$ ' + num(x.v, c);
  if (x.d === 'acima') { const f = ' aos ' + r + ' que você marcou. Toque para ver o que mexeu no dia.'; return { corpo: 'Chegou' + f, corpoNome: '{nome}, o dólar chegou' + f }; }
  const f = 'Desceu aos ' + r + ' do seu alerta', z = '. Toque para ver como está o dia.'; return { corpo: f + z, corpoNome: f + ', {nome}' + z };
}
function validarAlertas(a) {
  if (!Array.isArray(a)) return [];
  // 06/12: no máximo 4, só valores possíveis (R$ 2 a R$ 15) e sem repetido
  const vistos = new Set();
  return a.slice(0, 20).map((x) => ({ v: Math.round(+(x && x.valor) * 1000) / 1000, d: x && x.dir === 'abaixo' ? 'abaixo' : 'acima' }))
    .filter((x) => Number.isFinite(x.v) && x.v >= 2 && x.v <= 15 && !vistos.has(x.v) && vistos.add(x.v))
    .slice(0, MAX_ALERTAS);
}
const chaveDe = async (endpoint) => 'i:' + (await sha256hex(endpoint)).slice(0, 40);
async function gravar(env, chave, meta) {
  if (JSON.stringify(meta).length > 1000) throw new Error('grande');
  await env.INSCRICOES.put(chave, '1', { metadata: meta });
}
async function todas(env) {
  const out = []; let cursor;
  do {
    const r = await env.INSCRICOES.list({ prefix: 'i:', cursor });
    r.keys.forEach((k) => k.metadata && out.push({ chave: k.name, meta: k.metadata }));
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  return out;
}

// ---------------------------------------------------------------- cotação de 15 em 15 segundos
// 16/12 (Diego: "mais rápida, como a investing.com"): o celular não pergunta mais à fonte direto (o serviço gratuito
// guardava a resposta 1 min e recusava o celular que consultava demais). Ele lê /dolar daqui a cada 15 s, e UM objeto
// (Durable Object "Cotacao") busca na fonte no máximo a cada 15 s no pregão, com a chave guardada como segredo
// COTACAO_CHAVE na Cloudflare (nunca no repositório). Fora do pregão, no máximo a cada 5 min; no fim de semana, 30 min.
// Conta: ~2.300 buscas por dia útil, umas 55 mil por mês, dentro das 100 mil grátis da chave.
// A resposta não diz o nome da fonte (Diego 16/12: o nome do serviço não aparece no app).
export function chaveCotacao(chave) { return chave ? { 'x-api-key': String(chave) } : {}; }
export function intervaloCotacao(agora = new Date()) {
  const h = horaBR(agora);
  if (h.dia === 0 || h.dia === 6) return 1800;
  return h.min >= 8 * 60 + 50 && h.min <= 18 * 60 + 30 ? 15 : 300;
}
// a resposta vai no mesmo formato que o app já lia ({ USDBRL: { bid, pctChange, low, high, create_date } }, hora de Brasília)
const numOk = (x) => { x = +x; return isFinite(x) && x > 0 ? x : null; };
function dataBR(seg) { return new Date(seg * 1000 - 3 * 3600e3).toISOString().slice(0, 19).replace('T', ' '); }
export async function buscarCotacao(env, fetcher = fetch) {
  try {
    const r = await fetcher(URL_DOLAR, { headers: { 'User-Agent': 'spot-avisos', Accept: 'application/json', ...chaveCotacao(env.COTACAO_CHAVE) } });
    if (!r.ok) throw new Error('cotacao ' + r.status);
    const q = ((await r.json()) || {}).USDBRL;
    if (!q || !(+q.bid > 1) || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(q.create_date || '')) throw new Error('cotacao invalida');
    const pc = +q.pctChange;
    return { bid: +q.bid, pctChange: isFinite(pc) ? pc : null, low: numOk(q.low), high: numOk(q.high), create_date: q.create_date };
  } catch (e) {
    try {
      const m = (await yahoo(fetcher)).meta || {}, v = +m.regularMarketPrice, ant = +m.chartPreviousClose;
      if (!(v > 1) || !(m.regularMarketTime > 0)) return null;
      return { bid: v, pctChange: ant > 1 ? (v / ant - 1) * 100 : null, low: numOk(m.regularMarketDayLow), high: numOk(m.regularMarketDayHigh), create_date: dataBR(m.regularMarketTime) };
    } catch (e2) { return null; }
  }
}
function faixaDe(l) { const a = l.filter((x) => x.d === 'acima').map((x) => x.v), b = l.filter((x) => x.d === 'abaixo').map((x) => x.v); return { a: a.length ? Math.min(...a) : 0, b: b.length ? Math.max(...b) : 0 }; }
// um só para todos os celulares: guarda a última cotação na memória e só busca de novo depois do intervalo
export class Cotacao {
  constructor(state, env) { this.env = env || {}; this.ult = null; this.t = 0; this.p = null; const m = new Map(); this.st = (state && state.storage) || { get: async (k) => m.get(k), put: async (k, v) => { m.set(k, v); } }; }
  // 31/12 (Diego: "senão não faz sentido o alerta"): o alerta de taxa conferido de minuto em minuto com o app fechado.
  // faixa = o menor "acima" e o maior "abaixo" entre todos os alertas. O minuto só abre a lista de aparelhos quando o preço
  // toca nela, porque a leitura da lista tem limite por dia. novo = alerta recém-criado (a lista leva até 1 min para mostrar).
  // sair = marca os que vão ser avisados e devolve só os que ainda não saíram: a lista atrasada não repete o aviso.
  async alertas(b, agora = Date.now()) {
    if (b.novo) { const n = ((await this.st.get('al:novos')) || []).filter((x) => agora - x.t < 180e3); n.push(...b.novo.map((x) => ({ v: x.v, d: x.d, t: agora }))); await this.st.put('al:novos', n.slice(-200)); }
    if (b.todos) await this.st.put('al:faixa', { ...faixaDe(b.todos), t: agora });
    if (b.sair) {
      const ja = (await this.st.get('al:ja')) || {}, livres = b.sair.filter((k) => !ja[k]);
      if (livres.length) { for (const k in ja) if (agora - ja[k] > 86400e3) delete ja[k]; livres.forEach((k) => { ja[k] = agora; }); await this.st.put('al:ja', ja); }
      return { livres };
    }
    if (!b.ver) return {};
    const f = await this.st.get('al:faixa'), n = ((await this.st.get('al:novos')) || []).filter((x) => agora - x.t < 11 * 60e3);
    // sem a faixa, ou com ela velha (a rodada de 5 min não veio), a lista é aberta por garantia
    return { faixa: f && agora - f.t < 11 * 60e3 ? faixaDe([...n, ...(f.a ? [{ v: f.a, d: 'acima' }] : []), ...(f.b ? [{ v: f.b, d: 'abaixo' }] : [])]) : null, cotacao: await this.pegar(new Date(agora)) };
  }
  async pegar(agora = new Date(), fetcher = this.env.FETCH || fetch) {
    if (this.t && agora.getTime() - this.t < intervaloCotacao(agora) * 1000) return this.ult;
    if (!this.p) this.p = buscarCotacao(this.env, fetcher).then((v) => { if (v) this.ult = v; this.t = agora.getTime(); }).finally(() => { this.p = null; });
    await this.p;
    return this.ult;
  }
  async fetch(req) {
    if (req && /\/alertas$/.test(new URL(req.url || req).pathname)) return new Response(JSON.stringify(await this.alertas(await req.json())), { headers: { 'Content-Type': 'application/json' } });
    const x = req && /\/moedas$/.test(new URL(req.url || req).pathname) ? { moedas: await (this.mo = this.mo || new Moedas(this.env)).pegar() } : { USDBRL: await this.pegar() };
    return new Response(JSON.stringify(x), { headers: { 'Content-Type': 'application/json' } });
  }
}

// 27/12 (Diego): as outras moedas da fita do alto da Agora (GET /moedas). Ficam à parte do /dolar, que o app da loja usa e
// não muda. Cada moeda é uma busca: se a fonte não tiver uma delas, só essa fica fora. 5 min no pregão, 30 min fora e
// 3 h no fim de semana, para somar com o dólar e caber na cota grátis do mês.
export const MOEDAS = ['EUR', 'CAD', 'GBP', 'AUD', 'AED'];
export function intervaloMoedas(agora = new Date()) { return { 15: 300, 300: 1800, 1800: 10800 }[intervaloCotacao(agora)]; }
export async function buscarMoeda(env, k, fetcher = fetch, agora = new Date()) {
  const vale = (v, pct, seg) => v > 0.05 && v < 100 && Math.abs(pct) < 15 && agora.getTime() / 1000 - seg < 5 * 86400;
  try {
    const r = await fetcher(URL_DOLAR.replace('USD-BRL', k + '-BRL'), { headers: { 'User-Agent': 'spot-avisos', Accept: 'application/json', ...chaveCotacao(env.COTACAO_CHAVE) } });
    if (!r.ok) throw new Error('moeda ' + r.status);
    const q = ((await r.json()) || {})[k + 'BRL'] || {}, seg = Date.parse(String(q.create_date).replace(' ', 'T') + '-03:00') / 1000;
    if (q.pctChange == null || !vale(+q.bid, +q.pctChange, seg)) throw new Error('moeda invalida');
    return { v: +q.bid, pct: +q.pctChange, em: q.create_date };
  } catch (e) {
    try {
      const m = (await yahoo(fetcher, URL_YAHOO.replace('BRL=X', k + 'BRL=X'))).meta || {}, v = +m.regularMarketPrice, pct = (v / +m.chartPreviousClose - 1) * 100;
      return vale(v, pct, +m.regularMarketTime) ? { v, pct, em: dataBR(m.regularMarketTime) } : null;
    } catch (e2) { return null; }
  }
}
export class Moedas {
  constructor(env) { this.env = env || {}; this.ult = {}; this.t = 0; this.p = null; }
  async pegar(agora = new Date(), fetcher = this.env.FETCH || fetch) {
    const T = agora.getTime(), ms = intervaloMoedas(agora) * 1000;
    if (!this.t || T - this.t >= ms) {
      if (!this.p) this.p = Promise.all(MOEDAS.map(async (k) => { const x = await buscarMoeda(this.env, k, fetcher, agora); if (x) this.ult[k] = { x, t: T }; })).then(() => { this.t = T; }).finally(() => { this.p = null; });
      await this.p;
    }
    // a que parou de responder some da fita depois de 4 buscas, em vez de ficar parada com preço velho
    const out = {}; MOEDAS.forEach((k) => { const g = this.ult[k]; if (g && T - g.t < 4 * ms) out[k] = g.x; });
    return out;
  }
}
let moedasLocal = null;
async function moedasAgora(env) {
  if (env.COTACAO) return (await (await env.COTACAO.get(env.COTACAO.idFromName('dolar')).fetch('https://cotacao/moedas')).json()).moedas || {};
  if (!moedasLocal || moedasLocal.env !== env) moedasLocal = new Moedas(env);
  return moedasLocal.pegar();
}
async function alertasNoObjeto(env, b, agora) {
  if (env.COTACAO) return (await env.COTACAO.get(env.COTACAO.idFromName('dolar')).fetch(new Request('https://cotacao/alertas', { method: 'POST', body: JSON.stringify(b) }))).json();
  if (!cotacaoLocal || cotacaoLocal.env !== env) cotacaoLocal = new Cotacao(null, env);
  return cotacaoLocal.alertas(b, agora ? agora.getTime() : Date.now());
}
let cotacaoLocal = null; // sem o objeto (testes), o próprio servidor guarda
async function cotacaoAgora(env) {
  if (env.COTACAO) {
    const r = await env.COTACAO.get(env.COTACAO.idFromName('dolar')).fetch('https://cotacao/dolar');
    return ((await r.json()) || {}).USDBRL || null;
  }
  if (!cotacaoLocal || cotacaoLocal.env !== env) cotacaoLocal = new Cotacao(null, env);
  return cotacaoLocal.pegar();
}

// ---------------------------------------------------------------- HTTP
function cors(req) {
  const o = req.headers.get('Origin') || '';
  const ok = ORIGENS.includes(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
  return { 'Access-Control-Allow-Origin': ok ? o : ORIGENS[0], 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
}
function json(req, obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(req) } });
}

export async function tratar(req, env) {
  const u = new URL(req.url);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  if (req.method === 'GET' && u.pathname === '/') return json(req, { ok: true, servico: 'spot-avisos' });
  // diagnóstico: quantos aparelhos inscritos e os últimos envios (sem endereço de aparelho nem chave)
  if (req.method === 'GET' && u.pathname === '/diag') {
    // 13/12 (auditoria): o detalhe (envios, inscritos, estado da chave) só com o cabeçalho x-diag igual ao segredo
    // DIAG_TOKEN. Sem ele responde só que está no ar (a publicação usa isso para conferir).
    if (!env.DIAG_TOKEN || req.headers.get('x-diag') !== env.DIAG_TOKEN) return json(req, { ok: true, servico: 'spot-avisos' });
    const l = (await env.INSCRICOES.get('log:push', 'json')) || [];
    const n = (await env.INSCRICOES.list({ prefix: 'i:' })).keys.length;
    const pub = env.VAPID_PUBLIC_KEY || '', priv = env.VAPID_PRIVATE_KEY || '';
    const ls = await env.INSCRICOES.get('log:serie', 'json');
    return json(req, { serie: ls, inscritos: n, chavePublica: pub.slice(0, 12) + '…', chavePrivada: priv ? priv.length + ' caracteres' + (/^[A-Za-z0-9_-]+$/.test(priv) ? '' : ' (com caractere estranho)') : 'faltando', ultimos: l });
  }
  // 06/12: linha do dólar no dia, gravada a cada 5 min pela rotina (o gráfico do app anda o dia todo)
  if (req.method === 'GET' && u.pathname === '/serie') {
    let dia = u.searchParams.get('dia');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dia || '')) dia = (await env.INSCRICOES.get('serie:ultimo')) || '';
    const pontos = dia ? (await env.INSCRICOES.get('serie:' + dia, 'json')) || [] : [];
    return json(req, { dia, pontos });
  }
  if (req.method === 'GET' && u.pathname === '/dolar') {
    const c = await cotacaoAgora(env);
    return c ? json(req, { USDBRL: c }) : json(req, { erro: 'sem cotação' }, 503);
  }
  if (req.method === 'GET' && u.pathname === '/moedas') return json(req, { moedas: await moedasAgora(env) });
  // 18/12 (Diego): PTAX parcial do dia (BC) e No Radar ao vivo para a tela Consulta; ?dia=AAAA-MM-DD traz a PTAX de outro dia
  if (req.method === 'GET' && u.pathname === '/consulta') {
    const dia = u.searchParams.get('dia');
    const c = await consultaGuardada(new Date(), env.FETCH || fetch, /^\d{4}-\d{2}-\d{2}$/.test(dia || '') ? dia : null);
    return json(req, c);
  }
  if (req.method === 'GET' && u.pathname === '/chave') return json(req, { publica: env.VAPID_PUBLIC_KEY });
  if (req.method !== 'POST') return json(req, { erro: 'não encontrado' }, 404);
  const ehConta = u.pathname.startsWith('/conta/');
  const teto = ehConta ? 16000 : 4000;
  if (+(req.headers.get('Content-Length') || 0) > teto) return json(req, { erro: 'grande' }, 413);
  // 13/12 (auditoria): pedido sem Content-Length (em partes) também tem teto
  let corpo; try { corpo = await req.arrayBuffer(); } catch (e) { return json(req, { erro: 'json' }, 400); }
  if (corpo.byteLength > teto) return json(req, { erro: 'grande' }, 413);
  let b; try { b = JSON.parse(new TextDecoder().decode(corpo)); } catch (e) { return json(req, { erro: 'json' }, 400); }
  if (!b || typeof b !== 'object') return json(req, { erro: 'json' }, 400);
  // 07/12: perfil com e-mail e código (worker/src/conta.js)
  if (ehConta) {
    const r = await tratarConta(u.pathname, b, env, req.headers.get('CF-Connecting-IP') || '', env.FETCH || fetch);
    return json(req, r[0], r[1]);
  }

  // 15/12: área Contatos do gerencial (worker/src/admin.js), só com a chave do GitHub do Diego
  if (u.pathname === '/admin/contatos') {
    const r = await listarContatos(b, env, req.headers.get('CF-Connecting-IP') || '', env.FETCH || fetch);
    return json(req, r[0], r[1]);
  }

  if (u.pathname === '/inscrever') {
    const sub = validarSub(b.sub); if (!sub) return json(req, { erro: 'inscrição inválida' }, 400);
    const chave = await chaveDe(sub.endpoint);
    const meta = { s: sub, a: validarAlertas(b.alertas), t: b.textos ? 1 : 0, u: Date.now() };
    // 21/12: p = aparelho na versão de teste (/app-previa/, TestFlight). O app da loja não manda e fica sem.
    if (b.previa === true) meta.p = 1;
    // 06/12: travas. Nada mudou = não grava de novo (poupa o limite diário do KV);
    // aviso de teste no máximo 1 por minuto por aparelho.
    const antes = await env.INSCRICOES.getWithMetadata(chave);
    const m0 = antes && antes.metadata;
    const igual = m0 && m0.t === meta.t && !!m0.p === !!meta.p && JSON.stringify(m0.a || []) === JSON.stringify(meta.a) && m0.s && (sub.apns ? m0.s.endpoint === sub.endpoint : m0.s.keys && m0.s.keys.auth === sub.keys.auth);
    const testeRecente = m0 && m0.u && Date.now() - m0.u < 60000;
    if (!igual) { try { await gravar(env, chave, meta); } catch (e) { return json(req, { erro: 'grande' }, 413); } }
    if (!igual && meta.a.length) { try { await alertasNoObjeto(env, { novo: meta.a }); } catch (e) {} }
    let teste = null;
    if (b.testar && !testeRecente) { try { teste = await enviar(env, sub, { titulo: '$pot', corpo: 'Pronto. Vou te avisar por aqui, mesmo com o app fechado.', url: env.APP_URL, tag: 'teste', ttl: 600 }); } catch (e) { teste = 'erro'; } }
    return json(req, { ok: true, teste, alertas: meta.a.map((x) => ({ valor: x.v, dir: x.d })), textos: !!meta.t });
  }
  if (u.pathname === '/estado') {
    if (typeof b.endpoint !== 'string') return json(req, { erro: 'endpoint' }, 400);
    const r = await env.INSCRICOES.getWithMetadata(await chaveDe(b.endpoint));
    if (!r || !r.metadata) return json(req, { inscrito: false });
    // 21/12: as duas versões perguntam isto ao abrir. Quem trocou o TestFlight pelo app da loja (o token é o mesmo)
    // perde a marca de teste aqui; quem já estava na versão de teste ganha.
    if (!!r.metadata.p !== (b.previa === true)) {
      const meta = { ...r.metadata }; if (b.previa === true) meta.p = 1; else delete meta.p;
      try { await gravar(env, await chaveDe(b.endpoint), meta); } catch (e) {}
    }
    return json(req, { inscrito: true, alertas: (r.metadata.a || []).map((x) => ({ valor: x.v, dir: x.d })), textos: !!r.metadata.t });
  }
  if (u.pathname === '/cancelar') {
    if (typeof b.endpoint !== 'string') return json(req, { erro: 'endpoint' }, 400);
    await env.INSCRICOES.delete(await chaveDe(b.endpoint));
    return json(req, { ok: true });
  }
  return json(req, { erro: 'não encontrado' }, 404);
}

// ---------------------------------------------------------------- rotina de 5 em 5 minutos
function horaBR(d) { const b = new Date(d.getTime() - 3 * 3600e3); return { dia: b.getUTCDay(), min: b.getUTCHours() * 60 + b.getUTCMinutes() }; }

async function pegarJSON(url, fetcher, extra) {
  const r = await fetcher(url, { headers: { 'User-Agent': 'spot-avisos', Accept: 'application/json', ...(extra || {}) }, cf: { cacheTtl: 60 } });
  if (!r.ok) throw new Error(url + ' ' + r.status);
  return r.json();
}

async function yahoo(fetcher, url = URL_YAHOO) {
  const r = await fetcher(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; spot-avisos)', Accept: 'application/json' }, cf: { cacheTtl: 60 } });
  if (!r.ok) throw new Error('yahoo ' + r.status);
  const res = ((await r.json()).chart || {}).result; if (!res || !res[0]) throw new Error('yahoo vazio');
  return res[0];
}
// 31/12 (Diego: "Aceitar dólar acima 3%", e "Sim" para o servidor): num dia forte o preço era tratado como erro, a linha do dia
// parava e o aviso com o app fechado não saía. A mesma regra do app: até 3% da última cotação da Mesa entra direto; de 3% a 15%,
// entra se a variação que a fonte informa ou a leitura anterior (até 20 min) confirma, com 1% de folga; acima de 15% é erro.
export function aceitaDolar(v, ref, pct, antes) {
  const x = ref ? Math.abs(v / ref - 1) : 0; if (x <= 0.03) return true; if (!(x <= 0.15)) return false;
  return [Number.isFinite(pct) ? ref * (1 + pct / 100) : 0, antes].some((y) => y > 1 && Math.abs(y / v - 1) < 0.01);
}
async function dolarAgora(fetcher, info, chave, env, agora = new Date()) {
  let v = null, pct = null;
  try { const q = (await pegarJSON(URL_DOLAR, fetcher, chaveCotacao(chave))).USDBRL; v = +q.bid; pct = q.pctChange == null || q.pctChange === '' ? null : +q.pctChange; if (info) info.fonte = 'AwesomeAPI'; }
  catch (e) {
    if (info) info.erro = e.message;
    const y = await yahoo(fetcher), ant = +y.meta.chartPreviousClose; v = +y.meta.regularMarketPrice; pct = ant > 1 ? (v / ant - 1) * 100 : null; if (info) { info.fonte = 'Yahoo'; info.y = y; }
  }
  return confirmarDolar(v, pct, fetcher, info, env, agora);
}
async function confirmarDolar(v, pct, fetcher, info, env, agora) {
  if (!(v > 1)) return null;
  let ref = 0; try { const h = await pegarJSON(URL_HOJE, fetcher); ref = +(h.cotacao && (h.cotacao.valor || h.cotacao.fechamentoAnterior)) || 0; } catch (e) {}
  if (!ref || aceitaDolar(v, ref, pct, null)) return v;
  // sem a variação da fonte: a leitura fica guardada para a próxima rodada poder confirmar. Só grava de novo quando ela mudou
  // mais de 1% ou tem mais de 4 min, porque a gravação também tem limite por dia
  let g = null, antes = null;
  try { g = await env.INSCRICOES.get('dolar:forte', 'json'); const dt = g ? agora - new Date(g.em) : 0; if (dt >= 40e3 && dt <= 20 * 60e3) antes = +g.v; } catch (e) {}
  if (!g || agora - new Date(g.em) > 4 * 60e3 || Math.abs(g.v / v - 1) >= 0.01) { try { await env.INSCRICOES.put('dolar:forte', JSON.stringify({ v, em: agora.toISOString() }), { expirationTtl: 3600 }); } catch (e) {} }
  if (aceitaDolar(v, ref, pct, antes)) return v;
  if (info) info.erro = 'fora da faixa, sem confirmação'; return null;
}
// pontos de 5 em 5 minutos do dia (Brasília), das 9h até agora, a partir da resposta do Yahoo
function pontosYahoo(y, dia) {
  const ts = y.timestamp || [], cl = (((y.indicators || {}).quote || [])[0] || {}).close || [], out = [];
  for (let i = 0; i < ts.length; i++) {
    if (!(cl[i] > 1)) continue;
    const b = new Date(ts[i] * 1000 - 3 * 3600e3), d = b.toISOString().slice(0, 10), hm = b.toISOString().slice(11, 16);
    if (d !== dia || hm < '09:00' || hm > '18:00') continue;
    out.push({ em: d + 'T' + hm + ':00-03:00', valor: Math.round(cl[i] * 10000) / 10000 });
  }
  return out;
}

async function entregar(env, lista, msg, fetcher, log) {
  let ok = 0;
  await Promise.all(lista.map(async (i) => {
    try {
      const st = await enviar(env, i.meta.s, msg, fetcher);
      if (st === 404 || st === 410) { i.morta = true; await env.INSCRICOES.delete(i.chave); } else if (st < 300) ok++;
      else log.push('push ' + st);
    } catch (e) { log.push('erro ' + e.message); }
  }));
  return ok;
}

async function avisarPreco(env, comAlerta, v, fetcher, log) {
  const id = (i, x) => [i.chave, x.d, x.v, i.meta.u || 0].join('|');
  const cand = comAlerta.map((i) => ({ i, batidos: i.meta.a.filter((x) => (x.d === 'acima' ? v >= x.v : v <= x.v)) })).filter((c) => c.batidos.length);
  if (!cand.length) return;
  let livres = null; try { livres = new Set((await alertasNoObjeto(env, { sair: cand.flatMap((c) => c.batidos.map((x) => id(c.i, x))) })).livres); } catch (e) { log.push('saiu: ' + e.message); }
  let n = 0;
  for (const { i, batidos } of cand) {
    if (livres && !batidos.some((x) => livres.has(id(i, x)))) continue; // já avisado: a lista ainda não mostrou a retirada
    const x = batidos[0];
    const msg = { titulo: 'Dólar a R$ ' + num(v, 3), ...textoAlerta(x), url: env.APP_URL, tag: 'alerta', ttl: 1800 };
    n += await entregar(env, [i], msg, fetcher, log);
    const resto = i.meta.a.filter((y) => !batidos.includes(y));
    if (!i.morta) { try { await gravar(env, i.chave, { ...i.meta, a: resto, u: Date.now() }); } catch (e) {} }
    i.meta = { ...i.meta, a: resto };
  }
  log.push('preço ' + v + ': ' + n + ' aviso(s)');
}
// 31/12: nos minutos entre uma rodada de 5 min e outra, só o alerta de taxa (dias úteis, 9h às 18h30). O preço vem do mesmo
// objeto que atende os celulares, que busca na fonte no máximo a cada 15 s: a conta de buscas do mês continua a mesma.
export async function rodadaMinuto(env, agora = new Date(), fetcher = fetch) {
  const log = [], h = horaBR(agora);
  if (h.dia < 1 || h.dia > 5 || h.min < 9 * 60 || h.min > 18 * 60 + 30) return log;
  try {
    const { faixa: f, cotacao: c } = await alertasNoObjeto(env, { ver: 1 }, agora);
    // preço parado há mais de 15 min não avisa ninguém (a mesma regra do app)
    if (!c || !(agora - new Date(String(c.create_date).replace(' ', 'T') + '-03:00') < 15 * 60e3)) return log;
    if (f && !(f.a && c.bid >= f.a) && !(f.b && c.bid <= f.b)) return log;
    const comAlerta = (await todas(env)).filter((i) => i.meta.a && i.meta.a.length);
    if (!comAlerta.length) return log;
    const v = await confirmarDolar(c.bid, c.pctChange, fetcher, undefined, env, agora);
    if (v) { await avisarPreco(env, comAlerta, v, fetcher, log); await alertasNoObjeto(env, { todos: comAlerta.flatMap((i) => i.meta.a) }, agora); }
  } catch (e) { log.push('minuto: ' + e.message); }
  return log;
}
export const rodada = (env, agora, fetcher = fetch) => (agora.getUTCMinutes() % 5 ? rodadaMinuto : rotina)(env, agora, fetcher);

export async function rotina(env, agora = new Date(), fetcher = fetch) {
  const log = [], h = horaBR(agora);
  let subs = null; const carregar = async () => subs || (subs = await todas(env));

  // 1) textos e áudio novos do Diego (o dia todo)
  try {
    const dg = await pegarJSON(URL_DIEGO, fetcher);
    // 13/12 (auditoria): título da notificação sem emoji (regra do Diego), mesmo se a rotina mandar
    const semEmoji = (x) => String(x || '').replace(/[\u{1F53B}\u{1F4C9}]/gu, '▼').replace(/[\u{1F53A}\u{1F4C8}]/gu, '▲').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
    // 13/12 (qualidade): texto retido pela trava ou fora do tom não vira aviso (nem fica marcado como visto) até ser validado
    // 14/12 (Diego): expectativa de um dado diz no título que é expectativa (igual ao app, SpotDados.tituloClaro)
    const tituloClaro = (t) => {
      const tit = String(t.titulo || ''), ehExp = t.tipo === 'expectativa-dado' || (t.tipo !== 'expectativa' && /^\W*expectativa\s*[-–·:]/i.test(String(t.texto || '')));
      if (!ehExp || /expectativa/i.test(tit)) return tit;
      return (tit.replace(/\s*[·\-–(]\s*(\d{1,2}h\d{0,2}|\d{1,2}:\d{2})\)?\s*$/i, '').trim() || 'Dado do dia') + ' · expectativa';
    };
    const itens = (dg.textos || []).filter(liberado).map((t) => ({ id: 't:' + t.id, titulo: semEmoji(tituloClaro(t)), em: t.publicadoEm || t.criadoEm, tipo: t.tipo, resumo: t.resumo, texto: t.texto }));
    if (dg.audio && dg.audio.id) itens.push({ id: 'a:' + dg.audio.id, titulo: dg.audio.titulo || 'Áudio do Diego', em: dg.audio.em, audio: true });
    // 15/12 (Diego): vídeo novo postado também avisa
    try {
      const vd = await pegarJSON(URL_VIDEOS, fetcher);
      for (const v of (vd && Array.isArray(vd.videos) ? vd.videos : [])) if (v && v.id) itens.push({ id: 'v:' + v.id, titulo: 'Vídeo: ' + semEmoji(v.titulo || 'vídeo novo'), em: v.em, video: true });
    } catch (e) { log.push('videos: ' + e.message); }
    const est = (await env.INSCRICOES.get('estado:diego', 'json')) || null;
    const vistos = new Set(est ? est.ids : []);
    const novos = itens.filter((x) => !vistos.has(x.id) && (!x.em || agora - new Date(x.em) < 6 * 3600e3));
    if (est && novos.length) {
      const quer = (await carregar()).filter((i) => i.meta.t);
      // alerta da escada do dólar (e o motivo que vem depois): um aviso para cada, com o título do próprio alerta
      const alertas = novos.filter((x) => x.tipo === 'alerta'); // 15/12: o "por que caiu/subiu" (alerta-motivo) fica só no app
      for (const x of alertas) {
        const corpo = (x.resumo || String(x.texto || '').replace(/[*_~]/g, '').replace(/\s+/g, ' ').trim()).slice(0, 180);
        const msg = { titulo: x.titulo, corpo, url: env.APP_URL + '?aba=mexeu', tag: 'diego-' + x.id, ttl: 1800 };
        log.push('alerta: ' + x.titulo + ', avisados ' + (await entregar(env, quer, msg, fetcher, log)) + '/' + quer.length);
      }
      const resto = novos.filter((x) => !alertas.includes(x) && viraAviso(x));
      if (resto.length) {
        const msg = resto.length === 1
          ? { titulo: TITULO_AVISO, corpo: resto[0].titulo, url: env.APP_URL + '?aba=mexeu', tag: 'diego' }
          : { titulo: TITULO_AVISO, corpo: resto.map((x) => x.titulo).join(' · ').slice(0, 180), url: env.APP_URL + '?aba=mexeu', tag: 'diego' };
        log.push('diego: ' + resto.length + ' novo(s), avisados ' + (await entregar(env, quer, msg, fetcher, log)) + '/' + quer.length);
      }
    }
    const ids = itens.map((x) => x.id);
    if (!est || ids.some((id) => !vistos.has(id))) await env.INSCRICOES.put('estado:diego', JSON.stringify({ ids: Array.from(new Set([...(est ? est.ids : []), ...ids])).slice(-200) }));
  } catch (e) { log.push('diego: ' + e.message); }

  // 2) linha do dia: grava o dólar a cada 5 min nos dias úteis, das 9h às 18h (some sozinha em 40 dias)
  let vDia;
  if (h.dia >= 1 && h.dia <= 5 && h.min >= 9 * 60 && h.min <= 18 * 60) {
    try {
      const info = {};
      vDia = await dolarAgora(fetcher, info, env.COTACAO_CHAVE, env, agora);
      if (vDia) {
        const b = new Date(agora.getTime() - 3 * 3600e3), dia = b.toISOString().slice(0, 10);
        const em = dia + 'T' + b.toISOString().slice(11, 16) + ':00-03:00';
        let l = (await env.INSCRICOES.get('serie:' + dia, 'json')) || [];
        // buraco no dia (servidor sem gravar): completa com os pontos de 5 min do Yahoo desde as 9h
        if (info.y && (!l.length || new Date(em) - new Date(l[l.length - 1].em) > 15 * 60e3)) {
          const tem = new Set(l.map((x) => x.em.slice(0, 16)));
          const extra = pontosYahoo(info.y, dia).filter((x) => !tem.has(x.em.slice(0, 16)) && x.em < em);
          if (extra.length) l = l.concat(extra).sort((a, c) => (a.em < c.em ? -1 : 1));
        }
        if (!l.length || l[l.length - 1].em !== em) {
          l.push({ em, valor: vDia });
          await env.INSCRICOES.put('serie:' + dia, JSON.stringify(l), { expirationTtl: 40 * 86400 });
          if ((await env.INSCRICOES.get('serie:ultimo')) !== dia) await env.INSCRICOES.put('serie:ultimo', dia);
        }
      }
      await env.INSCRICOES.put('log:serie', JSON.stringify({ em: agora.toISOString(), fonte: info.fonte || null, erro: info.erro || null, valor: vDia || null }));
    } catch (e) { log.push('serie: ' + e.message); try { await env.INSCRICOES.put('log:serie', JSON.stringify({ em: agora.toISOString(), erro: e.message })); } catch (x) {} }
  }

  // 3) alertas de preço (dias úteis, 9h às 18h30 de Brasília)
  if (h.dia >= 1 && h.dia <= 5 && h.min >= 9 * 60 && h.min <= 18 * 60 + 30) {
    try {
      const comAlerta = (await carregar()).filter((i) => i.meta.a && i.meta.a.length);
      if (comAlerta.length) {
        const v = vDia !== undefined ? vDia : await dolarAgora(fetcher, undefined, env.COTACAO_CHAVE, env, agora);
        if (v) await avisarPreco(env, comAlerta, v, fetcher, log);
      }
      try { await alertasNoObjeto(env, { todos: comAlerta.flatMap((i) => i.meta.a) }, agora); } catch (e) { log.push('faixa: ' + e.message); }
    } catch (e) { log.push('preço: ' + e.message); }
  }

  // 4) 21/12 (Diego): menor ou maior valor em 3 meses, com a PTAX do dia (sai por volta das 13h40). No máximo um aviso de
  // cada tipo por mês, uns 7 por ano. Só para a versão de teste (meta.p) e só para quem recebe os avisos do Diego (meta.t).
  if (h.dia >= 1 && h.dia <= 5 && h.min >= 13 * 60 && h.min <= 20 * 60) {
    try {
      const hoje = new Date(agora.getTime() - 3 * 3600e3).toISOString().slice(0, 10), est = await env.INSCRICOES.get('estado:caro', 'json');
      if (!est || est.dia !== hoje) {
        let pontos = (await pegarJSON(URL_ANO, fetcher)).pontos;
        // o arquivo ainda não tem hoje: pergunta ao Banco Central (sem resposta, tenta de novo na próxima rodada)
        if (!(pontos || []).some((x) => x.d === hoje)) { try { pontos = completar(pontos, await ptaxMoeda('USD', hoje, fetcher), hoje); } catch (e) { log.push('caro: ' + e.message); } }
        const r = conferirCaro(pontos, est, hoje);
        if (r) {
          await env.INSCRICOES.put('estado:caro', JSON.stringify(r.est)); // antes de enviar: se falhar no meio, não repete
          if (r.aviso) {
            const quer = (await carregar()).filter((i) => i.meta.p && i.meta.t && !i.morta);
            const msg = { titulo: TITULO_AVISO, corpo: r.aviso.corpo, url: String(env.APP_URL).replace(/\/app\/$/, '/app-previa/') + '?caro=' + r.aviso.dia, tag: 'caro', ttl: 4 * 3600 };
            log.push('caro: ' + r.aviso.tipo + ' em 3 meses, avisados ' + (await entregar(env, quer, msg, fetcher, log)) + '/' + quer.length);
          }
        }
      }
    } catch (e) { log.push('caro: ' + e.message); }
  }
  return log;
}

export default {
  fetch: (req, env) => tratar(req, env).catch((e) => json(req, { erro: 'falha' }, 500)),
  scheduled: (ev, env, ctx) => { ctx.waitUntil(rodada(env, new Date(ev.scheduledTime)).then((l) => l.length && console.log(l.join(' | ')))); }
};
