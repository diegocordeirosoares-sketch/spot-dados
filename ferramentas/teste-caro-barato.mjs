// 21/12 (Diego): "O dólar está caro ou barato?" e o aviso do menor/maior valor em 3 meses.
// Confere, com a PTAX real de 2021 a 21/12/2026: a leitura (acima, abaixo ou na média), a mesma regra no app e no servidor,
// quantos avisos sairiam por ano, e que o aviso SÓ chega à versão de teste (nunca a quem usa o app da loja).
// Rodar: node ferramentas/teste-caro-barato.mjs
import fs from 'node:fs';
import { tratar, rotina } from '../worker/src/index.js';
import { completar, recorde, conferirCaro } from '../worker/src/caro.js';
import { liberado } from '../worker/src/trava.js';
const aqui = new URL('.', import.meta.url);
(0, eval)(fs.readFileSync(new URL('../app-previa/lib/caro-barato.js', aqui), 'utf8'));
const S = globalThis.SpotCaro, P = JSON.parse(fs.readFileSync(new URL('fixtures/ptax-2021-2026.json', aqui), 'utf8')).pontos;
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const ate = (d) => P.filter((x) => x.d <= d);

// 1) leitura
const h = S.ler(P);
ok(h.d === '2026-12-21' && h.nivel === 'acima' && !h.recorde && S.apoio(h) === '8,5% acima da média dos últimos 12 meses e 4,9% abaixo da máxima', '21/12/2026: ' + S.rotulo(h) + '. ' + S.apoio(h));
ok(h.max.d === '2026-11-23' && h.min.d === '2026-05-11', 'pico em 23/11 e menor valor em 11/05');
const m = S.ler(P, '2026-05-11');
ok(m.recorde === 'menor' && m.nivel === 'abaixo' && m.v === 4.8973 && m.serie.length === 64, '11/05/2026: menor valor em 3 meses, a R$ ' + m.v);
ok(S.ler(ate('2026-11-06')).recorde === 'maior', '06/11/2026: maior valor em 3 meses');
ok(S.ler(P, '2026-05-10') === null && S.ler([], null) === null && S.ler(null) === null && S.ler(P.slice(-40)) === null, 'dia sem PTAX, lista vazia ou curta: não diz nada');
const nv = {}; P.slice(260).forEach((x) => { const r = S.ler(P, x.d); nv[r.nivel] = (nv[r.nivel] || 0) + 1; });
ok(nv.acima && nv.abaixo && nv.media, 'os três rótulos acontecem: ' + JSON.stringify(nv));
// 22/12 (Diego: "por que caro, se está abaixo da máxima?"): em todos os dias o rótulo bate com os números que aparecem
const ruins = P.slice(260).filter((x) => { const r = S.ler(P, x.d, true), [a, b, c] = S.numeros(r, x.d).map((q) => +q[1].toFixed(3)), t = S.rotulo(r), ap = S.apoio(r);
  const cedo = /^Acima/.test(t) ? a > b && /^\d+,\d% acima da média/.test(ap) : /^Abaixo/.test(t) ? a < b && /^\d+,\d% abaixo da média/.test(ap) : t === 'Na média do ano' && Math.abs(a / b - 1) < .0105 && /^Quase igual à média/.test(ap);
  return !cedo || r.recorde || (r.max.d === r.d ? c >= a || !/na máxima$/.test(ap) : c < a); });
ok(ruins.length === 0, 'nos ' + (P.length - 260) + ' dias desde 2022 o rótulo nunca contradiz hoje, média e máxima' + (ruins[0] ? ': ' + ruins[0].d : ''));
ok(P.every((x, i) => i < 260 || !/caro|barato|normal/i.test(S.rotulo(S.ler(P, x.d)))), 'o rótulo não diz mais caro, barato nem normal');
const igualM = P.slice(0, 70).map((x) => ({ d: x.d, v: 5 })); ok(recorde(igualM, 69) === null, 'valor igual ao de antes não é recorde');

// 2) mesma regra no app e no servidor, em todos os dias
ok(P.every((x, i) => S.recorde(P, i) === recorde(P, i)), 'app e servidor acham os mesmos recordes nos ' + P.length + ' dias');

// 3) quantos avisos por ano, um de cada tipo por mês
let est = null; const av = [];
P.forEach((x, i) => { const r = conferirCaro(P.slice(0, i + 1), est, x.d); if (r) { est = r.est; if (r.aviso) av.push(r.aviso); } });
const anos = {}; av.forEach((a) => { anos[a.dia.slice(0, 4)] = (anos[a.dia.slice(0, 4)] || 0) + 1; });
ok(av.length === 39 && Object.values(anos).every((n) => n <= 8), '39 avisos desde 2021, no máximo 8 num ano: ' + JSON.stringify(anos));
ok(conferirCaro(P, { dia: '2026-12-21' }, '2026-12-21') === null && conferirCaro(P, null, '2026-12-22') === null, 'não confere duas vezes no dia nem usa a PTAX de ontem');
ok(av.every((a) => liberado({ titulo: 'x', texto: a.corpo }) && !/compre|aproveite|vai (subir|cair)/i.test(a.corpo)), 'texto do aviso passa na trava de tom: ' + av.at(-1).corpo);

// 4) servidor de ponta a ponta: loja x versão de teste, com KV e Apple de mentira
const mapa = new Map();
const KV = {
  get: async (k, t) => { const v = mapa.get(k); return v == null ? null : t === 'json' ? JSON.parse(v.v) : v.v; },
  put: async (k, v, o) => { mapa.set(k, { v, m: o && o.metadata }); }, delete: async (k) => { mapa.delete(k); },
  list: async () => ({ keys: [...mapa.keys()].filter((k) => k.startsWith('i:')).map((name) => ({ name, metadata: mapa.get(name).m })), list_complete: true }),
  getWithMetadata: async (k) => { const x = mapa.get(k); return x ? { value: x.v, metadata: x.m } : { value: null, metadata: null }; }
};
const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const der = Buffer.from(await crypto.subtle.exportKey('pkcs8', par.privateKey)).toString('base64');
const env = { INSCRICOES: KV, APNS_KEY_P8: '-----BEGIN PRIVATE KEY-----\n' + der + '\n-----END PRIVATE KEY-----', APNS_KEY_ID: 'ABC123DEFG', APNS_TEAM_ID: 'TEAM123456', APP_URL: 'https://app.mesadecambio.com.br/app/' };
const post = async (c, b) => (await tratar(new Request('https://x' + c, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }), env)).json();
const tk = (x) => x.repeat(32), LOJA = tk('a1'), TESTE = tk('b2'), SEMTX = tk('c3'), TROCOU = tk('d4'), FORJADO = tk('e5');
await post('/inscrever', { sub: { apns: LOJA, amb: 'p' }, alertas: [], textos: true });
await post('/inscrever', { sub: { apns: TESTE, amb: 'p' }, alertas: [{ valor: 3, dir: 'abaixo' }], textos: true, previa: true });
await post('/inscrever', { sub: { apns: SEMTX, amb: 'p' }, alertas: [], textos: false, previa: true });
await post('/inscrever', { sub: { apns: TROCOU, amb: 'p' }, alertas: [], textos: true, previa: true });
await post('/inscrever', { sub: { apns: FORJADO, amb: 'p' }, alertas: [], textos: true, previa: 'sim' });
const eT = await post('/estado', { endpoint: 'apns:p:' + TROCOU }); // voltou para o app da loja, com o mesmo token
ok(eT.inscrito && eT.textos, 'quem voltou ao app da loja continua inscrito nos avisos de sempre');
let pontos = ate('2026-05-10'), apple = [], quebrado = false, bc = null;
const fake = async (url, o) => {
  url = String(url);
  if (url.includes('historico/ano.json')) return quebrado ? new Response('', { status: 500 }) : new Response(JSON.stringify({ versao: 1, pontos }), { status: 200 });
  if (url.includes('olinda.bcb.gov.br')) return bc ? new Response(JSON.stringify({ value: bc }), { status: 200 }) : new Response('', { status: 500 });
  if (url.includes('push.apple.com')) { apple.push({ tk: url.split('/').pop(), b: JSON.parse(o.body) }); return new Response('', { status: 200 }); }
  return new Response('', { status: 404 });
};
const as = (iso) => rotina(env, new Date(iso + ':00-03:00'), fake);
await as('2026-05-11T13:30'); ok(apple.length === 0, 'antes de a PTAX do dia chegar, nada sai');
quebrado = true; await as('2026-05-11T13:35'); quebrado = false; ok(apple.length === 0, 'fonte fora do ar: nada sai e tenta de novo');
pontos = ate('2026-05-11'); await as('2026-05-11T13:40');
ok(apple.length === 1 && apple[0].tk === TESTE, 'o aviso chega SÓ à versão de teste com os avisos do Diego ligados; loja, avisos desligados, quem voltou à loja e marca inválida não recebem (' + apple.length + ')');
ok(apple[0] && apple[0].b.aps.alert.title === 'Mesa de Câmbio • $pot avisa' && apple[0].b.aps.alert.body === 'Cheguei a R$ 4,897, meu menor valor em 3 meses. Veja no gráfico.', 'texto: ' + (apple[0] && apple[0].b.aps.alert.body));
ok(apple[0] && apple[0].b.url === 'https://app.mesadecambio.com.br/app-previa/?caro=2026-05-11', 'o toque abre o cartão do dia na versão de teste: ' + (apple[0] && apple[0].b.url));
await as('2026-05-11T13:45'); ok(apple.length === 1, 'não repete no mesmo dia');
pontos = ate('2026-05-11').concat([{ d: '2026-05-12', v: 4.8 }]); await as('2026-05-12T13:40'); ok(apple.length === 1, 'novo recorde no dia seguinte não avisa de novo');
await post('/estado', { endpoint: 'apns:p:' + TESTE, previa: true });
const mt = [...mapa.values()].map((x) => x.m).find((x) => x && x.s && x.s.apns === TESTE), ml = [...mapa.values()].map((x) => x.m).find((x) => x && x.s && x.s.apns === LOJA);
ok(mt.p === 1 && mt.a.length === 1 && !('p' in ml), 'a marca de teste não mexe nos alertas de taxa e a inscrição da loja fica como era');
// quem já estava no TestFlight ganha a marca só de abrir o app
await post('/estado', { endpoint: 'apns:p:' + LOJA, previa: true });
ok([...mapa.values()].map((x) => x.m).find((x) => x && x.s && x.s.apns === LOJA).p === 1, 'quem já tinha os avisos ligados passa a receber ao abrir a versão de teste');
// 6) 21/12: o arquivo do ano atrasou horas; o servidor pega a PTAX final direto no Banco Central, nunca a parcial
mapa.delete('estado:caro'); apple = []; pontos = ate('2026-05-08');
const bol = (d, h, v, t) => ({ cotacaoCompra: v, cotacaoVenda: v, dataHoraCotacao: d + ' ' + h, tipoBoletim: t }), V11 = P.find((x) => x.d === '2026-05-11').v;
bc = [bol('2026-05-08', '13:03:00', 5, 'Fechamento'), bol('2026-05-11', '10:03:00', 4.5, 'Abertura')]; await as('2026-05-11T13:01'); ok(apple.length === 0, 'só a parcial do dia: não avisa');
bc = null; await as('2026-05-11T13:05'); ok(apple.length === 0, 'Banco Central fora do ar: não avisa e tenta de novo');
bc = [bol('2026-05-11', '10:03:00', 4.5, 'Abertura'), bol('2026-05-11', '13:03:00', V11, 'Fechamento')]; await as('2026-05-11T13:10');
ok(apple.length >= 1 && /R\$ 4,897/.test(apple[0].b.aps.alert.body), 'arquivo atrasado: o aviso sai com a PTAX final do Banco Central');
const nC = apple.length; await as('2026-05-11T13:15'); ok(apple.length === nC, 'e não repete');
const cons = { dia: '2026-05-11', ptax: { USD: { boletins: [{ tipo: 'parcial', venda: 4.5 }, { tipo: 'final', venda: V11 }], anterior: { dia: '2026-05-08', venda: 5 } } } };
[ate('2026-05-07'), ate('2026-05-08'), ate('2026-05-11')].forEach((l) => ok(JSON.stringify(S.juntar(l, S.daConsulta(cons)).slice(-2).map((x) => [x.d, x.v])) === JSON.stringify(completar(l, cons.ptax.USD, '2026-05-11').slice(-2).map((x) => [x.d, x.v])), 'app e servidor completam a lista igual (' + l.at(-1).d + ')'));
ok(S.daConsulta(null).length === 0 && S.daConsulta({ ptax: { USD: null } }).length === 0, 'sem resposta, a lista fica como está');
console.log(falhas ? falhas + ' falha(s)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
