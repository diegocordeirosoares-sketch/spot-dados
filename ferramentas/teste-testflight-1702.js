// 17/12 (Diego testou o build 1.0.2 no TestFlight). Cada ponto que ele achou vira uma conferência:
// OK do valor com retorno; troca de moeda com as duas moedas à vista; lado escolhido em destaque com a figura na cabeça
// do $pot; relógio da checklist com texto, confirmação e aviso marcado no iPhone; checklist com o título fixo e os
// cartões do mesmo tamanho; gráfico de semana/mês/ano com altura de verdade; triângulo no selo do topo; o fim de cada
// tela acima da barra de baixo; "Sua conta" com folhinha e rótulos; botões verdes (não pretos); áudio compartilhado
// com a foto do Diego, como na tela do áudio.
// Precisa do servidor local: python3 -m http.server 8765
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const RAIZ = path.resolve(__dirname, '..'), APP = process.env.APP || 'http://localhost:8765/app/';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const PRETO = 'rgb(23, 25, 27)';

async function contexto(b, extra) {
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 402, height: 874 }, serviceWorkers: 'block' });
  await ctx.route('**/hoje.json*', r => r.fulfill({ contentType: 'application/json', body: fs.readFileSync(path.join(RAIZ, 'hoje.json')) }));
  await ctx.route('**/diego.json*', r => r.fulfill({ contentType: 'application/json', body: fs.readFileSync(path.join(RAIZ, 'diego.json')) }));
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ USDBRL: { bid: '5.7613', pctChange: '-0.37', low: '5.748', high: '5.805', create_date: '2026-12-16 17:00:00' } }) }));
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
  await ctx.route(/goatcounter/, r => r.fulfill({ body: '' }));
  const p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  if (extra) await p.addInitScript(extra);
  return { ctx, p };
}
const cheio = () => {
  if (sessionStorage.getItem('ja')) return; sessionStorage.setItem('ja', '1');
  ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
  localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');
  localStorage.setItem('spot-convite-avisos', JSON.stringify({ ult: Date.now(), n: 5 }));
  const em = Date.now() - 3 * 864e5, d = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'imovel', valor: 0, cotAnotada: 5.7445, em }));
  localStorage.setItem('spot-vencs', JSON.stringify([{ id: 'v1', tipo: 'pagar', lado: 'paga', valor: 300000, data: d(56), desc: 'Casa Miami', cotAnotada: 5.7445, em }, { id: 'v2', tipo: 'pagar', lado: 'paga', valor: 350000, data: d(85), desc: '', cotAnotada: 5.77, em }]));
  localStorage.setItem('spot-alertas', JSON.stringify([{ valor: 5.75, dir: 'abaixo' }]));
  // app do iPhone: guarda os pedidos de aviso marcado no aparelho
  window.__lembretes = [];
  window.SPOT_NATIVO = { plataforma: 'ios', versao: 'teste' };
  window.SpotNativo = { pedir: (acao, dados) => { window.__lembretes.push(Object.assign({ acao }, dados)); return Promise.resolve({ ok: true }); } };
};

(async () => {
  const b = await chromium.launch();
  // ---------- 1ª abertura: lado, moeda, OK ----------
  {
    const { ctx, p } = await contexto(b);
    await p.goto(APP + '?ini=1'); await p.waitForTimeout(3500);
    await p.click('[data-conhecer]'); await p.waitForTimeout(1500); await p.click('[data-pular-nome]'); await p.waitForTimeout(900); await p.click('[data-quem="pessoa"]'); await p.waitForTimeout(1500); // 18/12: nome e pessoa ou empresa antes do lado
    await p.evaluate(() => { const o = [...document.querySelectorAll('.sr-opc')].find(x => /Viagem/.test(x.textContent)); o.click(); }); await p.waitForTimeout(900);
    await p.evaluate(() => { const c = document.querySelector('[data-continuar]'); if (c) c.click(); }); await p.waitForTimeout(2200);
    const lado = await p.evaluate(() => { const s = document.querySelector('.sr-tela[data-t="2"] [data-sel]'); const b = s && s.querySelector('b'); return { txt: b && b.textContent, fonte: b && parseFloat(getComputedStyle(b).fontSize), ic: !!(b && b.querySelector('svg')) }; });
    ok(lado.txt === 'Viagem' && lado.fonte >= 20 && lado.ic, 'o lado escolhido aparece como título, com ícone (' + JSON.stringify(lado) + ')');
    const fig = await p.evaluate(() => { const s = document.querySelector('.sr-spot svg'); const e = s && s.querySelector('.spot-etiqueta'); return { cls: s && s.classList.contains('com-figura'), vis: e && getComputedStyle(e).display !== 'none' }; });
    ok(fig.cls && fig.vis, 'o $pot leva na cabeça a figura do lado escolhido ' + JSON.stringify(fig));
    const m0 = await p.evaluate(() => [...document.querySelectorAll('[data-moeda-ini]')].map(x => x.textContent + ':' + x.getAttribute('aria-pressed')).join(' '));
    ok(m0 === 'US$:true R$:false', 'as duas moedas à vista, dólar aceso (' + m0 + ')');
    await p.click('[data-moeda-ini][data-m="BRL"]'); await p.waitForTimeout(400);
    const m1 = await p.evaluate(() => ({ bts: [...document.querySelectorAll('[data-moeda-ini]')].map(x => x.getAttribute('aria-pressed')).join(' '), rot: document.querySelector('[data-rot]').textContent, cor: getComputedStyle(document.querySelector('[data-moeda-ini][data-m="BRL"]')).backgroundColor }));
    ok(m1.bts === 'false true' && /em reais/.test(m1.rot) && m1.cor === 'rgb(47, 168, 102)', 'tocar em R$ acende o real em verde e o rótulo passa a dizer "em reais" ' + JSON.stringify(m1));
    await p.click('[data-moeda-ini][data-m="USD"]'); await p.waitForTimeout(300);
    await p.fill('[data-dig]', '350000'); await p.waitForTimeout(200);
    await p.click('[data-dig-ok]'); await p.waitForTimeout(600);
    const okv = await p.evaluate(() => ({ ok: document.querySelector('.sr-dig').classList.contains('sr-ok'), bt: document.querySelector('[data-dig-ok]').textContent, conta: document.querySelector('.sr-conta').textContent, foco: document.activeElement && document.activeElement.hasAttribute('data-dig'), data: !document.querySelector('[data-quando]').hidden }));
    ok(okv.ok && /Anotado/.test(okv.bt) && /350 mil/.test(okv.conta) && !okv.foco && okv.data, 'OK do valor responde: campo verde, "✓ Anotado", conta embaixo, teclado fecha e a data aparece ' + JSON.stringify(okv));
    await p.fill('[data-dig]', '3500'); await p.waitForTimeout(200);
    const volta = await p.evaluate(() => ({ ok: document.querySelector('.sr-dig').classList.contains('sr-ok'), bt: document.querySelector('[data-dig-ok]').textContent }));
    ok(!volta.ok && volta.bt === 'OK', 'mudar o número tira o "Anotado" até tocar OK de novo ' + JSON.stringify(volta));
    await ctx.close();
  }
  // ---------- app com duas contas ----------
  const { ctx, p } = await contexto(b, cheio);
  await p.goto(APP); await p.waitForTimeout(4000);
  // triângulo no selo do topo
  const selo = await p.evaluate(() => { const s = document.querySelector('.ag2-var'); return s ? { tri: !!s.querySelector('.tri'), txt: s.textContent } : null; });
  ok(selo && selo.tri && !/[−-]/.test(selo.txt), 'selo do topo com triângulo e sem sinal de menos (' + JSON.stringify(selo) + ')');
  // gráfico de semana, mês e ano com altura de verdade
  for (const f of ['semana', 'mes', 'ano']) {
    await p.click('[data-fita="' + f + '"]'); await p.waitForTimeout(1200);
    const h = await p.evaluate(() => document.querySelector('#fig').offsetHeight);
    ok(h >= 200, 'gráfico ' + f + ' com pelo menos 200 px de altura (' + h + ')');
  }
  const faixaAno = await p.evaluate(() => { const f = document.querySelector('.fita-semana'); return f && getComputedStyle(f).display !== 'none' ? f.textContent : null; });
  ok(/Faixa do ano/.test(faixaAno || ''), 'o Ano mostra a faixa do ano embaixo, como a semana e o mês (' + faixaAno + ')');
  await p.click('[data-fita="dia"]'); await p.waitForTimeout(800);
  // o fim da tela fica acima da barra de baixo
  const fimAcima = async sel => p.evaluate(sel => { const r = document.querySelector('#rolagem'); r.scrollTop = 1e6; const pn = document.querySelector(sel); const ult = [...pn.children].filter(x => x.offsetHeight).pop(); const dk = document.querySelector('.doca .tabbar').getBoundingClientRect().top; return { fim: Math.round(ult.getBoundingClientRect().bottom), doca: Math.round(dk) }; }, sel);
  let fa = await fimAcima('#p-agora'); ok(fa.fim <= fa.doca, 'Agora: o fim da tela fica acima da barra (' + JSON.stringify(fa) + ')');
  await p.click('#t-meu'); await p.waitForTimeout(1200);
  fa = await fimAcima('#p-meu'); ok(fa.fim <= fa.doca, 'Meu dólar: o fim da tela fica acima da barra (' + JSON.stringify(fa) + ')');
  await p.evaluate(() => { document.querySelector('#rolagem').scrollTop = 0; }); await p.waitForTimeout(200);
  // relógio da checklist
  await p.click('[data-mu-bloco="check"]'); await p.waitForTimeout(800);
  const r0 = await p.evaluate(() => [...document.querySelectorAll('#p-meu .ck-alarme')].map(x => x.textContent));
  ok(r0.length === 4 && r0.every(t => t === 'Avisar'), 'cada etapa tem o botão "Avisar" escrito (' + r0.join(', ') + ')');
  await p.evaluate(() => document.querySelector('#p-meu .ck-alarme[data-ck-alarme="7"]').click()); await p.waitForTimeout(500);
  const r1 = await p.evaluate(() => ({ bt: document.querySelector('#p-meu .ck-alarme[data-ck-alarme="7"]').textContent, nota: (document.querySelector('.notinha') || {}).textContent, lemb: window.__lembretes.filter(x => x.acao === 'lembrete') }));
  ok(/^Aviso \d\d\/\d\d$/.test(r1.bt), 'ligado, o botão mostra o dia do aviso (' + r1.bt + ')');
  ok(/Aviso ligado/.test(r1.nota || '') && /às 9h/.test(r1.nota || ''), 'uma nota confirma quando o aviso chega (' + r1.nota + ')');
  ok(r1.lemb.length === 1 && /^\d{4}-\d\d-\d\d$/.test(r1.lemb[0].dia) && r1.lemb[0].hora === 9 && /Na semana/.test(r1.lemb[0].texto), 'no iPhone o aviso é marcado no aparelho (' + JSON.stringify(r1.lemb[0] || {}) + ')');
  await p.evaluate(() => document.querySelector('#p-meu .ck-alarme[data-ck-alarme="7"]').click()); await p.waitForTimeout(400);
  const r2 = await p.evaluate(() => ({ bt: document.querySelector('#p-meu .ck-alarme[data-ck-alarme="7"]').textContent, tira: window.__lembretes.filter(x => x.acao === 'lembrete-tirar').length }));
  ok(r2.bt === 'Avisar' && r2.tira === 1, 'desligar volta a "Avisar" e tira o aviso do aparelho ' + JSON.stringify(r2));
  // folha da checklist: título fixo, cartões do mesmo tamanho, relógio na mesma linha da etapa
  await p.evaluate(() => document.querySelector('[data-check-fase="30"]').click()); await p.waitForTimeout(1200);
  const fo = await p.evaluate(() => {
    const cab = document.querySelector('.folha .ck-cab'), lista = document.querySelector('.pp-folha'), t0 = cab.getBoundingClientRect().top;
    lista.scrollTop = 500; const t1 = cab.getBoundingClientRect().top;
    const ws = [...document.querySelectorAll('.pp-item')].map(x => Math.round(x.getBoundingClientRect().width));
    const fl = [...document.querySelectorAll('.pp-fase .ck-alarme')].map(x => getComputedStyle(x).float);
    const folha = document.querySelector('.folha').getBoundingClientRect().height;
    return { t0: Math.round(t0), t1: Math.round(t1), ws: [...new Set(ws)], fl: [...new Set(fl)], rolou: lista.scrollTop > 0, alto: Math.round(folha / innerHeight * 100) };
  });
  ok(fo.rolou && fo.t0 === fo.t1, 'checklist: só os itens rolam, o título fica fixo no alto ' + JSON.stringify({ t0: fo.t0, t1: fo.t1 }));
  ok(fo.ws.length === 1, 'checklist: todos os cartões com a mesma largura (' + fo.ws.join(', ') + ')');
  ok(fo.fl.join() === 'none', 'checklist: o relógio fica na linha da etapa, sem empurrar os cartões (' + fo.fl.join() + ')');
  ok(fo.alto <= 82, 'checklist: a folha não cobre a tela toda (' + fo.alto + '% da altura)');
  // 17/12 (Diego): "em toda lista não deve ter a opção de falar com a Mesa"; cada item diz só o fato
  const semMesa = await p.evaluate(() => ({ itens: [...document.querySelectorAll('.pp-item')].filter(x => /Mesa/.test(x.textContent)).map(x => x.textContent.trim()), falar: [...document.querySelectorAll('.pp-ir')].filter(x => /Falar/.test(x.textContent)).length, nota: (document.querySelector('.pp-nota') || {}).textContent || '' }));
  ok(!semMesa.itens.length && !semMesa.falar && !/Mesa/.test(semMesa.nota), 'checklist sem "falar com a Mesa": nenhum item, botão ou nota manda para a Mesa ' + JSON.stringify(semMesa));
  const verdes = await p.evaluate(() => [...document.querySelectorAll('.pp-ir')].map(x => getComputedStyle(x).backgroundColor));
  ok(verdes.length && !verdes.includes('rgb(23, 25, 27)') && !verdes.includes('rgb(22, 24, 27)'), 'botões Falar/Criar aviso sem preto (' + [...new Set(verdes)].join(', ') + ')');
  await p.evaluate(() => document.querySelector('.folha [data-fechar]').click()); await p.waitForTimeout(600);
  // Sua conta
  await p.evaluate(() => { document.querySelector('#rolagem').scrollTop = 0; document.querySelector('.mu-hero').click(); }); await p.waitForTimeout(1000); // 17/12 noite (Diego): o cartão abre a lista de todas as contas; a conta da lista abre a Sua conta
  await p.evaluate(() => { const id = document.querySelector('.mu-hero').dataset.muConta, r = document.querySelector('#md [data-md-abrir="' + id + '"]'); if (r) r.click(); }); await p.waitForTimeout(800);
  const sc = await p.evaluate(() => { const c = document.querySelector('.md-so-conta'); if (!c) return null; return { fdata: !!c.querySelector('.fdata'), rot: [...c.querySelectorAll('.sc-par small')].map(x => x.textContent), edita: getComputedStyle(c.querySelector('.md-edita')).backgroundColor }; });
  ok(sc && sc.fdata, 'Sua conta usa a folhinha de data aprovada');
  ok(sc && ['Valor da conta', 'Em reais hoje', 'Dólar ao anotar'].every(t => sc.rot.includes(t)) && sc.rot.some(t => /^Desde /.test(t)), 'Sua conta: cada número com o seu rótulo (' + (sc ? sc.rot.join(' | ') : '') + ')');
  ok(sc && sc.edita !== PRETO, 'Editar valor e data não é preto (' + (sc && sc.edita) + ')');
  await p.evaluate(() => document.querySelector('.folha [data-fechar]').click()); await p.waitForTimeout(600);
  // Fazer a conta: troca de moeda à vista
  await p.evaluate(() => document.querySelector('#p-meu [data-calc]').click()); await p.waitForTimeout(900);
  const c0 = await p.evaluate(() => [...document.querySelectorAll('[data-moeda-bt]')].map(x => x.textContent + ':' + x.getAttribute('aria-pressed')).join(' '));
  await p.evaluate(() => document.querySelector('[data-moeda-bt][data-m="BRL"]').click()); await p.waitForTimeout(300);
  const c1 = await p.evaluate(() => ({ bts: [...document.querySelectorAll('[data-moeda-bt]')].map(x => x.getAttribute('aria-pressed')).join(' '), cur: document.querySelector('#calc-valor').dataset.cur, pisca: !!document.querySelector('.moeda-trocou') }));
  ok(c0 === 'US$:true R$:false' && c1.bts === 'false true' && c1.cur === 'BRL' && c1.pisca, 'Fazer a conta: US$ | R$ à vista, a troca acende e pisca ' + JSON.stringify({ c0, c1 }));
  await p.evaluate(() => document.querySelector('.folha [data-fechar]').click()); await p.waitForTimeout(600);
  await ctx.close();
  // ---------- áudio compartilhado com a foto do Diego ----------
  {
    const { ctx, p } = await contexto(b, cheio);
    let foto = 0; p.on('request', r => { if (/imagens\/diego\.jpg/.test(r.url())) foto++; });
    await p.goto(APP); await p.waitForTimeout(3500);
    await p.click('[data-fita="semana"]'); await p.waitForTimeout(1000);
    const temAudio = await p.evaluate(() => { const a = document.querySelector('[data-midia^="au-"]'); if (a) a.click(); return !!a; }); await p.waitForTimeout(900);
    if (temAudio) {
      const f0 = foto; await p.evaluate(() => document.querySelector('.ou-env').click()); await p.waitForTimeout(2500);
      const img = await p.evaluate(() => { const i = document.querySelector('.pe-seq img'); return i ? i.naturalWidth + 'x' + i.naturalHeight : null; });
      ok(img === '1080x1920' && (foto > f0 || foto > 0), 'áudio compartilhado sai com a foto do Diego, como na tela do áudio (' + img + ', foto pedida ' + foto + 'x)');
    } else ok(true, 'sem áudio na semana do arquivo de teste (pulado)');
    await ctx.close();
  }
  await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
