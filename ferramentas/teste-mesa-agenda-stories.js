// 21/12 (Diego): ajustes da reformulação antes do TestFlight (prévia).
// 1) Alerta numa folha BRANCA no desenho aprovado ($pot, "Sua viagem custa hoje R$ X.", três atalhos pelo lado da conta),
//    com "Outro valor" (− / campo / +), o botão Confirmar e a confirmação na mesma folha.
// 2) A folha da conta se chama "Meu objetivo".
// 3) Mesa: no alto, a Expectativa do dia e o áudio; embaixo a lista dos fatos do dia SEM botão de enviar. Tocar num item
//    abre os Stories naquele item (lá tem o Enviar), e a sequência segue para a Agenda.
// 4) Agenda: o próximo evento em destaque e a lista; tocar abre os Stories da Agenda naquele evento.
// Uso: APP=http://localhost:8765/app-previa/ node ferramentas/teste-mesa-agenda-stories.js (servidor local na raiz, porta 8765)
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..'), APP = process.env.APP || 'http://localhost:8765/app-previa/';
const FIX = JSON.parse(fs.readFileSync(path.join(RAIZ, 'ferramentas/fixtures/hoje-2026-12-14-pregao.json')));
let falhas = 0;
const ok = (c, t) => { console.log((c ? 'ok    ' : 'FALHA ') + t); if (!c) falhas++; };
const DIEGO = { versao: 1, data: '2026-12-14', audio: { id: 'au14', url: 'https://app.mesadecambio.com.br/audios/20261214-090300.m4a', em: '2026-12-14T09:03:00-03:00', titulo: 'Leitura do Diego', duracaoSeg: 142 }, textos: [
  { id: 'ex1', tipo: 'expectativa', titulo: 'Expectativa do dólar - 14/12', em: '2026-12-14T06:40:00-03:00', publicadoEm: '2026-12-14T06:40:00-03:00', texto: '*EXPECTATIVA DO DÓLAR HOJE - 14/12*\n\n*Termômetros do pré-mercado (6h38)*\n• *Dólar global (DXY):* 106,1 (estável)\n• *Juros EUA 10 anos:* 4,95% ▲\n\n*Destaque do dia*\nConfiança do consumidor nos EUA, às 12h\n\n_Ontem: dólar R$ 5,750_' },
  { id: 'pq1', titulo: 'Por que o dólar caiu hoje', texto: '*POR QUE O DÓLAR CAI HOJE - 14/12*\n\n• *Exterior:* dólar perde força lá fora.\n• *Brasil:* estrangeiro traz recursos para a bolsa.', em: '2026-12-14T13:10:00-03:00', publicadoEm: '2026-12-14T13:10:00-03:00' }] };
const VENC = [{ id: 'v1', tipo: 'viagem', lado: 'paga', valor: 3000, data: '2027-01-20', cotAnotada: 5.52, em: Date.parse('2026-12-10T12:00:00-03:00') }];
async function abrir(b, alertas, tela, quando) {
  const ctx = await b.newContext({ viewport: tela || { width: 393, height: 759 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await ctx.route('**/hoje.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(FIX) }));
  await ctx.route('**/diego.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(DIEGO) }));
  await ctx.route(/workers\.dev/, r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
  // o vídeo do áudio que o robô gera (audios/<id>.previa.mp4 na prévia)
  await ctx.route('**/audios/*.mp4', r => r.fulfill({ contentType: 'video/mp4', body: Buffer.alloc(2048) }));
  await ctx.route(/awesomeapi|workers\.dev\/dolar/, r => r.fulfill({ contentType: 'application/json', body: '{}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => { console.log('PAGEERR', e.message); falhas++; });
  await p.clock.install({ time: new Date(quando || '2026-12-14T15:40:00-03:00').getTime() });
  await p.addInitScript(([v, a]) => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');
    localStorage.setItem('spot-vencs', JSON.stringify(v)); if (a) localStorage.setItem('spot-alertas', JSON.stringify(a)); }, [VENC, alertas]);
  await p.goto(APP); await p.waitForTimeout(3500);
  return { ctx, p };
}
const txt = (p, s) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }, s);
(async () => {
  const b = await chromium.launch();
  // ---------- 1. alerta na folha branca ----------
  let { ctx, p } = await abrir(b, null);
  const cot = await p.evaluate(() => { const t = document.querySelector('.ag3-tag'); return t ? parseFloat(t.textContent.replace(',', '.')) : null; });
  await p.click('.ag4-al'); await p.waitForTimeout(700);
  let r = await p.evaluate(() => {
    const f = document.querySelector('#folha .fa3'), q = s => { const e = f && f.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
    const fundo = f ? getComputedStyle(f).backgroundColor : '';
    return { tem: !!f, fundo, tit: q('.fa3-tit'), ats: f ? [...f.querySelectorAll('.fa3-at')].map(x => x.textContent.replace(/\s+/g, ' ').trim()) : [], on: q('.fa3-at.on'),
      campo: !!(f && f.querySelector('#fa3-valor')), outro: q('.fa3-rot'), okb: q('#fa3-ok'), agoraNao: q('.fa3-leve'), spot: !!(f && f.querySelector('.fa3-spot svg')) };
  });
  ok(r.tem, 'o alerta abre a folha nova');
  ok(/rgb\((2[3-5]\d), (2[3-5]\d), (2[3-5]\d)\)/.test(r.fundo), 'a folha é branca: ' + r.fundo);
  ok(r.spot, 'o $pot no alto da folha');
  ok(/^Sua viagem custa hoje R\$\s17\.\d{3}\.$/.test(r.tit), 'título com o custo da viagem: ' + r.tit);
  ok(r.ats.length === 3 && /−0,4%/.test(r.ats[0]) && /−1%/.test(r.ats[1]) && /−2%/.test(r.ats[2]), 'três atalhos abaixo do dólar para quem paga: ' + r.ats.join(' | '));
  ok(/−0,4%/.test(r.on), 'o primeiro atalho já vem marcado');
  ok(r.campo && /Outro valor/.test(r.outro), 'campo "Outro valor" para anotar o preço que quiser');
  ok(/^Confirmar alerta em R\$ \d,\d{3}$/.test(r.okb), 'botão Confirmar com o valor: ' + r.okb);
  ok(/Agora não/.test(r.agoraNao), '"Agora não"');
  await p.click('.fa3-at:nth-child(2)'); await p.waitForTimeout(200);
  const v1 = await p.inputValue('#fa3-valor'), b1 = await txt(p, '#fa3-ok');
  ok(b1.endsWith(v1) && /−1%/.test(await txt(p, '.fa3-at.on')), 'tocar no atalho põe o valor no campo e no botão: ' + b1);
  await p.click('[data-fa3-passo="-1"]'); await p.waitForTimeout(200);
  const v2 = await p.inputValue('#fa3-valor');
  ok(Math.abs(parseFloat(v1.replace(',', '.')) - parseFloat(v2.replace(',', '.')) - 0.01) < 1e-6, 'o − tira um centavo (' + v1 + ' → ' + v2 + ')');
  ok(!(await p.$('.fa3-at.on')), 'valor fora dos atalhos desmarca os atalhos');
  await p.fill('#fa3-valor', '1,00'); await p.click('#fa3-ok'); await p.waitForTimeout(300);
  ok(/Escolha um valor entre/.test(await txt(p, '#fa3-msg')), 'valor fora da faixa mostra o motivo e não salva');
  await p.fill('#fa3-valor', v2); await p.click('#fa3-ok'); await p.waitForTimeout(600);
  const al = await p.evaluate(() => JSON.parse(localStorage.getItem('spot-alertas') || '[]'));
  ok(al.length === 1 && Math.abs(al[0].valor - parseFloat(v2.replace(',', '.'))) < 1e-6 && al[0].dir === 'abaixo', 'confirmar grava o alerta (abaixo, ' + v2 + ')');
  ok(/Alerta anotado/.test(await txt(p, '.fa3-feito')) && /cair até R\$\s/.test(await txt(p, '.fa3-tit')), 'a mesma folha confirma: ' + await txt(p, '.fa3-tit'));
  await p.click('.fa3 .fa3-ok'); await p.waitForTimeout(600);
  ok(/^Alerta R\$ \d,\d{3}$/.test((await p.textContent('.ag4-al-t')).trim()), 'com alerta, a pílula troca "Anotar alerta" pelo valor dele');
  // pelo cartão Meu alerta da aba Objetivo, a folha abre para alterar o alerta
  await p.click('#t-meu'); await p.waitForTimeout(900); await p.click('#p-meu [data-mu-alerta]'); await p.waitForTimeout(700);
  ok(/^Salvar alerta em R\$/.test(await txt(p, '#fa3-ok')) && /Tirar este alerta/.test(await txt(p, '.fa3-leve')), 'pelo Objetivo a folha abre para alterar: ' + await txt(p, '#fa3-ok'));
  await p.click('.fa3 .fc-x'); await p.waitForTimeout(500);
  // a folha da conta se chama Meu objetivo
  await p.click('#p-meu .mu3-hero .mu3-l1'); await p.waitForTimeout(800); // 21/12: o gráfico do meio agora mostra preço e data ao toque; a conta abre pelo resto do cartão
  ok(/^Meu objetivo$/.test(await txt(p, '#folha .md-cab h3')), 'folha da conta com o título "Meu objetivo": ' + await txt(p, '#folha .md-cab h3'));
  await ctx.close();

  // ---------- 2. Mesa ----------
  ({ ctx, p } = await abrir(b, null));
  await p.click('#t-mesa'); await p.waitForTimeout(1200);
  r = await p.evaluate(() => {
    const q = s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
    return { hero: q('#p-mesa .me3-hero'), audio: q('#p-mesa .me3-audio'), lis: [...document.querySelectorAll('#p-mesa .me3-li')].map(x => x.querySelector('b').textContent.trim()),
      enviar: document.querySelectorAll('#p-mesa [data-mesa-enviar], #p-mesa [data-cartao-enviar], #p-mesa .mc-env').length, cards: document.querySelectorAll('#p-mesa .mc').length,
      ordem: !!document.querySelector('#p-mesa .me3-dest + .me3-lista') };
  });
  ok(/Expectativa do dólar/.test(r.hero) && /Confiança do consumidor/.test(r.hero), 'no alto, a Expectativa do dia: ' + r.hero.slice(0, 80));
  ok(/Leitura do Diego/.test(r.audio) && /2:22/.test(r.audio), 'ao lado, o áudio do Diego: ' + r.audio);
  ok(r.ordem, 'a lista dos fatos vem logo depois do destaque');
  ok(r.lis.length >= 3 && !r.lis.some(t => /Expectativa/.test(t)), 'lista dos fatos do dia, sem repetir o destaque (' + r.lis.length + ' itens)');
  ok(r.enviar === 0 && r.cards === 0, 'sem botão de enviar e sem o cartão de foto na Mesa');
  const alvo = r.lis.find(t => /Por que/.test(t)) || r.lis[0];
  await p.click('#p-mesa .me3-li:has-text("' + alvo + '")'); await p.waitForTimeout(700);
  r = await p.evaluate(() => { const q = s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }; return { st: !!document.querySelector('#ag3-st'), h3: q('#ag3-st .st-c h3'), rot: q('#ag3-st .st-topo'), env: !!document.querySelector('#ag3-st [data-st-enviar]') }; });
  ok(r.st && r.h3 === alvo, 'tocar no item abre os Stories nele: ' + r.h3);
  ok(/Notícias · \d de \d/.test(r.rot) && /Agenda/.test(r.rot), 'os Stories contam a Mesa e seguem para a Agenda: ' + r.rot);
  ok(r.env, 'o Enviar fica nos Stories');
  await p.click('#ag3-st [data-st-fechar].st-x'); await p.waitForTimeout(400);
  await p.click('#p-mesa .me3-hero'); await p.waitForTimeout(700);
  ok(/Expectativa do dólar/.test(await txt(p, '#ag3-st .st-c h3')), 'o destaque abre os Stories na Expectativa');
  // 21/12 (Diego): "Ver a sequência do dia" abre no item mais recente, e a sequência desce até o mais antigo
  await p.click('#ag3-st [data-st-fechar].st-x'); await p.waitForTimeout(400);
  await p.click('#p-mesa .me3-hero .me3-ver'); await p.waitForTimeout(700);
  { const hs = []; for (let i = 0; i < 40; i++) { const t = await p.evaluate(() => { const u = document.querySelector('#ag3-st .st-barras u'); if (u && !/^1\//.test(u.dataset.parte)) return { cont: 1 }; const r = (document.querySelector('#ag3-st .st-topo') || {}).textContent || '', e = (document.querySelector('#ag3-st .st-eti') || {}).textContent || ''; return /Notícias/.test(r) && !document.querySelector('#ag3-st .st-agenda, #ag3-st [data-st-agenda-ev]') ? { r, e } : null; });
      if (t && t.cont) { await p.mouse.click(330, 330); await p.waitForTimeout(150); continue; } // a continuação do mesmo item
      if (!t || !/\d{1,2}h\d{2}/.test(t.e) || (hs.length && /Agenda · /.test(t.r))) break; hs.push({ r: t.r.replace(/\s+/g, ' ').trim(), h: +/(\d{1,2})h(\d{2})/.exec(t.e).slice(1).join('.') }); await p.mouse.click(330, 330); await p.waitForTimeout(300); }
    ok(hs.length >= 3 && /Notícias · 1 de/.test(hs[0].r) && hs.every((x, i) => !i || x.h <= hs[i - 1].h), '"Ver a sequência do dia" abre no mais recente e vai ao mais antigo: ' + hs.map(x => x.h).join(' ')); }
  await p.click('#ag3-st [data-st-fechar].st-x'); await p.waitForTimeout(400);
  await p.click('#p-mesa .me3-hero'); await p.waitForTimeout(700);
  // 21/12 (Diego: "sobre o envio do áudio, sim"): o Story do áudio tem o Enviar
  // 21/12: a sequência vai do mais recente ao mais antigo; o áudio (9h03) vem antes da Expectativa, à esquerda
  for (let i = 0; i < 20 && !(await p.$('#ag3-st .st-audio')); i++) { await p.mouse.click(40, 330); await p.waitForTimeout(350); }
  ok(!!(await p.$('#ag3-st .st-audio')) && !!(await p.$('#ag3-st [data-st-enviar]')), 'o Story do áudio tem o Enviar');
  // 21/12 (Diego, imagem marcada): o play do cartão toca ali mesmo, o botão de baixo é "Ver no gráfico"
  // e dá para sair pelo X ou deslizando para baixo, para ninguém se sentir preso
  ok(/Ver no gráfico/.test(await txt(p, '#ag3-st [data-st-grafico]')), 'o Story do áudio tem "Ver no gráfico" embaixo');
  await p.evaluate(() => { window.__tocou = 0; HTMLMediaElement.prototype.play = function () { window.__tocou++; this.dispatchEvent(new Event('play')); return Promise.resolve(); }; });
  await p.click('#ag3-st [data-st-tocar]'); await p.waitForTimeout(500);
  r = await p.evaluate(() => ({ tocou: window.__tocou, classe: !!document.querySelector('#ag3-st .st-play.tocando'), st: !!document.querySelector('#ag3-st .st-audio'), player: !!document.querySelector('.ouvir.aberto, .ouvir.ativo, #ouvir.aberto') }));
  ok(r.tocou > 0 && r.classe && r.st && !r.player, 'o play do Story toca o áudio ali mesmo, sem sair dos Stories: ' + JSON.stringify(r));
  ok(/Para sair/.test(await txt(p, '#ag3-st')), 'o Story do áudio diz como sair');
  await p.click('#ag3-st [data-st-enviar]'); await p.waitForTimeout(2500);
  ok(/Áudio do Diego/.test(await txt(p, '#folha .pe-tit')), 'o Enviar do áudio abre a prévia de encaminhamento do áudio');
  // 21/12 (Diego: "o usuário precisa ter a opção de baixar o vídeo do áudio"): o vídeo aparece na prévia de encaminhamento
  await p.waitForSelector('#folha .folha-vid', { timeout: 6000 }).catch(() => {});
  ok(/vídeo/.test(await txt(p, '#folha .folha-vid')), 'a prévia do áudio oferece o vídeo (Enviar/Baixar o vídeo): ' + (await txt(p, '#folha .folha-vid')));
  // a imagem enviada é o quadro do vídeo aprovado (cartão branco sobre o amanhecer)
  r = await p.evaluate(async () => { const im = document.querySelector('#folha img[src^="blob:"], #folha img[src^="data:"]'); if (!im) return null; await im.decode().catch(() => {});
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const px = (x, y) => [...g.getImageData(Math.round(x * c.width), Math.round(y * c.height), 1, 1).data]; return { w: c.width, h: c.height, card: px(130 / 1080, 300 / 1920), topo: px(0.5, 0.03) }; });
  ok(r && r.w === 1080 && r.h === 1920 && r.card.slice(0, 3).every(v => v > 240) && r.topo.slice(0, 3).some(v => v < 200), 'a imagem do áudio é o quadro do vídeo (cartão branco sobre o amanhecer): ' + JSON.stringify(r));
  await p.click('#folha .pe-x, #folha [data-fechar]').catch(() => {}); await p.waitForTimeout(400);
  // deslizar para baixo fecha os Stories (o usuário não fica preso)
  await p.evaluate(() => { const f = document.querySelector('#folha'); if (f && f.classList) document.body.classList.remove('folha-on'); if (window.fecharFolha) fecharFolha(); });
  if (!(await p.$('#ag3-st'))) { await p.click('#p-mesa .me3-hero', { force: true }).catch(() => {}); await p.waitForTimeout(700); }
  r = await p.evaluate(() => { const el = document.querySelector('#ag3-st .st-c') || document.querySelector('#ag3-st'); if (!el) return 'sem stories';
    const t = (y) => new Touch({ identifier: 1, target: el, clientX: 200, clientY: y });
    el.dispatchEvent(new TouchEvent('touchstart', { touches: [t(200)], changedTouches: [t(200)], bubbles: true }));
    el.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [t(420)], bubbles: true }));
    return document.querySelector('#ag3-st') ? 'continua aberto' : 'fechou'; });
  ok(r === 'fechou', 'deslizar para baixo fecha os Stories: ' + r);
  await ctx.close();

  // ---------- 3. Agenda ----------
  ({ ctx, p } = await abrir(b, null));
  await p.click('#t-vem'); await p.waitForTimeout(1200);
  r = await p.evaluate(() => { const q = s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
    return { dest: q('#p-vem .vm3-dest'), lis: [...document.querySelectorAll('#p-vem .me3-li[data-ag3-ag]')].map(x => x.querySelector('b').textContent.trim()), feitos: document.querySelectorAll('#p-vem .me3-li.feito').length, player: !!document.querySelector('#p-vem .player') }; });
  ok(/Próximo/.test(r.dest) && /Fechamento do dólar/.test(r.dest), 'o próximo evento em destaque: ' + r.dest.slice(0, 60));
  ok(r.lis.length >= 1, 'lista do que vem (' + r.lis.length + ')');
  ok(r.feitos >= 1, 'já divulgados de hoje (' + r.feitos + ')');
  ok(!r.player, 'o áudio fica na Mesa, não repete na Agenda');
  const alvoAg = r.lis[0];
  await p.click('#p-vem .me3-li[data-ag3-ag]'); await p.waitForTimeout(700);
  r = await p.evaluate(() => { const q = s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }; return { h3: q('#ag3-st .st-c h3'), rot: q('#ag3-st .st-topo') }; });
  ok(r.h3 === alvoAg, 'tocar no evento abre os Stories nele: ' + r.h3);
  ok(/Agenda · 2 de \d/.test(r.rot), 'os Stories da Agenda começam no evento tocado: ' + r.rot);
  await p.click('#ag3-st [data-st-fechar].st-x'); await p.waitForTimeout(400);
  // 21/12 (Diego): "Ver na sequência" da Agenda abre no próximo evento e, voltando, mostra a Mesa completa
  await p.click('#p-vem .vm3-dest .me3-ver'); await p.waitForTimeout(700);
  r = await p.evaluate(() => (document.querySelector('#ag3-st .st-topo') || {}).textContent.replace(/\s+/g, ' ').trim());
  ok(/Agenda · 1 de \d/.test(r), '"Ver na sequência" da Agenda abre no próximo evento: ' + r);
  await p.mouse.click(40, 330); await p.waitForTimeout(400);
  r = await p.evaluate(() => (document.querySelector('#ag3-st .st-topo') || {}).textContent.replace(/\s+/g, ' ').trim());
  const nm = (r.match(/Notícias · (\d+) de (\d+)/) || []);
  ok(nm[1] && nm[1] === nm[2] && +nm[2] >= 3, 'voltando da Agenda, aparece a Mesa completa: ' + r);
  await p.click('#ag3-st [data-st-fechar].st-x'); await p.waitForTimeout(400);
  await p.click('#p-vem .me3-li.feito'); await p.waitForTimeout(700);
  ok(/Notícias · \d de \d/.test(await txt(p, '#ag3-st .st-topo')), 'um resultado já divulgado abre o Story dele na Mesa');
  await ctx.close();

  // ---------- 3b. 21/12 (Diego): o texto do Diego aparece no Story, em blocos, no lugar do Meu objetivo; sem rolar ----------
  { const LONGO = '*EXPECTATIVA DO DÓLAR HOJE - 14/12*\n\n*Termômetros do pré-mercado (6h58)*\n• *Brasil exterior (EWZ):* +0,3% ▲\n• *Dólar global (DXY):* 106,23 (estável)\n• *Nasdaq futuro:* +0,6% ▲\n• *Minério de ferro (China):* -1,7% ▼\n\n_Sexta: dólar R$ 5,659 | PTAX R$ 5,6807_\n\n*Da noite para cá*\n• *Brasil:* salário mínimo de 2027 fica em R$ 1.743 (+7,52%).\n• *EUA:* Senado aprovou restrição à venda de chips à China.\n\n*Hoje:* 10h30 atividade nos EUA | 12h confiança na zona do euro | 15h balança semanal\n\n*DESTAQUE DO DIA*\n*8h25 → Boletim Focus*\nProjeções do mercado para dólar, inflação e juros.';
    const orig = DIEGO.textos[0].texto; DIEGO.textos[0].texto = LONGO;
    // 21/12 (Diego: "o boletim focus precisa ficar um pouco melhor organizado"): projeções em quadro, sem o "dólar às/agora"
    DIEGO.textos.push({ id: 'fo1', tipo: 'dado', titulo: 'Boletim Focus · resultado', em: '2026-12-14T08:55:00-03:00', publicadoEm: '2026-12-14T08:55:00-03:00',
      texto: '*RESULTADO - Boletim Focus - 14/12*\n\n• *Dólar:* *R$ 5,68* no fim de 2026 (antes: R$ 5,60) e *R$ 5,55* no fim de 2027 (antes: R$ 5,50) ▲\n• *Inflação (IPCA) 2026:* 5,20% (sem mudança)\n• *Inflação (IPCA) 2027:* *5,38%* (antes: 5,32%) ▲\n• *Selic:* *12,75%* no fim de 2027 (antes: 13,00%) ▼\n• *PIB 2027:* *0,60%* (antes: 0,70%) ▼\n\n*Leitura:* o mercado subiu a projeção do dólar para este ano e o próximo. Para 2027, vê mais inflação, menos crescimento e juros um pouco menores.\n\n*Dólar:* o mercado abre às 9h.\n*Quarta:* IPCA-15 e inflação nos EUA (PCE).' });
    for (const tela of [null, { width: 375, height: 647 }]) {
      const nome = tela ? 'iPhone SE' : 'iPhone 16';
      ({ ctx, p } = await abrir(b, null, tela));
      await p.click('#t-mesa'); await p.waitForTimeout(1200); await p.click('#p-mesa .me3-hero .me3-tit'); await p.waitForTimeout(800);
      // 21/12 (Diego: "vale incluir mais story sobre a mesma informação"): lê o item inteiro, da 1ª à última tela dele, e fica na 1ª
      const parte = () => p.evaluate(() => ((document.querySelector('#ag3-st .st-barras u') || { dataset: {} }).dataset.parte || '1/1').split('/').map(Number));
      const ver = async () => { for (let q = await parte(); q[0] > 1; q = await parte()) { await p.mouse.click(40, 330); await p.waitForTimeout(120); }
        const n = (await parte())[1]; let tot = null;
        for (let i = 1; i <= n; i++) { const x = await p.evaluate(() => { const c = document.querySelector('#ag3-st .st-c'), q = s => [...document.querySelectorAll('#ag3-st ' + s)];
            return { h3: (q('.st-c h3')[0] || {}).textContent || '', texto: !!q('.st-texto').length, obj: !!q('.st-c .ag3-obj').length, t: c ? c.innerText : '', rola: c ? c.scrollHeight - c.clientHeight : 99,
              proj: q('.st-proj span').map(s => ({ r: s.querySelector('small').textContent, v: s.querySelector('b').textContent, e: s.querySelector('em').textContent, c: s.querySelector('b').className })),
              dol: q('.st-dol').length, efe: q('.st-efe').length, lead: (q('.st-lead')[0] || {}).textContent || '' }; });
          if (!tot) tot = x; else { tot.obj = tot.obj || x.obj; tot.t += '\n' + x.t; tot.rola = Math.max(tot.rola, x.rola); tot.proj = tot.proj.concat(x.proj); tot.dol += x.dol; tot.efe += x.efe; tot.lead = tot.lead || x.lead; }
          if (i < n) { await p.mouse.click(330, 330); await p.waitForTimeout(120); } }
        for (let i = 1; i < n; i++) { await p.mouse.click(40, 330); await p.waitForTimeout(120); }
        return tot; };
      let r = await ver();
      ok(/Expectativa do dólar/.test(r.h3) && r.texto && !r.obj && /DA NOITE PARA CÁ|Da noite para cá/i.test(r.t) && /salário mínimo/i.test(r.t) && /Senado aprovou/.test(r.t) && /10h30/.test(r.t) && /balança semanal/i.test(r.t) && /Boletim Focus/.test(r.t),
        nome + ': o Story da Expectativa mostra o texto do Diego (Da noite para cá, Hoje, Destaque) no lugar do Meu objetivo' + (r.obj || !r.texto ? ' ' + JSON.stringify(r) : ''));
      ok(r.rola <= 1, nome + ': o texto longo da Expectativa cabe sem rolar (sobra ' + r.rola + ' px)');
      // o "Por que o dólar caiu" (mais novo que a Expectativa, à esquerda) também mostra o texto
      let fo = null;
      for (let i = 0; i < 10 && !/Por que/.test(r.h3); i++) { await p.mouse.click(40, 330); await p.waitForTimeout(300); r = await ver();
        if (/Focus/.test(r.h3)) fo = { q: r.proj, nums: r.dol > 0, efe: r.efe > 0, obj: r.obj, lead: r.lead, t: r.t, rola: r.rola }; }
      const qq = fo ? Object.fromEntries(fo.q.map(x => [x.r, x])) : {};
      ok(fo && fo.q.length === 6 && qq['Dólar 2026'] && qq['Dólar 2026'].v === 'R$ 5,68' && /▲ antes R\$ 5,60/.test(qq['Dólar 2026'].e) && qq['Dólar 2026'].c === 'c-up' && qq['Dólar 2027'] && qq['Dólar 2027'].v === 'R$ 5,55' &&
        qq['IPCA 2026'] && qq['IPCA 2026'].e === 'sem mudança' && qq['IPCA 2027'] && /▲ antes 5,32%/.test(qq['IPCA 2027'].e) && qq['IPCA 2027'].c === '' && qq['Selic 2027'] && qq['Selic 2027'].v === '12,75%' && /▼ antes 13,00%/.test(qq['Selic 2027'].e) && qq['PIB 2027'] && /▼/.test(qq['PIB 2027'].e),
        nome + ': o Focus mostra as 6 projeções em quadro (dólar 2026/2027 em vermelho ao subir, IPCA, Selic e PIB sem cor), com o antes e a seta: ' + JSON.stringify(fo && fo.q.map(x => x.r)));
      ok(fo && !fo.nums && !fo.efe && !fo.obj && /^O mercado subiu/.test(fo.lead) && /abre às 9h/.test(fo.t) && !/\(antes/.test(fo.t) && fo.rola <= 1,
        nome + ': o Focus sem "dólar às/agora", sem frase de efeito e sem o Meu objetivo; a leitura em maiúscula; o resto do texto embaixo; sem rolar (sobra ' + (fo && fo.rola) + ' px)');
      ok(/Por que/.test(r.h3) && r.texto && !r.obj && /perde força/.test(r.t) && /estrangeiro/i.test(r.t) && r.rola <= 1, nome + ': o Story do "Por que o dólar caiu" mostra o texto (Exterior e Brasil), sem o Meu objetivo e sem rolar');
      // um dado (sem texto do Diego) continua com o Meu objetivo
      for (let i = 0; i < 8 && r.texto; i++) { await p.mouse.click(40, 330); await p.waitForTimeout(300); r = await ver(); }
      ok(!r.texto && r.obj, nome + ': o Story de um dado continua com o Meu objetivo: ' + r.h3);
      await ctx.close();
    }
    DIEGO.textos[0].texto = orig; DIEGO.textos.pop(); }

  // ---------- 3c. 21/12 (Diego): o que não foi visto tem a bolinha azul; o $pot vai à 1ª linha não vista e, depois de ver, passa à próxima ----------
  ({ ctx, p } = await abrir(b, null));
  await p.click('#t-mesa'); await p.waitForTimeout(1500);
  const estM = () => p.evaluate(() => { const sw = document.querySelector('.sw'), b = sw && sw.querySelector('.sw-botao').getBoundingClientRect();
    const ls = [...document.querySelectorAll('#p-mesa .me3-li')].map(l => { const r = l.getBoundingClientRect(); return { t: l.querySelector('b').textContent, nv: l.classList.contains('me3-nv') && !!l.querySelector('.nv'), top: r.top, bot: r.bottom }; });
    const cy = b ? b.top + b.height / 2 : -1, emLinha = ls.findIndex(l => cy >= l.top && cy <= l.bot);
    return { ls, guia: !!(sw && sw.classList.contains('guia')), emLinha, hero: !!document.querySelector('#p-mesa .me3-hero .me3-eti .nv'), audio: !!document.querySelector('#p-mesa .me3-audio .nv') }; });
  let m0 = await estM();
  ok(m0.ls.length >= 2 && m0.ls.every(l => l.nv) && m0.hero && m0.audio, 'Mesa: o que ainda não foi visto hoje tem a bolinha azul (Expectativa, áudio e Fatos do dia): ' + m0.ls.map(l => l.nv ? '•' : '·').join(''));
  ok(m0.guia && m0.emLinha === 0, 'Mesa: o $pot vai até a 1ª notícia não vista (' + (m0.ls[0] || {}).t + '), na linha dela (linha ' + m0.emLinha + ')');
  await p.click('#p-mesa .me3-li >> nth=0'); await p.waitForTimeout(800); await p.click('#ag3-st .st-x'); await p.waitForTimeout(800);
  await p.evaluate(() => { const r = document.getElementById('rolagem'); r.scrollTop += 220; }); await p.waitForTimeout(1500);
  let m1 = await estM();
  ok(!m1.ls[0].nv && m1.ls[1].nv && m1.guia && m1.emLinha === 1, 'Mesa: depois de ver, a bolinha sai e o $pot passa à próxima não vista (' + (m1.ls[1] || {}).t + ', linha ' + m1.emLinha + ')');
  await p.click('#t-vem'); await p.waitForTimeout(1200);
  const vv = await p.evaluate(() => [...document.querySelectorAll('#p-vem .me3-li.feito')].map(l => ({ t: l.querySelector('b').textContent, nv: !!l.querySelector('.nv'), res: !/Aguardando/.test(l.textContent) })));
  ok(vv.length && vv.every(v => v.nv === (v.res && v.t !== m0.ls[0].t)), 'Agenda: "Já divulgados" com resultado e ainda não visto têm a bolinha; o que já foi visto na Mesa, não: ' + JSON.stringify(vv.map(v => [v.t.slice(0, 18), v.nv])));
  await ctx.close();
  // 21/12 (Diego): "no dia seguinte os avisos do dia anterior não precisam ficar ativos" (vale também no fim de semana)
  ({ ctx, p } = await abrir(b, null, null, '2026-12-15T08:00:00-03:00'));
  await p.click('#t-mesa'); await p.waitForTimeout(1500);
  const ont = await p.evaluate(() => ({ nv: document.querySelectorAll('#p-mesa .nv').length, guia: document.querySelector('.sw') && document.querySelector('.sw').classList.contains('guia') }));
  await p.click('#t-vem'); await p.waitForTimeout(1000);
  ont.nvAg = await p.evaluate(() => document.querySelectorAll('#p-vem .nv').length);
  ok(ont.nv === 0 && ont.nvAg === 0 && !ont.guia, 'no dia seguinte, o que era do dia anterior fica sem bolinha e o $pot não vai até ele: ' + JSON.stringify(ont));
  await ctx.close();

  // ---------- 4. iPhone SE: nada vaza para o lado ----------
  ({ ctx, p } = await abrir(b, null, { width: 375, height: 647 }));
  for (const t of ['#t-mesa', '#t-vem']) {
    await p.click(t); await p.waitForTimeout(900);
    const w = await p.evaluate(() => document.documentElement.scrollWidth);
    ok(w <= 375, 'iPhone SE sem rolagem para o lado em ' + t + ' (' + w + ')');
  }
  await p.click('#t-agora'); await p.waitForTimeout(800); await p.click('.ag4-al'); await p.waitForTimeout(700);
  const fb = await p.evaluate(() => { const f = document.querySelector('#folha .folha'); const r = f.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; });
  ok(fb, 'iPhone SE: a folha do alerta cabe na tela');
  await ctx.close();
  await b.close();
  console.log(falhas ? '\n' + falhas + ' falha(s)' : '\ntudo ok');
  process.exit(falhas ? 1 : 0);
})();
