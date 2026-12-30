// 16/12 (Diego: "cotação mais rápida, como a investing.com"; "não quero que apareça o nome da fonte no app").
// O servidor busca a cotação no máximo a cada 15 s no pregão (5 min fora, 30 min no fim de semana), com a chave
// COTACAO_CHAVE, e entrega a todos os celulares em /dolar sem dizer o nome da fonte. Rodar: node ferramentas/teste-cotacao-rapida.mjs
import fs from 'node:fs';
import { tratar, Cotacao, intervaloCotacao, buscarCotacao } from '../worker/src/index.js';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const RESP = { USDBRL: { bid: '5.4321', pctChange: '0.42', low: '5.40', high: '5.45', create_date: '2026-12-16 11:02:31' } };
function fonte(modo) {
  const f = async (url, o) => {
    f.n++; f.urls.push(url); f.heads.push((o && o.headers) || {});
    if (/awesomeapi/.test(url)) return modo === 'recusa' ? new Response('{}', { status: 429 }) : new Response(JSON.stringify(RESP));
    if (/yahoo/.test(url)) return new Response(JSON.stringify({ chart: { result: [{ meta: { regularMarketPrice: 5.5, chartPreviousClose: 5.45, regularMarketTime: Date.UTC(2026, 11, 16, 14, 3, 0) / 1000, regularMarketDayLow: 5.41, regularMarketDayHigh: 5.52 } }] } }));
    return new Response('{}', { status: 404 });
  };
  f.n = 0; f.urls = []; f.heads = []; return f;
}
const t = (iso) => new Date(iso);

// 1) intervalos
ok(intervaloCotacao(t('2026-12-16T14:00:00Z')) === 15, 'pregão (11h de Brasília): 15 s');
ok(intervaloCotacao(t('2026-12-16T23:00:00Z')) === 300, 'noite (20h): 5 min');
ok(intervaloCotacao(t('2026-12-19T14:00:00Z')) === 1800, 'sábado: 30 min');

// 2) um objeto só busca na fonte no máximo a cada 15 s, por mais celulares que perguntem
const f1 = fonte(), c1 = new Cotacao(null, { COTACAO_CHAVE: 'chave-de-teste' });
const base = t('2026-12-16T14:00:00Z').getTime();
const rs = await Promise.all([0, 1, 2, 3, 4].map(() => c1.pegar(new Date(base), f1)));
ok(f1.n === 1 && rs.every((r) => r && r.bid === 5.4321), '5 celulares juntos = 1 busca na fonte (' + f1.n + ')');
await c1.pegar(new Date(base + 10000), f1); ok(f1.n === 1, 'aos 10 s ainda não busca de novo');
await c1.pegar(new Date(base + 16000), f1); ok(f1.n === 2, 'aos 16 s busca de novo');
ok(f1.heads[0]['x-api-key'] === 'chave-de-teste', 'a chave vai no cabeçalho, não no endereço');
ok(!f1.urls.some((u) => /chave-de-teste/.test(u)), 'a chave não aparece no endereço');
const noite = t('2026-12-16T23:00:00Z').getTime(), f2 = fonte(), c2 = new Cotacao(null, {});
await c2.pegar(new Date(noite), f2); await c2.pegar(new Date(noite + 120000), f2); await c2.pegar(new Date(noite + 301000), f2);
ok(f2.n === 2, 'à noite: no máximo 1 busca a cada 5 min (' + f2.n + ')');
ok(!('x-api-key' in f2.heads[0]), 'sem a chave cadastrada, segue funcionando sem cabeçalho');
// conta do mês: um dia útil inteiro perguntando a cada 15 s fica dentro das 100 mil buscas grátis
let buscas = 0; const c3 = new Cotacao(null, {}), f3 = fonte(); f3.n = 0;
for (let s = 0; s < 86400; s += 15) await c3.pegar(new Date(Date.UTC(2026, 11, 16, 3, 0, 0) + s * 1000), f3);
buscas = f3.n; ok(buscas * 22 + 9 * 48 * 4 < 100000, 'dia útil com app aberto o dia todo: ' + buscas + ' buscas, ' + (buscas * 22) + ' no mês (limite 100 mil)');

// 3) a fonte recusou: entra a reserva, no mesmo formato
const r4 = await buscarCotacao({}, fonte('recusa'));
ok(r4 && r4.bid === 5.5 && r4.create_date === '2026-12-16 11:03:00' && Math.abs(r4.pctChange - 0.9174) < 0.001, 'reserva no mesmo formato, hora de Brasília');

// 4) /dolar não diz o nome da fonte; /serie também não
const env = { FETCH: fonte(), INSCRICOES: { get: async () => null } };
const r = await tratar(new Request('https://x/dolar', { headers: { Origin: 'https://app.mesadecambio.com.br' } }), env);
const txt = await r.text(), j = JSON.parse(txt);
ok(r.status === 200 && j.USDBRL && j.USDBRL.bid === 5.4321 && j.USDBRL.create_date === '2026-12-16 11:02:31', '/dolar responde a cotação');
ok(!/awesome|yahoo/i.test(txt), '/dolar sem o nome da fonte');
ok(r.headers.get('Access-Control-Allow-Origin') === 'https://app.mesadecambio.com.br', '/dolar liberado para o app');
const s = await (await tratar(new Request('https://x/serie'), env)).text();
ok(!/awesome|yahoo/i.test(s), '/serie sem o nome da fonte');

// 5) o app lê do servidor a cada 15 s e não mostra o nome da fonte
for (const app of ['app', 'app-previa']) { // 30/12: a versão de teste tinha ficado para trás, uma vez por minuto e na fonte antiga
  const web = fs.readFileSync(new URL('../' + app + '/web.js', import.meta.url), 'utf8');
  ok(/URL_VIVA = 'https:\/\/spot-avisos\.mesadecambio\.workers\.dev\/dolar'/.test(web), app + ' lê a cotação do servidor do $pot');
  ok(/setInterval\(rapido, 15000\)/.test(web), app + ' confere a cotação a cada 15 s');
  ok(!/fonte: 'AwesomeAPI'|fonte: 'Yahoo/.test(web), app + ': nenhum ponto leva o nome da fonte');
  ok(!/awesome/i.test(fs.readFileSync(new URL('../' + app + '/index.html', import.meta.url), 'utf8')), app + ': a página não cita a fonte');
}
const priv = fs.readFileSync(new URL('../privacidade/index.html', import.meta.url), 'utf8'), idx = fs.readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
ok(!/awesome/i.test(priv) && !/awesome/i.test(idx), 'privacidade e página do app sem o nome da fonte');
const toml = fs.readFileSync(new URL('../worker/wrangler.toml', import.meta.url), 'utf8');
ok(/class_name = "Cotacao"/.test(toml) && !/COTACAO_CHAVE\s*=/.test(toml), 'objeto da cotação declarado e a chave fora do arquivo');

console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
