// 21/12 (Diego: "o usuário teria só um lado... não era para perguntar qual conta aparece na tela inicial"): entrada nova da
// versão de teste. Primeira abertura e troca de lado usam as mesmas telas, sem pessoa ou empresa, sem nome e @ e sem a
// pergunta da conta; trocar de lado encerra o objetivo anterior (histórico, sem aviso, checklist nem alerta), o alerta e os avisos
// são oferecidos logo no início e os lembretes do $pot respeitam o limite (2 por semana, 60 dias depois de dois "Agora não"). FOTOS=pasta guarda as fotos das telas.
// Uso: servidor local na raiz (porta 8765) e APP=http://localhost:8765/app-previa/ node ferramentas/teste-entrada-nova.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..'), APP = process.env.APP || 'http://localhost:8765/app-previa/', FOTOS = process.env.FOTOS;
const FIX = JSON.parse(fs.readFileSync(path.join(RAIZ, 'ferramentas/fixtures/hoje-2026-12-14-pregao.json')));
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const SER = { dia: '2026-12-14', pontos: [] }; for (let m = 0; m <= 400; m += 5) SER.pontos.push({ em: new Date(Date.parse('2026-12-14T09:00:00-03:00') + m * 60000).toISOString(), valor: +(5.771 - 0.02 * Math.sin(m / 60)).toFixed(4) });
const EM = Date.parse('2026-11-17T12:00:00-03:00');
const CASA = { id: 'v1', tipo: 'pagar', lado: 'paga', valor: 300000, data: '2027-02-10', desc: 'Casa Miami', cotAnotada: 5.785, em: EM }, PAG = { id: 'v2', origem: 'inicio', tipo: 'pagar', lado: 'paga', valor: 100000, data: '2027-09-25', desc: '', cotAnotada: 5.7, em: EM + 1 };
const nova = /lib\/entrada-nova\.js/.test(fs.readFileSync(path.join(RAIZ, 'app-previa/index.html'), 'utf8')) && /app-previa/.test(APP);
(async () => {
  const b = await chromium.launch();
  async function abrir(ls, tela, op) {
    op = op || {};
    const ctx = await b.newContext({ viewport: tela || { width: 393, height: 759 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', deviceScaleFactor: FOTOS ? 2 : 1 });
    await ctx.route('**/hoje.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(FIX) }));
    await ctx.route(/workers\.dev/, r => { const u = r.request().url(); return r.fulfill({ contentType: 'application/json', body: /serie(\?|$)/.test(u) && !/dia=/.test(u) ? JSON.stringify(SER) : '{"dia":"","pontos":[]}' }); });
    await ctx.route(/awesomeapi|workers\.dev\/dolar/, r => r.fulfill({ contentType: 'application/json', body: '{}' }));
    await ctx.route(/goatcounter/, r => r.fulfill({ status: 204, body: '' }));
    // avisos do celular e a ponte do iPhone de mentira: guardam o que foi pedido
    await ctx.route(/lib\/avisos\.js/, r => r.fulfill({ contentType: 'text/javascript', body: `(function(){var st=${JSON.stringify(op.avisos || 'pode')};window.PEDIDOS=[];window.SpotNativo={pedir:function(n,x){PEDIDOS.push([n,x&&x.lembrete]);return Promise.resolve({ok:true})}};
      var lig=function(){return localStorage.getItem('teste-ligado')==='1'};window.SpotAvisos={nativo:true,abrirAjustes:function(){PEDIDOS.push(['ajustes'])},situacao:function(){return localStorage.getItem('teste-bloq')?'bloqueado':st==='nega'?'pode':st},ligado:lig,textos:lig,
      ligar:function(a){PEDIDOS.push(['ligar',a.map(function(x){return x.valor})]);if(st==='nega'||localStorage.getItem('teste-nega')){localStorage.setItem('teste-bloq','1');return Promise.reject(new Error('negado'))}localStorage.setItem('teste-ligado','1');return Promise.resolve({})},
      desligar:function(){return Promise.resolve()},sincronizar:function(a){PEDIDOS.push(['sinc',a.map(function(x){return x.valor})]);return Promise.resolve(null)},trocarTextos:function(){return Promise.resolve()},puxar:function(){return Promise.resolve(${JSON.stringify(op.servidor || null)})}}})();` }));
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
    await p.clock.install({ time: new Date(op.hora || '2026-12-14T15:40:00-03:00').getTime() });
    await p.addInitScript(ls => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1'); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');
      if (ls) { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); for (const k in ls) localStorage.setItem(k, typeof ls[k] === 'string' ? ls[k] : JSON.stringify(ls[k])); } }, ls || null);
    await p.goto(APP); await p.waitForSelector(ls ? '.ag3-n' : '.sent-in', { timeout: 20000 }); await p.waitForTimeout(3500);
    return { p, ctx };
  }
  const foto = async (p, n) => { if (FOTOS) { await p.waitForTimeout(500); await p.screenshot({ path: path.join(FOTOS, n + '.png') }); } };
  const ls = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k)), k);
  const txt = p => p.evaluate(() => (document.querySelector('.sent') || { innerText: '' }).innerText);
  const toque = async (p, s) => { await p.click(s); await p.waitForTimeout(350); };
  const trocar = async p => { await p.click('#t-meu'); await p.waitForTimeout(700); await toque(p, '#p-meu .mu3-trocar'); };
  // nada cortado: botão de baixo na tela, título sem sobrar para os lados
  const cabe = (p, n) => p.evaluate(() => { const q = document.querySelector('.sent-pe').getBoundingClientRect(), m = document.querySelector('.sent-meio'), larg = [...document.querySelectorAll('.sent *')].filter(e => !e.closest('svg,.sent-dias,.sent-cena') && e.className !== 'sent-dia' && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && !/INPUT/.test(e.tagName)).map(e => e.className || e.tagName); return { pe: q.bottom <= innerHeight, larg, rola: m ? m.scrollHeight - m.clientHeight : 0 }; }).then(r => ok(r.pe && !r.larg.length, n + ': cabe na tela' + (r.rola > 0 ? ' (rola ' + r.rola + ' px)' : '') + (r.larg.length ? ' ' + r.larg.join(',') : '')));

  // os cenários não dependem um do outro: rodam ao mesmo tempo
  const cenarios = [async () => { // 1. primeira abertura
  const { p, ctx } = await abrir(null);
  ok(/Quanto vale um dólar/.test(await txt(p)) && await p.$('.sent-cena path'), 'abre com o $pot sobre a linha do dólar'); await cabe(p, 'abertura'); await foto(p, '1-abertura');
  await toque(p, '[data-comecar]'); let t = await txt(p);
  ok(/O que você faz com o dólar/.test(t) && /Para mim/.test(t) && /Para a empresa/.test(t), 'para mim e para a empresa na mesma tela');
  ok(!/pessoa ou empresa|Como posso te chamar/i.test(t) && !(await p.$('.sr-ini')), 'não pergunta pessoa ou empresa nem o nome');
  ok(await p.isDisabled('[data-seguir]'), 'sem escolher, o Continuar fica apagado');
  await toque(p, '[data-lado="viagem"]'); await toque(p, '[data-lado="imovel"]'); await toque(p, '[data-lado="viagem"]');
  ok(await p.evaluate(() => document.querySelectorAll('[data-lado].on').length) === 1, 'só um lado fica marcado'); await cabe(p, 'lado'); await foto(p, '2-lado');
  await toque(p, '[data-seguir]'); await toque(p, '[data-v="3000"]');
  ok(await p.isDisabled('[data-ver]'), 'com valor e sem data, o botão espera');
  await toque(p, '[data-mes="2027-02"]'); ok(await p.isDisabled('[data-ver]') && /Que dia/.test(await txt(p)), 'o mês pede o dia');
  await toque(p, '[data-dia="2027-02-10"]'); await cabe(p, 'quanto e quando'); await foto(p, '3-quanto-quando');
  await toque(p, '[data-ver]'); await p.waitForTimeout(500); t = await txt(p);
  ok(/Quer um alerta de taxa/.test(t) && /Sua viagem custa hoje R\$/.test(t.replace(/\u00a0/g, ' ')) && await p.$$eval('[data-al]', l => l.length) === 3, 'o alerta de taxa é oferecido logo no início, com três taxas'); await cabe(p, 'alerta');
  await p.fill('[data-al-dig]', ''); await p.type('[data-al-dig]', '99'); await toque(p, '[data-al-ok]'); ok(/Escolha um valor entre/.test(await txt(p)) && !(await ls(p, 'spot-alertas') || []).length, 'taxa fora da faixa não entra');
  await p.click('[data-al]:nth-child(2)'); await p.waitForTimeout(200); await foto(p, '4-alerta'); await toque(p, '[data-al-ok]'); const al = await ls(p, 'spot-alertas'); t = await txt(p);
  ok(al.length === 1 && al[0].dir === 'abaixo' && /Falta ligar os avisos/.test(t) && t.includes(String(al[0].valor.toFixed(3)).replace('.', ',')), 'anotou o alerta e pede os avisos do celular, dizendo por quê'); await cabe(p, 'avisos'); await foto(p, '4b-avisos');
  await toque(p, '[data-av-sim]'); await p.waitForTimeout(700); ok(await p.evaluate(v => PEDIDOS.some(x => x[0] === 'ligar' && x[1][0] === v), al[0].valor), 'os avisos ligam no toque, já com o alerta');
  const v = await ls(p, 'spot-vencs'), pf = await ls(p, 'spot-perfil');
  ok(v.length === 1 && v[0].valor === 3000 && v[0].data === '2027-02-10' && v[0].tipo === 'viagem' && pf.conta === v[0].id && pf.quem === 'pessoa' && pf.objetivo === 'viagem', 'uma conta e o lado gravados');
  await p.clock.runFor(20000); const fala = await p.evaluate(() => (document.querySelector('#conversa') || { innerText: '' }).innerText);
  ok(!/Me conta o seu lado/.test(fala), 'o $pot não pede de novo o lado que a pessoa acabou de dar: ' + fala.replace(/\s+/g, ' ').slice(0, 90));
  ok(/3\.000/.test(await p.textContent('.ag3-obj')) && !(await p.$('.esc-conta')), 'a Agora já mostra a viagem, sem perguntar qual conta'); await foto(p, '5-agora');
  ok(!(await p.$('#folha:not([hidden])')), 'nenhuma pergunta de nome logo depois da entrada');
  const g = await ls(p, 'spot-lembretes'); ok(g && g.prox > '2026-12-14' && g.prox <= '2026-12-17', 'nenhum lembrete no dia da entrada (o primeiro fica para ' + (g && g.prox) + ')');
  await p.reload(); await p.waitForTimeout(2500); await p.clock.runFor(40000); await p.waitForTimeout(400);
  ok(!(await p.$('#folha:not([hidden])')) && !(await p.$('.sp-lemb')), 'reabrir no mesmo dia não pede nome nem nada');
  await ctx.close();

  }, async () => { // 2. Diego: Casa Miami e Pagamento salvos, refaz o lado
  let t, v; const { p, ctx } = await abrir({ 'spot-vencs': [CASA, PAG], 'spot-perfil': { quem: 'empresa', lado: 'paga', objetivo: 'paga', valor: 0 }, 'spot-conta-tela': 'v2', 'teste-ligado': '1', 'spot-alertas': [{ valor: 5.6, dir: 'abaixo', criadoEm: EM }],
    'spot-check-alarmes': { v1: { 7: 1 }, v2: { 30: 1 } }, 'spot-venc-push': { 'venc-v1': '2027-02-10|300000|pagar', 'venc-v2': '2027-09-25|100000|pagar' } });
  const pediu = (n, id) => p.evaluate(([n, id]) => PEDIDOS.some(x => x[0] === n && x[1] === id), [n, id]);
  ok(/100\.000/.test(await p.textContent('.ag3-obj')), 'quem tinha várias contas fica com a que já aparecia na Agora');
  v = await ls(p, 'spot-vencs'); ok(v.length === 2 && v[0].fim && !v[1].fim && (await ls(p, 'spot-alertas')).length === 1, 'a outra vai para o histórico e nada se perde');
  ok(await pediu('lembrete-tirar', 'venc-v1') && await pediu('lembrete-tirar', 'check-v1-7') && !(await pediu('lembrete-tirar', 'venc-v2')) && !(await pediu('lembrete-tirar', 'check-v2-30')), 'os avisos do iPhone da encerrada saem; os da atual ficam');
  await p.clock.runFor(40000); await p.waitForTimeout(400); t = (await p.textContent('.sp-lemb')).replace(/\s+/g, ' ');
  ok(/um objetivo por vez/.test(t) && /Fiquei com Pagamento, US\$ 100 mil/.test(t) && /Casa Miami, US\$ 300 mil, 10\/02 foi para o histórico/.test(t), 'o $pot conta uma vez o que mudou: ' + t); await foto(p, '6-um-objetivo');
  await toque(p, '[data-lb-sim]'); await p.waitForTimeout(400); await p.reload(); await p.waitForTimeout(2500); await p.clock.runFor(40000); ok(!(await p.$('.sp-lemb')), 'e não repete nem emenda outro lembrete no mesmo dia');
  await p.click('#t-meu'); await p.waitForTimeout(700); t = await p.textContent('#p-meu');
  ok(/Histórico/.test(t) && /Casa Miami/.test(await p.textContent('.mu3-hist')) && !/Guardados/.test(t) && !(await p.$('[data-mu-usar]')) && !(await p.$('.mu3-hist button')), 'o histórico é só para consulta, sem Usar');
  await toque(p, '#p-meu .mu3-trocar'); ok(await p.$('[data-lado="paga-e"].on') && !/Quanto vale um dólar/.test(await txt(p)), 'trocar abre direto no lado, com o atual marcado'); await foto(p, '7-lado');
  await toque(p, '[data-lado="recebe-e"]'); await toque(p, '[data-seguir]'); t = (await txt(p)).replace(/\s+/g, ' ');
  ok(/Trocar de objetivo/.test(t) && /Pagamento, US\$ 100 mil, 25\/09/.test(t) && /Aviso do vencimento/.test(t) && /Checklist/.test(t) && /R\$ 5,600/.test(t), 'antes de trocar, diz o que deixa de ser acompanhado'); await cabe(p, 'antes de trocar'); await foto(p, '8-antes-de-trocar');
  const antes = JSON.stringify([await ls(p, 'spot-vencs'), await ls(p, 'spot-perfil'), await ls(p, 'spot-alertas')]);
  await toque(p, '[data-trocar-nao]'); await p.waitForTimeout(500); ok(antes === JSON.stringify([await ls(p, 'spot-vencs'), await ls(p, 'spot-perfil'), await ls(p, 'spot-alertas')]) && !(await p.$('.sent')), 'Ficar com o atual não muda nada');
  await trocar(p); await toque(p, '[data-lado="viagem"]'); await toque(p, '[data-x]'); await p.waitForTimeout(500); ok(antes === JSON.stringify([await ls(p, 'spot-vencs'), await ls(p, 'spot-perfil'), await ls(p, 'spot-alertas')]), 'fechar no X não muda nada');
  // mesmo lado: muda a conta, não encerra nem pergunta nada
  await trocar(p); await toque(p, '[data-seguir]'); ok(await p.inputValue('[data-dig]') === '100.000' || await p.$('[data-v="100000"].on'), 'mesmo lado: abre com o valor de hoje');
  await toque(p, '[data-v="200000"]'); await toque(p, '[data-ver]'); await p.waitForTimeout(700); v = await ls(p, 'spot-vencs');
  ok(v.length === 2 && v[1].valor === 200000 && !v[1].fim && (await ls(p, 'spot-alertas')).length === 1, 'muda a mesma conta e o alerta continua');
  await trocar(p); await toque(p, '[data-lado="recebe-e"]'); await toque(p, '[data-seguir]'); await toque(p, '[data-trocar-sim]'); await toque(p, '[data-v="50000"]'); await toque(p, '[data-mes="2027-01"]'); await toque(p, '[data-dia="2027-01-15"]'); await toque(p, '[data-ver]');
  t = (await txt(p)).replace(/\s+/g, ' '); ok(/Pagamento, US\$ 200 mil, 25\/09 foi para o histórico/.test(t) && /Anotar um alerta de taxa/.test(t), 'diz que o anterior foi para o histórico e oferece um alerta novo'); await cabe(p, 'trocado'); await foto(p, '9-trocado');
  await p.clock.runFor(3000); v = await ls(p, 'spot-vencs');
  ok(!(await ls(p, 'spot-alertas')).length && v[1].alertas[0] === 5.6 && await p.evaluate(() => { const s = PEDIDOS.filter(x => x[0] === 'sinc').pop(); return s && !s[1].length; }), 'o alerta do antigo sai do aparelho e do servidor');
  ok(await pediu('lembrete-tirar', 'venc-v2') && await pediu('lembrete-tirar', 'check-v2-30'), 'o aviso de vencimento e o relógio da checklist do antigo saem do iPhone');
  const igual = (a, id) => { const x = v.find(y => y.id === id); return x && x.fim && x.data === a.data && x.desc === a.desc && x.cotAnotada === a.cotAnotada && x.em === a.em; };
  ok(v.length === 3 && igual(CASA, 'v1') && igual(PAG, 'v2') && !v[2].fim, 'os dois antigos ficam no histórico, com os dados intactos, e só o novo segue');
  await toque(p, '[data-pronto]'); ok(/recebimento/.test(await txt(p)) && await p.$eval('[data-al] small', e => /^\+/.test(e.textContent)), 'para quem recebe, as taxas sugeridas são de alta'); await toque(p, '[data-al]'); await toque(p, '[data-al-ok]'); await p.waitForTimeout(700);
  ok(!(await p.$('.sent')) && (await ls(p, 'spot-alertas'))[0].dir === 'acima', 'com os avisos já ligados, anotar o alerta encerra a troca');
  ok(!(await p.$('.esc-conta')) && /50\.000/.test(await p.textContent('#p-meu .mu3-v')), 'o novo objetivo já aparece, sem a pergunta antiga'); await foto(p, '10-objetivo');
  await p.evaluate(() => { document.querySelector('#rolagem').scrollTop = 9999; }); await foto(p, '11-historico');
  const larg = await p.evaluate(() => [...document.querySelectorAll('.mu3-outras *')].filter(e => e.getBoundingClientRect().right > innerWidth).length); ok(!larg, 'o histórico cabe na largura');
  // só acompanho
  await trocar(p); await toque(p, '[data-lado="acompanha"]'); await toque(p, '[data-seguir]'); await toque(p, '[data-trocar-sim]'); await toque(p, '[data-sem-alerta]'); await p.waitForTimeout(700); await p.click('#t-agora'); await p.waitForTimeout(600);
  ok(await p.$('.ag3-obj-vazio') && (await ls(p, 'spot-vencs')).every(x => x.fim), 'Só acompanho: a Agora fica sem conta e as três ficam no histórico');
  await p.reload(); await p.waitForTimeout(3000); ok(await p.$('.ag3-obj-vazio') && !(await p.$('.sent')), 'reabrir mantém a escolha');
  await p.click('#t-meu'); await p.waitForTimeout(600); await p.click('[data-mu-limpar="1"]'); await p.click('[data-mu-limpar="nao"]'); ok((await ls(p, 'spot-vencs')).length === 3, 'limpar o histórico pede confirmação');
  await p.click('[data-mu-limpar="1"]'); await p.click('[data-mu-limpar="sim"]'); ok(!(await ls(p, 'spot-vencs')).length && !(await p.$('.mu3-hist')), 'e apaga só depois do sim');
  await ctx.close();

  }, async () => { // 2b. conta nova por outro caminho (Fazer a conta) também encerra a atual; o servidor não traz de volta alerta encerrado
  const { p, ctx } = await abrir({ 'spot-vencs': [{ ...CASA, fim: EM, alertas: [5.5] }, PAG], 'spot-perfil': { quem: 'empresa', lado: 'paga', objetivo: 'paga', valor: 0, conta: 'v2' }, 'spot-alertas': [{ valor: 5.6, dir: 'abaixo', criadoEm: EM }], 'teste-ligado': '1' }, null, { servidor: [{ valor: 5.5, dir: 'abaixo' }, { valor: 5.6, dir: 'abaixo' }] });
  ok(JSON.stringify((await ls(p, 'spot-alertas')).map(x => x.valor)) === '[5.6]', 'alerta de objetivo encerrado que ficou no servidor não volta'); await p.clock.runFor(3000);
  ok(await p.evaluate(() => PEDIDOS.some(x => x[0] === 'sinc' && x[1].join() === '5.6')), 'e sai do servidor na abertura');
  await p.evaluate(() => { const b = document.createElement('button'); b.setAttribute('data-calc', ''); document.body.appendChild(b); b.click(); b.remove(); }); await p.waitForTimeout(500);
  await p.fill('#calc-valor', '8000'); await p.click('#calc-anotar'); await p.waitForTimeout(1500);
  /* 31/12: abre a folha nova do valor */ok(/A atual vai para o histórico/.test(await p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('.mx').innerText)) && await p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('#vq0').value) === '8.000', 'a folha de conta nova avisa que o atual vai para o histórico');
  const na = (s, v) => p.evaluate(([s, v]) => { const e = document.querySelector('#ag5').shadowRoot.querySelector(s); if (v) { e.value = v; e.dispatchEvent(new Event('change')); } else e.click(); }, [s, v]).then(() => p.waitForTimeout(900));
  await na('#vq2', '2027-03-01'); await na('#vq3'); await na('[data-ob="Importo"]'); const v = await ls(p, 'spot-vencs');
  ok(v[2].data === '2027-03-01' && v.filter(x => !x.fim).length === 1 && v[2].valor === 8000 && (await ls(p, 'spot-perfil')).conta === v[2].id && !(await ls(p, 'spot-alertas')).length, 'e só o novo fica em andamento');
  await ctx.close();

  }, async () => { // 2c. lembretes: 31/12 (Diego: "o mascote vai avisando", "Concordo!"): um por visita, o recusado só volta depois de uma semana, dois "Agora não" = 60 dias
  const base = { 'spot-vencs': [PAG], 'spot-perfil': { quem: 'empresa', lado: 'paga', objetivo: 'paga', valor: 0, conta: 'v2' } }, H = 'T15:40:00-03:00', dia = n => new Date(Date.parse('2026-12-14' + H) + n * 864e5);
  const { p, ctx } = await abrir(base); const vistos = [];
  for (let n = 0; n < 75; n++) {
    if (n) { await p.clock.setFixedTime(dia(n)); }
    // todo dia a pessoa abre o app; responde sempre "Agora não"
    const q = await p.evaluate(() => { const pode = SpotLembretes.pode(), k = SpotLembretes.assuntos()[0]; if (!pode || !SpotLembretes.mostrar()) return null; const b = document.querySelector('.sp-lemb:last-child, .sp-lemb'); const t = b.innerText; b.querySelector('[data-lb-nao]').click(); const f = document.querySelector('.rc-fundo'); if (f) f.remove(); return { k, t, mais: SpotLembretes.pode() }; });
    if (q) vistos.push({ n, ...q });
  }
  const dias = vistos.map(x => x.n), cont = vistos.reduce((a, x) => (a[x.k] = (a[x.k] || 0) + 1, a), {});
  ok(new Set(vistos.slice(0, 3).map(x => x.k)).size === 3, 'avisos, alerta e perfil se revezam: ' + vistos.map(x => x.n + ' ' + x.k).join(', '));
  ok(new Set(dias).size === dias.length && vistos.every(x => !x.mais) && vistos.every((x, i) => { const a = vistos.slice(0, i).reverse().find(y => y.k === x.k); return !a || x.n - a.n >= 7; }), 'um por visita, nunca dois no mesmo dia, e o recusado só volta depois de uma semana');
  for (const k of ['avisos', 'alerta', 'perfil']) { const d = vistos.filter(x => x.k === k).map(x => x.n); ok(d.length >= 2 && (!d[2] || d[2] - d[1] >= 60), k + ': depois de dois "Agora não" descansa 60 dias (' + d.join(', ') + ')'); }
  ok(!/feche|ACC|ACE|NDF|D\+\d|tarifa|[—–]/.test(vistos.map(x => x.t).join(' ')), 'os textos dos lembretes seguem a regra de tom');
  await ctx.close();

  }, async () => { // 2d. o lembrete leva direto ao lugar; permissão negada mostra os Ajustes
  const base = { 'spot-vencs': [PAG], 'spot-perfil': { quem: 'empresa', lado: 'paga', objetivo: 'paga', valor: 0, conta: 'v2' } };
  { const { p, ctx } = await abrir({ ...base, 'spot-alertas': [{ valor: 5.6, dir: 'abaixo', criadoEm: EM }], 'teste-nega': '1' });
    await p.clock.runFor(40000); await p.waitForTimeout(400); ok(/Seu alerta de R\$ 5,600 só aparece com o app aberto/.test(await p.textContent('.sp-lemb')), 'com alerta e avisos desligados, o lembrete diz o que a pessoa perde'); await foto(p, '12-lembrete-avisos');
    await toque(p, '[data-lb-sim]'); ok(/Ajustes do iPhone/.test(await p.textContent('.sp-lemb')), 'quem nega vê o caminho dos Ajustes'); await toque(p, '.sp-lemb [data-abrir-ajustes]'); ok(await p.evaluate(() => PEDIDOS.some(x => x[0] === 'ajustes')), 'e o botão abre os Ajustes'); await ctx.close(); }
  { const { p, ctx } = await abrir({ ...base, 'teste-ligado': '1' });
    await p.clock.runFor(40000); await p.waitForTimeout(400); ok(/vigie um preço/.test(await p.textContent('.sp-lemb')), 'sem alerta, o $pot oferece vigiar um preço'); await foto(p, '13-lembrete-alerta');
    await toque(p, '[data-lb-sim]'); await p.waitForTimeout(500); ok(await p.evaluate(() => { const g = document.querySelector('#ag5'), m = g && g.shadowRoot.querySelector('.mx'); return !!m && /Alertas/.test(m.innerText) && m.getBoundingClientRect().height > 100 && !document.querySelector('.fa3 #fa3-valor'); }), 'o botão abre direto a folha do alerta (a nova, uma só)'); await ctx.close(); }
  { const { p, ctx } = await abrir({ ...base, 'spot-alertas': [{ valor: 5.6, dir: 'abaixo', criadoEm: EM }], 'teste-ligado': '1' });
    await p.clock.runFor(40000); await p.waitForTimeout(400); ok(/como te chamar/.test(await p.textContent('.sp-lemb')), 'com alerta e avisos em dia, lembra o perfil'); await foto(p, '14-lembrete-perfil');
    await toque(p, '[data-lb-sim]'); await p.waitForTimeout(500); ok(await p.$('#folha:not([hidden])'), 'e abre o passo que falta'); await ctx.close(); }
  if (!nova) { const { p, ctx } = await abrir(null, null, { avisos: 'nega' });
    await toque(p, '[data-acomp]'); await p.waitForTimeout(400); ok(/dólar está em R\$/.test((await txt(p)).replace(/\u00a0/g, ' ')), 'quem só acompanha também pode marcar uma taxa'); await toque(p, '[data-al-nao]'); await toque(p, '[data-av-sim]');
    ok(/ficaram desligados/.test(await txt(p)), 'na entrada, permissão negada mostra os Ajustes'); await cabe(p, 'negado'); await foto(p, '15-negado'); await toque(p, '[data-aj-nao]'); await p.waitForTimeout(500); ok(!(await p.$('.sent')), 'e dá para seguir'); await ctx.close(); }

  }, async () => { // 3. valor antigo só no perfil, sem data, não se perde; outro valor em reais; ainda não sei a data
  const { p, ctx } = await abrir({ 'spot-perfil': { lado: 'paga', objetivo: 'familia', valor: 7000, cotAnotada: 5.6, em: EM } });
  await trocar(p); await toque(p, '[data-lado="imovel"]'); await toque(p, '[data-seguir]'); await toque(p, '[data-trocar-sim]'); await toque(p, '[data-sentido="recebe"]'); await toque(p, '[data-outro]'); await toque(p, '[data-m="BRL"]'); await p.fill('[data-dig]', '1500000'); await toque(p, '[data-sem]'); await foto(p, '10-outro-valor');
  await toque(p, '[data-ver]'); await toque(p, '[data-sem-alerta]'); await p.waitForTimeout(600); const v = await ls(p, 'spot-vencs');
  ok(v.length === 2 && v.some(x => x.valor === 7000 && x.obj === 'familia' && x.cotAnotada === 5.6 && x.fim), 'o valor antigo do perfil vai para o histórico');
  ok(v.some(x => x.valor === 1500000 && x.moeda === 'BRL' && x.lado === 'recebe' && x.obj === 'imovel' && !x.data), 'venda de imóvel em reais, sem data');
  ok(/1\.500\.000/.test(await p.textContent('#p-meu .mu3-v')), 'e aparece na aba Objetivo');
  // data que já passou não vale (o iPhone ignora o mínimo do campo)
  await trocar(p); await toque(p, '[data-lado="paga-p"]'); await toque(p, '[data-seguir]'); await toque(p, '[data-trocar-sim]'); await toque(p, '[data-v="1000"]');
  await p.evaluate(() => { const i = document.querySelector('[data-outra]'); i.value = '2026-12-01'; i.dispatchEvent(new Event('change')); }); ok(await p.isDisabled('[data-ver]'), 'data que já passou não entra');
  await p.evaluate(() => { const i = document.querySelector('[data-outra]'); i.value = '2027-10-05'; i.dispatchEvent(new Event('change')); }); ok(!(await p.isDisabled('[data-ver]')) && /05\/10\/2027/.test(await txt(p)), 'outra data mais à frente entra');
  await ctx.close();

  }, ...[{ width: 375, height: 647 }, { width: 320, height: 568 }, { width: 820, height: 1180 }].map(tela => async () => { // 4. telas menores e maiores
    const { p, ctx } = await abrir(null, tela); const n = tela.width + 'x' + tela.height;
    await cabe(p, n + ' abertura'); await foto(p, 'x-' + n + '-1'); await toque(p, '[data-comecar]'); await toque(p, '[data-lado="mudanca"]'); await cabe(p, n + ' lado'); await foto(p, 'x-' + n + '-2');
    await toque(p, '[data-seguir]'); await toque(p, '[data-mes="2027-01"]'); await cabe(p, n + ' quanto'); await foto(p, 'x-' + n + '-3'); await toque(p, '[data-v]'); await toque(p, '[data-sem]'); await toque(p, '[data-ver]'); await cabe(p, n + ' alerta'); await foto(p, 'x-' + n + '-4'); await toque(p, '[data-al]'); await toque(p, '[data-al-ok]'); await cabe(p, n + ' avisos'); await ctx.close();
  })];
  // 26/12: com lib/entrada-nova.js ligada no index.html, as telas da entrada são conferidas por teste-entrada-tres-passos.js
  // (os mesmos casos, no desenho novo). Aqui seguem os que não passam por elas: conta nova por outro caminho e os lembretes
  const rodar = nova ? cenarios.slice(2, 5) : cenarios; // 2b, 2c e 2d
  if (nova) ok(rodar.length === 3, 'entrada nova ligada: os casos das telas estão em teste-entrada-tres-passos.js');
  await Promise.all(rodar.map(f => f().catch(e => { falhas++; console.log('FALHA ' + e.message.split('\n').slice(0, 3).join(' ')); })));
  await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})();
