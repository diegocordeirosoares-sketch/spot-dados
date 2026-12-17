// Teste do redesenho das abas (15/12, layout do GPT ajustado pelo Diego). Rodar antes de cada subida:
//   (cd <repo> && python3 -m http.server 8765 &) ; node ferramentas/teste-redesenho.js
// 1) Agenda · Vem aí: o próximo evento vem em destaque com a contagem certa (antes havia duas funções contagem()
//    com o mesmo nome e o Vem aí ficava sem "Em 4h10").
// 2) Mesa: um dia por vez (‹ › trocam o dia), filtros do +, nunca a palavra "Análise".
// 3) Card aberto do dado: rótulo, projeção, "No gráfico" e "Enviar".
// 4) Meu dólar (aba): conta mais próxima no alto, as outras embaixo, checklist sem cadeado e alerta por fase.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const FIX = path.join(__dirname, 'fixtures');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
async function abrir(b, agora, ls, mexe) {
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/\/(hoje|diego)\.json(\?|$)/, r => { const n = /diego\.json/.test(r.request().url()) ? 'diego' : 'hoje'; let body = fs.readFileSync(path.join(FIX, n + '-2026-12-15.json'), 'utf8'); if (mexe && n === 'hoje') { const j = JSON.parse(body); mexe(j); body = JSON.stringify(j); } r.fulfill({ contentType: 'application/json', body }); });
  await ctx.route('**/economia.awesomeapi.com.br/**', r => r.fulfill({ status: 503, body: '' }));
  await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: r.request().url().includes('serie') ? '{"dia":"","pontos":[]}' : '{}' }));
  const p = await ctx.newPage(); p.on('pageerror', e => ok(false, 'erro na página: ' + e.message));
  await p.clock.install({ time: new Date(agora) });
  await p.addInitScript(ls => {
    ['spot-inicio-visto', 'spot-apelido-perguntou', 'spot-perfil-perguntou'].forEach(k => localStorage.setItem(k, '1'));
    localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1,"alerta":1,"menu":1,"mesa":1}');
    localStorage.setItem('spot-convite-avisos', '{"n":9,"fim":1}'); localStorage.setItem('spot-convite-perfil', '{"n":9}');
    localStorage.setItem('spot-recados', JSON.stringify({ calar: 1, dia: '2026-12-15', ja: {}, n: 0, ult: 0 }));
    for (const k in ls) localStorage.setItem(k, JSON.stringify(ls[k]));
  }, ls || {});
  await p.goto(process.env.APP || 'http://localhost:8765/app/'); await p.waitForTimeout(6000);
  return { p, ctx };
}
const texto = (p, s) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, s);
(async () => {
  // 16/12 (Diego): nome do app nas lojas e na tela inicial = "Spot · Expectativa do dólar" (o $pot fica no mascote e na marca)
  { const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
    const mf = JSON.parse(fs.readFileSync(path.join(R, 'app/manifest.webmanifest'), 'utf8')), ix = fs.readFileSync(path.join(R, 'app/index.html'), 'utf8'), ios = fs.readFileSync(path.join(R, 'ios/project.yml'), 'utf8');
    ok(mf.name === 'Spot · Expectativa do dólar' && mf.short_name === 'Spot' && /<title>Spot · Expectativa do dólar<\/title>/.test(ix) && /apple-mobile-web-app-title" content="Spot"/.test(ix) && !/CFBundleDisplayName: "\$pot"/.test(ios), 'nome do app: "Spot · Expectativa do dólar" (manifest, título, iPhone)'); }
  const b = await chromium.launch();
  // ---------- 1) Agenda · Vem aí às 11h05: próximo = fala do Fed às 15h15 ----------
  let { p, ctx } = await abrir(b, '2026-12-15T11:05:00-03:00');
  ok(await p.evaluate(() => document.body.classList.contains('ag2')), 'layout novo ligado (body.ag2)');
  // 16/12 (Diego, rodada 3): Meu dólar e Agenda acima do Entenda; títulos como rótulo de seção (caixa alta, ícone);
  // o link do Entenda diz "Por que mexeu"
  ok(await p.evaluate(() => { const c = document.querySelector('#p-agora .ag2-cards'), e = document.querySelector('#p-agora .ag2-entenda'); return !!c && !!e && c.getBoundingClientRect().bottom <= e.getBoundingClientRect().top; }), 'Agora: cartões Meu dólar e Agenda ficam acima do Entenda o movimento');
  const rots = await p.evaluate(() => [...document.querySelectorAll('#p-agora .ag2-ent-h h2, #p-agora .ag2-rot')].filter(t => !(getComputedStyle(t).textTransform === 'uppercase' && t.querySelector('.ag2-ric'))).map(t => t.outerHTML.slice(0, 140)));
  ok(rots.length === 0 && await p.locator('#p-agora .ag2-rot').count() >= 2, 'Agora: títulos dos cartões em caixa alta com ícone (não parecem parte do texto) ' + rots.join(' '));
  ok(/Por que mexeu/.test(await texto(p, '#p-agora [data-fatos-ir]')), 'Agora: link do Entenda diz "Por que mexeu"');
  // 16/12 (Diego): com o nome do dia na legenda ("Segunda", o mais longo) os botões do gráfico seguem na mesma linha
  ok(await p.evaluate(() => { const l = document.querySelector('#p-agora .ag2-leg'), b = document.querySelector('#p-agora .ag2-bts'); if (!l || !b) return false;
    const sp = [...l.querySelectorAll('span')].find(x => /Ontem|Segunda|Sexta/.test(x.textContent)); if (sp) sp.lastChild.textContent = 'Segunda';
    const r1 = l.getBoundingClientRect(), r2 = b.getBoundingClientRect(); return Math.abs((r1.top + r1.bottom) / 2 - (r2.top + r2.bottom) / 2) < 6 && r2.right <= innerWidth; }), 'Agora: legenda e botões do gráfico na mesma linha, mesmo com "Segunda"');
  ok(await p.evaluate(() => { const s = document.querySelector('#p-agora .ag2-preco .ag2-var'); return !!s && s.classList.contains('selo-var') && getComputedStyle(s).backgroundColor !== 'rgba(0, 0, 0, 0)'; }), 'Agora: variação do dólar em selo colorido');
  await p.click('#t-vem'); await p.waitForTimeout(900);
  const vem = await texto(p, '#p-vem');
  ok(/Agenda · Vem aí/.test(vem), 'título "Agenda · Vem aí"');
  const dest = await texto(p, '.vm-dest');
  ok(/Em 4h10/.test(dest) && /15h15/.test(dest) && /Williams/.test(dest), 'próximo evento em destaque com a contagem "Em 4h10": ' + dest.slice(0, 120));
  // 16/12 Ideia 2 (referência Strava Eventos): folhinha de data; hoje ela diz HOJE e a hora (não repete a data do alto)
  ok(await p.evaluate(() => { const f = document.querySelector('.vm-dest .fdata'); return !!f && /^HOJE\s*15h15$/.test(f.innerText.replace(/\s+/g, ' ').trim()) && !document.querySelector('.vm-dest .vm-dest-t .vm-hora'); }), 'destaque com a folhinha "HOJE 15h15" (a hora não se repete ao lado)');
  ok(!/15\/12|15 de dezembro|Terça|DEZ/.test(vem), 'a data não se repete (já está no alto)');
  // os já divulgados mostram os 2 mais recentes e "Ver todos" no canto do título abre o resto
  ok(/Já divulgados/i.test(vem) && await p.locator('#p-vem .vm-it.feito').count() === 2 && /Ver todos \(3\)/.test(await texto(p, '#p-vem [data-vm-todos]')), 'já divulgados: os 2 mais recentes e "Ver todos (3)"');
  await p.click('#p-vem [data-vm-todos]'); await p.waitForTimeout(500);
  ok(/Ata do Copom/.test(await texto(p, '#p-vem')) && await p.locator('#p-vem .vm-it.feito').count() === 3, 'Ver todos abre a lista inteira (Ata do Copom)');
  // no cartão Vem aí da Agora, a mesma folhinha
  await p.click('#t-agora'); await p.waitForTimeout(600);
  ok(/^HOJE\s*15h15/.test(await texto(p, '#p-agora .ag2-vem .fdata')) && /Williams/.test(await texto(p, '#p-agora .ag2-vem')), 'Agora: cartão Vem aí com a folhinha HOJE 15h15 e o nome do evento');
  await p.click('#t-vem'); await p.waitForTimeout(600);
  // dias seguintes: uma folhinha por dia no cabeçalho (mês, dia, dia da semana), nunca em cada evento
  await ctx.close();
  ({ p, ctx } = await abrir(b, '2026-12-15T11:05:00-03:00', null, j => { j.agenda.push(
    { id: 't1', em: '2026-12-16T09:00:00-03:00', pais: 'BR', titulo: 'Teste A', descricao: 'x' }, { id: 't2', em: '2026-12-16T16:00:00-03:00', pais: 'US', titulo: 'Teste B', descricao: 'x' },
    { id: 't3', em: '2026-12-17T10:00:00-03:00', pais: 'US', titulo: 'Teste C', descricao: 'x' }); }));
  await p.click('#t-vem'); await p.waitForTimeout(900);
  const dias = await p.evaluate(() => [...document.querySelectorAll('#p-vem .vm-dia')].map(x => x.innerText.replace(/\s+/g, ' ').trim()));
  ok(dias.length === 2 && /^DEZ 16 QUA Amanhã 2 eventos$/.test(dias[0]) && /^DEZ 17 QUI Quinta 1 evento$/.test(dias[1]) && await p.locator('#p-vem .vm-it .fdata').count() === 0, 'dias seguintes com folhinha no cabeçalho, sem repetir em cada evento: ' + dias.join(' | '));
  // ---------- 2) Mesa: um dia por vez, filtros, sem "Análise" ----------
  await p.click('#t-mesa'); await p.waitForTimeout(1500);
  const d0 = await texto(p, '.mesa-datas');
  ok(/15 de dezembro/.test(d0), 'Mesa abre no dia de hoje: ' + d0);
  ok(!/an[áa]lise/i.test(await texto(p, '#p-mesa')), 'Mesa sem a palavra "Análise" (Diego: "Observações")');
  ok(await p.locator('#p-mesa .mesa-cards .mc').count() >= 1, 'cartões do dia');
  await p.click('#p-mesa [data-mesa-ir][aria-label="Dia anterior"]'); await p.waitForTimeout(700);
  const d1 = await texto(p, '.mesa-datas');
  ok(d1 !== d0 && /14 de dezembro/.test(d1), '‹ troca para o dia anterior: ' + d1);
  await p.click('#p-mesa [data-mesa-ir][aria-label="Próximo dia"]'); await p.waitForTimeout(700);
  await p.click('#p-mesa [data-mesa-filtros]'); await p.waitForTimeout(400);
  ok(!/recentes primeiro/i.test(await texto(p, '#p-mesa')), 'sem "Mais recentes primeiro" (Diego: o usuário já entende)');
  ok(await p.evaluate(() => { const h = document.querySelector('#p-mesa h1'); return !h || h.getBoundingClientRect().height <= 1; }), 'Mesa sem o título grande (a aba acesa já diz)');
  ok(await p.evaluate(() => { const i = document.querySelector('.doca-ind'), t = document.querySelector('#t-mesa'); if (!i || !t) return false; const a = i.getBoundingClientRect(), b = t.getBoundingClientRect(); return Math.abs(a.left - b.left) < 2 && Math.abs(a.width - b.width) < 2 && getComputedStyle(t.querySelector('.doca-ic')).color === 'rgb(76, 199, 127)'; }), 'doca: a moedinha fica sobre a aba aberta e o ícone dela fica verde');
  ok(await p.locator('#p-mesa [data-mesa-filtro]').count() === 5, 'o + abre 5 filtros (tudo, observações, dados, notícias, áudios e vídeos)');
  const todas = await p.locator('#p-mesa .mesa-lista li').count();
  await p.click('#p-mesa [data-mesa-filtro="dado"]'); await p.waitForTimeout(500);
  const dados = await p.locator('#p-mesa .mesa-lista li').count();
  ok(todas > 0 && dados > 0 && dados < todas, 'filtro "Dados e termômetros" mostra só parte da lista (' + dados + ' de ' + todas + ')');
  // ---------- 3) card aberto do dado (IGP-10, com resultado) ----------
  await p.click('#p-mesa [data-mesa-filtro="tudo"]'); await p.waitForTimeout(400);
  const achou = await p.evaluate(() => { const l = [...document.querySelectorAll('#p-mesa .mesa-lista [data-mesa-item]')].find(x => /IGP-10/.test(x.textContent)); if (l) l.click(); return !!l; });
  ok(achou, 'linha do IGP-10 na Mesa'); await p.waitForTimeout(1200);
  const card = await texto(p, '#folha');
  ok(/Dado divulgado/.test(card) && /IGP-10/.test(card), 'card aberto: rótulo "Dado divulgado" e título');
  ok(/Proje[çc][ãa]o/.test(card), 'card aberto: projeção ao lado do resultado');
  // 16/12 (Diego, rodada 3): hora primeiro e em negrito, título em negrito, número na cor do sentido (alta = vermelho)
  ok(await p.evaluate(() => { const e = document.querySelector('#folha .dd2-eti'), h = document.querySelector('#folha .dd2 h3'), n = document.querySelector('#folha .dd2-num strong');
    return !!e && /^\d{1,2}h\d{2} · Dado divulgado/.test(e.textContent) && !!e.querySelector('b') && +getComputedStyle(h).fontWeight >= 600 && /^\+/.test(n.textContent) && n.classList.contains('c-dn') && getComputedStyle(n).color === 'rgb(22, 136, 74)' && document.querySelector('#folha .dd2-selo.c-dn'); }), 'card aberto (cor pela surpresa, Diego 16/12: +0,65% ABAIXO do esperado = verde, selo também): hora primeiro em negrito, título em negrito, dado em alta em vermelho');
  ok(await p.evaluate(() => { const n = document.querySelector('#folha .dd2-num strong'), u = n && n.querySelector('.un'); return !!u && u.textContent === '%' && /^\+0,65%$/.test(n.textContent); }), 'card aberto: o "%" fica pequeno ao lado do número');
  ok(/O que o resultado diz/.test(card) && /subiram menos do que o mercado esperava \(0,53 ponto abaixo da projeção\)/.test(card), 'card aberto: explica o resultado (veio abaixo da projeção e o que isso quer dizer)');
  ok(await p.evaluate(() => { const b = document.querySelector('#folha [data-item-grafico]'); if (!b) return false; const r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0 && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) && b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }), 'card aberto: botões à vista sem rolar');
  ok(/O que é o IGP\?/.test(card) && /Por que importa para o dólar/.test(card), 'card aberto: explica a sigla e por que importa');
  ok(await p.locator('#folha [data-item-grafico]').count() === 1 && /Enviar/.test(card), 'card aberto: botões "No gráfico" e "Enviar"');
  await ctx.close();
  // ---------- 4) Meu dólar ----------
  const AG = Date.parse('2026-12-12T12:00:00-03:00');
  ({ p, ctx } = await abrir(b, '2026-12-15T11:05:00-03:00', {
    'spot-perfil': { lado: 'paga', valor: 0, cotAnotada: 5.745, em: AG },
    'spot-vencs': [{ id: 'v1', tipo: 'pagar', lado: 'paga', valor: 250000, moeda: 'USD', data: '2027-01-20', desc: 'Fornecedor China', cotAnotada: 5.7445, em: AG },
      { id: 'v2', tipo: 'viagem', lado: 'paga', valor: 12000, moeda: 'USD', data: '2027-02-10', desc: 'Viagem', cotAnotada: 5.77, em: AG }]
  }));
  await p.click('#t-meu'); await p.waitForTimeout(900);
  ok(await p.evaluate(() => { const s = document.getElementById('p-meu'); return !!s && s.getBoundingClientRect().height > 0; }), 'aba Meu dólar abre');
  const hero = await texto(p, '#p-meu .mu-bloco.fixo');
  ok(await p.evaluate(() => { const d = document.querySelector('.doca'), at = document.querySelector('#p-meu .mu-atalhos'); return !!d && !!at && at.getBoundingClientRect().bottom <= d.getBoundingClientRect().top; }), 'abertura do Meu dólar: "Fazer a conta" e "Falar com a Mesa" acima da doca');
  ok(await p.evaluate(() => !document.body.classList.contains('na-meu') || getComputedStyle(document.querySelector('.sw .spot-n') || document.body).display === 'none' || !document.querySelector('.sw .spot-n')), 'na cabeça do $pot, no Meu dólar, só a figura do lado (sem o número de novidades)');
  ok(/250 mil/.test(hero) && /20\/01/.test(hero), 'no alto, a conta mais próxima (US$ 250 mil, vence 20/01): ' + hero.slice(0, 100));
  const outras = await texto(p, '#p-meu .mu-contas');
  ok(/Próximos vencimentos/.test(outras) && /12 mil/.test(outras) && !/250 mil/.test(outras), 'embaixo, os próximos vencimentos (sem repetir a do alto)');
  // 16/12 (Diego, rodada 2): cor pelo bolso (paga e o dólar subiu desde que anotou = vermelho) e o valor em dólar grande
  ok(await p.evaluate(() => { const x = document.querySelector('#p-meu .mu-hero .mu-dif'); return !!x && x.classList.contains('c-up') && /a mais/.test(x.textContent); }), 'quem paga: dólar subiu desde que anotou fica vermelho ("a mais")');
  // 16/12 (Diego, rodada 3): "texto colado no valor": cada número com o rótulo em cima, separado do valor em dólar
  ok(await p.evaluate(() => { const h = document.querySelector('#p-meu .mu-hero .mu-hoje'), v = document.querySelector('#p-meu .mu-hero .mu-v'), l = h && h.querySelector('small'), n = h && h.querySelector('strong');
    if (!h || !l || !n || !v) return false; const rl = l.getBoundingClientRect(), rn = n.getBoundingClientRect(), rv = v.getBoundingClientRect();
    return /Em reais hoje/.test(l.textContent) && rl.bottom <= rn.top + 1 && rn.top - rv.bottom >= 16; }), 'hero: "Em reais hoje" em cima do número, com respiro depois do valor em dólar');
  // $pot de cima leva a figura do lado do perfil (quem paga: contêiner) no Meu dólar e volta à bandeira fora dela
  ok(await p.evaluate(() => { const s = document.querySelector('.sw svg.spot-svg'), e = s && s.querySelector('.spot-etiqueta'); return !!s && s.classList.contains('com-figura') && !!s.querySelector('[id$="v-note-mix"] [filter]') && getComputedStyle(e).display !== 'none'; }), 'no Meu dólar o $pot mostra a figura do lado do perfil na cabeça');
  await p.click('#t-agora'); await p.waitForTimeout(700);
  ok(await p.evaluate(() => { const s = document.querySelector('.sw svg.spot-svg'); return !!s && !s.classList.contains('com-figura') && !s.querySelector('[id$="v-note-mix"] [filter]'); }), 'fora do Meu dólar o $pot volta à nota com a bandeira');
  await p.click('#t-meu'); await p.waitForTimeout(900);
  // 16/12 (Diego aprovou a Ideia 4, referência Strava Progresso): Seu dólar sempre aberto; Alerta e Checklist em dois
  // cartões lado a lado, cada um com o seu número (preço do alerta; anel da checklist com feitos de total)
  const duo = await p.evaluate(() => { const c = document.querySelectorAll('#p-meu .mu-duo .mu-mini'), a = c[0], k = c[1], r0 = a && a.getBoundingClientRect(), r1 = k && k.getBoundingClientRect();
    return { n: c.length, lado: !!r0 && !!r1 && Math.abs(r0.top - r1.top) < 2 && r1.left > r0.right, al: a && a.innerText.replace(/\s+/g, ' '), ck: k && k.innerText.replace(/\s+/g, ' '), anel: !!(k && k.querySelector('.mu-anel')), alAbre: !!(a && a.hasAttribute('data-mu-alerta')), ckAbre: k && k.dataset.muBloco,
      conta: !!document.querySelector('#p-meu .mu-bloco.fixo.aberto[data-bloco="conta"]'), vis: !!r1 && r1.bottom < innerHeight }; });
  // 17/12 (Diego): a checklist do pagamento perdeu o item "fale com a Mesa" (lista só com fatos): 12 + 8 = 20 itens
  ok(duo.n === 2 && duo.lado && duo.conta && /^Alerta (R\$ ?5,750|Criar alerta)/.test(duo.al) && /^Checklist 0 de 20 2 contas/.test(duo.ck) && duo.anel && duo.alAbre && duo.ckAbre === 'check', 'Meu dólar: Seu dólar aberto + Alerta e Checklist lado a lado com número e anel: ' + JSON.stringify(duo));
  ok(duo.vis, 'os cartões de Alerta e Checklist aparecem na primeira tela');
  await p.click('#p-meu [data-mu-bloco="check"]'); await p.waitForTimeout(600);
  ok(await p.evaluate(() => document.querySelectorAll('#p-meu .mu-bloco.aberto:not(.fixo)').length === 1 && !!document.querySelector('#p-meu [data-bloco="check"].aberto .mu-fase') && !!document.querySelector('#p-meu .mu-bloco.fixo .mu-hero')), 'tocar em Checklist abre a lista; Seu dólar continua sempre aberto');
  // 16/12 (Diego): sem cartão dentro de cartão; os atalhos "Fazer a conta" e "Falar com a Mesa" não ficam atrás da doca na abertura
  ok(await p.evaluate(() => { const h = document.querySelector('#p-meu .mu-bc .mu-hero'); const cs = h && getComputedStyle(h); return !!cs && cs.borderTopWidth === '0px' && cs.backgroundColor === 'rgba(0, 0, 0, 0)'; }), 'Seu dólar sem cartão dentro do bloco');
  ok(/^Até o pagamento · 20\/01/.test(await texto(p, '#p-meu .mu-check h2')), 'checklist com título principal: ' + await texto(p, '#p-meu .mu-check h2'));
  // bolinha sem ter visto os itens: avisa e deixa concluir
  await p.click('#p-meu [data-mu-fase-ok="30"]'); await p.waitForTimeout(600);
  ok(/ainda não abriu/.test(await texto(p, '#folha')) && await p.locator('#folha [data-mu-fase-sim]').count() === 1, 'concluir etapa sem ver os itens: o $pot avisa, com "Concluir etapa"');
  await p.click('#folha [data-mu-fase-sim]'); await p.waitForTimeout(700);
  const ck = await p.evaluate(() => JSON.parse(localStorage.getItem('spot-checks') || '{}'));
  ok(ck.v1 && Object.keys(ck.v1).length >= 3, 'mesmo assim conclui a etapa inteira (' + JSON.stringify(ck.v1 || {}) + ')');
  ok(await p.evaluate(() => { const f = document.querySelector('#p-meu .mu-fase'); return f && f.classList.contains('feita'); }), 'a etapa aparece feita');
  ok(await p.locator('#p-meu [data-mu-nova]').count() === 1, 'botão + para anotar outra conta');
  // 16/12 Ideia 3 (referência Strava Progresso): número grande com unidade pequena; variação em selo colorido
  ok(await p.evaluate(() => { const v = document.querySelector('#p-meu .mu-hero .mu-v'), u = v ? [...v.querySelectorAll('.un')].map(x => x.textContent.trim()) : [];
    const n = v && parseFloat(getComputedStyle(v).fontSize), un = v && v.querySelector('.un') && parseFloat(getComputedStyle(v.querySelector('.un')).fontSize);
    return u.join('|') === 'US$|mil' && /^US\$ 250 mil$/.test(v.textContent) && un < n * 0.7; }), 'Meu dólar: "250" grande, "US$" e "mil" pequenos (e o texto segue "US$ 250 mil")');
  ok(await p.evaluate(() => { const s = document.querySelector('#p-meu .mu-hero .mu-dif .selo-var'); return !!s && s.classList.contains('c-up') && getComputedStyle(s).backgroundColor !== 'rgba(0, 0, 0, 0)'; }), 'Meu dólar: diferença em selo colorido (quem paga, dólar subiu = vermelho)');
  // 16/12 (Diego escolheu "uma checklist por conta"): seletor de conta na checklist, cada conta com a sua lista,
  // andamento em cada vencimento, alarmes de todas as contas e, fora do Meu dólar, a conta mais próxima
  const sel = await p.evaluate(() => [...document.querySelectorAll('#p-meu [data-mu-ck-conta]')].map(x => x.dataset.muCkConta + (x.classList.contains('on') ? '*' : '') + ':' + x.textContent));
  ok(sel.length === 2 && /^v1\*:Fornecedor China.*\d+ de \d+$/.test(sel[0]) && /^v2:Viagem.*0 de \d+$/.test(sel[1]), 'checklist com seletor de conta, a mais próxima escolhida: ' + sel.join(' | '));
  ok(await p.evaluate(() => [...document.querySelectorAll('#p-meu .mu-contas-fora .mu-ct')].every(x => /Checklist \d+ de \d+/.test(x.textContent))), 'cada próximo vencimento mostra o andamento da sua checklist');
  await p.click('#p-meu [data-mu-ck-conta="v2"]'); await p.waitForTimeout(600);
  ok(/^Até a viagem · 10\/02/.test(await texto(p, '#p-meu .mu-check h2')) && await p.locator('#p-meu [data-mu-ck-conta="v2"].on').count() === 1, 'tocar em Viagem mostra a checklist da viagem: ' + await texto(p, '#p-meu .mu-check h2'));
  await p.click('#p-meu [data-mu-fase-ok="1"]'); await p.waitForTimeout(500);
  if (await p.locator('#folha [data-mu-fase-sim]').count()) { await p.click('#folha [data-mu-fase-sim]'); await p.waitForTimeout(600); }
  const ck2 = await p.evaluate(() => JSON.parse(localStorage.getItem('spot-checks') || '{}'));
  ok(ck2.v2 && Object.keys(ck2.v2).length >= 1 && Object.keys(ck2.v1 || {}).length === Object.keys(ck.v1 || {}).length, 'concluir etapa da viagem marca só a viagem (' + JSON.stringify(ck2) + ')');
  ok(await p.evaluate(() => /Viagem/.test((document.querySelector('#p-meu .mu-contas-fora') || {}).textContent || '') && /Checklist [1-9]\d* de/.test(document.querySelector('#p-meu .mu-contas-fora .mu-ct').textContent)), 'o andamento da viagem aparece no vencimento');
  await p.click('#t-agora'); await p.waitForTimeout(600); await p.click('#t-meu'); await p.waitForTimeout(800);
  // 16/12 (Diego): a aba volta no topo com os blocos fechados; abrindo a checklist de novo, é a da conta mais próxima
  ok(await p.evaluate(() => !document.querySelector('#p-meu .mu-bloco.aberto.mu-duo-corpo')), 'ao voltar ao Meu dólar, a checklist começa fechada');
  await p.click('#p-meu [data-mu-bloco="check"]'); await p.waitForTimeout(600);
  ok(await p.evaluate(() => !!document.querySelector('#p-meu [data-mu-ck-conta="v1"].on')), 'ao voltar ao Meu dólar, a checklist volta para a conta mais próxima');
  // 16/12 (Diego): a seta da conta abre só aquela conta, sem repetir o que a aba já mostra
  const idH = await p.getAttribute('#p-meu .mu-hero', 'data-mu-conta');
  await p.click('#p-meu .mu-hero'); await p.waitForTimeout(800); // 17/12 noite (Diego): o cartão abre a lista de todas as contas; a conta da lista abre a Sua conta
  await p.click('#md [data-md-abrir="' + idH + '"]'); await p.waitForTimeout(600);
  const so = await texto(p, '#folha #md');
  ok(/Sua conta/.test(so) && /250 mil/.test(so) && /Editar valor e data/.test(so) && !/12 mil/.test(so) && !/Anotar outra conta/.test(so) && !/Fica guardado/.test(so), 'seta da conta: só aquela conta (sem lista, + e aviso repetidos)');
  await p.evaluate(() => { const x = document.querySelector('#folha [data-fechar]'); if (x) x.click(); }); await p.waitForTimeout(500);
  ok(await p.locator('#p-meu [disabled], #p-meu .cadeado, #p-meu .ck-trava').count() === 0, 'nada bloqueado (sem cadeado)');
  const al = p.locator('#p-meu [data-ck-alarme]');
  ok(await al.count() >= 1, 'checklist com botão de alerta por fase (' + await al.count() + ')');
  if (await al.count()) {
    const fase = await al.first().getAttribute('data-ck-alarme');
    await al.first().click(); await p.waitForTimeout(500);
    const ls = await p.evaluate(() => JSON.parse(localStorage.getItem('spot-check-alarmes') || '{}'));
    ok(Object.values(ls).some(o => o && o[fase]), 'tocar no despertador liga o aviso da fase ' + fase + ': ' + JSON.stringify(ls));
  }
  // 16/12 (Diego): os tracinhos das etapas enchem do início, em qualquer ordem que a pessoa complete (salteado confundia)
  await p.evaluate(() => { const x = document.querySelector('#folha [data-fechar]'); if (x) x.click(); }); await p.waitForTimeout(400);
  await p.click('.marca-bt'); await p.waitForTimeout(700);
  const tr = await p.evaluate(() => [...document.querySelectorAll('.pn-etapas .pf-barra b')].map(b => b.classList.contains('ok') ? 1 : 0).join(''));
  ok(/^1*0*$/.test(tr) && tr.length === 6 && tr.indexOf('1') === 0, 'tracinhos do menu enchem do início (' + tr + ')');
  // 16/12 (Diego, rodada 3): sem etiquetas soltas. A LINHA pendente fica em destaque; à direita, ação quando falta
  // ("Completar", "Incluir") e estado com ✓ quando feito; todo texto da direita começa com maiúscula
  const lin = await p.evaluate(() => [...document.querySelectorAll('#folha .pn-lin')].map(l => ({ id: l.dataset.pn, d: (l.querySelector('.pn-d') || {}).textContent || '', falta: l.classList.contains('pn-falta'), ok: l.classList.contains('pn-ok') })));
  ok(!(await p.locator('#folha .pn-faltam').count()), 'menu sem etiquetas soltas das etapas');
  ok(lin.every(l => !l.d || /^[A-ZÀ-Ú@0-9]/.test(l.d.trim())), 'textos da direita do menu começam com maiúscula: ' + lin.map(l => l.d).join(' | '));
  const vc = lin.find(l => l.id === 'vencs'), pf = lin.find(l => l.id === 'perfil');
  ok(pf && pf.falta && /^Completar/.test(pf.d) && vc && (vc.falta ? /^Incluir/.test(vc.d) : vc.ok && /^Próximo/.test(vc.d)) && lin.filter(l => l.falta).every(l => /^(Completar|Incluir|Criar|Escolher|Ligar)/.test(l.d.trim())), 'linhas pendentes em destaque com a ação ("Completar", "Incluir", "Criar alerta")');
  ok(lin.filter(l => l.falta).length >= 1 && lin.filter(l => l.ok).length >= 1, 'feito em verde com ✓, pendente em destaque');
  await p.click('#folha .pn-lin.pn-falta'); await p.waitForTimeout(800);
  ok(await p.evaluate(() => !document.querySelector('#folha .pn-etapas')), 'tocar na linha pendente abre o passo');
  await ctx.close();
  await b.close(); console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
})();
