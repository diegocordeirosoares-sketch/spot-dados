// 28/12/2026 (etapa 2 da revisão de UX): o alerta de preço não promete o que não vai acontecer.
// Com os avisos do celular desligados, a tela diz que ele não chega com o app fechado e oferece ligar (ou abrir os ajustes);
// mostra quanto falta até o preço, em reais e em porcentagem; e o preço marcado aparece do lado certo no gráfico.
// 31/12: refeito para o layout claro: o gráfico de marcar o preço é o da folha, aberta pelo botão amarelo da Agora.
// Uso: (python3 -m http.server 8765 &) ; node ferramentas/teste-alerta-confiavel.js     FOTOS=pasta guarda as telas
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { abrir } = require('./agora-nova-cenario.js');
const PASTA = process.env.FOTOS && process.env.FOTOS !== '1' ? process.env.FOTOS : ''; if (PASTA) fs.mkdirSync(PASTA, { recursive: true });
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const LIG = { 'spot-avisos': { ligado: true, textos: true, token: 't', amb: 's' } };
// o celular de mentira: situação, resposta ao pedido de ligar e o que foi pedido
const celular = (p, sit, resp) => p.evaluate(([sit, resp]) => {
  const A = window.SpotAvisos, g = o => localStorage.setItem('spot-avisos', JSON.stringify(o)); window.__c = { sit, resp, pedidos: [], ajustes: 0 };
  A.situacao = () => __c.sit; if (sit === 'bloqueado') A.nativo = true; A.abrirAjustes = () => { __c.ajustes++; };
  A.ligar = (al, tx) => { __c.pedidos.push({ n: al.length, tx }); if (__c.resp === 'negado') { __c.sit = 'bloqueado'; A.nativo = true; return Promise.reject(new Error('negado')); } if (__c.resp === 'caiu') return Promise.reject(new Error('servidor 500')); g({ ligado: true, textos: !!tx }); return Promise.resolve({ teste: 201 }); };
}, [sit, resp || 'ok']);
const alertas = p => p.evaluate(() => { const e = document.createElement('button'); e.dataset.muAlerta = '1'; document.body.appendChild(e); e.click(); e.remove(); }).then(() => p.waitForFunction(() => document.querySelector('#ag5').shadowRoot.querySelector('.av9'), null, { timeout: 15000 })).then(() => p.waitForTimeout(700));
const toca = async (p, s) => { const r = await p.evaluate(s => { const e = document.querySelector('#ag5').shadowRoot.querySelector(s); if (!e || !e.getClientRects().length) return 0; e.click(); return 1; }, s); if (!r) ok(false, 'achar ' + s); await p.waitForTimeout(500); };
const folha = p => p.evaluate(() => { const l = document.querySelector('#ag5').shadowRoot.querySelector('.av9,#sva'), m = l && l.closest('.mi'); return m ? m.innerText.replace(/\s+/g, ' ') : ''; });
const tem = (p, s) => p.evaluate(s => { const e = document.querySelector('#ag5').shadowRoot.querySelector(s); return !!e && !!e.getClientRects().length; }, s);
const nota = p => p.evaluate(() => { const e = document.querySelector('#ag5').shadowRoot.querySelector('#nb9'); return e && e.getClientRects().length ? e.textContent : ''; });
const recado = p => p.evaluate(() => { const e = document.querySelector('#ag5').shadowRoot.querySelector('#av'); return e.classList.contains('on') ? e.textContent : ''; });
const foto = (p, n) => PASTA ? p.screenshot({ path: path.join(PASTA, n + '.png') }) : null;
const cena = (b, n, o, f) => async () => { const { p, ctx } = await abrir(b, [390, 844], Object.assign({ conta: true, alertas: [5.6], nome: 'Diego', calmo: 1 }, o)); console.log('--- ' + n); await f(p); ok(!p.erros.length, 'sem erro: ' + p.erros.join('|')); await ctx.close(); };
const NAO = /[Cc]om o app fechado, o alerta não chega/;
(async () => {
  const b = await chromium.launch(), L = [
    cena(b, 'avisos desligados', {}, async p => {
      await celular(p, 'pode'); await alertas(p); let s = await folha(p); await foto(p, 'desligado');
      ok(/Avisos desligados/.test(s) && NAO.test(s) && await tem(p, '#avlg'), 'desligado: diz que não chega e oferece Ligar avisos');
      ok(/Falta cair R\$ 0,06\d, ou 1,[012]%/.test(s), 'mostra a distância em reais e em porcentagem: ' + (/Falta[^%]*%/.exec(s) || ['nada'])[0]);
      await toca(p, '#avlg'); s = await folha(p); await foto(p, 'ligou'); const c = await p.evaluate(() => __c.pedidos);
      ok(c.length === 1 && c[0].n === 1 && !c[0].tx, 'liga só o alerta de preço, sem ligar os textos: ' + JSON.stringify(c));
      ok(/chega mesmo com o app fechado/i.test(s) && !NAO.test(s) && !await tem(p, '#avlg'), 'ligado: a tela passa a dizer que chega');
    }),
    cena(b, 'ligar e a pessoa nega', {}, async p => {
      await celular(p, 'pode', 'negado'); await alertas(p); await toca(p, '#avlg'); const s = await folha(p); await foto(p, 'negou');
      ok(/desligados nos ajustes do celular/.test(s) && NAO.test(s) && await tem(p, '#avaj'), 'negou: diz que não chega e leva aos ajustes');
      await toca(p, '#avaj'); ok(await p.evaluate(() => __c.ajustes) === 1, 'o botão abre os ajustes');
      await p.evaluate(() => { __c.sit = 'pode'; __c.resp = 'ok'; dispatchEvent(new Event('spot-avisos')); }); await p.waitForTimeout(600);
      ok(/chega mesmo com o app fechado/i.test(await folha(p)), 'liberou e voltou: os avisos ligam e a tela aberta muda sozinha');
    }),
    cena(b, 'sem internet ao ligar', {}, async p => {
      await celular(p, 'pode', 'caiu'); await alertas(p); await toca(p, '#avlg');
      ok(/Não consegui ligar/.test(await recado(p)) && await tem(p, '#avlg'), 'falhou: avisa e deixa tentar de novo');
    }),
    cena(b, 'avisos ligados', { ls: LIG, alertas: [5.6, 5.72] }, async p => {
      await celular(p, 'pode'); await alertas(p); const s = await folha(p); await foto(p, 'ligado');
      ok(/chega mesmo com o app fechado/i.test(s) && !await tem(p, '#avlg'), 'ligado: diz quando chega, sem botão a mais');
      ok(/Falta cair/.test(s) && /Falta subir/.test(s), 'cada preço diz se falta subir ou cair');
      await toca(p, '#mdal'); ok(!await nota(p), 'com os avisos ligados, a marcação não ganha recado');
    }),
    cena(b, 'ligado aqui e desligado nos ajustes', { ls: LIG }, async p => {
      await celular(p, 'bloqueado'); await alertas(p); const s = await folha(p); ok(NAO.test(s) && !/chega mesmo/.test(s) && await tem(p, '#avaj'), 'o app não diz que chega');
    }),
    cena(b, 'aparelho sem avisos', {}, async p => { await celular(p, 'instalar'); await alertas(p); ok(/tela de início/.test(await folha(p)) && !await tem(p, '#avlg'), 'no navegador do iPhone, diz para pôr na tela de início'); }),
    ...[['negado', 'pode', /Ao marcar, eu peço para ligar/], ['ok', 'pode', /Ao marcar, eu peço para ligar/], ['ok', 'bloqueado', NAO]].map(([resp, sit, n0]) => cena(b, 'marcar um preço: ' + sit + ', ' + resp, { alertas: undefined }, async p => {
      await celular(p, sit, resp); await alertas(p); ok(!await tem(p, '#avlg') && !NAO.test(await folha(p)), 'sem alerta marcado, nada de recado sobre ele');
      await toca(p, '#mdal'); await p.waitForTimeout(700); ok(n0.test(await nota(p)), 'antes de marcar: ' + await nota(p)); await foto(p, 'marcar-' + sit + '-' + resp);
      await toca(p, '#dg'); await p.evaluate(() => { const e = document.querySelector('#ag5').shadowRoot.querySelector('#gi'); e.value = '5,600'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await toca(p, '#dg'); await p.waitForTimeout(700); await toca(p, '#ok');
      const fala = await p.evaluate(() => document.querySelector('#ag5').shadowRoot.querySelector('#nt')?.textContent || ''); if (resp !== 'ok' || sit !== 'pode') ok(!/Eu te aviso/.test(fala), 'não promete antes de saber: ' + fala);
      await p.waitForTimeout(1500); await p.waitForTimeout(500); const r = await folha(p) || await recado(p); await foto(p, 'marcou-' + sit + '-' + resp);
ok(resp === 'ok' && sit === 'pode' ? /chega mesmo com o app fechado/i.test(r) : NAO.test(r) && /desligados nos ajustes/.test(r), 'depois de marcar, a tela diz se chega: ' + r.slice(0, 230));
      const g = await p.evaluate(() => JSON.parse(localStorage.getItem('spot-alertas') || '[]')); ok(g.length === 1 && g[0].valor === 5.6 && g[0].dir === 'abaixo', 'o alerta fica guardado de qualquer jeito');
    })),
    ...[[5.6, 1], [5.72, -1]].map(([v, lado]) => cena(b, 'posição no gráfico: ' + v, { alertas: [v] }, async p => {
      await p.locator('#ag5 #cli [data-k=alerta]').tap(); await p.waitForTimeout(900);
      const r = await p.evaluate(v => { const T = [...document.querySelector('#ag5').shadowRoot.querySelectorAll('.mx svg text')].filter(e => e.getClientRects().length), y = e => { const q = e.getBoundingClientRect(); return q.top + q.height / 2; }, n = v.toFixed(3).replace('.', ','), a = T.find(e => e.textContent === n), c = T.find(e => e.matches('.vivo')); return { a: a && y(a), c: c && y(c), cor: c && getComputedStyle(c).fill, t: T.map(e => e.textContent).join(' ') }; }, v);
      ok(r.cor === 'rgb(11, 31, 59)', 'o preço de agora se lê no papel claro: ' + r.cor);
      await foto(p, 'grafico-' + v); ok(r.a && r.c && (r.a - r.c) * lado > 0, `${v} fica ${lado > 0 ? 'embaixo' : 'em cima'} do preço de agora: ` + JSON.stringify(r));
    })),
    cena(b, 'mudar o preço pela Agora, avisos bloqueados', {}, async p => {
      await celular(p, 'bloqueado'); await p.locator('#ag5 #cli [data-k=alerta]').tap(); await p.waitForTimeout(900); ok(NAO.test(await nota(p)), 'antes de marcar, diz que não chega'); await foto(p, 'grafico-marcar');
      await toca(p, '#dg'); await p.evaluate(() => { const e = document.querySelector('#ag5').shadowRoot.querySelector('#gi'); e.value = '5,610'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await toca(p, '#dg'); await p.waitForTimeout(700); await toca(p, '#ok'); await p.waitForTimeout(2000);
      const r = await folha(p); await foto(p, 'grafico-marcou'); ok(/Alerta mudado/.test(r) && /5,610/.test(r) && /desligados/.test(r) && NAO.test(r), 'depois de marcar: ' + r);
    }),
    // no app do iPhone: a permissão é conferida ao abrir e a cada volta
    cena(b, 'iPhone: permissão conferida', {}, async p => {
      const r = await p.evaluate(async () => {
        const dorme = ms => new Promise(r => setTimeout(r, ms)); let est = 'negado', ev = 0; addEventListener('spot-avisos', () => ev++);
        window.SPOT_NATIVO = { plataforma: 'ios' }; window.SpotNativo = { pedir: () => Promise.resolve({ ok: true, estado: est }) }; localStorage.setItem('spot-avisos', JSON.stringify({ ligado: true, token: 't' }));
        await new Promise(ok => { const s = document.createElement('script'); s.src = 'lib/avisos.js?de-novo'; s.onload = ok; document.head.appendChild(s); }); await dorme(50); const a = SpotAvisos.situacao(); est = 'liberado'; document.dispatchEvent(new Event('visibilitychange')); await dorme(50); return [a, SpotAvisos.situacao(), SpotAvisos.ligado(), ev];
      }); ok(r[0] === 'bloqueado' && r[1] === 'pode' && r[2] && r[3] >= 2, 'desligou em Ajustes: bloqueado; liberou e voltou: pode, sem reabrir o app ' + JSON.stringify(r));
    })
  ];
  // quatro de cada vez: todas juntas atrasam a máquina e a folha abre tarde
  await Promise.all([0, 1, 2, 3].map(async () => { while (L.length) await L.shift()(); })); await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'Tudo certo'); process.exit(falhas ? 1 : 0);
})();
