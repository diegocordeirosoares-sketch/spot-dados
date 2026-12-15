// 15/12 (Diego): para não incomodar, só chegam no topo do celular (push) expectativa do dólar, viés de abertura,
// áudio novo, vídeo novo, fechamento, decisão de juros do Copom/Fed e os alertas de taxa (do usuário e da escada).
// Agenda, expectativa/resultado de dado, "por que caiu/subiu" e textos avulsos ficam só no $pot e no app.
// Roda a rotina do servidor com KV, GitHub e Apple de mentira. Rodar: node ferramentas/teste-avisos-topo.mjs
import { tratar, rotina, viraAviso, AVISA_COPOM_FED } from '../worker/src/index.js';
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
const r = await tratar(new Request('https://x/inscrever', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://app.mesadecambio.com.br' }, body: JSON.stringify({ sub: { apns: 'c3'.repeat(32), amb: 's' }, alertas: [], textos: true }) }), env);
ok(r.status === 200, 'iPhone inscrito para receber textos');

// 1) a regra, com os títulos reais da rotina
const sim = [
  { tipo: 'expectativa', titulo: 'Expectativa do dólar · 15/12' }, { tipo: 'expectativa', titulo: 'Expectativa do dólar · 8h45' },
  { tipo: 'vies', titulo: 'Viés para a abertura · 15/12' }, { tipo: 'fechamento', titulo: 'Fechamento do câmbio - 14/12' },
  { audio: true, titulo: 'Áudio da manhã' }, { video: true, titulo: 'Vídeo: É hora de comprar?' },
  { tipo: 'outro', titulo: 'Expectativa do dólar hoje - 11/12 (8h45)' }];
const nao = [
  { tipo: 'agenda', titulo: 'Agenda do câmbio · 15/12' }, { tipo: 'expectativa-dado', titulo: 'Ata do Copom · 8h' },
  { tipo: 'expectativa-dado', titulo: 'Boletim Focus · 8h25' }, { tipo: 'dado', titulo: 'Ata do Copom · resultado' },
  { tipo: 'dado', titulo: 'IPCA de novembro · resultado' }, { tipo: 'dado', titulo: 'Boletim Focus · resultado' },
  { tipo: 'alerta-motivo', titulo: 'Por que o dólar caiu' }, { tipo: 'outro', titulo: 'O que os grandes estão falando do dólar' },
  { tipo: 'outro', titulo: 'PEC do ajuste fiscal · 2º turno na Câmara' }, { titulo: 'Texto sem tipo' }];
for (const x of sim) ok(viraAviso(x) === true, 'vira aviso: ' + x.titulo);
for (const x of nao) ok(viraAviso(x) === false, 'fica só no app: ' + x.titulo);
const juros = [{ tipo: 'dado', titulo: 'Copom · decisão' }, { tipo: 'dado', titulo: 'Fed · resultado' }, { tipo: 'outro', titulo: 'Decisão do FOMC' }];
for (const x of juros) ok(viraAviso(x) === AVISA_COPOM_FED, 'decisão de juros ' + (AVISA_COPOM_FED ? 'avisa' : 'fica só no app') + ': ' + x.titulo);

// 2) a rotina de ponta a ponta: manhã de terça 15/12, 9h de Brasília
const agora = new Date('2026-12-15T12:00:00Z');
let textos = [], videos = [], audio = null;
const apple = [];
const fake = async (url, o) => {
  if (String(url).includes('diego.json')) return new Response(JSON.stringify({ textos, audio }), { status: 200 });
  if (String(url).includes('videos.json')) return new Response(JSON.stringify({ versao: 1, videos }), { status: 200 });
  if (String(url).includes('push.apple.com')) { apple.push(JSON.parse(o.body)); return new Response('', { status: 200 }); }
  return new Response('', { status: 404 });
};
videos = [{ id: 'v-velho', titulo: 'É hora de comprar?', em: '2026-12-05T11:40:01-03:00' }];
await rotina(env, agora, fake);
ok(apple.length === 0, 'primeira rodada não avisa nada');

const em = (m) => '2026-12-15T08:' + m + ':00-03:00';
textos = [
  { id: 'ag', tipo: 'agenda', titulo: 'Agenda do câmbio · 15/12', texto: 'Agenda.', publicadoEm: em('30') },
  { id: 'ed', tipo: 'expectativa-dado', titulo: 'Ata do Copom · 8h', texto: 'Expectativa da ata.', publicadoEm: em('31') },
  { id: 'dd', tipo: 'dado', titulo: 'Ata do Copom · resultado', texto: 'Resultado da ata.', publicadoEm: em('32') },
  { id: 'ou', tipo: 'outro', titulo: 'O que os grandes estão falando do dólar', texto: 'Bancos.', publicadoEm: em('33') }];
await rotina(env, agora, fake);
ok(apple.length === 0, 'agenda, dado e texto avulso não chegam no topo (' + apple.length + ')');

textos = textos.concat([{ id: 'vi', tipo: 'vies', titulo: 'Viés para a abertura · 15/12', texto: 'Viés.', publicadoEm: em('40') }]);
await rotina(env, agora, fake);
ok(apple.length === 1 && apple[0].aps.alert.body === 'Viés para a abertura · 15/12', 'viés chega sozinho, sem carregar os textos que ficaram só no app (' + (apple[0] && apple[0].aps.alert.body) + ')');

textos = textos.concat([{ id: 'ex', tipo: 'expectativa', titulo: 'Expectativa do dólar · 8h45', texto: 'Expectativa.', publicadoEm: em('46') }]);
audio = { id: 'au', titulo: 'Áudio da manhã', em: em('54') };
await rotina(env, agora, fake);
ok(apple.length === 2 && apple[1].aps.alert.body === 'Expectativa do dólar · 8h45 · Áudio da manhã', 'expectativa e áudio chegam (' + (apple[1] && apple[1].aps.alert.body) + ')');

videos = videos.concat([{ id: 'v-novo', titulo: 'Dólar e o Copom', em: em('58') }]);
await rotina(env, agora, fake);
ok(apple.length === 3 && apple[2].aps.alert.body === 'Vídeo: Dólar e o Copom', 'vídeo novo chega (' + (apple[2] && apple[2].aps.alert.body) + ')');
ok(!apple.some((x) => /hora de comprar/.test(x.aps.alert.body)), 'vídeo antigo não vira aviso');

textos = textos.concat([
  { id: 'al', tipo: 'alerta', titulo: '▼ USD/BRL -0,7%', texto: 'Dólar cai 0,7%.', publicadoEm: em('59') },
  { id: 'am', tipo: 'alerta-motivo', titulo: 'Por que o dólar caiu', texto: 'Motivo.', publicadoEm: em('59') }]);
await rotina(env, agora, fake);
ok(apple.length === 4 && apple[3].aps.alert.title === '▼ USD/BRL -0,7%', 'alerta da escada chega com o título dele');
ok(!apple.some((x) => /Por que o dólar/.test(x.aps.alert.body + x.aps.alert.title)), '"Por que o dólar caiu" fica só no app');

await rotina(env, agora, fake);
ok(apple.length === 4, 'nada se repete e o que ficou no app não chega depois');
console.log(falhas ? falhas + ' falha(s)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
