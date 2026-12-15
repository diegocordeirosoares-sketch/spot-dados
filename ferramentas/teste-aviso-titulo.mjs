// 14/12 (Diego): os avisos de texto novo, áudio novo e vários textos juntos chegam com o título "Mesa de Câmbio • $pot avisa" e o nome do texto no corpo.
// Roda a rotina do servidor com KV, GitHub e Apple de mentira. Rodar: node ferramentas/teste-aviso-titulo.mjs
import { tratar, rotina, TITULO_AVISO } from '../worker/src/index.js';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const mapa = new Map();
const KV = {
  get: async (k, t) => { const v = mapa.get(k); return v == null ? null : t === 'json' ? JSON.parse(v.v) : v.v; },
  put: async (k, v, o) => { mapa.set(k, { v, m: o && o.metadata }); }, delete: async (k) => { mapa.delete(k); },
  list: async () => ({ keys: [...mapa.keys()].filter((k) => k.startsWith('i:')).map((name) => ({ name, metadata: mapa.get(name).m })), list_complete: true }),
  getWithMetadata: async (k) => { const x = mapa.get(k); return x ? { value: x.v, metadata: x.m } : { value: null, metadata: null }; }
};
const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const der = Buffer.from(await crypto.subtle.exportKey('pkcs8', par.privateKey)).toString('base64');
const p8 = '-----BEGIN PRIVATE KEY-----\n' + der.match(/.{1,64}/g).join('\n') + '\n-----END PRIVATE KEY-----';
const env = { INSCRICOES: KV, APNS_KEY_P8: p8, APNS_KEY_ID: 'ABC123DEFG', APNS_TEAM_ID: 'TEAM123456', APNS_TOPIC: 'br.com.mesadecambio.spot', APP_URL: 'https://app.mesadecambio.com.br/app/' };
const token = 'b2'.repeat(32);
const r = await tratar(new Request('https://x/inscrever', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://app.mesadecambio.com.br' }, body: JSON.stringify({ sub: { apns: token, amb: 's' }, alertas: [], textos: true }) }), env);
ok(r.status === 200, 'iPhone inscrito para receber textos');

// domingo 13/12 19h de Brasília: fora do pregão, a rotina só olha os textos
const agora = new Date('2026-12-13T22:00:00Z');
let textos = [{ id: 'velho', tipo: 'texto', titulo: 'Texto de antes', texto: 'Já visto.', publicadoEm: '2026-12-13T18:00:00-03:00' }];
const apple = [];
const fake = async (url, o) => {
  if (String(url).includes('diego.json')) return new Response(JSON.stringify({ textos }), { status: 200 });
  if (String(url).includes('push.apple.com')) { apple.push(JSON.parse(o.body)); return new Response('', { status: 200 }); }
  return new Response('', { status: 404 });
};
await rotina(env, agora, fake);                       // 1ª rodada: marca o que já existia, sem avisar
ok(apple.length === 0, 'primeira rodada não avisa o que já existia');

textos = textos.concat([{ id: 'f1412', tipo: 'fechamento', titulo: 'Fechamento do câmbio - 14/12', texto: 'O dólar fechou o dia com pouca variação.', publicadoEm: '2026-12-13T18:50:00-03:00' }]);
await rotina(env, agora, fake);
const a = apple.at(-1);
ok(TITULO_AVISO === 'Mesa de Câmbio • $pot avisa', 'título combinado com o Diego');
ok(apple.length === 1 && a.aps.alert.title === 'Mesa de Câmbio • $pot avisa', 'aviso de texto novo com o título novo (' + (a && a.aps.alert.title) + ')');
ok(a && a.aps.alert.body === 'Fechamento do câmbio - 14/12', 'corpo traz o título do texto');
ok(a && !/Texto novo do Diego/.test(a.aps.alert.title), 'sem "Texto novo do Diego"');
await rotina(env, agora, fake);
ok(apple.length === 1, 'não repete o aviso na rodada seguinte');

// áudio novo
let audio = { id: 'au1', titulo: 'Áudio da manhã', em: '2026-12-13T18:55:00-03:00' };
const fake2 = async (url, o) => String(url).includes('diego.json') ? new Response(JSON.stringify({ textos, audio }), { status: 200 }) : fake(url, o);
await rotina(env, agora, fake2);
ok(apple.length === 2 && apple.at(-1).aps.alert.title === TITULO_AVISO && apple.at(-1).aps.alert.body === 'Áudio da manhã', 'áudio novo com o título novo e o nome do áudio no corpo');

// vários textos de uma vez
// 15/12: só expectativa, viés, fechamento, áudio, vídeo (e Copom/Fed) viram aviso; por isso os dois textos aqui são desses tipos
textos = textos.concat([
  { id: 'n1', tipo: 'vies', titulo: 'Viés para a abertura · 14/12', texto: 'Abertura com cautela.', publicadoEm: '2026-12-13T18:56:00-03:00' },
  { id: 'n2', tipo: 'expectativa', titulo: 'Expectativa do dólar · 14/12', texto: 'Dados dos EUA pela manhã.', publicadoEm: '2026-12-13T18:57:00-03:00' }]);
await rotina(env, agora, fake2);
ok(apple.length === 3 && apple.at(-1).aps.alert.title === TITULO_AVISO && apple.at(-1).aps.alert.body === 'Viés para a abertura · 14/12 · Expectativa do dólar · 14/12', 'vários textos juntos com o título novo e os nomes no corpo');
ok(apple.every((x) => !/do Diego/.test(x.aps.alert.title)), 'nenhum título cita "do Diego"');
console.log(falhas ? falhas + ' falha(s)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
