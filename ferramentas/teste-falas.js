// Teste das falas do $pot (rodar antes de cada subida):
//   (cd <repo> && python3 -m http.server 8765 &) ; node ferramentas/teste-falas.js
// Cada fala longa é mostrada na caixa da conversa no iPhone 14/15 (390x844) e no SE (375x667).
// Confere que nenhuma parte fica cortada: o que não cabe vira uma segunda fala, e o botão de ação aparece inteiro.
const { chromium, devices } = require('playwright');
const BASE = process.env.APP || 'http://localhost:8765/app/';
const FALAS = [
  { id: 'ult:focus', rot: 'último dado', html: 'O último dado foi <b>Boletim Focus</b>, às 8h29. Focus manteve a projeção do dólar para o fim de 2026 em R$ 5,60 e a Selic em 13,75%. A inflação de 2026 subiu de 5,17% para 5,18%.', acao: { t: 'Ver no gráfico', ir: 'grafico:x' } },
  { id: 'ult:payroll', rot: 'último dado', html: 'O último dado foi <b>Payroll (emprego nos EUA)</b>, às 10h30. Os EUA criaram 227 mil vagas em novembro, acima das 200 mil esperadas, e o desemprego subiu de 4,1% para 4,2%. Salário médio subiu 0,4% no mês e 4,0% em 12 meses.', acao: { t: 'Ver no gráfico', ir: 'grafico:x' } },
  { id: 'alvo', rot: 'seu aviso', html: 'Com isso, para chegar ao seu aviso de <b>R$ 5,732</b>, agora eu preciso subir <b>1,49%</b>.', acao: { t: 'Ver no gráfico', ir: 'grafico:' } },
  { id: 'lado', rot: 'seu lado', html: 'Seus <b>US$ 50 mil</b> de fornecedor custam hoje <b>R$ 285.050</b>, <span class="dn">R$ 355 a menos</span> que na sexta.' },
  { id: 'lado2', rot: 'seu lado', html: 'Seus <b>US$ 50 mil</b> de fornecedor custam hoje <b>R$ 288.050</b>, <span class="up">R$ 2.355 a mais</span> que ontem. Desde 03/12, quando você anotou, são <span class="up">R$ 4.120 a mais</span>.' },
  { id: 'cen', rot: 'se vier', html: 'Às 15h sai a <b>nova etapa do plano de equilíbrio das contas públicas</b>. Se vier mais forte que o esperado, costuma ajudar o real; se vier mais fraca, o dólar tende a subir. Eu te conto assim que sair.' },
  { id: 'novo', rot: 'saiu agora', novo: true, html: 'Saiu agora ▼ <b>USD/BRL -1,0%</b>, às 11h16. Governo anuncia às 15h a nova etapa do plano de equilíbrio das contas públicas, com corte de gastos e revisão de benefícios.', acao: { t: 'Ver no gráfico', ir: 'grafico:x' } },
  { id: 'fim-manha', rot: 'por enquanto', html: 'As notícias de hoje já saíram. Estão na Mesa, é só tocar para ver. Quando o mercado abrir, às 9h, eu volto a falar.', acao: { t: 'Ver na Mesa', ir: 'mesa' } },
  { id: 'resumo', rot: 'como foi', html: 'O dólar fechou em queda de 1,05% depois do anúncio fiscal do governo, que trouxe corte de gastos maior que o esperado. Lá fora, o índice DXY recuou com dados de emprego mais fracos nos EUA, e as bolsas americanas subiram. A curva de juros fechou em queda nos vencimentos longos.' }
];
let falhas = 0;
(async () => {
  const b = await chromium.launch();
  for (const tela of [{ nome: 'iPhone 14/15', w: 390, h: 844 }, { nome: 'iPhone SE', w: 375, h: 667 }]) {
    const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: tela.w, height: tela.h }, serviceWorkers: 'block' });
    await ctx.route('**/economia.awesomeapi.com.br/**', r => r.abort());
    await ctx.route('https://spot-avisos.mesadecambio.workers.dev/**', r => r.fulfill({ contentType: 'application/json', body: '{"dia":"","pontos":[]}' }));
    const p = await ctx.newPage(); const erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('spot-inicio-visto', '1'); localStorage.setItem('spot-apelido-perguntou', '1'); localStorage.setItem('spot-perfil-perguntou', '1'); localStorage.setItem('spot-instalar-fechado', '9999999999999'); localStorage.setItem('spot-usou', '{"tour":1}'); });
    await p.goto(BASE); await p.waitForTimeout(3000);
    // 15/12 (Agora nova): com o mercado fechado a conversa só aparece depois de tocar em "Veja o resumo do último pregão"
    if (await p.$('[data-ver-pregao]')) { await p.click('[data-ver-pregao]'); await p.waitForTimeout(800); }
    for (const f of FALAS) {
      const r = await p.evaluate(async (f) => {
        const orig = document.getElementById('conversa');
        const el = document.createElement('div'); el.className = 'conversa'; el.id = 'conversa-teste';
        orig.parentNode.insertBefore(el, orig); orig.style.display = 'none';
        try { localStorage.removeItem('spot-conversa'); } catch (e) {} window.__vez = 0;
        // relógio acelerado só durante o teste
        const st = window.setTimeout; window.setTimeout = (fn, ms) => st(fn, Math.min(ms || 0, 60));
        const c = SpotConversa.criar({ F: {}, hoje: () => 'teste-' + Math.random(), alvo: null, movimento: () => null,
          roteiro: () => (window.__vez = (window.__vez || 0) + 1) > 1 ? [] : [{ id: 'abre', rot: 'agora', html: 'Hoje estou caindo <b>1,05%</b> sobre sexta.' }, Object.assign(JSON.parse(JSON.stringify(f)), { fim: true })] });
        c.montar(el); c.comecar([]);
        const partes = [], vistos = new Set();
        const ler = () => {
          const t = el.querySelector('.cv-linha:not(.cv-pensa) .cv-txt'); if (!t) return;
          const txt = t.textContent; if (vistos.has(txt) || /sobre sexta\.$/.test(txt) || /^Pronto, anotei/.test(txt)) return; vistos.add(txt);
          const bt = el.querySelector('.cv-acao'), box = el.getBoundingClientRect();
          const tr = t.getBoundingClientRect();
          partes.push({ txt, cabe: el.scrollHeight <= el.clientHeight + 1 && tr.bottom <= box.bottom + 1,
            acaoInteira: !bt || bt.getBoundingClientRect().bottom <= box.bottom + 1, menor: el.classList.contains('cv-menor') });
        };
        for (let k = 0; k < 80; k++) { await new Promise(r => st(r, 25)); ler(); if (partes.length && c.terminou()) break; if (el.querySelector('.cv-novo')) c.visto && null; }
        window.setTimeout = st; c.pausar(true); el.remove(); orig.style.display = '';
        return partes;
      }, f);
      const ruins = r.filter(x => !x.cabe || !x.acaoInteira);
      const juntos = r.map(x => x.txt).join(' ');
      const tudo = f.html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      const completo = tudo.split(' ').every(w => juntos.includes(w)) && juntos.replace(/\s+/g, ' ').trim().length <= tudo.length + 40;
      if (ruins.length || !r.length || !completo) { falhas++; console.log('FALHOU', tela.nome, f.id, JSON.stringify(r).slice(0, 400)); }
      else console.log('ok', tela.nome, f.id, r.length + ' parte(s)' + (r.some(x => x.menor) ? ' (letra menor)' : ''));
    }
    if (erros.length) { falhas++; console.log('erros', erros); }
    await ctx.close();
  }
  await b.close(); console.log('falhas:', falhas); process.exit(falhas ? 1 : 0);
})();
