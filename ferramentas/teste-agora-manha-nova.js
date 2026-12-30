// 21/12 (Diego, TestFlight às 7h41 de segunda): a Agora nova antes da abertura estava quebrada: vários pontos e marcos de
// manhã no gráfico ("sem sentido"), "A linha do dia começa às 9h" por cima do alerta, o "R$" por cima do número e
// "Fechou às 17h00de 18/12, sem a de hoje" quebrando. Confere: nada de antes das 9h vira ponto ou marco, sem a frase no
// gráfico, a linha curta "Fechou sexta, dd/mm · 17h" embaixo da cotação, o "R$" ao lado do número e tudo acima da barra, sem rolar.
// Uso: APP=http://localhost:8765/app-previa/ node ferramentas/teste-agora-manha-nova.js (servidor local na raiz, porta 8765)
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const APP = process.env.APP || 'http://localhost:8765/app-previa/';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/hoje-2026-12-14-manha.json'), 'utf8'));
FIX.serie = [];
// um dado da madrugada já com resultado (como os do dia que saem antes da abertura)
FIX.agenda.push({ id: 'cedo', tipo: 'dados-br', em: '2026-12-14T06:30:00-03:00', titulo: 'Dado da madrugada', resultado: { frase: 'Veio em linha', em: '2026-12-14T06:30:00-03:00' } });
const DG = { versao: 1, data: '2026-12-14', audio: { id: 'au14', url: 'https://app.mesadecambio.com.br/audio/2026-12-14.mp3', em: '2026-12-14T07:00:00-03:00', titulo: 'Leitura do Diego', duracaoSeg: 142 }, textos: [] };
(async () => {
  const b = await chromium.launch();
  for (const [nome, w, h] of [['iPhone 16', 393, 759], ['iPhone SE', 375, 647]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route('**/hoje.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(FIX) }));
    await ctx.route('**/diego.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(DG) }));
    await ctx.route(/workers\.dev/, r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
    await ctx.route(/awesomeapi|workers\.dev\/dolar/, r => r.fulfill({ contentType: 'application/json', body: '{}' }));
    const p = await ctx.newPage(); p.on('pageerror', e => { falhas++; console.log('PAGEERR', e.message); });
    await p.clock.install({ time: new Date('2026-12-14T07:41:00-03:00').getTime() });
    await p.addInitScript(() => { if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
      ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
      localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');
      localStorage.setItem('spot-vencs', JSON.stringify([{ id: 'v1', tipo: 'pagar', lado: 'paga', valor: 300000, data: '2027-02-10', cotAnotada: 5.9, em: Date.parse('2026-12-11T12:00:00-03:00') }]));
      localStorage.setItem('spot-alertas', JSON.stringify([{ id: 'a1', valor: 5.78, dir: 'acima' }])); });
    await p.goto(APP); await p.waitForTimeout(3500);
    const r = await p.evaluate(() => {
      const q = s => document.querySelector(s), n = q('#p-agora .ag3-n'), sm = n && n.querySelector('small');
      let txtL = null; if (n) { const tn = [...n.childNodes].find(x => x.nodeType === 3 && x.textContent.trim()); if (tn) { const rg = document.createRange(); rg.selectNodeContents(tn); txtL = rg.getBoundingClientRect().left; } }
      const rol = q('#rolagem'), doca = q('.tabs-wrap.doca .tabbar'), fim = q('#p-agora .rodape');
      return { ag3: document.body.classList.contains('ag3'), fatos: document.querySelectorAll('#fig .fato').length, marcos: [...document.querySelectorAll('#p-agora .ag3-marco, #p-agora .ag3-mic')].map(x => x.textContent.trim()),
        preAb: document.querySelectorAll('#fig text.pre-ab').length, linha: !!q('#fig path.linha'), at: (q('#p-agora .ag4-quando') || {}).textContent || '',
        rs: sm && txtL != null ? sm.getBoundingClientRect().right <= txtL + 1 : null, alerta: !!q('#fig .aviso-etq, #fig .graf-alerta, #p-agora .ag3-al, #fig [class*="aviso"]'),
        rola: rol.scrollHeight > rol.clientHeight + 1, fim: fim && fim.getBoundingClientRect().bottom, doca: doca ? doca.getBoundingClientRect().top : innerHeight };
    });
    ok(r.ag3, nome + ': Agora nova');
    ok(r.fatos === 0 && r.marcos.length === 0, nome + ': nada de antes das 9h vira ponto ou marco no gráfico (pontos ' + r.fatos + ', marcos ' + JSON.stringify(r.marcos) + ')');
    ok(r.preAb === 0 && !r.linha, nome + ': sem a frase "A linha do dia começa às 9h" por cima do alerta, e sem linha antes da abertura');
    ok(/^\s*Fechou sexta, \d{2}\/12 · 17h\s*$/.test(r.at), nome + ': linha curta do fechamento: "' + r.at.trim() + '"');
    ok(r.rs === true, nome + ': o "R$" fica ao lado do número, sem cobrir');
    if (nome === 'iPhone 16') ok(!r.rola && r.fim <= r.doca + 1, nome + ': tudo acima da barra, sem rolar ' + JSON.stringify({ fim: r.fim, doca: r.doca }));
    await ctx.close();
  }
  await b.close();
  console.log(falhas ? '\n' + falhas + ' falha(s)' : '\ntudo ok');
  process.exit(falhas ? 1 : 0);
})();
