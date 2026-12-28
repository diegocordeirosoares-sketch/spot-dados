// 27/12/2026 (Diego): calendário de feriados (Brasil, EUA, China) e dias úteis na aba Plano, com o ano inteiro e a imagem de compartilhar.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-calendario.js
const { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js'); require('../app-previa/lib/feriados.js');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; }, F = globalThis.SpotFeriados;
const mes = (y, P) => Array.from({ length: 12 }, (_, m) => { const M = String(m + 1).padStart(2, '0'); return F.uteis(`${y}-${M}-01`, `${y}-${M}-${new Date(Date.UTC(y, m + 1, 0)).getUTCDate()}`, P); });
const igual = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ': ' + a.join(' '));
// conferido em 27/12/2026: Brasil 251 dias úteis bancários; EUA pela tabela K.8 do Federal Reserve; China pelo comunicado oficial, com reposição
igual(mes(2027, 'BR'), [20, 18, 22, 21, 20, 22, 22, 22, 21, 20, 20, 23], 'dias úteis do Brasil em 2027'); igual(mes(2027, 'US'), [19, 19, 23, 22, 20, 22, 21, 22, 21, 20, 20, 23], 'dias úteis dos EUA'); igual(mes(2027, 'CN'), [21, 15, 23, 21, 19, 21, 22, 22, 22, 17, 22, 23], 'dias úteis da China');
ok(F.uteis('2027-01-01', '2027-12-31', 'BR') === 251 && F.uteis('2027-01-01', '2027-12-31', 'US') === 252 && F.uteis('2027-01-01', '2027-12-31', 'CN') === 248, 'ano: 251, 252 e 248');
ok(['2027-01-31', '2027-02-14', '2027-05-08', '2027-09-26', '2027-10-09'].every(d => F.util(d, 'CN') && !F.util(d, 'BR')), 'China trabalha nos fins de semana de reposição');
ok(F.util('2027-06-18', 'US') && !F.util('2027-07-05', 'US') && F.util('2027-12-24', 'US'), 'EUA: feriado no sábado não vira folga na sexta; no domingo vale a segunda');
const R = "const r=document.querySelector('#ag5').shadowRoot,q=s=>r.querySelector(s);";
(async () => {
  const b = await chromium.launch(), ev = (p, s) => p.evaluate(`(()=>{${R}${s}})()`), toca = async (p, s, ms = 350) => { await ev(p, `q(${JSON.stringify(s)}).click()`); await p.waitForTimeout(ms); };
  const plano = p => ev(p, "const L=q('#larga'),T=L&&!L.hidden&&L.shadowRoot||r;[...T.querySelectorAll('nav button')].filter(b=>b.innerText.trim()==='Plano')[0].click()").then(() => p.waitForTimeout(600));
  const um = async (nome, tam, o, f) => { const { p, ctx } = await abrir(b, tam, Object.assign({ dia: '2026-12-28', calmo: 1 }, o)); await plano(p); await f(p); ok(!p.erros.length, nome + ': sem erro na tela' + p.erros.join(' | ')); await ctx.close(); };
  const sobra = p => ev(p, "const W=innerWidth,o=[];(q('.an8')||q('#cal9')).querySelectorAll('*').forEach(e=>{if(e.children.length||!e.textContent.trim())return;const c=e.getBoundingClientRect();if(c.width&&(c.right>W+1||c.left<-1||e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline'))o.push(e.textContent.slice(0,20))});return o");
  await Promise.all([
    um('iPhone', [402, 777], { conta: true }, async p => {
      ok(/51 dias úteis/.test(await ev(p, "return q('.pd9').innerText")), 'a contagem até a data mostra os dias úteis');
      ok(/Dezembro 2026/.test(await ev(p, "return q('.cab8').innerText")) && /restam/.test(await ev(p, "return q('.pl8').innerText")) && await ev(p, "return q('[data-v8=\"-1\"]').disabled"), 'abre no mês de hoje, com o que resta dele, sem voltar ao passado');
      await toca(p, '[data-v8="1"]'); const t = await ev(p, "return q('#cal9').innerText.replace(/\\s+/g,' ')"); ok(/Dias úteis em janeiro 20 Brasil 19 EUA 21 China 19 dias com Brasil e EUA/.test(t), 'janeiro: 20, 19, 21 e 19 juntos'); ok(/Decisão de juros Quarta, 27, (Fed e Copom|Copom e Fed)/.test(t) && /os três países parados/.test(t), 'lista do mês: juros e Ano-Novo numa linha só');
      await toca(p, '[data-p8="CN"]'); ok(!/Martin Luther/.test(await ev(p, "return q('#ls8').innerText")), 'escolher a China mostra só a China'); await toca(p, '[data-p8="CN"]');
      await toca(p, '[data-v8="1"]'); ok(await ev(p, "return q('[data-d8=\"2027-02-08\"] svg')&&q('[data-d8=\"2027-02-10\"] .fx8')&&1") === 1, 'fevereiro: Carnaval e a faixa do Ano-Novo Chinês');
      await toca(p, '[data-v8="1"]'); ok(/Sua viagem/.test(await ev(p, "return q('#ls8').innerText")) && await ev(p, "return q('.eu8').dataset.d8") === '2027-03-12', 'março: a data da pessoa');
      for (let i = 0; i < 12; i++) await toca(p, '[data-v8="1"]', 60); ok(/Dezembro 2027/.test(await ev(p, "return q('.cab8').innerText")), 'para em dezembro de 2027, onde acabam as datas oficiais');
      await toca(p, '[data-a8]', 500); ok(await ev(p, "return r.querySelectorAll('.mm8').length") === 12 && /251.*252.*248/s.test(await ev(p, "return q('.an8 .pai8').innerText")), 'ano: doze meses e os três totais'); ok(await ev(p, "return r.querySelectorAll('.mm8')[11].getBoundingClientRect().bottom<innerHeight"), 'o ano cabe inteiro num print'); let s = await sobra(p); ok(!s.length, 'ano sem texto cortado ' + s);
      await toca(p, '[data-m8="4"]', 500); ok(!await ev(p, "return !!q('.an8')") && /Maio 2027/.test(await ev(p, "return q('.cab8').innerText")), 'tocar no mês fecha o ano e abre a folha dele'); ok(!/undefined|NaN/.test(await ev(p, "return q('#plano').innerText")), 'sem undefined');
      const im = await p.evaluate(() => SpotCalendario.imagem('ano', 2027, 0, {}).then(c => [c.width, c.height, c.toDataURL().length > 1e5])); ok(im.join() === '1080,1920,true', 'imagem de compartilhar 1080x1920');
    }),
    um('virar a folha', [402, 777], { conta: true, calmo: 0 }, async p => {
      await toca(p, '[data-v8="1"]', 1300); await toca(p, '[data-v8="1"]', 1300); await toca(p, '[data-v8="-1"]', 1300); ok(/Janeiro 2027/.test(await ev(p, "return q('.cab8').innerText")) && !await ev(p, "return !!q('.rolo8,.ent8')"), 'vai, volta e não sobra folha no meio'); ok(await ev(p, "return q('#fol8').querySelectorAll('.gr8').length") === 1, 'uma folha só');
      const c = await ev(p, "const x=q('.gr8').getBoundingClientRect();return [x.left+x.width*.8,x.top+40,x.left+20]"); await p.mouse.move(c[0], c[1]); await p.mouse.down(); await p.mouse.move(c[2], c[1] + 5, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(1300); ok(/Fevereiro/.test(await ev(p, "return q('.cab8').innerText")), 'arrastar para o lado vira a folha');
    }),
    um('sem conta', [402, 777], {}, async p => { ok(/Pôr valor e data/.test(await ev(p, "return q('#plano').innerText")) && await ev(p, "return !!q('.fol8')"), 'quem não pôs valor também tem o calendário'); }),
    um('iPhone pequeno', [320, 568], { conta: true }, async p => { await toca(p, '[data-v8="1"]'); let s = await sobra(p); ok(!s.length, 'folha em 320 sem texto cortado ' + s); ok(await ev(p, "return q('.pd9').scrollWidth<=q('.pd9').clientWidth+1&&q('.pd9').offsetHeight<26"), 'data e dias úteis numa linha'); await toca(p, '[data-a8]', 500); s = await sobra(p); ok(!s.length, 'ano em 320 sem texto cortado ' + s); }),
    um('iPad', [1180, 820], { conta: true }, async p => { ok(await ev(p, "const a=q('#cal9').getBoundingClientRect(),b=q('.pp9').getBoundingClientRect();return a.left>=b.right&&b.top<400"), 'iPad: calendário à direita e o plano à esquerda'); await toca(p, '[data-a8]', 500); ok(await ev(p, "return !!q('.an8')&&q('.an8').offsetWidth===innerWidth"), 'iPad: o ano abre em tela cheia'); })
  ]);
  await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})();
