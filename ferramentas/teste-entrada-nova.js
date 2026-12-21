// 21/12 (Diego: "o usuário teria só um lado... não era para perguntar qual conta aparece na tela inicial"): entrada nova da
// versão de teste. Primeira abertura e troca de lado usam as mesmas telas, sem pessoa ou empresa, sem nome e @ e sem a
// pergunta da conta; quem já tinha várias contas não perde nenhuma. FOTOS=pasta guarda as fotos das telas.
// Uso: servidor local na raiz (porta 8765) e APP=http://localhost:8765/app-previa/ node ferramentas/teste-entrada-nova.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..'), APP = process.env.APP || 'http://localhost:8765/app-previa/', FOTOS = process.env.FOTOS;
const FIX = JSON.parse(fs.readFileSync(path.join(RAIZ, 'ferramentas/fixtures/hoje-2026-12-14-pregao.json')));
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const SER = { dia: '2026-12-14', pontos: [] }; for (let m = 0; m <= 400; m += 5) SER.pontos.push({ em: new Date(Date.parse('2026-12-14T09:00:00-03:00') + m * 60000).toISOString(), valor: +(5.771 - 0.02 * Math.sin(m / 60)).toFixed(4) });
const EM = Date.parse('2026-11-17T12:00:00-03:00');
const CASA = { id: 'v1', tipo: 'pagar', lado: 'paga', valor: 300000, data: '2027-02-10', desc: 'Casa Miami', cotAnotada: 5.785, em: EM }, PAG = { id: 'v2', origem: 'inicio', tipo: 'pagar', lado: 'paga', valor: 100000, data: '2027-09-25', desc: '', cotAnotada: 5.7, em: EM + 1 };
(async () => {
  const b = await chromium.launch();
  async function abrir(ls, tela) {
    const ctx = await b.newContext({ viewport: tela || { width: 393, height: 759 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', deviceScaleFactor: FOTOS ? 2 : 1 });
    await ctx.route('**/hoje.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(FIX) }));
    await ctx.route(/workers\.dev/, r => { const u = r.request().url(); return r.fulfill({ contentType: 'application/json', body: /serie(\?|$)/.test(u) && !/dia=/.test(u) ? JSON.stringify(SER) : '{"dia":"","pontos":[]}' }); });
    await ctx.route(/awesomeapi/, r => r.fulfill({ contentType: 'application/json', body: '{}' }));
    await ctx.route(/goatcounter/, r => r.fulfill({ status: 204, body: '' }));
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
    await p.clock.install({ time: new Date('2026-12-14T15:40:00-03:00').getTime() });
    await p.addInitScript(ls => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1'); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');
      if (ls) { ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1')); for (const k in ls) localStorage.setItem(k, typeof ls[k] === 'string' ? ls[k] : JSON.stringify(ls[k])); } }, ls || null);
    await p.goto(APP); await p.waitForTimeout(3500);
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
  await toque(p, '[data-ver]'); await p.waitForTimeout(700); if (await p.$('[data-av-nao]')) { ok(true, 'passo dos avisos'); await foto(p, '4-avisos'); await toque(p, '[data-av-nao]'); await p.waitForTimeout(700); }
  const v = await ls(p, 'spot-vencs'), pf = await ls(p, 'spot-perfil');
  ok(v.length === 1 && v[0].valor === 3000 && v[0].data === '2027-02-10' && v[0].tipo === 'viagem' && pf.conta === v[0].id && pf.quem === 'pessoa' && pf.objetivo === 'viagem', 'uma conta e o lado gravados');
  await p.clock.runFor(20000); const fala = await p.evaluate(() => (document.querySelector('#conversa') || { innerText: '' }).innerText);
  ok(!/Me conta o seu lado/.test(fala), 'o $pot não pede de novo o lado que a pessoa acabou de dar: ' + fala.replace(/\s+/g, ' ').slice(0, 90));
  ok(/3\.000/.test(await p.textContent('.ag3-obj')) && !(await p.$('.esc-conta')), 'a Agora já mostra a viagem, sem perguntar qual conta'); await foto(p, '5-agora');
  ok(!(await p.$('#folha:not([hidden])')), 'nenhuma pergunta de nome logo depois da entrada');
  await p.reload(); await p.waitForTimeout(2500); await p.clock.runFor(15000); await p.waitForTimeout(400);
  ok(/Como posso te chamar/.test(await p.textContent('#folha')), 'o nome e o @ são pedidos uma vez, na abertura seguinte'); await foto(p, '11-nome');
  await ctx.close();

  }, async () => { // 2. Diego: Casa Miami e Pagamento salvos, refaz o lado
  let t, v, pf; const { p, ctx } = await abrir({ 'spot-vencs': [CASA, PAG], 'spot-perfil': { quem: 'empresa', lado: 'paga', objetivo: 'paga', valor: 0 }, 'spot-conta-tela': 'v2' });
  ok(/100\.000/.test(await p.textContent('.ag3-obj')), 'quem já tinha escolhido uma conta continua com ela');
  await p.click('#t-meu'); await p.waitForTimeout(700);
  ok(/Guardados/.test(await p.textContent('#p-meu')) && /Casa Miami/.test(await p.textContent('.mu3-guard')), 'a outra aparece em Guardados');
  await p.evaluate(() => { const r = document.querySelector('#rolagem'); r.scrollTop = 9999; }); await foto(p, '9-guardados');
  await toque(p, '#p-meu .mu3-trocar'); ok(await p.$('[data-lado="paga-e"].on') && !/Quanto vale um dólar/.test(await txt(p)), 'trocar abre direto no lado, com o atual marcado'); await foto(p, '6-refazer-lado');
  await toque(p, '[data-lado="recebe-e"]'); await toque(p, '[data-seguir]'); await toque(p, '[data-v="50000"]'); await toque(p, '[data-mes="2027-01"]'); await toque(p, '[data-dia="2027-01-15"]'); await toque(p, '[data-ver]');
  t = await txt(p); ok(/Pagamento, US\$ 100 mil, 25\/09, ficou guardada/.test(t.replace(/\s+/g, ' ')), 'diz qual conta ficou guardada: ' + t.replace(/\s+/g, ' ').slice(0, 160)); await cabe(p, 'guardada'); await foto(p, '7-trocado');
  await toque(p, '[data-pronto]'); await p.waitForTimeout(700); v = await ls(p, 'spot-vencs');
  const igual = (a, id) => { const x = v.find(y => y.id === id); return x && x.valor === a.valor && x.data === a.data && x.desc === a.desc && x.cotAnotada === a.cotAnotada && x.em === a.em; };
  ok(v.length === 3 && igual(CASA, 'v1') && igual(PAG, 'v2'), 'nenhuma conta se perde: valor, data, nome e cotação intactos');
  ok(!(await p.$('.esc-conta')) && /50\.000/.test(await p.textContent('#p-meu .mu3-v')), 'o novo objetivo já aparece, sem a pergunta antiga'); await foto(p, '8-objetivo');
  await toque(p, '[data-mu-usar="v1"]'); pf = await ls(p, 'spot-perfil');
  ok(pf.conta === 'v1' && pf.lado === 'paga' && /300\.000/.test(await p.textContent('#p-meu .mu3-v')), 'Usar volta para a Casa Miami, com o lado dela');
  // mesmo lado: muda a conta, não cria outra
  await trocar(p); await toque(p, '[data-seguir]'); t = await txt(p);
  ok(/mudando a conta Casa Miami/.test(t) && await p.$('[data-mes="2027-02"].on') && await p.$('[data-dia="2027-02-10"].on') && await p.inputValue('[data-dig]') === '300.000', 'mesmo lado: abre com o valor e a data de hoje, dizendo que muda a Casa Miami');
  await toque(p, '[data-v="200000"]'); await toque(p, '[data-ver]'); await p.waitForTimeout(700); v = await ls(p, 'spot-vencs');
  ok(v.length === 3 && v.find(x => x.id === 'v1').valor === 200000 && v.find(x => x.id === 'v1').desc === 'Casa Miami', 'muda a mesma conta, sem criar outra');
  // fechar no X não muda nada
  const antes = JSON.stringify([await ls(p, 'spot-vencs'), await ls(p, 'spot-perfil')]);
  await trocar(p); await toque(p, '[data-lado="viagem"]'); await toque(p, '[data-x]'); await p.waitForTimeout(500);
  ok(antes === JSON.stringify([await ls(p, 'spot-vencs'), await ls(p, 'spot-perfil')]), 'fechar no X não muda nada');
  // só acompanho: some da Agora, fica guardada
  await trocar(p); await toque(p, '[data-lado="acompanha"]'); await toque(p, '[data-seguir]'); await toque(p, '[data-pronto]'); await p.waitForTimeout(700); await p.click('#t-agora'); await p.waitForTimeout(600);
  ok(await p.$('.ag3-obj-vazio') && (await ls(p, 'spot-vencs')).length === 3, 'Só acompanho: a Agora fica sem conta e as três continuam guardadas');
  await p.reload(); await p.waitForTimeout(3000); ok(await p.$('.ag3-obj-vazio') && !(await p.$('.sent')), 'reabrir mantém a escolha');
  await ctx.close();

  }, async () => { // 3. valor antigo só no perfil, sem data, não se perde; outro valor em reais; ainda não sei a data
  const { p, ctx } = await abrir({ 'spot-perfil': { lado: 'paga', objetivo: 'familia', valor: 7000, cotAnotada: 5.6, em: EM } });
  await trocar(p); await toque(p, '[data-lado="imovel"]'); await toque(p, '[data-seguir]'); await toque(p, '[data-sentido="recebe"]'); await toque(p, '[data-outro]'); await toque(p, '[data-m="BRL"]'); await p.fill('[data-dig]', '1500000'); await toque(p, '[data-sem]'); await foto(p, '10-outro-valor');
  await toque(p, '[data-ver]'); await toque(p, '[data-pronto]'); await p.waitForTimeout(600); const v = await ls(p, 'spot-vencs');
  ok(v.length === 2 && v.some(x => x.valor === 7000 && x.obj === 'familia' && x.cotAnotada === 5.6), 'o valor antigo do perfil vira conta guardada');
  ok(v.some(x => x.valor === 1500000 && x.moeda === 'BRL' && x.lado === 'recebe' && x.obj === 'imovel' && !x.data), 'venda de imóvel em reais, sem data');
  ok(/1\.500\.000/.test(await p.textContent('#p-meu .mu3-v')), 'e aparece na aba Objetivo');
  // data que já passou não vale (o iPhone ignora o mínimo do campo)
  await trocar(p); await toque(p, '[data-lado="paga-p"]'); await toque(p, '[data-seguir]'); await toque(p, '[data-v="1000"]');
  await p.evaluate(() => { const i = document.querySelector('[data-outra]'); i.value = '2026-12-01'; i.dispatchEvent(new Event('change')); }); ok(await p.isDisabled('[data-ver]'), 'data que já passou não entra');
  await p.evaluate(() => { const i = document.querySelector('[data-outra]'); i.value = '2027-10-05'; i.dispatchEvent(new Event('change')); }); ok(!(await p.isDisabled('[data-ver]')) && /05\/10\/2027/.test(await txt(p)), 'outra data mais à frente entra');
  await ctx.close();

  }, ...[{ width: 375, height: 647 }, { width: 320, height: 568 }, { width: 820, height: 1180 }].map(tela => async () => { // 4. telas menores e maiores
    const { p, ctx } = await abrir(null, tela); const n = tela.width + 'x' + tela.height;
    await cabe(p, n + ' abertura'); await foto(p, 'x-' + n + '-1'); await toque(p, '[data-comecar]'); await toque(p, '[data-lado="mudanca"]'); await cabe(p, n + ' lado'); await foto(p, 'x-' + n + '-2');
    await toque(p, '[data-seguir]'); await toque(p, '[data-mes="2027-01"]'); await cabe(p, n + ' quanto'); await foto(p, 'x-' + n + '-3'); await ctx.close();
  })];
  await Promise.all(cenarios.map(f => f().catch(e => { falhas++; console.log('FALHA ' + e.message.split('\n').slice(0, 3).join(' ')); })));
  await b.close(); console.log(falhas ? falhas + ' FALHA(S)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})();
