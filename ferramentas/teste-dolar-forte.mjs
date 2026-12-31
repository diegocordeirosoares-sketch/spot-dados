// 31/12 (Diego: "Aceitar dólar acima 3%", e "Sim" para o servidor): num dia forte a linha do dia continua sendo gravada e o aviso
// de preço sai com o app fechado; número solto e absurdo continua fora. Servidor com KV, fonte e Apple de mentira.
// Rodar: node ferramentas/teste-dolar-forte.mjs
import { tratar, rotina, aceitaDolar } from '../worker/src/index.js';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const p8 = '-----BEGIN PRIVATE KEY-----\n' + Buffer.from(await crypto.subtle.exportKey('pkcs8', par.privateKey)).toString('base64').match(/.{1,64}/g).join('\n') + '\n-----END PRIVATE KEY-----';
// passos: [hora de Brasília, preço, variação da fonte]; devolve o que foi gravado no dia e os avisos que saíram
async function dia(passos, alertas, o = {}) {
  const mapa = new Map(), apple = []; let q;
  const KV = { get: async (k, t) => { const v = mapa.get(k); return v == null ? null : t === 'json' ? JSON.parse(v.v) : v.v; }, put: async (k, v, x) => { mapa.set(k, { v, m: x && x.metadata }); }, delete: async (k) => { mapa.delete(k); },
    list: async () => ({ keys: [...mapa.keys()].filter((k) => k.startsWith('i:')).map((name) => ({ name, metadata: mapa.get(name).m })), list_complete: true }), getWithMetadata: async (k) => { const x = mapa.get(k); return x ? { value: x.v, metadata: x.m } : { value: null, metadata: null }; } };
  const env = { INSCRICOES: KV, APNS_KEY_P8: p8, APNS_KEY_ID: 'ABC123DEFG', APNS_TEAM_ID: 'TEAM123456', APNS_TOPIC: 'br.com.mesadecambio.spot', APP_URL: 'https://app.mesadecambio.com.br/app/' };
  const J = (x) => new Response(JSON.stringify(x), { status: 200 });
  const fake = async (url, x) => { url = String(url);
    if (url.includes('diego.json')) return J({ textos: [], audio: null }); if (url.includes('videos.json')) return J({ versao: 1, videos: [] });
    if (url.includes('hoje.json')) return J({ cotacao: { valor: 5.6 } }); if (url.includes('push.apple.com')) { apple.push(JSON.parse(x.body)); return new Response('', { status: 200 }); }
    if (url.includes('yahoo')) return o.yahoo ? J({ chart: { result: [{ meta: { regularMarketPrice: q[1], chartPreviousClose: 5.6 } }] } }) : new Response('', { status: 500 });
    if (/USD-BRL/.test(url)) return o.yahoo ? new Response('', { status: 500 }) : J({ USDBRL: { bid: String(q[1]), pctChange: q[2], create_date: '2026-12-15 ' + q[0] + ':00' } });
    return new Response('', { status: 404 }); };
  const r = await tratar(new Request('https://x/inscrever', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://app.mesadecambio.com.br' }, body: JSON.stringify({ sub: { apns: 'c3'.repeat(32), amb: 's' }, alertas, textos: false }) }), env);
  if (r.status !== 200) ok(false, 'inscrição ' + r.status);
  for (q of passos) await rotina(env, new Date('2026-12-15T' + q[0] + ':00-03:00'), fake);
  const s = mapa.get('serie:2026-12-15'); return { serie: s ? JSON.parse(s.v).map((p) => p.valor).join() : '', avisos: apple.length };
}
const A = [{ valor: 5.8, dir: 'acima' }], B = [{ valor: 5.4, dir: 'abaixo' }];
const caso = async (nome, passos, al, serie, avisos, o) => { const x = await dia(passos, al, o); ok(x.serie === serie && x.avisos === avisos, `${nome}: gravou [${x.serie}], ${x.avisos} aviso(s)`); };
await caso('dia comum', [['10:00', 5.65, '0.9']], A, '5.65', 0);
await caso('sobe 5% e a variação da fonte confirma', [['10:00', 5.88, '5.0']], A, '5.88', 1);
await caso('cai 5% e a variação da fonte confirma', [['10:00', 5.32, '-5.0']], B, '5.32', 1);
await caso('sobe 5% sem a variação: entra na segunda leitura, 5 min depois', [['10:00', 5.88, null], ['10:05', 5.89, null]], A, '5.89', 1);
await caso('um número solto, e depois o preço normal', [['10:00', 5.95, '0.4'], ['10:05', 5.62, '0.4']], A, '5.62', 0);
await caso('dois números soltos que não combinam', [['10:00', 5.95, '0.4'], ['10:05', 6.15, '0.4']], A, '', 0);
await caso('leitura velha, de 30 min antes, não confirma', [['10:00', 5.95, null], ['10:30', 5.95, null]], A, '', 0);
await caso('30% é erro, mesmo repetido e com a variação', [['10:00', 7.28, '30'], ['10:05', 7.28, '30']], A, '', 0);
await caso('a fonte reserva também vale', [['10:00', 5.88]], A, '5.88', 1, { yahoo: 1 });
ok(aceitaDolar(5.7, 0, null, null) && aceitaDolar(5.76, 5.6, null, null) && !aceitaDolar(5.8, 5.6, null, null), 'sem referência ou até 3% entra direto, como antes');
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
