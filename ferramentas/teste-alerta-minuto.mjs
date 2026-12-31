// 31/12 (Diego: "Sim, senão não faz sentido o alerta"): com o app fechado, o alerta de taxa é conferido de minuto em minuto, e não
// só de 5 em 5. Confere: o toque rápido avisa, uma vez só (mesmo com a lista de aparelhos atrasada), sem estourar os limites por
// dia do servidor nem as buscas na fonte. Servidor, objeto único, fonte e Apple de mentira.
// Rodar: node ferramentas/teste-alerta-minuto.mjs
import { readFileSync } from 'node:fs';
import { tratar, rodada, Cotacao } from '../worker/src/index.js';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const p8 = '-----BEGIN PRIVATE KEY-----\n' + Buffer.from(await crypto.subtle.exportKey('pkcs8', par.privateKey)).toString('base64').match(/.{1,64}/g).join('\n') + '\n-----END PRIVATE KEY-----';
const relogio = Date.now, T = (h) => new Date('2026-12-15T' + h + ':00-03:00');
// o preço segue preco(hora 'HH:MM'); o objeto único perde a memória a cada minuto (na Cloudflare ele dorme) e só guarda o que gravou
function mundo(preco, o = {}) {
  const mapa = new Map(), disco = new Map(), n = { lista: 0, grava: 0, fonte: 0 }, apple = []; let hora = '', velha = null, obj = null;
  const itens = () => [...mapa.keys()].filter((k) => k.startsWith('i:')).map((name) => ({ name, metadata: mapa.get(name).m }));
  const KV = { get: async (k, t) => { const v = mapa.get(k); return v == null ? null : t === 'json' ? JSON.parse(v.v) : v.v; }, put: async (k, v, x) => { n.grava++; mapa.set(k, { v, m: x && x.metadata }); }, delete: async (k) => { mapa.delete(k); },
    // a lista de verdade pode mostrar por 1 min o que já mudou: aqui ela sempre devolve a foto da leitura anterior quando atrasada
    list: async () => { n.lista++; const l = o.atrasada && velha ? velha : itens(); velha = itens(); return { keys: l, list_complete: true }; }, getWithMetadata: async (k) => { const x = mapa.get(k); return x ? { value: x.v, metadata: x.m } : { value: null, metadata: null }; } };
  const J = (x) => new Response(JSON.stringify(x), { status: 200 });
  const fonte = async (url, x) => { url = String(url);
    if (url.includes('diego.json')) return J({ textos: [], audio: null }); if (url.includes('videos.json')) return J({ versao: 1, videos: [] });
    if (url.includes('hoje.json')) return J({ cotacao: { valor: 5.6 } }); if (url.includes('push.apple.com')) { apple.push([hora, JSON.parse(x.body).aps.alert.title]); return new Response('', { status: 200 }); }
    if (/USD-BRL/.test(url)) { n.fonte++; const p = preco(hora); return p ? J({ USDBRL: { bid: String(p), pctChange: String((p / 5.6 - 1) * 100), create_date: '2026-12-15 ' + (o.parado || hora) + ':00' } }) : new Response('', { status: 500 }); }
    return new Response('', { status: 404 }); };
  const env = { INSCRICOES: KV, FETCH: fonte, APNS_KEY_P8: p8, APNS_KEY_ID: 'ABC123DEFG', APNS_TEAM_ID: 'TEAM123456', APNS_TOPIC: 'br.com.mesadecambio.spot', APP_URL: 'https://app.mesadecambio.com.br/app/' };
  env.COTACAO = { idFromName: (x) => x, get: () => ({ fetch: (r) => { if (o.semObjeto) throw new Error('fora'); obj = obj || new Cotacao({ storage: { get: async (k) => structuredClone(disco.get(k)), put: async (k, v) => { disco.set(k, structuredClone(v)); } } }, env); return obj.fetch(typeof r === 'string' ? new Request(r) : r); } }) };
  return { n, apple, disco,
    criar: async (alertas, c = 'c3') => { const r = await tratar(new Request('https://x/inscrever', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sub: { apns: c.repeat(32), amb: 's' }, alertas, textos: false }) }), env); if (r.status !== 200) ok(false, 'inscrição ' + r.status); },
    roda: async (de, ate) => { for (let t = T(de).getTime(); t <= T(ate).getTime(); t += 60e3) { hora = new Date(t - 3 * 3600e3).toISOString().slice(11, 16); Date.now = () => t; obj = null; await rodada(env, new Date(t), fonte); } },
    as: (h) => { hora = h; Date.now = () => T(h).getTime(); } };
}
const A = [{ valor: 5.7, dir: 'acima' }], toque = (h) => (h === '10:07' ? 5.705 : 5.65);
{ const m = mundo(toque); m.as('09:58'); await m.criar(A); await m.roda('10:00', '10:20');
  ok(m.apple.length === 1 && m.apple[0][0] === '10:07', 'toca na taxa às 10h07 e volta às 10h08: avisa às 10h07 ' + JSON.stringify(m.apple)); }
{ const m = mundo((h) => (h >= '10:07' ? 5.71 : 5.65), { atrasada: 1 }); m.as('09:58'); await m.criar(A); await m.roda('10:00', '10:30');
  ok(m.apple.length === 1, 'preço fica acima e a lista vem atrasada: um aviso só ' + JSON.stringify(m.apple)); }
{ const m = mundo((h) => (h === '10:08' ? 5.55 : 5.65)); m.as('10:01'); await m.roda('10:01', '10:05'); m.as('10:06'); await m.criar([{ valor: 5.56, dir: 'abaixo' }]); await m.roda('10:07', '10:12');
  ok(m.apple.length === 1 && m.apple[0][0] === '10:08', 'alerta criado há 2 min já vale, para baixo ' + JSON.stringify(m.apple)); }
{ const m = mundo((h) => (h === '10:07' || h === '10:22' ? 5.71 : 5.65)); m.as('09:58'); await m.criar(A); await m.roda('10:00', '10:12'); m.as('10:13'); await m.criar(A); await m.roda('10:14', '10:25');
  ok(m.apple.map((x) => x[0]).join() === '10:07,10:22', 'criou o mesmo alerta de novo: avisa de novo ' + JSON.stringify(m.apple)); }
{ const m = mundo((h) => (h >= '10:06' && h <= '10:09' ? 5.71 : 5.65), { parado: '09:30' }); m.as('09:58'); await m.criar(A); await m.roda('10:06', '10:09');
  ok(m.apple.length === 0, 'preço parado há mais de 15 min não avisa'); }
{ const m = mundo((h) => (h >= '10:06' ? 7.6 : 5.65)); m.as('09:58'); await m.criar([{ valor: 5.8, dir: 'acima' }]); await m.roda('10:00', '10:14');
  ok(m.apple.length === 0, 'preço absurdo não avisa'); }
{ const m = mundo((h) => (h >= '10:07' ? 5.71 : 5.65), { semObjeto: 1 }); m.as('09:58'); await m.criar(A); await m.roda('10:00', '10:12');
  ok(m.apple.length === 1 && m.apple[0][0] === '10:10', 'sem o objeto único, a rodada de 5 min continua avisando ' + JSON.stringify(m.apple)); }
{ const m = mundo((h) => (h < '09:30' ? 5.65 : h < '15:00' ? 5.69 : 5.705)); m.as('08:40'); await m.criar(A); for (let i = 0; i < 40; i++) await m.criar([{ valor: 5.75 + i / 100, dir: 'acima' }], (16 + i).toString(16)); m.n.grava = m.n.lista = 0;
  await m.roda('08:50', '19:00');
  ok(m.apple.length === 1 && m.apple[0][0] === '15:00', 'dia inteiro, 41 aparelhos: só o alerta que bateu ' + JSON.stringify(m.apple));
  ok(m.n.lista < 300 && m.n.grava < 400 && m.n.fonte < 800, `cabe nos limites do dia: ${m.n.lista} leituras da lista, ${m.n.grava} gravações (1.000 cada) e ${m.n.fonte} buscas na fonte`); }
Date.now = relogio;
ok(/crons = \["\* \* \* \* \*"\]/.test(readFileSync(new URL('../worker/wrangler.toml', import.meta.url), 'utf8')), 'o servidor acorda a cada minuto');
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
