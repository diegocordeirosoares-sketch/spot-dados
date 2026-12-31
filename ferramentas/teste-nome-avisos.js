// 31/12/2026 (Diego aprovou os 11 textos): o primeiro nome da pessoa só nos avisos dela. Confere o texto com e sem nome, a trava de tom,
// um aviso com nome por dia, um aviso só no dia do objetivo, a troca de nome e que o nome fica no celular (nada dele vai ao servidor).
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-nome-avisos.js
const fs = require('fs'), vm = require('vm'), path = require('path'), R = path.join(__dirname, '..');
const { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js');
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const igual = (a, b, t) => ok(a === b, t + (a === b ? '' : '\n   saiu:     ' + a + '\n   esperado: ' + b));
global.window = global; global.document = {}; ['nome', 'feriados', 'lembretes', 'calendario', 'dados'].forEach(f => { try { require(R + '/app-previa/lib/' + f + '.js'); } catch (e) { if (f !== 'dados') throw e; } });
const L = SpotAviso9, cal = (d, de) => SpotCalendario.textoAviso(d, de, { juros: { '2027-01-27': ['BR', 'US'] }, taxas: {} });

console.log('os textos aprovados');
const OPER = 'Se ainda falta enviar, fale com a Mesa para assessorar você na sua operação.';
[[L.noDia('viagem'), 'Chegou o dia da viagem, Diego. Antes de sair, confira o passaporte e o cartão. Boa viagem!', 'Chegou o dia da viagem. Antes de sair, confira o passaporte e o cartão. Boa viagem!'],
  [L.noDia('pagar'), 'Diego, o seu pagamento lá fora vence hoje. ' + OPER, 'O seu pagamento lá fora vence hoje. ' + OPER],
  [L.noDia('receber'), 'Hoje é o dia do seu recebimento, Diego. Confira se o dinheiro chegou e quanto entrou em reais.', 'Hoje é o dia do seu recebimento. Confira se o dinheiro chegou e quanto entrou em reais.'],
  [L.etapa('viagem', 30), 'Diego, falta um mês para a sua viagem. Dá para ver a primeira parte da lista com calma.', 'Falta um mês para a sua viagem. Dá para ver a primeira parte da lista com calma.'],
  [L.etapa('viagem', 7), 'A viagem é daqui a uma semana, Diego. Veja o que ainda está aberto na sua lista.', 'A viagem é daqui a uma semana. Veja o que ainda está aberto na sua lista.'],
  [L.etapa('viagem', 1), 'Diego, a viagem é amanhã. Dê uma última olhada na lista ainda hoje.', 'A viagem é amanhã. Dê uma última olhada na lista ainda hoje.'],
  [cal('2027-04-21', '2027-04-20'), 'Amanhã é Tiradentes e não tem câmbio no Brasil, Diego. O que for para esta semana pode ser programado hoje. Volta na quinta, 22/04.', 'Amanhã é Tiradentes e não tem câmbio no Brasil. O que for para esta semana pode ser programado hoje. Volta na quinta, 22/04.'],
  [cal('2027-01-18', '2027-01-15'), 'Diego, segunda, 18/01, é feriado nos EUA. Aqui o câmbio é normal, mas o dinheiro pode cair lá só na terça.', 'Segunda, 18/01, é feriado nos EUA. Aqui o câmbio é normal, mas o dinheiro pode cair lá só na terça.'],
  [cal('2027-01-27', '2027-01-26'), 'Amanhã saem os juros do Copom e do Fed, Diego. O dólar pode oscilar mais perto da decisão.', 'Amanhã saem os juros do Copom e do Fed. O dólar pode oscilar mais perto da decisão.']
].forEach(([t, com, sem], i) => { igual(L.escreve(t, 'Diego'), com, 'texto ' + (i + 3) + ' com nome'); igual(L.escreve(t, ''), sem, 'texto ' + (i + 3) + ' sem nome'); });
igual(L.escreve(L.etapa('receber', 7), 'Ana'), 'O recebimento é daqui a uma semana, Ana. Veja o que ainda está aberto na sua lista.', 'recebimento no masculino');
igual(L.escreve(L.etapa('pagar', 12), ''), 'Faltam 12 dias para o seu pagamento. Dá para ver a primeira parte da lista com calma.', 'etapa ligada depois da hora diz os dias de verdade');

console.log('todos os avisos do calendário de 2027');
const F = SpotFeriados, soma = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), ruins = []; let n = 0, maior = 0;
const PROIB = /\b(ACC|ACE|NDF)\b|D\s?\+\s?\d|fech(e|ar) o câmbio|\bvai (subir|cair)\b|\{|\}|undefined|NaN| {2}|\.\.| ,|—| - /i;
for (let d = '2027-01-01'; d <= '2027-12-31'; d = soma(d, 1)) { if (!F.entre(d, d, 1).length && d !== '2027-01-27') continue; for (const k of [0, 1, 3, 7]) for (const nm of ['', 'Diego']) { const t = L.escreve(cal(d, soma(d, -k)), nm); n++; maior = Math.max(maior, t.length); if (!t || PROIB.test(t) || !/^[A-ZÀ-Ý]/.test(t) || !/\.$/.test(t) || (nm ? t.split(nm).length !== 2 && !/fim de semana|feriado|câmbio/.test(t) : /Diego/.test(t))) ruins.push(d + ' ' + t); } }
ok(n > 200 && !ruins.length, n + ' frases sem defeito ' + ruins.slice(0, 3).join(' | ')); ok(maior <= 230, 'a mais longa tem ' + maior + ' letras');

console.log('o nome');
[['Diego Cordeiro', 'Diego'], ['DIEGO', 'Diego'], ['maria eduarda', 'Maria'], ['Dr João Silva', 'João'], ["D'Ávila", "D'Ávila"], ['Ana-Clara Souza', 'Ana-Clara'], ['', ''], ['@dcs87', ''], ['Dra', ''], ['x'.repeat(30), '']].forEach(([a, b]) => igual(L.primeiro(a), b, 'nome "' + a.slice(0, 16) + '"'));
ok(L.escreve('{I}oi{V}', '$& $1') === '$& $1, oi, $& $1', 'nome com cifrão não vira código');

console.log('alerta de preço no site e no Android: quem põe o nome é o celular');
const sw = async (m, guardado) => { const ev = {}, saiu = []; const self = { addEventListener: (t, f) => { ev[t] = f; }, registration: { showNotification: async (t, o) => { saiu.push(o.body); }, getNotifications: async () => [] }, navigator: {} };
  vm.runInNewContext(fs.readFileSync(R + '/app-previa/sw.js', 'utf8'), { self, URL, Promise, caches: { open: async k => { if (guardado === 'erro') throw new Error('x'); return { match: async u => k === 'spot-eu' && guardado ? { text: async () => guardado } : undefined }; } } });
  let w; ev.push({ data: { json: () => m }, waitUntil: x => { w = x; } }); await w; return saiu[0]; };
const AL = { titulo: 'Dólar a R$ 5,604', corpo: 'Chegou aos R$ 5,60 que você marcou.', corpoNome: '{nome}, o dólar chegou aos R$ 5,60 que você marcou.' };

(async () => {
  igual(await sw(AL, 'Diego'), 'Diego, o dólar chegou aos R$ 5,60 que você marcou.', 'com nome guardado'); igual(await sw(AL, ''), AL.corpo, 'sem nome guardado'); igual(await sw(AL, 'erro'), AL.corpo, 'se a leitura falha, chega o texto sem nome'); igual(await sw({ corpo: 'O fechamento saiu.' }, 'Diego'), 'O fechamento saiu.', 'aviso que vai para todos nunca leva nome');

  console.log('no app');
  const b = await chromium.launch(), ped = p => p.evaluate(() => window.__ped.splice(0)), lem = l => l.filter(x => x[0] === 'lembrete').map(x => x[1]);
  const caso = async o => { const rede = [], r = await abrir(b, [402, 778], Object.assign({ espera: 100 }, o)); r.p.on('request', q => { if (/workers\.dev/.test(q.url())) rede.push(q.url() + (q.postData() || '')); });
    await r.p.evaluate(() => { window.__ped = []; window.SpotNativo = { pedir: (a, d) => { window.__ped.push([a, d]); return Promise.resolve(a === 'avisos-estado' ? { ok: true, estado: 'liberado' } : { ok: true }); } }; SpotAvisos.ligado = () => true; }); await r.p.waitForTimeout(8000); return Object.assign(r, { rede }); };
  const V = { id: 'v1', obj: 'viagem', tipo: 'viagem', lado: 'paga', valor: 10000, data: '2027-03-12' };
  let r = await caso({ conta: V, nome: 'Diego Cordeiro', ls: { 'spot-check-alarmes': { v1: { 7: 1, 0: 1 } }, 'spot-cal-avisos': { '2027-03-12': 'dia', '2027-01-18': 'util' } } }), l = await ped(r.p), M = {}; lem(l).forEach(x => { M[x.lembrete] = x; });
  ok(l.some(x => x[0] === 'nome' && x[1].nome === 'Diego'), 'o iPhone recebe só o primeiro nome');
  ok(M['check-v1-7'] && M['check-v1-7'].dia === '2027-03-05' && /, Diego\./.test(M['check-v1-7'].texto), 'aviso da checklist já ligado é remarcado com o texto novo: ' + JSON.stringify(M['check-v1-7']));
  ok(M['cal-2027-01-18'] && /^Diego, segunda/.test(M['cal-2027-01-18'].texto) && M['cal-2027-01-18'].hora === 9, 'calendário com nome');
  await r.p.evaluate(() => { const v = JSON.parse(localStorage['spot-vencs']); v[0].valor = 12000; localStorage['spot-vencs'] = JSON.stringify(v); });
  await r.p.evaluate(() => SpotAviso9.marca('venc-v1', '2027-03-12', SpotAviso9.noDia('viagem'))); const reg = await r.p.evaluate(() => JSON.parse(localStorage['spot-lemb']).l);
  ok(reg['venc-v1'].x === 'Chegou o dia da viagem, Diego. Antes de sair, confira o passaporte e o cartão. Boa viagem!' && !/US\$|10 mil/.test(JSON.stringify(reg)), 'dia da viagem com nome e sem o valor');
  ok(reg['check-v1-0'] && reg['check-v1-0'].x === null, 'no dia, a checklist não toca junto: um aviso só');
  await r.p.evaluate(() => SpotAviso9.marca('cal-x', '2027-03-12', '{I}amanhã é feriado.')); ok(await r.p.evaluate(() => JSON.parse(localStorage['spot-lemb']).l['cal-x'].x) === 'Amanhã é feriado.', 'o segundo aviso do mesmo dia sai sem o nome');
  await ped(r.p); await r.p.evaluate(() => SpotAviso9.tira('venc-v1')); l = await ped(r.p); ok(lem(l).some(x => x.lembrete === 'check-v1-0' && /Diego/.test(x.texto)), 'sem o aviso do vencimento, o da checklist volta');
  await r.p.evaluate(() => { SpotPerfil.definirNome('Ana'); SpotAviso9.renomeia(); }); l = await ped(r.p); ok(lem(l).length >= 3 && lem(l).every(x => !/Diego/.test(x.texto)) && lem(l).some(x => /Ana/.test(x.texto)) && l.some(x => x[0] === 'nome' && x[1].nome === 'Ana'), 'trocou o nome: os avisos marcados trocam também');
  await r.p.evaluate(() => { SpotPerfil.definirNome(''); SpotAviso9.renomeia(); }); l = await ped(r.p); ok(lem(l).length >= 3 && lem(l).every(x => !/Ana|Diego/.test(x.texto)), 'apagou o nome: os avisos ficam sem nome');
  ok(!r.rede.some(u => /Diego|Ana\b/.test(decodeURIComponent(u))), 'o nome não vai ao servidor dos avisos'); ok(!r.p.erros.length, 'sem erro na tela ' + r.p.erros); await r.ctx.close();
  // às 14h25 o aviso das 9h de hoje já tocou: reabrir, com ou sem versão nova, não toca de novo
  r = await caso({ conta: Object.assign({}, V, { data: '2026-12-21' }), nome: 'Diego', ls: { 'spot-venc-push': { 'venc-v1': '2026-12-21|10000|viagem' }, 'spot-check-alarmes': { v1: { 0: 1 } } } }); l = await ped(r.p); ok(!lem(l).length, 'depois das 9h o aviso de hoje não toca outra vez ' + JSON.stringify(lem(l))); await r.ctx.close();
  r = await caso({ conta: V, ls: { 'spot-cal-avisos': { '2027-01-18': 'util' } } }); l = lem(await ped(r.p)); ok(l.length && l.every(x => /^[A-Z]/.test(x.texto) && !/\{|, \./.test(x.texto)), 'quem não informou o nome recebe a frase inteira: ' + (l[0] && l[0].texto)); await r.ctx.close();
  await b.close(); console.log('\nfalhas: ' + falhas); process.exit(falhas ? 1 : 0);
})().catch(e => { console.log('ERRO', e); process.exit(1); });
