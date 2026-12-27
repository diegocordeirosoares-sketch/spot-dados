// Tela inicial e menu do $pot em roda (05/12/2026, aprovados pelo Diego).
// Só no app do celular. O desenho do $pot vem do SpotDesenho (não redesenhar aqui).
// - SpotRoda.inicio(op): primeira abertura. "Quanto vale um dólar?", depois a roda com o lado do cliente,
//   a frase daquele lado e o valor em fichas. Barra de etapas no alto. O $pot pula para dentro do botão
//   tocado e surge na tela seguinte.
// - SpotRoda.menu(op): toque no $pot dentro do app. O app escurece, o $pot vai para a esquerda da roda de
//   opções, olha para a opção do meio e mantém a taxa na antena. Em "Abrir" ele pula para a opção.
(function (raiz) {
  'use strict';
  var NS = 'sroda';
  var EASE = 'cubic-bezier(.2,.8,.2,1)', MOLA = 'cubic-bezier(.3,1.3,.5,1)', CAI = 'cubic-bezier(.5,0,.75,0)';

  var LADOS = [
    { id: 'paga', t: 'Pago', s: 'importo, pago fornecedor', conta: 'paga', rot: 'Quanto costuma pagar por vez',
      f: 'Para quem paga fornecedor lá fora, o dólar vale a margem do negócio. Existe uma cotação que preserva a sua margem de lucro. Eu fico de olho nela com você.' },
    { id: 'recebe', t: 'Recebo', s: 'exporto, recebo de fora', conta: 'recebe', rot: 'Quanto costuma receber por vez',
      f: 'Para quem exporta, o dólar vale o que paga a folha e os fornecedores aqui, em reais. Eu te mostro quanto o que você recebe está valendo hoje.' },
    { id: 'familia', t: 'Família', s: 'mando dinheiro para casa', conta: 'paga', rot: 'Quanto costuma enviar por vez',
      f: 'Para quem manda dinheiro para a família, o que vale é planejar a data de cada remessa. Eu te aviso do que pode mexer antes do dia da remessa.' },
    { id: 'investe', t: 'Investimentos', s: 'patrimônio em dólar', conta: 'paga', rot: 'Quanto costuma enviar por vez',
      f: 'Para quem investe lá fora, o dólar vale a porta de entrada do patrimônio em outra moeda. A cotação de um dia pesa menos que o plano de longo prazo.' },
    { id: 'empresa', t: 'Empresa no exterior', s: 'capital e lucro', conta: 'paga', rot: 'Quanto costuma enviar por vez',
      f: 'Para quem tem empresa lá fora, o dólar vale o capital que vai e o lucro que volta. Cada remessa tem uma data e um custo, e eu te ajudo a acompanhar os dois.' },
    { id: 'mudanca', t: 'Mudar de país', s: 'levar a vida para fora', conta: 'paga', rot: 'Quanto pretende levar, em dólar',
      f: 'Para quem está de mudança, a cotação do dia da viagem pesa pouco perto do patrimônio que vai ser construído do outro lado. Eu te mostro o que mexe com o dólar enquanto você planeja.' },
    { id: 'estudo', t: 'Intercâmbio', s: 'estudar fora', conta: 'paga', rot: 'Quanto pretende levar, em dólar',
      f: 'Para quem vai estudar fora, o dólar vale meses de aluguel e de curso. Ter as datas de pagamento à vista ajuda a decidir sem pressa.' },
    { id: 'viagem', t: 'Viagem', s: 'gastar lá fora', conta: 'paga', rot: 'Quanto pretende levar, em dólar',
      f: 'Para quem vai viajar, o dólar vale cada dia do roteiro. Saber quanto vai precisar e quando ajuda mais que tentar acertar o dia.' },
    // 12/12 (Diego): compra ou venda de imóvel lá fora; o preço já vem em dólar, o que muda é quanto custa ou rende em reais
    { id: 'imovel', t: 'Imóvel lá fora', s: 'compra ou venda', conta: 'paga', rot: 'Valor da compra, em dólar',
      f: 'Na compra ou venda de um imóvel lá fora, o preço já vem combinado em dólar. O que muda é quanto ele vale em reais no dia do câmbio. Eu acompanho essa conta com você até a data.' },
    { id: 'acompanha', t: 'Só acompanho', s: 'ver o dólar, sem conta', conta: 'acompanha', rot: '',
      f: 'Para quem acompanha, o dólar vale entender o que mexe com o seu bolso. Eu te conto o que aconteceu e o que vem por aí, sem jargão.' }
  ];
  // 17/12 (Diego): ícone de cada lado, ao lado do nome na tela do valor
  var IC_LADO = { paga: '<path d="M7 17 17 7M9 7h8v8"/>', recebe: '<path d="M17 7 7 17M15 17H7V9"/>', familia: '<path d="M4 11 12 4l8 7v9H4z"/><path d="M12 17.5s-3-1.8-3-3.6a1.5 1.5 0 0 1 3-.6 1.5 1.5 0 0 1 3 .6c0 1.8-3 3.6-3 3.6z"/>',
    investe: '<path d="M4 19h16M6 15l4-4 3 3 5-6M14 8h4v4"/>', empresa: '<path d="M5 20V5h9v15M14 10h5v10M8 8h3M8 12h3M8 16h3M3 20h18"/>',
    mudanca: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.8 3 2.8 14 0 17M12 3.5c-2.8 3-2.8 14 0 17"/>', estudo: '<path d="M2.5 9.5 12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5v4.5c3 2 8 2 11 0v-4.5"/>',
    viagem: '<path d="M21 4.5 3.5 11l6.5 2.5L12.5 20z"/><path d="M10 13.5 21 4.5"/>', imovel: '<path d="M3 11 12 4l9 7"/><path d="M5.5 9.5V20h13V9.5M10 20v-5.5h4V20"/>',
    acompanha: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.8"/>' };
  // 18/12 (Diego): antes do lado, a pessoa diz se é Pessoa ou Empresa. Empresa não vê Família, Mudar de país,
  // Intercâmbio, Viagem nem Imóvel lá fora. Para Pessoa, Pago e Recebo falam de contas e de salário, não de
  // importação e exportação. Sem a resposta (perfil antigo), vale a lista inteira com os textos de antes.
  var SO_PESSOA = ['familia', 'mudanca', 'estudo', 'viagem', 'imovel'];
  var TEXTOS_QUEM = {
    pessoa: {
      paga: { s: 'pago contas e compras lá fora', f: 'Para quem paga em dólar, cada conta lá fora tem um valor em reais que muda todo dia. Eu fico de olho nele com você.' },
      recebe: { s: 'salário, serviço ou aluguel de fora', f: 'Para quem recebe salário ou outros valores de fora, o dólar decide quanto chega em reais. Eu te mostro quanto o que você recebe está valendo hoje.' },
      empresa: { s: 'offshore, capital e lucro' }
    },
    empresa: {
      recebe: { s: 'exporto, recebo de clientes lá fora' },
      investe: { s: 'caixa aplicado em dólar', f: 'Para a empresa que aplica lá fora, o dólar vale o caixa em outra moeda. A cotação de um dia pesa menos que o plano do caixa.' },
      empresa: { s: 'filial, capital e lucro' }
    }
  };
  function ladosDe(quem) {
    var tx = TEXTOS_QUEM[quem] || {};
    return LADOS.filter(function (l) { return quem !== 'empresa' || SO_PESSOA.indexOf(l.id) < 0; })
      .map(function (l) { var o = {}, k; for (k in l) o[k] = l[k]; for (k in tx[l.id] || {}) o[k] = tx[l.id][k]; return o; });
  }
  // perfil antigo sem a resposta: os lados que só existem para pessoa já dizem quem é
  function quemDoPerfil(p) { return !p ? null : p.quem === 'pessoa' || p.quem === 'empresa' ? p.quem : SO_PESSOA.indexOf(p.objetivo) >= 0 ? 'pessoa' : null; }
  var I_PESSOA = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="11" r="5"/><path d="M6.5 27c.8-5.4 4.6-8.5 9.5-8.5s8.7 3.1 9.5 8.5"/></svg>';
  var I_EMPRESA = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 27V8.5L17 5v22M17 12.5l9 2.8V27M4 27h24M10 11h3M10 15.5h3M10 20h3M21 18.5h1.5M21 22.5h1.5"/></svg>';
  var I_OK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.4 6.6 11.4 12.6 4.8"/></svg>';

  // 12/12 (Diego): em cada perfil a pessoa pode estar enviando ou trazendo de volta; muda a leitura de alta e queda
  var ROT_VOLTA = { familia: 'Quanto costuma receber por vez', investe: 'Quanto pretende trazer de volta', empresa: 'Quanto costuma trazer por vez', mudanca: 'Quanto pretende trazer, em dólar', estudo: 'Quanto pretende trazer de volta', viagem: 'Quanto pretende trazer de volta', imovel: 'Valor da venda, em dólar' };
  var NOMES_SENT = { imovel: ['Compra', 'Venda'] };
  var FICHAS = [10000, 50000, 100000, 200000], FICHAS_BRL = [50000, 100000, 500000, 1000000];
  var I_TROCA = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6h8.5M10 3.5 12.5 6 10 8.5M12 10H3.5M6 7.5 3.5 10 6 12.5"/></svg>';
  var curto = function (v) { return v >= 1e6 ? (v / 1e6).toLocaleString('pt-BR') + (v >= 2e6 ? ' milhões' : ' milhão') : (v / 1000).toLocaleString('pt-BR') + ' mil'; }; // 09/12 (Diego): faltava 100 mil
  var REGRA = 'Em qualquer lado, o planejamento vale mais que a cotação.';

  var CSS = [
    '.sroda{position:fixed;inset:0;z-index:2000;color:#F7F7F5;font:400 15px/1.45 Manrope,system-ui,sans-serif;-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}',
    '.sr-ini{background:#121212;transition:opacity .4s ' + EASE + '}',
    '.sr-menu{transition:opacity .3s}',
    '.sr-in{position:absolute;inset:0;max-width:440px;margin:0 auto}',
    '.sr-fita{position:absolute;left:24px;right:24px;top:calc(env(safe-area-inset-top,0px) + 20px);display:flex;justify-content:space-between;font:500 11px/1 Manrope,ui-monospace,monospace;letter-spacing:.08em;color:#8E8E8E;padding-bottom:12px;border-bottom:1px solid #2E2E2E;z-index:5}',
    '.sr-fita b{font-weight:500;color:#C9C9C6}',
    '.sr-pular{font:400 13px Manrope,system-ui,sans-serif;letter-spacing:0;color:#8E8E8E;background:none;border:0;padding:0;cursor:pointer}',
    '.sr-etapas{position:absolute;left:24px;right:24px;top:calc(env(safe-area-inset-top,0px) + 54px);opacity:0;transform:translateY(-6px);transition:opacity .4s ' + EASE + ',transform .4s ' + EASE + '}',
    '.sr-etapas.on{opacity:1;transform:none}',
    '.sr-barras{display:flex;gap:6px}',
    '.sr-barras i{flex:1;height:3px;border-radius:2px;background:#2a2a2a;overflow:hidden;position:relative}',
    '.sr-barras i:after{content:"";position:absolute;inset:0;background:#F7F7F5;transform:scaleX(0);transform-origin:left;transition:transform .6s ' + EASE + '}',
    '.sr-barras i.ok:after{transform:scaleX(1)}',
    '.sr-etapas p{display:flex;justify-content:space-between;font:400 12px Manrope,ui-monospace,monospace;color:#8E8E8E;margin:8px 0 0}',
    '.sr-etapas p b{font-weight:400;color:#C9C9C6}',
    '.sr-tela{position:absolute;inset:0;padding:calc(env(safe-area-inset-top,0px) + 96px) 24px calc(env(safe-area-inset-bottom,0px) + 28px);display:flex;flex-direction:column;opacity:0;pointer-events:none;transform:translateX(24px);transition:opacity .35s ' + EASE + ',transform .45s ' + EASE + '}',
    '.sr-tela.on{opacity:1;pointer-events:auto;transform:none}',
    '.sr-tela.sai{opacity:0;transform:translateX(-24px)}',
    '.sroda h1{font:500 36px/1.12 Manrope,Georgia,serif;text-align:center;letter-spacing:-.01em;margin:0}',
    '.sr-sub{color:#C9C9C6;font-size:17px;text-align:center;margin:14px 0 0}',
    '.sr-dica{font:400 12px Manrope,ui-monospace,monospace;color:#8E8E8E;text-align:center;margin:auto 0 0}',
    '.sr-dica i{display:inline-block;width:6px;height:6px;border-radius:50%;background:#4F86C6;margin-right:8px;vertical-align:1px}',
    '.sr-spot{position:fixed;left:0;top:0;z-index:2010;will-change:transform;cursor:pointer}',
    '.sr-spot svg{width:100%;height:auto;display:block;overflow:visible}',
    '.sr-flut{animation:sr-flutua 3.6s ease-in-out infinite}',
    '@keyframes sr-flutua{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}',
    '.sr-spot.pula .sr-flut{animation:sr-pula .5s ' + EASE + '}',
    '@keyframes sr-pula{0%{transform:none}35%{transform:translateY(-20px) scale(1.03,.97)}70%{transform:scale(.98,1.02)}100%{transform:none}}',
    '.sr-balao{position:absolute;z-index:2;background:#1E1E1E;border:1px solid #2E2E2E;border-radius:12px;padding:12px 14px;font:500 21px/1.25 Manrope,Georgia,serif;opacity:0;transform:translateY(6px);transition:opacity .3s ' + EASE + ',transform .3s ' + EASE + ';pointer-events:none}',
    '.sr-balao.on{opacity:1;transform:none}',
    '.sr-balao:after{content:"";position:absolute;left:22px;bottom:-7px;width:12px;height:12px;background:#1E1E1E;border-right:1px solid #2E2E2E;border-bottom:1px solid #2E2E2E;transform:rotate(45deg)}',
    '.sr-rw{position:relative;height:312px;-webkit-mask-image:linear-gradient(transparent,#000 30%,#000 70%,transparent);mask-image:linear-gradient(transparent,#000 30%,#000 70%,transparent)}',
    '.sr-roda{height:100%;overflow-y:scroll;scroll-snap-type:y mandatory;scrollbar-width:none;padding:130px 0;perspective:600px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}',
    '.sr-roda::-webkit-scrollbar{display:none}',
    '.sr-opc{height:52px;scroll-snap-align:center;display:flex;align-items:center;padding-left:var(--sr-esq,108px);color:#5c5c5c;font:500 23px/1 Manrope,Georgia,serif;white-space:nowrap;transition:color .2s;cursor:pointer}',
    '.sr-opc.c{color:#F7F7F5}',
    '.sr-opc.novo.c:after{content:"";width:6px;height:6px;border-radius:50%;background:#4F86C6;margin-left:10px;flex:none}',
    '.sr-mira{position:absolute;left:calc(var(--sr-esq,108px) - 12px);right:0;top:130px;height:52px;border-top:1px solid #2E2E2E;border-bottom:1px solid #2E2E2E;pointer-events:none}',
    '.sr-leg{font:400 13px Manrope,ui-monospace,monospace;color:#8E8E8E;margin:10px 0 0 var(--sr-esq,108px);min-height:20px}',
    '.sr-btn{display:block;width:100%;height:52px;border-radius:10px;background:#F7F7F5;color:#121212;font:500 16px/52px Manrope,system-ui,sans-serif;text-align:center;border:0;position:relative;overflow:hidden;cursor:pointer;padding:0;transition:transform .15s}',
    '.sr-btn:active{transform:scale(.98)}',
    '.sr-btn.engole:before{content:"";position:absolute;left:50%;top:50%;width:20px;height:20px;margin:-10px;border-radius:50%;background:#25ab58;animation:sr-engole .55s ' + EASE + ' forwards}',
    '@keyframes sr-engole{0%{transform:scale(0);opacity:.9}100%{transform:scale(22);opacity:0}}',
    '.sr-rodape{margin-top:auto}',
    '.sr-leve{display:block;width:100%;text-align:center;font:400 14px Manrope,system-ui,sans-serif;color:#8E8E8E;margin-top:12px;background:none;border:0;cursor:pointer}',
    '.sr-escolha{display:flex;justify-content:space-between;align-items:baseline;font:400 12px Manrope,ui-monospace,monospace;color:#8E8E8E}',
    '.sr-escolha button{font:inherit;color:#C9C9C6;text-decoration:underline;text-underline-offset:3px;background:none;border:0;padding:0;cursor:pointer}',
    '.sr-frase{font:500 23px/1.32 Manrope,Georgia,serif;margin:12px 0 0}',
    '.sr-frase span{opacity:0;transition:opacity .25s}.sr-frase span.on{opacity:1}',
    '.sr-regra{border-top:1px solid #2E2E2E;margin:18px 0 0;padding-top:12px;color:#C9C9C6;font-size:15px}',
    '.sr-valor>p{font:400 12px Manrope,ui-monospace,monospace;color:#8E8E8E;margin:18px 0 8px}',
    '.sr-fichas{display:flex;gap:8px}',
    '.sr-ficha{flex:1;height:44px;border:1px solid #2E2E2E;border-radius:8px;font:400 14px/42px Manrope,ui-monospace,monospace;text-align:center;color:#C9C9C6;background:none;cursor:pointer;padding:0;transition:border-color .2s,color .2s,background-color .2s}',
    '.sr-ficha.on{border-color:#F7F7F5;color:#F7F7F5;background:#1e1e1e}',
    '.sr-conta{font:400 13px Manrope,ui-monospace,monospace;color:#8E8E8E;margin:10px 0 0;min-height:20px}',
    '.sr-conta b{font-weight:400;color:#F7F7F5}',
    // menu
    '.sr-menu .sr-fundo{position:absolute;inset:0;background:rgba(18,18,18,.86);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);opacity:0;transition:opacity .35s}',
    '.sr-menu.on .sr-fundo{opacity:1}',
    '.sr-fechar{position:absolute;top:calc(env(safe-area-inset-top,0px) + 20px);right:24px;z-index:3;font:400 13px Manrope,ui-monospace,monospace;color:#8E8E8E;background:none;border:0;padding:6px 0;cursor:pointer;opacity:0;transition:opacity .3s}',
    '.sr-menu.on .sr-fechar{opacity:1}',
    // 05/12 (Diego): fechar e voltar no padrão atual: botões redondos com X e seta, no alto
    '.sr-x,.sr-volta{width:40px;height:40px;border-radius:50%;border:1px solid #2E2E2E;background:#1C1C1C;color:#C9C9C6;display:grid;place-items:center;padding:0;cursor:pointer}',
    '.sr-x svg,.sr-volta svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '.sr-x:active,.sr-volta:active{transform:scale(.94);background:#262626}',
    '.sr-menu .sr-fechar{top:calc(env(safe-area-inset-top,0px) + 14px);right:20px;padding:0}',
    '.sr-menu .sr-volta{position:absolute;top:calc(env(safe-area-inset-top,0px) + 14px);left:20px;z-index:3;opacity:0;pointer-events:none;transition:opacity .3s}',
    '.sr-menu.lendo .sr-volta{opacity:1;pointer-events:auto}',
    '.sr-x[hidden]{display:none}',
    '.sr-fita .sr-x{width:34px;height:34px;margin:-11px 0 -11px}',
    '.sr-fita .sr-x svg{width:16px;height:16px}',
    '.sr-ir{font-style:normal;font:400 22px/1 Manrope,system-ui,sans-serif;color:#8E8E8E;margin-left:12px;opacity:0;transition:opacity .2s}',
    '.sr-opc.c .sr-ir{opacity:1}',
    '.sr-toque{font:400 12px Manrope,ui-monospace,monospace;color:#6F6F6C;margin:6px 0 0;padding-left:var(--sr-esq,108px)}',
    '.sr-menu .sr-tela{padding-top:calc(env(safe-area-inset-top,0px) + 64px)}',
    '.sr-aberto h2{font:500 28px/1.15 Manrope,Georgia,serif;padding-left:104px;min-height:84px;display:flex;flex-direction:column;justify-content:center;margin:0}',
    '.sr-aberto h2 small{font:400 12px Manrope,ui-monospace,monospace;color:#8E8E8E;margin-top:6px}',
    '.sr-corpo{margin-top:12px;overflow-y:auto;flex:1;min-height:0}',
    '.sr-txt{font-size:16px;line-height:1.5;color:#C9C9C6;margin:0}',
    '.sr-txt b{font-weight:500;color:#F7F7F5}',
    '.sr-venc{display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:12px 0;border-bottom:1px solid #2E2E2E}',
    '.sr-venc:first-child{border-top:1px solid #2E2E2E}',
    '.sr-venc b{font:500 15px Manrope,system-ui,sans-serif}.sr-venc span{font:400 12px Manrope,ui-monospace,monospace;color:#8E8E8E}',
    '.sr-venc .r{text-align:right;font:400 15px Manrope,ui-monospace,monospace;color:#F7F7F5}.sr-venc .r2{text-align:right;color:#C9C9C6}',
    '.sr-cen{display:flex;justify-content:space-between;padding:10px 0 2px;font:400 12px Manrope,ui-monospace,monospace;color:#8E8E8E;grid-column:1/-1}',
    '.sr-cen span b{display:block;font-weight:400;color:#C9C9C6;font-size:12.5px}.sr-cen .hj b{color:#F7F7F5}',
    '.sr-acoes{display:flex;flex-wrap:wrap;gap:12px 20px;margin-top:16px}',
    '.sr-acoes a,.sr-acoes button{font:400 14px Manrope,system-ui,sans-serif;color:#F7F7F5;text-decoration:underline;text-underline-offset:3px;background:none;border:0;padding:0;cursor:pointer}',
    '.sr-acoes .leve{color:#8E8E8E}',
    '@media (prefers-reduced-motion:reduce){.sr-flut,.sr-spot.pula .sr-flut{animation:none}}',
    // 08/12 (Diego): a tela de entrada estava toda preta, fora do padrão dos formulários. Agora é clara (areia),
    // letra comum no lugar da letra de terminal, balão e botões no mesmo desenho do resto.
    '.sr-ini{background:#ECE9E2;color:#17191B}',
    '.sr-ini .sr-fita{font:500 14px/1 Manrope,system-ui,sans-serif;letter-spacing:0;text-transform:none;color:#7A766E;border-bottom-color:#DCD8CF;align-items:center}',
    '.sr-ini .sr-fita b{font-weight:600;color:#17191B}',
    '.sr-ini .sr-pular{color:#7A766E}',
    '.sr-ini .sr-barras i{background:#DCD8CF}',
    '.sr-ini .sr-barras i:after{background:#17191B}',
    '.sr-ini .sr-etapas p{font:400 13px Manrope,system-ui,sans-serif;color:#7A766E}',
    '.sr-ini .sr-etapas p b{color:#17191B;font-weight:500}',
    '.sr-ini .sr-sub{color:#55524C}',
    '.sr-diz{margin:22px auto 0;max-width:330px;padding:12px 16px;border-radius:18px;background:#fff;color:#17191B;font-size:16px;line-height:1.4;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.06)}',
    '.sr-ini .sr-dica,.sr-ini .sr-toque,.sr-ini .sr-leg,.sr-ini .sr-conta,.sr-ini .sr-valor>p,.sr-ini .sr-escolha{font:400 14px Manrope,system-ui,sans-serif;color:#7A766E}',
    '.sr-ini .sr-conta b{color:#17191B;font-weight:500}',
    '.sr-ini .sr-escolha button{color:#17191B}',
    '.sr-ini .sr-balao{background:#FBFAF7;border:0;color:#17191B;box-shadow:0 12px 30px rgba(0,0,0,.10);border-radius:20px;padding:14px 16px}',
    '.sr-ini .sr-balao:after{background:#FBFAF7;border:0}',
    '.sr-ini .sr-opc{color:#B4AFA5}',
    '.sr-ini .sr-opc.c{color:#17191B}',
    '.sr-ini .sr-mira{border-color:#D3CEC4;border-radius:0}',
    '.sr-ini .sr-regra{border-top-color:#DCD8CF;color:#55524C}',
    '.sr-ini .sr-ficha{border:0;background:#FBFAF7;color:#17191B;border-radius:999px;font:500 14px/44px Manrope,system-ui,sans-serif}',
    '.sr-ini .sr-ficha.on{background:#2FA866;color:#fff}',
    '@media (max-height:720px){.sr-ini .sr-regra{display:none}.sr-ini .sr-sent{margin-top:10px}.sr-ini .sr-frase{font-size:20px;line-height:1.3}.sr-ini .sr-valor>p{margin:12px 0 6px}}',
    // 19/12 (Diego, TestFlight): texto longo (Imóvel lá fora) + valor digitado jogavam o campo e a conta para baixo da tela
    '.sr-c1 .sr-frase{font-size:20px;line-height:1.3}.sr-c2 .sr-frase{font-size:18px}.sr-c2 .sr-regra{display:none}.sr-c3 .sr-frase{font-size:16px}.sr-c4 .sr-frase{display:none}',
    '.sr-comvalor .sr-frase,.sr-comvalor .sr-regra,.sr-digitando .sr-frase,.sr-digitando .sr-regra{display:none}',
    '.sr-digitando>div:first-child{flex-basis:4px!important}',
    '.sr-quando{display:block;margin:14px 0 0}.sr-quando[hidden]{display:none}',
    '.sr-quando>span:first-child{display:block;font:400 14px Manrope,system-ui,sans-serif;color:#7A766E;margin:0 0 8px}',
    '.sr-qcampo{position:relative;display:block}',
    '.sr-quando input{display:block;width:100%;box-sizing:border-box;height:52px;border:2px solid #17191B;border-radius:14px;background:#FBFAF7;color:#17191B;font:500 17px Manrope,system-ui,sans-serif;padding:0 16px;-webkit-appearance:none;appearance:none;text-align:left}',
    '.sr-quando input::-webkit-date-and-time-value{text-align:left}',
    '.sr-quando.tem input{border-color:#DCD8CF}',
    '.sr-qvazio{position:absolute;left:18px;top:50%;transform:translateY(-50%);font:500 17px Manrope,system-ui,sans-serif;font-style:normal;color:#7A766E;pointer-events:none}',
    '.sr-quando.tem .sr-qvazio,.sr-quando input:focus+.sr-qvazio{display:none}',
    '.sr-quando:not(.tem) input:not(:focus)::-webkit-datetime-edit{color:transparent}',
    '.sr-rodape[hidden]{display:none}',
    '.sr-btn:disabled{opacity:.35;cursor:default}',
    '.sr-ini .sr-leve{text-decoration:underline;text-underline-offset:3px}',
    '.sr-sent{display:inline-flex;margin:16px 0 2px;padding:3px;border-radius:999px;background:#E2DED6}',
    '.sr-sent button{border:0;background:none;height:38px;padding:0 22px;border-radius:999px;font:500 14px Manrope,system-ui,sans-serif;color:#5B5F66;cursor:pointer}',
    '.sr-sent button.on{background:#FBFAF7;color:#17191B;box-shadow:0 1px 3px rgba(0,0,0,.12)}',
    '.sr-dig{display:flex;align-items:center;gap:8px;margin-top:10px;height:44px;padding:0 4px 0 16px;border-radius:999px;background:#FBFAF7}',
    '.sr-moeda{display:inline-flex;align-items:center;gap:4px;border:0;border-radius:999px;background:#E9E5DD;color:#17191B;font:600 14px Manrope,system-ui,sans-serif;padding:6px 10px;margin-left:-8px;cursor:pointer}',
    '.sr-moeda svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}',
    '.sr-dig input{flex:1;min-width:0;border:0;background:none;outline:none;font:500 16px Manrope,system-ui,sans-serif;color:#17191B;padding:0}',
    '.sr-dig input::placeholder{color:#A19C92}',
    '.sr-dig button{height:36px;padding:0 18px;border:0;border-radius:999px;background:#2FA866;color:#fff;font:600 14px Manrope,system-ui,sans-serif;cursor:pointer;transition:background .2s}',
    '.sr-dig{transition:box-shadow .25s,background .25s}.sr-dig.sr-ok{box-shadow:inset 0 0 0 2px #2FA866;background:#F1FAF4}',
    '.sr-dig.sr-ok [data-dig-ok]{background:#E3F4EA;color:#1E7A47}',
    '.sr-moedas{display:inline-flex;flex:0 0 auto;margin-left:-10px;padding:3px;border-radius:999px;background:#E9E5DD}',
    '.sr-dig .sr-moedas button{height:30px;padding:0 11px;background:none;color:#6B675F;font:600 14px Manrope,system-ui,sans-serif;transition:background .2s,color .2s}',
    '.sr-dig .sr-moedas button[aria-pressed=true]{background:#2FA866;color:#fff}',
    '@keyframes sr-pisca{0%{color:#1E7A47;transform:scale(1.03)}100%{transform:none}}.sr-pisca{animation:sr-pisca .9s ease-out;transform-origin:0 50%}',
    '.sr-spot svg.com-figura .spot-etiqueta{display:inline!important}.sr-ini .sr-escolha{align-items:center}.sr-escolha [data-sel]{display:flex;flex-direction:column;gap:2px}.sr-escolha [data-sel] small{font-size:12.5px;color:#7A766E;letter-spacing:.02em}',
    '.sr-escolha [data-sel] b{display:flex;align-items:center;gap:8px;font:650 22px/1.15 Manrope,system-ui,sans-serif;color:#17191B}',
    '.sr-escolha [data-sel] b svg{width:24px;height:24px;flex:0 0 auto;fill:none;stroke:#2FA866;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '.sr-dig button:disabled{background:#D8D4CC;color:#8E8A82;cursor:default}',
    '.sr-ini .sr-btn{background:#2FA866;color:#fff;border-radius:999px}',
    // 15/12 (Diego): primeira abertura nova: marca da Mesa no alto, botões verdes na cor do $pot, lista mais visível
    '.sr-novo .sr-btn{background:#2FA866;color:#fff;font-weight:650}',
    '.sr-novo .sr-btn:disabled{background:#2FA866;opacity:.4}',
    '.sr-novo .sr-marca{height:30px;width:auto;filter:invert(1) hue-rotate(180deg)}',
    '.sr-novo .sr-fita{align-items:center;padding-bottom:10px}',
    '.sr-novo .sr-opc{color:#8F8A80}',
    '.sr-novo .sr-opc.c{color:#17191B;font-weight:650}',
    '.sr-rw-aberta{-webkit-mask-image:linear-gradient(transparent,#000 14%,#000 86%,transparent);mask-image:linear-gradient(transparent,#000 14%,#000 86%,transparent)}',
    '.sr-pe{margin:auto 0 0;padding-top:20px;display:flex;flex-direction:column;gap:12px;align-items:center}',
    // 16/12 (Diego, Safari): com o teclado aberto a tela sobe e o campo fica acima do teclado (antes ficava por baixo)
    '.sr-teclado .sr-tela{padding-bottom:calc(var(--teclado,0px) + 16px);overflow-y:auto;-webkit-overflow-scrolling:touch}',
    '.sr-teclado .sr-frase,.sr-teclado .sr-regra{display:none}',
    '.sr-teclado .sr-tela>div:first-child{flex-basis:4px!important}',
    '.sr-pe .sr-btn{display:flex;align-items:center;justify-content:center;gap:8px}',
    '.sr-pe .sr-leve,.sr-pular2{background:none;border:0;padding:6px;font:500 14px Manrope,system-ui,sans-serif;color:#1E7A45;cursor:pointer}',
    '.sr-novo .sr-tela[data-t="1"] .sr-pe{margin-top:18px}',
    '.sr-ini .sr-leve{color:#7A766E}',
    '.sr-av-lista{list-style:none;margin:22px 0 0;padding:0;display:flex;flex-direction:column;gap:14px}',
    '.sr-av-lista li{display:flex;flex-direction:column;gap:2px;padding-left:18px;position:relative}',
    '.sr-av-lista li:before{content:"";position:absolute;left:0;top:7px;width:8px;height:8px;border-radius:50%;background:#2FA866}',
    '.sr-av-lista b{font:650 16px Manrope,system-ui,sans-serif;color:#17191B}',
    '.sr-av-lista span{font:400 14px/1.4 Manrope,system-ui,sans-serif;color:#7A766E}',
    '.sr-av-nota{margin:18px 0 0;font:400 13px/1.45 Manrope,system-ui,sans-serif;color:#8F8A80}',
    '.sr-ini .sr-x{border:0;background:#DDD9D0;color:#2A2C2E}',
    '.sr-ini .sr-volta{border:0;background:#17191B;color:#fff}',
    // 18/12 (Diego): nome e @ na entrada, e Pessoa ou Empresa antes do lado
    '.sr-h{font:500 30px/1.15 Manrope,Georgia,serif;letter-spacing:-.01em;margin:0;color:#17191B}',
    '.sr-s{font:400 15px/1.45 Manrope,system-ui,sans-serif;color:#55524C;margin:10px 0 18px}',
    '.sr-campo{display:flex;align-items:center;gap:10px;height:54px;padding:0 18px;border-radius:16px;background:#FBFAF7;margin-top:10px;border:2px solid transparent;transition:border-color .2s}',
    '.sr-campo:focus-within{border-color:#17191B}',
    '.sr-campo span{flex:none;width:46px;font:500 14px Manrope,system-ui,sans-serif;color:#7A766E}',
    '.sr-campo.sr-arr span{width:auto;font:600 18px Manrope,system-ui,sans-serif;color:#17191B}',
    '.sr-campo input{flex:1;min-width:0;border:0;background:none;outline:none;font:500 17px Manrope,system-ui,sans-serif;color:#17191B;padding:0}',
    '.sr-campo input::placeholder{color:#A19C92}',
    '.sr-arr-st{display:flex;align-items:center;gap:6px;min-height:20px;margin:10px 2px 0;font:400 14px/1.35 Manrope,system-ui,sans-serif;color:#7A766E}',
    '.sr-arr-st b{font-weight:600;color:#17191B}',
    '.sr-arr-st svg{flex:none;width:16px;height:16px;fill:none;stroke:#2F6BFF;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
    '.sr-arr-st.ocupado{color:#B3261E}',
    '.sr-sug{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}',
    '.sr-sug button{height:36px;padding:0 14px;border:1px solid #DCD8CF;border-radius:999px;background:#FBFAF7;color:#17191B;font:500 14px Manrope,system-ui,sans-serif;cursor:pointer}',
    '.sr-quem{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:22px}',
    '.sr-quem button{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:6px;min-height:168px;padding:18px 16px;border:2px solid transparent;border-radius:22px;background:#FBFAF7;color:#17191B;cursor:pointer;box-shadow:0 1px 2px rgba(0,0,0,.04);transition:transform .15s,border-color .2s}',
    '.sr-quem button:active{transform:scale(.98)}',
    '.sr-quem button.on{border-color:#17191B}',
    '.sr-quem i{display:grid;place-items:center;width:48px;height:48px;border-radius:50%;background:#ECE9E2;margin-bottom:8px}',
    '.sr-quem svg{width:28px;height:28px;fill:none;stroke:#17191B;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '.sr-quem b{font:600 21px/1.1 Manrope,system-ui,sans-serif}',
    '.sr-quem small{font:400 13.5px/1.35 Manrope,system-ui,sans-serif;color:#6B6862}',
    '.sr-quem-nota{font:400 13.5px/1.4 Manrope,system-ui,sans-serif;color:#7A766E;margin:16px 2px 0}',
    '.sr-quem-lin{font:400 13px Manrope,system-ui,sans-serif;color:#7A766E;margin:6px 0 0;padding-left:var(--sr-esq,108px)}.sr-quem-lin button,.sr-toque button{font:inherit;color:#17191B;text-decoration:underline;text-underline-offset:3px;background:none;border:0;padding:0;margin-left:6px;cursor:pointer}',
    '.sr-form{overflow-y:auto;-webkit-overflow-scrolling:touch}.sr-form>*,.sr-tela[data-t="q"]>*{flex-shrink:0}',
    '@media (max-height:680px){.sr-h{font-size:26px}.sr-s{font-size:14px;margin:8px 0 12px}.sr-quem button{min-height:150px}}',
    '.sr-form.sr-digitando>div:first-child{flex-basis:4px!important}'
  ].join('\n');

  var cssPosto = false;
  function css() { if (cssPosto) return; cssPosto = true; var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function reais(v) { return 'R$ ' + Math.round(v).toLocaleString('pt-BR'); }
  function usd(v) { return v >= 1000 ? 'US$ ' + (v / 1000).toLocaleString('pt-BR') + ' mil' : 'US$ ' + v.toLocaleString('pt-BR'); }
  var quieto = raiz.matchMedia && raiz.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- o $pot que anda pela tela ----------
  var conta = 0;
  function Ator(op) {
    var pre = 'sr' + (++conta) + '-';
    var box = el('div', 'sr-spot'), flut = el('div', 'sr-flut');
    flut.innerHTML = SpotDesenho.svg(pre); box.appendChild(flut);
    var svg = flut.querySelector('svg');
    SpotDesenho.aplicar(svg, pre, { olhos: 'neutral', etiqueta: null, legenda: '' });
    var badge = svg.querySelector('#' + pre + 'badge'); if (badge) badge.style.display = 'none';
    var olhos = svg.querySelector('#' + pre + 'eyes');
    olhos.style.transition = 'transform .35s ' + EASE; olhos.style.transformBox = 'fill-box'; olhos.style.transformOrigin = '50% 50%';
    var ox = 0, oy = 0, livre = true, vivo = true, w = 100;
    function olhar(x, y) { ox = x; oy = y; olhos.style.transform = 'translate(' + (x * 22) + 'px,' + (y * 9) + 'px)'; }
    function piscar() { olhos.style.transitionDuration = '.08s'; olhos.style.transform += ' scaleY(.12)'; setTimeout(function () { olhar(ox, oy); setTimeout(function () { olhos.style.transitionDuration = '.35s'; }, 90); }, 110); }
    var t1 = setInterval(function () { if (!livre || quieto) return; if (Math.random() < .35) piscar(); else olhar((Math.random() * 2 - 1) * .8, (Math.random() * 2 - 1) * .6); }, 1400);
    // a taxa fica na antena (plaquinha curta). O cifrão volta por um instante e a taxa reaparece.
    var comTaxa = false, t2 = null;
    function ciclo() { if (!vivo) return; comTaxa = !comTaxa && !!op.taxa; SpotDesenho.antena(svg, pre, comTaxa ? op.taxa : '', op.sentido || 'eq', false); t2 = setTimeout(ciclo, comTaxa ? 3200 : 1100); }
    if (op.taxa) { if (op.taxaPrimeiro) ciclo(); else t2 = setTimeout(ciclo, 1100); }
    var a = {
      el: box, svg: svg, pre: pre,
      olhar: olhar, piscar: piscar,
      livre: function (s) { livre = s; },
      estilo: function (e) { SpotDesenho.aplicar(svg, pre, { olhos: e, etiqueta: null, legenda: '' }); if (badge) badge.style.display = 'none'; olhar(ox, oy); },
      pos: function (x, y, larg, ms, curva) {
        w = larg; var c = curva || EASE;
        box.style.transition = ms ? 'transform ' + ms + 'ms ' + c + ',width ' + ms + 'ms ' + c + ',opacity .3s' : 'none';
        box.style.width = larg + 'px'; box.style.transform = 'translate(' + (x - larg / 2) + 'px,' + y + 'px)';
      },
      pular: function () { box.classList.remove('pula'); void box.offsetWidth; box.classList.add('pula'); },
      // entra num elemento (botão ou opção) e some
      entrar: function (alvo, cb) {
        livre = false; olhar(0, .6);
        var r = alvo.getBoundingClientRect();
        box.style.transition = 'transform .5s ' + CAI + ',width .5s ' + CAI + ',opacity .5s';
        box.style.width = '28px'; box.style.transform = 'translate(' + (r.left + r.width / 2 - 14) + 'px,' + (r.top + r.height / 2 - 14) + 'px)'; box.style.opacity = '0';
        if (alvo.classList.contains('sr-btn')) setTimeout(function () { alvo.classList.add('engole'); }, 380);
        setTimeout(function () { alvo.classList.remove('engole'); cb(r); }, quieto ? 50 : 900);
      },
      // surge de um ponto e vai para o lugar
      surgir: function (r, x, y, larg) {
        a.pos(r.left + r.width / 2, r.top + r.height / 2 - 14, 28, 0); box.style.opacity = '0';
        requestAnimationFrame(function () { requestAnimationFrame(function () {
          box.style.opacity = '1'; a.pos(x, y, larg, 600, MOLA);
          setTimeout(function () { livre = true; a.pular(); }, 620);
        }); });
      },
      fim: function () { vivo = false; clearInterval(t1); clearTimeout(t2); if (box.parentNode) box.parentNode.removeChild(box); }
    };
    return a;
  }

  // ---------- roda ----------
  function Roda(itens, aoMudar, aoTocar) {
    var aberta = RODA_ABERTA; RODA_ABERTA = false;
    var wrap = el('div', 'sr-rw' + (aberta ? ' sr-rw-aberta' : '')), roda = el('div', 'sr-roda');
    wrap.appendChild(el('div', 'sr-mira')); wrap.appendChild(roda);
    roda.innerHTML = itens.map(function (o) { return '<div class="sr-opc' + (o.novo ? ' novo' : '') + '" role="option">' + esc(o.t) + (aoTocar ? '<i class="sr-ir" aria-hidden="true">›</i>' : '') + '</div>'; }).join('');
    roda.setAttribute('role', 'listbox');
    var opcs = [].slice.call(roda.children), atual = -1;
    function centrar() {
      var c = roda.scrollTop + roda.clientHeight / 2, mais = 0, md = 1e9;
      opcs.forEach(function (o, i) {
        var d = (o.offsetTop + o.offsetHeight / 2 - c) / 52, a = Math.max(-1, Math.min(1, d / 3));
        o.style.transform = aberta ? 'rotateX(' + (-a * 28) + 'deg) scale(' + (1 - Math.abs(a) * .06) + ')' : 'rotateX(' + (-a * 62) + 'deg) scale(' + (1 - Math.abs(a) * .18) + ')';
        var cc = Math.abs(d) < .5; o.classList.toggle('c', cc); o.setAttribute('aria-selected', cc);
        if (Math.abs(d) < md) { md = Math.abs(d); mais = i; }
      });
      if (mais !== atual) { var antes = atual; atual = mais; aoMudar(atual, antes); }
    }
    roda.addEventListener('scroll', function () { requestAnimationFrame(centrar); }, { passive: true });
    // 05/12 (Diego): o toque na opção já escolhe. Se ela não está no meio, a roda gira até ela e abre.
    var ocupado = false;
    // 13/12 (auditoria): opções alcançáveis pelo teclado e pelo VoiceOver (Enter ou espaço escolhe)
    opcs.forEach(function (o) { o.setAttribute('tabindex', '0'); o.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.click(); } }); });
    opcs.forEach(function (o, i) { o.addEventListener('click', function () {
      if (!aoTocar) { ir(i, true); return; }
      if (ocupado) return; ocupado = true; setTimeout(function () { ocupado = false; }, 900);
      if (i === atual) aoTocar(i); else { ir(i, true); setTimeout(function () { aoTocar(i); }, 380); }
    }); });
    function ir(i, suave) { roda.scrollTo({ top: opcs[i].offsetTop + 26 - roda.clientHeight / 2, behavior: suave ? 'smooth' : 'auto' }); if (!suave) centrar(); }
    return { el: wrap, centrar: centrar, ir: ir, atual: function () { return atual; }, opc: function (i) { return opcs[i]; } };
  }

  var RODA_ABERTA = false; // 15/12 (Diego): na primeira abertura nova, a lista de lados fica à vista (menos curva e menos apagada)
  // 16/12 (Diego): com o passo dos avisos, a primeira abertura tem 4 etapas
  var ETAPAS = 3;
  function etapasHTML() { var b = ''; for (var k = 0; k < ETAPAS; k++) b += '<i></i>'; return '<div class="sr-etapas"><div class="sr-barras">' + b + '</div><p><b></b><span></span></p></div>'; }
  function etapa(raizEl, n, txt) {
    var e = raizEl.querySelector('.sr-etapas'); e.classList.add('on');
    e.querySelectorAll('i').forEach(function (b, i) { b.classList.toggle('ok', i < n); });
    e.querySelector('b').textContent = txt; e.querySelector('span').textContent = Math.min(n + 1, ETAPAS) + ' de ' + ETAPAS;
  }
  function trocar(a, b) { if (a) { a.classList.remove('on'); a.classList.add('sai'); setTimeout(function () { a.classList.remove('sai'); }, 500); } b.classList.add('on'); }
  function larguraTela() { return Math.min(innerWidth, 440); }
  function esquerda() { return (innerWidth - larguraTela()) / 2; }

  // 17/12 (Diego, Mac): os espaços das telas de entrada seguem a altura da janela também quando ela muda de tamanho
  // 17/12 (Diego, Mac): em janela baixa (iPad deitado, Mac) a 1ª tela encolhe o vão do $pot para os botões caberem
  function esp0(h) { return Math.max(140, Math.min(290, h * .34, h - 490)); }
  function larg0(L, h) { var y = Math.min(150, h * .17); return Math.round(Math.min(236, L * .6, (96 + esp0(h) - 12 - y) / .85)); }
  var ESPACOS = [function (h) { return Math.min(150, Math.max(70, h * .18)); }, esp0, function (h) { return Math.min(150, h * .17); }, function (h) { return h * .36; }, function (h) { return Math.min(200, h * .23); }];
  // ---------- tela inicial ----------
  function inicio(op) {
    css(); op = op || {};
    // 18/12 (Diego): + nome e Pessoa ou Empresa na entrada (trocando o lado, só Pessoa ou Empresa)
    ETAPAS = (op.novo && op.avisos ? 4 : 3) + (op.direto ? 1 : 2);
    var S = op.direto ? 0 : 2; // passo do lado e seguintes andam S casas
    var hoje = new Date().toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short', timeZone: 'America/Sao_Paulo' }).replace(/\./g, '').replace(',', '');
    var o = el('div', NS + ' sr-ini' + (op.novo ? ' sr-novo' : '')); o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Boas-vindas do $pot');
    var dentro = el('div', 'sr-in'); o.appendChild(dentro);
    dentro.innerHTML =
      '<div class="sr-fita">' + (op.novo ? '<img class="sr-marca" src="imagens/marca-mesa.png" alt="Mesa de Câmbio" width="86" height="30">' : '<b>Mesa de Câmbio</b>') + '<span>' + '<em data-data style="font-style:normal">' + (op.direto ? '' : 'USD/BRL · ' + esc(hoje)) + '</em><button class="sr-x" type="button" data-sair aria-label="Fechar"' + (op.direto ? '' : ' hidden') + '><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' + '</span></div>' + etapasHTML() +
      '<section class="sr-tela" data-t="0"><div data-esp="1" style="flex:0 0 ' + Math.round(esp0(innerHeight)) + 'px"></div><h1>Quanto vale<br>um dólar?</h1>' +
        '<p class="sr-sub">Depende do que você precisa fazer com ele, e de quando.</p><p class="sr-diz">Eu acompanho o dólar e explico o que mexe com ele, para você decidir com calma.</p>' + (op.novo ? '<div class="sr-pe"><button class="sr-btn" type="button" data-conhecer>Conhecer o $pot <span aria-hidden="true">›</span></button><button class="sr-leve" type="button" data-so-acomp>Só quero acompanhar</button></div>' : '<p class="sr-dica"><i></i>Toque no $pot</p>') + '</section>' +
      // 18/12 (Diego): o nome logo no início, para o app chamar a pessoa pelo nome, e o @ único
      '<section class="sr-tela sr-form" data-t="n"><div data-esp="2" style="flex:0 0 ' + Math.round(Math.min(150, innerHeight * .17)) + 'px"></div>' +
        '<h2 class="sr-h">Como posso te chamar?</h2><p class="sr-s">Uso o seu nome para falar com você. O @ é só seu: ninguém mais no app usa o mesmo.</p>' +
        '<label class="sr-campo"><span>Nome</span><input type="text" data-nome maxlength="40" autocomplete="given-name" autocapitalize="words" enterkeyhint="next" placeholder="Seu nome" aria-label="Seu nome"></label>' +
        '<label class="sr-campo sr-arr"><span>@</span><input type="text" data-arr maxlength="20" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="seunome" aria-label="Seu @"></label>' +
        '<p class="sr-arr-st" data-arr-st role="status" aria-live="polite"></p><div class="sr-sug" data-sug></div>' +
        '<div class="sr-rodape"><button class="sr-btn" type="button" data-ok-nome disabled>Continuar</button><button class="sr-leve" type="button" data-pular-nome>Agora não</button></div></section>' +
      // 18/12 (Diego): Pessoa ou Empresa antes do lado; muda as opções da roda e os textos de Pago e Recebo
      '<section class="sr-tela" data-t="q"><div data-esp="2" style="flex:0 0 ' + Math.round(Math.min(150, innerHeight * .17)) + 'px"></div>' +
        '<h2 class="sr-h" data-q-tit>Você é pessoa ou empresa?</h2>' +
        '<div class="sr-quem" role="radiogroup"><button type="button" role="radio" data-quem="pessoa"><i>' + I_PESSOA + '</i><b>Pessoa</b><small>Para mim e para a família: contas, viagem, estudo, salário de fora</small></button>' +
        '<button type="button" role="radio" data-quem="empresa"><i>' + I_EMPRESA + '</i><b>Empresa</b><small>Para o negócio: importação, exportação, capital lá fora</small></button></div>' +
        '<p class="sr-quem-nota">Assim eu mostro só as opções que fazem sentido para você. Dá para trocar depois.</p></section>' +
      '<section class="sr-tela" data-t="1"><div class="sr-balao" style="left:24px;top:calc(env(safe-area-inset-top,0px) + 106px);width:250px">Qual é o seu lado no dólar?</div>' +
        '<div data-esp="0" style="flex:0 0 ' + Math.round(Math.min(150, Math.max(70, innerHeight * .18))) + 'px"></div><div data-roda></div><p class="sr-leg"></p><p class="sr-quem-lin" data-quem-lin></p>' +
        (op.novo ? '<div class="sr-pe"><button class="sr-btn" type="button" data-continuar>Continuar</button><button class="sr-leve" type="button" data-pular>Pular por enquanto</button></div>' : '<p class="sr-toque">toque no seu lado</p>') + '</section>' +
      '<section class="sr-tela" data-t="2"><div data-esp="2" style="flex:0 0 ' + Math.round(Math.min(150, innerHeight * .17)) + 'px"></div>' +
        '<div class="sr-escolha"><span data-sel></span><button type="button" data-trocar>Trocar</button></div><p class="sr-frase"></p><p class="sr-regra">' + REGRA + '</p>' +
        '<div class="sr-valor"><div class="sr-sent" data-sent role="group" aria-label="Você envia ou recebe?"><button type="button" data-s="paga">Envio</button><button type="button" data-s="recebe">Recebo</button></div><p data-rot></p><div class="sr-fichas">' + FICHAS.map(function (v) { return '<button class="sr-ficha" type="button" data-v="' + v + '">' + (v / 1000) + ' mil</button>'; }).join('') +
        '<button class="sr-ficha" type="button" data-v="0">Depois</button></div>' +
        '<div class="sr-dig"><span class="sr-moedas" role="group" aria-label="Moeda do valor"><button type="button" data-moeda-ini data-m="USD" aria-pressed="true">US$</button><button type="button" data-moeda-ini data-m="BRL" aria-pressed="false">R$</button></span><input type="text" inputmode="numeric" autocomplete="off" placeholder="Digite outro valor" aria-label="Outro valor em dólar" data-dig><button type="button" data-dig-ok disabled>OK</button></div><p class="sr-conta"></p>' +
        // 13/12 (Diego): o valor vem junto com a data. Antes a pessoa dava o valor e o app cobrava a data depois, sem ela ter onde pôr.
        '<label class="sr-quando" data-quando hidden><span data-qrot>Data do pagamento</span><span class="sr-qcampo"><input type="date" data-qdata><i class="sr-qvazio" aria-hidden="true">Escolher a data</i></span></label></div>' +
        '<div class="sr-rodape" data-so-acompanha><button class="sr-btn" type="button" data-ok2>' + (op.novo ? 'Entrar no $pot' : 'Entrar') + '</button></div>' +
        '<div class="sr-rodape" data-com-valor hidden><button class="sr-btn" type="button" data-ok3 disabled>' + (op.novo ? 'Entrar no $pot' : 'Entrar') + '</button><button class="sr-leve" type="button" data-sem-data>Ainda não sei a data</button></div></section>' +
      '<section class="sr-tela" data-t="3"><div data-esp="3" style="flex:0 0 ' + Math.round(innerHeight * .36) + 'px"></div><h1 data-pronto-h>Pronto.</h1><p class="sr-sub" data-pronto>Agora eu te mostro o dólar pelo seu lado.</p></section>' +
      // 16/12 (Diego): os avisos já saem ligados para quem tocar em Permitir. O iPhone e o Android só deixam ligar com o
      // toque da pessoa, então o pedido vem aqui, num passo da entrada, com o $pot dizendo para que servem.
      (op.novo && op.avisos ? '<section class="sr-tela sr-avisos" data-t="4"><div data-esp="4" style="flex:0 0 ' + Math.round(Math.min(200, innerHeight * .23)) + 'px"></div><h1>Posso te avisar?</h1>' +
        '<p class="sr-sub">Mando uma mensagem no celular, mesmo com o app fechado.</p>' +
        '<ul class="sr-av-lista"><li><b>Seu alerta de preço</b><span>quando o dólar chegar à taxa que você marcar</span></li><li><b>Expectativa e fechamento</b><span>a leitura da manhã e como o dólar fechou</span></li><li><b>Áudios e vídeos do Diego</b><span>quando sair um novo</span></li></ul>' +
        '<p class="sr-av-nota">Nada além disso. Dá para desligar quando quiser, no menu da Mesa.</p>' +
        '<div class="sr-pe"><button class="sr-btn" type="button" data-av-sim>Ativar avisos</button><button class="sr-leve" type="button" data-av-nao>Agora não</button></div></section>' : '');
    document.body.appendChild(o);
    var T = function (n) { return dentro.querySelector('[data-t="' + n + '"]'); };
    var ator = Ator({ taxa: op.taxa, sentido: op.sentido }); document.body.appendChild(ator.el);
    var L = larguraTela(), X0 = esquerda();
    var topo = function (px) { return (parseFloat(getComputedStyle(dentro.querySelector('.sr-fita')).top) || 20) - 20 + px; };
    // 17/12 (Diego, Mac): ao mudar o tamanho da janela, a tela de entrada se rearruma: espaços pela altura nova e o $pot
    // volta ao lugar da tela em que está (reLugar guarda onde ele descansa em cada tela)
    var reLugar = null, tRes = null;
    function aoMudarJanela() {
      if (!o.isConnected) { window.removeEventListener('resize', aoMudarJanela); return; }
      clearTimeout(tRes); tRes = setTimeout(function () {
        var ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return; // teclado do iPhone: não mexe
        L = larguraTela(); X0 = esquerda();
        dentro.querySelectorAll('[data-esp]').forEach(function (d) { var f = ESPACOS[+d.dataset.esp]; if (f) d.style.flex = '0 0 ' + Math.round(f(innerHeight)) + 'px'; });
        if (reLugar) reLugar(); if (typeof caber === 'function') caber();
      }, 150);
    }
    window.addEventListener('resize', aoMudarJanela);
    var escolhido = null, valor = null, sentido = 'paga', moeda = 'USD', balao = T(1).querySelector('.sr-balao'), leg = T(1).querySelector('.sr-leg');
    var SP = window.SpotPerfil;
    var quem = quemDoPerfil(op.atual), lista = LADOS, inicial = 0, roda = null;
    function montarRoda() {
      lista = ladosDe(quem); inicial = 0;
      if (op.atual && op.atual.objetivo) lista.forEach(function (l, i) { if (l.id === op.atual.objetivo) inicial = i; });
      else if (op.atual && op.atual.lado) lista.forEach(function (l, i) { if (l.conta === op.atual.lado && !inicial) inicial = i; });
      // 19/12 (Diego): "Trocar para Recebimento" na tela simples abre a roda já nesse lado
      if (op.alvo) { var ai = -1; lista.forEach(function (l, i) { if (ai < 0 && l.id === op.alvo) ai = i; }); if (ai < 0) lista.forEach(function (l, i) { if (ai < 0 && l.conta === op.alvo) ai = i; }); if (ai >= 0) inicial = ai; }
      var nova = Roda(lista, function (i, antes) { leg.textContent = lista[i].s; ator.olhar(.9, (i - 4) / 8); if (antes >= 0) ator.pular(); }, escolher);
      (roda ? roda.el : T(1).querySelector('[data-roda]')).replaceWith(nova.el); roda = nova;
      var ql = T(1).querySelector('[data-quem-lin]');
      ql.innerHTML = quem ? 'Você é ' + (quem === 'empresa' ? 'empresa' : 'pessoa') + '<button type="button" data-trocar-quem>trocar</button>' : '';
      var tq = ql.querySelector('[data-trocar-quem]'); if (tq) tq.addEventListener('click', function () { balao.classList.remove('on'); irQuem(T(1)); });
    }
    RODA_ABERTA = !!op.novo;
    montarRoda();
    var nomeDe = function () { var n = SP && SP.nome ? SP.nome() : ''; return n ? n.split(' ')[0] : ''; };

    // ---------- nome e @ (18/12) ----------
    var nomeIn = T('n').querySelector('[data-nome]'), arrIn = T('n').querySelector('[data-arr]'), arrSt = T('n').querySelector('[data-arr-st]'), sug = T('n').querySelector('[data-sug]'), okNome = T('n').querySelector('[data-ok-nome]');
    var arrManual = false, arrEstado = '', tVer = null, verN = 0;
    if (SP && SP.nome) { nomeIn.value = SP.nome(); arrIn.value = SP.arroba ? SP.arroba() : ''; arrManual = !!arrIn.value; }
    function podeSeguir() { okNome.disabled = !nomeIn.value.trim() || (!!arrIn.value && arrEstado !== 'livre' && arrEstado !== 'rede'); }
    function mostrarSug(l) {
      sug.innerHTML = (l || []).map(function (x) { return '<button type="button" data-a="' + esc(x) + '">@' + esc(x) + '</button>'; }).join('');
      [].forEach.call(sug.children, function (b) { b.addEventListener('click', function () { arrIn.value = b.dataset.a; arrManual = true; verificar(true); ator.pular(); }); });
    }
    function verificar(ja) {
      clearTimeout(tVer); mostrarSug([]);
      var a = SP.normArroba(arrIn.value), n = ++verN;
      arrSt.className = 'sr-arr-st'; arrEstado = '';
      if (!arrIn.value) { arrSt.textContent = ''; podeSeguir(); return; }
      if (!SP.arrobaValido(a)) { arrEstado = 'invalido'; arrSt.textContent = 'Use de 3 a 20 letras ou números. Pode ter ponto e _.'; podeSeguir(); return; }
      arrSt.textContent = 'Conferindo @' + a + '…'; podeSeguir();
      tVer = setTimeout(function () {
        SP.verArroba(a).then(function (j) {
          if (n !== verN) return;
          if (j.erro) { arrEstado = 'rede'; arrSt.textContent = 'Sem internet agora. Confiro o @' + a + ' quando ela voltar.'; }
          else if (j.livre) { arrEstado = 'livre'; arrSt.innerHTML = I_OK + '<span><b>@' + esc(j.arroba) + '</b> ' + (j.seu ? 'é seu.' : 'está livre.') + '</span>'; }
          else { arrEstado = 'ocupado'; arrSt.className = 'sr-arr-st ocupado'; arrSt.innerHTML = '<span><b>@' + esc(j.arroba || a) + '</b> já tem dono.' + (j.sugestoes && j.sugestoes.length ? ' Que tal um destes?' : '') + '</span>'; mostrarSug(j.sugestoes); }
          podeSeguir();
        });
      }, ja ? 0 : 450);
    }
    // enquanto digita: minúsculas, sem acento e sem espaço (o ponto e o _ ficam)
    var limparDig = function (v) { return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^@+/, '').replace(/\s+/g, '.').replace(/[^a-z0-9._]/g, '').slice(0, 20); };
    nomeIn.addEventListener('input', function () { if (!arrManual) { arrIn.value = SP.sugerirArroba(nomeIn.value); verificar(); } podeSeguir(); });
    arrIn.addEventListener('input', function () { var v = limparDig(arrIn.value); if (v !== arrIn.value) arrIn.value = v; arrManual = !!v; verificar(); });
    nomeIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); arrIn.focus(); } });
    arrIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); try { arrIn.blur(); } catch (x) {} if (!okNome.disabled) okNome.click(); } });
    [nomeIn, arrIn].forEach(function (inp) {
      inp.addEventListener('focus', function () { T('n').classList.add('sr-digitando'); ator.el.style.transition = 'opacity .2s'; ator.el.style.opacity = '0'; });
      inp.addEventListener('blur', function () { setTimeout(function () { if (document.activeElement !== nomeIn && document.activeElement !== arrIn) { T('n').classList.remove('sr-digitando'); ator.el.style.opacity = ''; } }, 150); });
    });
    okNome.addEventListener('click', function () {
      if (okNome.disabled) return;
      var nm = SP.definirNome(nomeIn.value), a = SP.normArroba(arrIn.value);
      if (op.aoEvento) op.aoEvento('inicio/nome' + (a ? '/com-arroba' : ''));
      if (!a) return irQuem(T('n'));
      okNome.disabled = true; okNome.textContent = 'Guardando…';
      SP.reservarArroba(a).then(function (j) {
        okNome.textContent = 'Continuar';
        if (j.erro === 'ocupado') { arrEstado = 'ocupado'; arrSt.className = 'sr-arr-st ocupado'; arrSt.innerHTML = '<span><b>@' + esc(a) + '</b> acabou de ganhar dono. Escolha outro.</span>'; mostrarSug(j.sugestoes); podeSeguir(); return; }
        irQuem(T('n'));
      });
      return nm;
    });
    T('n').querySelector('[data-pular-nome]').addEventListener('click', function () { if (op.aoEvento) op.aoEvento('inicio/nome/pulou'); irQuem(T('n')); });
    function irNome() {
      etapa(dentro, 1, 'Seu nome'); mostrarX();
      trocar(T(0), T('n'));
      ator.livre(true); ator.estilo('wink'); ator.pos(X0 + 70, topo(112), 104, 650, MOLA); reLugar = function () { ator.pos(X0 + 70, topo(112), 104, 0); };
      setTimeout(function () { ator.estilo('neutral'); }, 900);
      if (arrIn.value) verificar(true); podeSeguir();
    }

    // ---------- Pessoa ou Empresa (18/12) ----------
    function marcarQuem() { T('q').querySelectorAll('[data-quem]').forEach(function (b) { b.classList.toggle('on', b.dataset.quem === quem); b.setAttribute('aria-checked', b.dataset.quem === quem); }); }
    function irQuem(de) {
      etapa(dentro, op.direto ? 0 : 2, 'Pessoa ou empresa'); mostrarX();
      var nm = nomeDe(); T('q').querySelector('[data-q-tit]').textContent = nm ? nm + ', você é pessoa ou empresa?' : 'Você é pessoa ou empresa?';
      var d = T('n'); if (d.classList.contains('sr-digitando')) d.classList.remove('sr-digitando');
      var foco = document.activeElement; if (foco && foco.blur && /INPUT/.test(foco.tagName)) foco.blur();
      ator.el.style.opacity = '';
      trocar(de, T('q')); marcarQuem();
      ator.livre(true); ator.estilo('neutral'); ator.pos(X0 + 70, topo(112), 104, de ? 600 : 0, MOLA); reLugar = function () { ator.pos(X0 + 70, topo(112), 104, 0); };
    }
    T('q').querySelectorAll('[data-quem]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!T('q').classList.contains('on')) return;
        var mudou = quem !== b.dataset.quem; quem = b.dataset.quem; marcarQuem();
        if (op.aoEvento) op.aoEvento('inicio/quem/' + quem);
        if (mudou || !roda) montarRoda();
        ator.pular(); ator.olhar(b.dataset.quem === 'empresa' ? .6 : -.4, .7);
        setTimeout(function () { irRoda(false, T('q')); }, 380);
      });
    });

    function irRoda(primeira, de) {
      etapa(dentro, 1 + S, 'Seu lado no dólar');
      mostrarX();
      trocar(primeira ? null : de || T(0), T(1));
      ator.livre(false); ator.estilo('neutral');
      setTimeout(function () {
        var r = roda.el.getBoundingClientRect();
        ator.pos(X0 + 58, r.top + 130 + 26 - 40, 92, primeira ? 0 : 650, MOLA);
        reLugar = function () { var r2 = roda.el.getBoundingClientRect(); ator.pos(X0 + 58, r2.top + 130 + 26 - 40, 92, 0); };
        roda.ir(inicial, false); leg.textContent = lista[inicial].s;
        setTimeout(function () { balao.classList.add('on'); }, primeira ? 0 : 400);
      }, primeira ? 30 : 300);
    }
    // 19/12 (Diego): "Trocar para Recebimento" na tela simples já abre a roda nesse lado; quem já disse se é pessoa ou empresa não responde de novo
    if (op.direto && op.alvo && quem) irRoda(true);
    else if (op.direto) { irQuem(null); }
    else {
      T(0).classList.add('on');
      ator.pos(X0 + L / 2, topo(Math.round(Math.min(150, innerHeight * .17))), larg0(L, innerHeight), 0);
      reLugar = function () { if (T(0).classList.contains('on')) ator.pos(X0 + L / 2, topo(Math.round(Math.min(150, innerHeight * .17))), larg0(L, innerHeight), 0); };
      // 13/12 (auditoria): o $pot da primeira tela vira botão para o VoiceOver e o teclado (antes só o toque abria)
      ator.el.setAttribute('role', 'button'); ator.el.setAttribute('tabindex', '0'); ator.el.setAttribute('aria-label', 'Começar');
      ator.el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ator.el.click(); } });
      ator.el.addEventListener('click', function () {
        if (!T(0).classList.contains('on')) return;
        if (op.aoEvento) op.aoEvento('inicio/tocou-spot');
        ator.pular(); ator.estilo('wink');
        setTimeout(function () { if (SP && SP.normArroba) irNome(); else irQuem(T(0)); }, 520);
      });
    }
    if (op.novo) {
      var bc = T(0).querySelector('[data-conhecer]'); if (bc) bc.addEventListener('click', function () { if (!T(0).classList.contains('on')) return; if (op.aoEvento) op.aoEvento('inicio/conhecer'); ator.pular(); ator.estilo('wink'); setTimeout(function () { if (SP && SP.normArroba) irNome(); else irQuem(T(0)); }, 420); });
      var sa = T(0).querySelector('[data-so-acomp]'); if (sa) sa.addEventListener('click', function () { escolhido = LADOS.filter(function (l) { return l.id === 'acompanha'; })[0]; S = 0; if (op.aoEvento) op.aoEvento('inicio/so-acompanhar'); entrar(sa); });
      var bco = T(1).querySelector('[data-continuar]'); if (bco) bco.addEventListener('click', function () { escolher(roda.atual() < 0 ? 0 : roda.atual()); });
      var bp = T(1).querySelector('[data-pular]'); if (bp) bp.addEventListener('click', function () { if (op.aoEvento) op.aoEvento('inicio/pular'); sair(null); });
    }
    function mostrarX() { var x = dentro.querySelector('[data-sair]'), d = dentro.querySelector('[data-data]'); x.hidden = false; d.style.display = 'none'; }
    function escolher(i) {
      if (!T(1).classList.contains('on')) return;
      escolhido = lista[i]; balao.classList.remove('on');
      if (op.aoEvento) op.aoEvento('inicio/lado/' + escolhido.id);
      ator.entrar(roda.opc(i), irResultado);
    }
    function irResultado(r) {
      etapa(dentro, 2 + S, T(4) ? 'Quase lá' : 'Último passo');
      trocar(T(1), T(2));
      // 17/12 (Diego, TestFlight): o lado escolhido em destaque (título com o ícone), e o $pot leva na cabeça a figura do lado
      T(2).querySelector('[data-sel]').innerHTML = '<small>Seu lado</small><b>' + (IC_LADO[escolhido.id] ? '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC_LADO[escolhido.id] + '</svg>' : '') + esc(escolhido.t) + '</b>';
      if (op.figura) try { op.figura(ator.svg, ator.pre, escolhido.id); } catch (e) {}
      var fr = T(2).querySelector('.sr-frase');
      fr.innerHTML = escolhido.f.split(' ').map(function (w) { return '<span>' + esc(w) + '</span>'; }).join(' ');
      [].forEach.call(fr.children, function (s, i) { setTimeout(function () { s.classList.add('on'); }, quieto ? 0 : 450 + i * 32); });
      var vEl = T(2).querySelector('.sr-valor');
      vEl.style.display = escolhido.conta === 'acompanha' ? 'none' : '';
      T(2).querySelector('[data-so-acompanha]').style.display = escolhido.conta === 'acompanha' ? '' : 'none';
      // Envio/Recebo só nos perfis que podem ir e voltar (Pago e Recebo já dizem o lado)
      var duplo = ['paga', 'recebe', 'acompanha'].indexOf(escolhido.id) < 0;
      sentido = escolhido.conta; if (duplo && op.atual && op.atual.objetivo === escolhido.id && op.atual.lado === 'recebe') sentido = 'recebe';
      T(2).querySelector('[data-sent]').style.display = duplo ? '' : 'none';
      marcarSentido();
      var dg = T(2).querySelector('[data-dig]'); dg.value = ''; T(2).querySelector('[data-dig-ok]').disabled = true;
      trocarMoeda(op.atual && op.atual.moeda === 'BRL' && op.atual.objetivo === escolhido.id ? 'BRL' : 'USD');
      valor = op.atual && op.atual.valor && escolhido.conta !== 'acompanha' ? op.atual.valor : null;
      T(2).querySelectorAll('.sr-ficha').forEach(function (f) { f.classList.toggle('on', valor != null && +f.dataset.v === valor); });
      if (valor && !T(2).querySelector('.sr-ficha.on')) { dg.value = valor.toLocaleString('pt-BR'); T(2).querySelector('[data-dig-ok]').disabled = false; }
      mostrarConta();
      // 13/12 (Diego): voltando para trocar o lado, o valor e a data que já estavam anotados aparecem prontos
      pedirData(valor ? (op.atual && op.atual.data) || '' : null);
      ator.surgir(r, X0 + 70, topo(112), 104); reLugar = function () { ator.pos(X0 + 70, topo(112), 104, 0); }; // 12/12: a etiqueta da taxa ficava por cima de "Último passo"
      setTimeout(function () { ator.estilo('wink'); setTimeout(function () { ator.estilo('neutral'); }, 700); }, 900);
    }
    function marcarSentido() {
      var ns = NOMES_SENT[escolhido.id] || ['Envio', 'Recebo']; T(2).querySelector('[data-s="paga"]').textContent = ns[0]; T(2).querySelector('[data-s="recebe"]').textContent = ns[1];
      T(2).querySelectorAll('[data-s]').forEach(function (b) { b.classList.toggle('on', b.dataset.s === sentido); b.setAttribute('aria-pressed', b.dataset.s === sentido); });
      var rt = sentido === 'recebe' && ROT_VOLTA[escolhido.id] ? ROT_VOLTA[escolhido.id] : escolhido.rot;
      T(2).querySelector('[data-rot]').textContent = moeda === 'BRL' ? rt.replace('em dólar', 'em reais') : rt;
      T(2).querySelector('[data-qrot]').textContent = rotData();
      mostrarConta();
    }
    T(2).querySelectorAll('[data-s]').forEach(function (b) { b.addEventListener('click', function () { sentido = b.dataset.s; marcarSentido(); ator.olhar(.3, b.dataset.s === 'recebe' ? .6 : -.2); }); });
    // 12/12 (Diego): além das fichas, dá para digitar o valor (põe o ponto do milhar sozinho)
    var dig = T(2).querySelector('[data-dig]'), digOk = T(2).querySelector('[data-dig-ok]');
    var lerDig = function () { var n = +String(dig.value).replace(/\D/g, ''); return n || 0; };
    // 12/12 (Diego): no máximo o equivalente a R$ 10 milhões (o app não trava com valor absurdo)
    var LIM_USD = op.limite || Math.floor(1e7 / (op.cotacao || 6) / 1000) * 1000, LIM = LIM_USD;
    function trocarMoeda(m) {
      moeda = m; LIM = m === 'BRL' ? 1e7 : LIM_USD;
      // 17/12 (Diego, TestFlight): as duas moedas à vista; a escolhida acesa em verde e o rótulo de cima pisca
      T(2).querySelectorAll('[data-moeda-ini]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.m === m); });
      T(2).querySelector('.sr-dig').classList.remove('sr-ok');
      var fs = m === 'BRL' ? FICHAS_BRL : FICHAS;
      [].forEach.call(T(2).querySelectorAll('.sr-ficha'), function (f, i) { if (i < fs.length) { f.dataset.v = fs[i]; f.textContent = curto(fs[i]); } f.classList.remove('on'); });
      valor = null; dig.value = ''; digOk.disabled = true; pedirData(null); if (escolhido) marcarSentido(); else mostrarConta();
    }
    T(2).querySelectorAll('[data-moeda-ini]').forEach(function (b) { b.addEventListener('click', function () {
      if (b.dataset.m === moeda) return; trocarMoeda(b.dataset.m); ator.olhar(.3, .4);
      var rl = T(2).querySelector('[data-rot]'); rl.classList.remove('sr-pisca'); void rl.offsetWidth; rl.classList.add('sr-pisca');
      try { dig.focus(); } catch (e) {} }); });
    dig.addEventListener('input', function () {
      var n = String(dig.value).replace(/\D/g, '').replace(/^0+/, '').slice(0, 9), passou = n && +n > LIM; if (passou) n = String(LIM);
      dig.value = n ? (+n).toLocaleString('pt-BR') : '';
      var v = lerDig(); digOk.disabled = v < 100; T(2).querySelector('.sr-dig').classList.remove('sr-ok'); digOk.textContent = 'OK';
      T(2).querySelectorAll('.sr-ficha').forEach(function (x) { x.classList.remove('on'); });
      valor = v >= 100 ? v : null; mostrarConta(); pedirData(null);
      if (passou) T(2).querySelector('.sr-conta').innerHTML = moeda === 'BRL' ? 'O limite do app é R$ 10 milhões.' : 'O limite do app é o equivalente a R$ 10 milhões: US$ ' + LIM.toLocaleString('pt-BR') + ' hoje.';
    });
    // 13/12 (Diego, iPhone): o teclado cobria o campo do valor. Digitando, o texto longo do perfil some e o campo sobe para a vista.
    var soltarCampo = function () { T(2).classList.remove('sr-digitando'); ator.el.style.opacity = ''; caberDepois(); };
    var mostrarCampo = function (el) { T(2).classList.add('sr-digitando'); ator.el.style.transition = 'opacity .2s'; ator.el.style.opacity = '0'; setTimeout(function () { try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }, 300); };
    dig.addEventListener('focus', function () { mostrarCampo(dig); });
    // teclado do iPhone: a área visível encolhe (visualViewport); a tela ganha o espaço do teclado embaixo e o campo sobe
    var teclado = function () {
      var vv = window.visualViewport; if (!vv || !o.isConnected) return;
      var k = Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)), on = k > 120;
      o.style.setProperty('--teclado', k + 'px'); o.classList.toggle('sr-teclado', on);
      var a = document.activeElement;
      if (on && a && o.contains(a) && /INPUT|SELECT/.test(a.tagName)) { ator.el.style.opacity = '0'; setTimeout(function () { try { a.scrollIntoView({ block: 'center' }); } catch (e) {} }, 60); }
    };
    if (window.visualViewport) { visualViewport.addEventListener('resize', teclado); visualViewport.addEventListener('scroll', teclado); }
    dig.addEventListener('blur', function () { setTimeout(function () { if (document.activeElement !== qdata) soltarCampo(); }, 150); });
    // 17/12 (Diego, TestFlight): "o botão OK não funciona, ele não sabe que concluiu". Agora o campo fica verde com ✓,
    // o teclado fecha, a conta embaixo acende e o $pot comemora
    var digIr = function () { var v = lerDig(); if (v < 100) return; valor = v; mostrarConta(); try { dig.blur(); } catch (e) {}
      T(2).querySelector('.sr-dig').classList.add('sr-ok'); digOk.innerHTML = '✓ Anotado';
      var ct = T(2).querySelector('.sr-conta'); ct.classList.remove('sr-pisca'); void ct.offsetWidth; ct.classList.add('sr-pisca');
      try { ator.pular(); } catch (e) {} pedirData(qdata.value); };
    digOk.addEventListener('click', digIr);
    dig.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); digIr(); } });
    // 19/12 (Diego, TestFlight): a tela do valor cabe inteira. Se o fim passa da tela, o texto do perfil diminui em passos
    // (20, 18 sem a frase da regra, 16) e, no aperto final, sai (o lado já está no título)
    var CABER = ['sr-c1', 'sr-c2', 'sr-c3', 'sr-c4'];
    function fimT2() { var t = T(2), f = 0; [].forEach.call(t.querySelectorAll('*'), function (e) { if (!e.children.length && e.offsetParent && (e.textContent.trim() || /INPUT|BUTTON/.test(e.tagName))) f = Math.max(f, e.getBoundingClientRect().bottom); }); return f; }
    function caber() {
      var t = T(2); if (!t || !t.classList.contains('on')) return;
      var a = document.activeElement; if (a && t.contains(a) && /INPUT|SELECT/.test(a.tagName)) return; // com o teclado aberto, o campo já sobe sozinho
      CABER.forEach(function (c) { t.classList.remove(c); });
      var lim = innerHeight - 10;
      for (var i = 0; i < CABER.length && fimT2() > lim; i++) t.classList.add(CABER[i]);
    }
    var tCaber = null; function caberDepois() { clearTimeout(tCaber); tCaber = setTimeout(caber, 60); }
    function mostrarConta() {
      caberDepois();
      var c = T(2).querySelector('.sr-conta');
      if (valor == null) { c.textContent = ''; return; }
      if (!valor) { c.textContent = 'Sem problema, dá para pôr depois.'; return; }
      // 12/12 (Diego): em reais, a conta mostra quantos dólares o valor compra (ou equivale)
      if (moeda === 'BRL') c.innerHTML = op.cotacao ? 'Hoje ' + reais(valor) + (sentido === 'recebe' ? ' valeriam ' : ' comprariam ') + '<b>US$ ' + Math.round(valor / op.cotacao).toLocaleString('pt-BR') + '</b>' : '';
      else c.innerHTML = op.cotacao ? 'Hoje ' + usd(valor) + (sentido === 'recebe' ? ' valeriam ' : ' custariam ') + '<b>' + reais(valor * op.cotacao) + '</b>' : '';
    }
    T(2).querySelectorAll('.sr-ficha').forEach(function (f) {
      f.addEventListener('click', function () {
        valor = +f.dataset.v;
        T(2).querySelectorAll('.sr-ficha').forEach(function (x) { x.classList.toggle('on', x === f); });
        mostrarConta(); ator.pular(); ator.olhar(.3, .8);
        // 05/12 (Diego): a ficha era o último toque. 13/12 (Diego): agora falta a data; "Depois" continua entrando direto
        if (!valor) return entrar(f);
        pedirData(qdata.value);
      });
    });
    T(2).querySelector('[data-trocar]').addEventListener('click', function () {
      pedirData(null); if (op.figura) try { op.figura(ator.svg, ator.pre, null); } catch (e) {}
      trocar(T(2), T(1)); etapa(dentro, 1 + S, 'Seu lado no dólar');
      var r = roda.el.getBoundingClientRect(); ator.pos(X0 + 58, r.top + 130 + 26 - 40, 92, 600, MOLA); reLugar = function () { var r2 = roda.el.getBoundingClientRect(); ator.pos(X0 + 58, r2.top + 130 + 26 - 40, 92, 0); };
      setTimeout(function () { balao.classList.add('on'); }, 400);
    });
    T(2).querySelector('[data-ok2]').addEventListener('click', function () { entrar(this); });
    // 13/12 (Diego): data junto com o valor. Sem data o botão Entrar fica apagado; "Ainda não sei a data" entra sem ela.
    var quando = T(2).querySelector('[data-quando]'), qdata = T(2).querySelector('[data-qdata]'), ok3 = T(2).querySelector('[data-ok3]'), comValor = T(2).querySelector('[data-com-valor]');
    var hojeISO = function () { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }); };
    function rotData() {
      if (!escolhido) return 'Data';
      if (escolhido.id === 'viagem') return sentido === 'recebe' ? 'Data da volta' : 'Data da viagem';
      if (escolhido.id === 'imovel') return sentido === 'recebe' ? 'Data da venda' : 'Data da compra';
      if (sentido === 'recebe') return 'Data do recebimento';
      return escolhido.id === 'paga' ? 'Data do pagamento' : 'Data do envio';
    }
    // 17/12 noite (Diego): data que já passou não vale (o iPhone ignora o min do campo)
    function marcarData() { var tem = /^\d{4}-\d{2}-\d{2}$/.test(qdata.value) && qdata.value >= hojeISO(); quando.classList.toggle('tem', tem); ok3.disabled = !tem; }
    // dt null esconde; texto (mesmo vazio) mostra o campo da data
    function pedirData(dt) {
      caberDepois();
      var mostra = dt != null && !!valor;
      T(2).classList.toggle('sr-comvalor', mostra); quando.hidden = !mostra; comValor.hidden = !mostra;
      if (mostra) { qdata.min = hojeISO(); qdata.value = dt && dt >= qdata.min ? dt : ''; T(2).querySelector('[data-qrot]').textContent = rotData(); }
      marcarData();
    }
    qdata.addEventListener('focus', function () { mostrarCampo(qdata); });
    qdata.addEventListener('blur', function () { setTimeout(function () { if (document.activeElement !== dig) soltarCampo(); }, 150); });
    qdata.addEventListener('input', marcarData); qdata.addEventListener('change', marcarData);
    ok3.addEventListener('click', function () { if (!ok3.disabled) entrar(this); });
    T(2).querySelector('[data-sem-data]').addEventListener('click', function () { qdata.value = ''; entrar(ok3); });
    var entrando = false;
    function entrar(alvo) {
      soltarCampo();
      if (entrando) return; entrando = true;
      var p = { quem: quem || undefined, lado: escolhido.conta === 'acompanha' ? 'acompanha' : sentido, objetivo: escolhido.id, valor: escolhido.conta === 'acompanha' ? 0 : (valor || 0), moeda: moeda === 'BRL' && valor ? 'BRL' : undefined, em: Date.now() };
      if (p.valor && /^\d{4}-\d{2}-\d{2}$/.test(qdata.value)) p.data = qdata.value;
      if (op.aoEvento) op.aoEvento('inicio/entrou/' + escolhido.id + (p.data ? '/com-data' : ''));
      ator.entrar(alvo, function () {
        if (T(4)) return irAvisos(p);
        dentro.querySelector('[data-sair]').hidden = true;
        etapa(dentro, 3 + S, 'Tudo certo'); var nm = nomeDe(); if (nm) T(3).querySelector('[data-pronto-h]').textContent = 'Pronto, ' + nm + '.';
        trocar(T(2), T(3));
        setTimeout(function () { ator.surgir({ left: X0 + L / 2, top: innerHeight * .7, width: 0, height: 0 }, X0 + L / 2, topo(130), 150); reLugar = function () { ator.pos(X0 + L / 2, topo(130), 150, 0); }; ator.estilo('wink'); }, 200);
        setTimeout(function () { sair(p); }, 2300);
      });
    }
    function irAvisos(p) {
      etapa(dentro, 3 + S, 'Último passo');
      trocar(dentro.querySelector('.sr-tela.on'), T(4));
      setTimeout(function () { ator.surgir({ left: X0 + L / 2, top: innerHeight * .7, width: 0, height: 0 }, X0 + L / 2, topo(118), 128); reLugar = function () { ator.pos(X0 + L / 2, topo(118), 128, 0); }; ator.estilo('wide'); }, 200);
      var sim = T(4).querySelector('[data-av-sim]'), nao = T(4).querySelector('[data-av-nao]');
      var fim = function (ligou) {
        dentro.querySelector('[data-sair]').hidden = true;
        etapa(dentro, 4 + S, 'Tudo certo'); var nm2 = nomeDe(); if (nm2) T(3).querySelector('[data-pronto-h]').textContent = 'Pronto, ' + nm2 + '.';
        if (ligou) T(3).querySelector('[data-pronto]').textContent = 'Avisos ligados. Agora eu te mostro o dólar pelo seu lado.';
        trocar(T(4), T(3)); ator.estilo('wink');
        setTimeout(function () { sair(p); }, 2300);
      };
      sim.addEventListener('click', function () {
        if (sim.disabled) return; sim.disabled = true; sim.textContent = 'Ligando…';
        if (op.aoEvento) op.aoEvento('inicio/avisos/ligar');
        // o pedido do celular precisa sair deste toque
        Promise.resolve(op.avisos.ligar()).then(function () { fim(true); }, function () { fim(false); });
      });
      nao.addEventListener('click', function () { if (op.aoEvento) op.aoEvento('inicio/avisos/agora-nao'); fim(false); });
    }
    dentro.querySelector('[data-sair]').addEventListener('click', function () { if (op.aoEvento) op.aoEvento('inicio/agora-nao'); sair(null); });
    function sair(p) {
      // o $pot desce até o lugar dele no app, e a tela inicial some
      var dest = op.destino && op.destino();
      if (dest && dest.width) { ator.livre(false); ator.pos(dest.left + dest.width / 2, dest.top, dest.width, 550, EASE); }
      o.style.opacity = '0';
      setTimeout(function () { ator.fim(); if (o.parentNode) o.parentNode.removeChild(o); if (op.aoTerminar) op.aoTerminar(p); }, 560);
    }
    return { fechar: function () { sair(null); } };
  }

  // ---------- menu do $pot ----------
  // 08/12 (Diego): o menu em roda mostrava uma opção por vez, o balão ficava longe do $pot e tudo muito preto;
  // quem abria não sabia o que fazer. Agora: o app só escurece um pouco, sobe uma folha clara com TODAS as opções
  // à vista (ícone próprio, nome grande e uma linha curta em letra comum), e o $pot senta na borda da folha com
  // o balão branco colado nele. Toque numa opção: o $pot pula para dentro do ícone e a resposta abre na mesma folha.
  // op: { origem: DOMRect do $pot no app, taxa, sentido, fala, opcoes: [{id, t, s, ic, novo, abrir: fn -> {titulo, sub, html, ligar(elCorpo, fechar)} | acao: fn}], destino, aoFechar, aoEvento }
  var CSS_MENU = [
    '.sr-menu .sr-fundo{position:absolute;inset:0;background:rgba(6,10,19,.42);-webkit-backdrop-filter:blur(14px) saturate(140%);backdrop-filter:blur(14px) saturate(140%);opacity:0;transition:opacity .3s}',
    '.sr-menu.on .sr-fundo{opacity:1}',
    '.sr-folha{position:absolute;left:24px;right:24px;bottom:calc(env(safe-area-inset-bottom,0px) + 56px);max-width:392px;margin:0 auto;background:#1A2840;color:#F3F6FB;border-radius:30px;box-shadow:0 24px 60px rgba(0,0,0,.45);transform:translateY(30px) scale(.96);opacity:0;transition:transform .42s ' + MOLA + ',opacity .25s,top .35s ' + EASE + ';display:flex;flex-direction:column;padding:0 16px 10px}',
    '.sr-menu.on .sr-folha{transform:none;opacity:1}',
    '.sr-pega{width:38px;height:4px;border-radius:2px;background:#0F1A2C;margin:9px auto 0;flex:none}',
    '.sr-lista,.sr-resp{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}',
    '.sr-lista{padding-top:30px;padding-bottom:4px}',
    '.sr-op{display:grid;grid-template-columns:42px 1fr auto;align-items:center;gap:14px;width:100%;min-height:50px;padding:5px 2px;border:0;border-bottom:1px solid rgba(200,220,250,.12);background:none;color:inherit;text-align:left;cursor:pointer;font:inherit;-webkit-tap-highlight-color:transparent}',
    '.sr-op:last-child{border-bottom:0}',
    '.sr-op:active{background:#0F1A2C}',
    '.sr-op .sr-ic{width:40px;height:40px;border-radius:50%;background:#0F1A2C;display:grid;place-items:center;color:#F3F6FB;transition:transform .2s}',
    '.sr-op .sr-ic svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '.sr-op.novo .sr-ic{background:#0F1A2C;color:#6FA8DC}',
    '.sr-op b{display:flex;align-items:center;gap:8px;font:500 17px/1.2 Manrope,system-ui,sans-serif;color:#F3F6FB}',
    '.sr-op.novo b:after{content:"";width:7px;height:7px;border-radius:50%;background:#2F6BA8;flex:none}',
    '.sr-op small{display:block;margin-top:3px;font:400 13.5px/1.25 Manrope,system-ui,sans-serif;color:#A3AFC0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sr-op .sr-seta{width:14px;height:14px;fill:none;stroke:#A3AFC0;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '.sr-menu .sr-balao{position:absolute;z-index:2011;background:#1A2840;color:#F3F6FB;border:0;border-radius:16px;padding:11px 15px;font:400 18px/1.3 Manrope,ManropeV,serif;box-shadow:0 8px 24px rgba(0,0,0,.28);max-width:230px}',
    '.sr-menu .sr-balao:after{left:-6px;top:50%;bottom:auto;margin-top:-6px;background:#1A2840;border:0;transform:rotate(45deg)}',
    '.sr-menu .sr-balao small{display:block;font:400 13px/1.3 Manrope,system-ui,sans-serif;color:#A3AFC0;margin-top:3px}',
    '.sr-resp{display:none;padding-top:8px}',
    '.sr-menu.lendo .sr-lista{display:none}.sr-menu.lendo .sr-resp{display:block}',
    '.sr-menu.lendo .sr-balao{opacity:0}',
    '.sr-resp h2{font:400 25px/1.15 Manrope,ManropeV,serif;color:#F3F6FB;padding-left:104px;padding-right:46px;min-height:62px;display:flex;flex-direction:column;justify-content:center;margin:0 0 6px}',
    '.sr-resp h2 small{font:400 13.5px Manrope,system-ui,sans-serif;color:#A3AFC0;margin-top:5px}',
    '.sr-menu .sr-txt{font-size:16px;line-height:1.5;color:#F3F6FB;margin:0}',
    '.sr-menu .sr-txt b{color:#F3F6FB;font-weight:600}',
    '.sr-menu .sr-acoes{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}',
    '.sr-menu .sr-acoes a,.sr-menu .sr-acoes button{font:500 15px Manrope,system-ui,sans-serif;color:#F3F6FB;background:#0B1322;border:0;border-radius:999px;padding:12px 18px;text-decoration:none;cursor:pointer}',
    '.sr-menu .sr-acoes .leve{background:none;color:#F3F6FB;box-shadow:inset 0 0 0 1px rgba(200,220,250,.12)}',
    '.sr-menu .sr-venc{border-color:rgba(200,220,250,.12)}.sr-menu .sr-venc:first-child{border-top-color:rgba(200,220,250,.12)}',
    '.sr-menu .sr-venc b{color:#F3F6FB}.sr-menu .sr-venc span{font-family:Manrope,system-ui,sans-serif;font-size:13px;color:#A3AFC0}',
    '.sr-menu .sr-venc .r{font-family:Manrope,system-ui,sans-serif;color:#F3F6FB}.sr-menu .sr-venc .r2{color:#F3F6FB}',
    '.sr-menu .sr-cen{font-family:Manrope,system-ui,sans-serif;color:#A3AFC0}.sr-menu .sr-cen span b{color:#F3F6FB}.sr-menu .sr-cen .hj b{color:#F3F6FB}',
    '.sr-menu .sr-volta{position:absolute;z-index:3;width:38px;height:38px;border:0;background:#0F1A2C;color:#F3F6FB;opacity:0;pointer-events:none;transition:opacity .3s}',
    '.sr-menu.lendo .sr-volta{opacity:1;pointer-events:auto}',
    '.sr-menu .sr-fechar{position:absolute;top:calc(env(safe-area-inset-top,0px) + 14px);right:20px;z-index:3;opacity:0;transition:opacity .3s;border-color:rgba(200,220,250,.14);background:rgba(6,10,19,.7);color:#F3F6FB}',
    '.sr-menu.on .sr-fechar{opacity:1}'
  ].join('\n');
  var IC_SETA = '<svg class="sr-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  var menuCss = false;
  function menu(op) {
    css();
    if (!menuCss) { menuCss = true; var st = document.createElement('style'); st.textContent = CSS_MENU; document.head.appendChild(st); }
    var o = el('div', NS + ' sr-menu'); o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Menu do $pot');
    var lista = op.opcoes.map(function (x, i) {
      // 08/12 (Diego): só o nome da opção, sem subtexto
      return '<button type="button" class="sr-op' + (x.novo ? ' novo' : '') + '" data-i="' + i + '" aria-label="' + esc(x.t + (x.s ? ': ' + x.s : '')) + '"><span class="sr-ic" aria-hidden="true">' + (x.ic ? '<svg viewBox="0 0 24 24">' + x.ic + '</svg>' : '') + '</span><span><b>' + esc(x.t) + '</b></span>' + IC_SETA + '</button>';
    }).join('');
    o.innerHTML = '<div class="sr-fundo"></div><button class="sr-fechar sr-x" type="button" aria-label="Fechar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<div class="sr-balao" role="status">' + esc(op.fala || 'O que você quer ver?') + '<small>Toque numa opção.</small></div>' +
      '<div class="sr-folha"><div class="sr-pega" aria-hidden="true"></div><button class="sr-volta sr-x" type="button" data-voltar aria-label="Voltar para as opções"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<div class="sr-lista" role="list">' + lista + '</div><section class="sr-resp"><h2></h2><div class="sr-corpo"></div></section></div>';
    document.body.appendChild(o);
    document.documentElement.classList.add('sr-aberto-menu');
    var folha = o.querySelector('.sr-folha'), balao = o.querySelector('.sr-balao'), resp = o.querySelector('.sr-resp'), volta = o.querySelector('.sr-volta');
    // a folha tem a altura das opções (cabe tudo sem rolar no iPhone); se não couber, rola por dentro
    var SPOT = 92, alto = 30 + op.opcoes.length * 51 + 34, topoMin = 132, BORDA = 24, BAIXO = 56;
    var topo = Math.max(topoMin, innerHeight - BAIXO - alto);
    folha.style.top = topo + 'px';
    var X0 = esquerda();
    var XS = X0 + BORDA + 16 + SPOT / 2;
    function lugar() { return { x: XS, y: topo - SPOT * .62 }; }
    balao.style.left = (XS + SPOT / 2 + 16) + 'px';
    volta.style.cssText = 'left:auto;right:18px;top:18px';
    var ator = Ator({ taxa: op.taxa, sentido: op.sentido, taxaPrimeiro: true }); document.body.appendChild(ator.el);
    ator.el.style.zIndex = '2012';
    var org = op.origem;
    ator.pos(org.left + org.width / 2, org.top, org.width, 0);
    requestAnimationFrame(function () {
      o.classList.add('on');
      setTimeout(function () {
        var l = lugar(); ator.pos(l.x, l.y, SPOT, 600, MOLA); ator.olhar(.6, .5);
        balao.style.top = (l.y + SPOT * .32 - balao.offsetHeight / 2) + 'px';
        setTimeout(function () { balao.classList.add('on'); ator.pular(); }, 520);
      }, 120);
    });
    var ocupado = false;
    o.querySelectorAll('.sr-op').forEach(function (b) { b.addEventListener('click', function () { abrir(+b.dataset.i); }); });
    function abrir(i) {
      if (ocupado) return; ocupado = true; setTimeout(function () { ocupado = false; }, 900);
      var item = op.opcoes[i], alvo = o.querySelector('.sr-op[data-i="' + i + '"] .sr-ic');
      if (op.aoEvento) op.aoEvento('menu/' + (item.id || i));
      balao.classList.remove('on');
      ator.entrar(alvo, function () {
        if (item.acao) { fechar(true); item.acao(); return; }
        var c = item.abrir();
        resp.querySelector('h2').innerHTML = esc(c.titulo) + (c.sub ? '<small>' + esc(c.sub) + '</small>' : '');
        resp.querySelector('.sr-corpo').innerHTML = document.body.classList.contains('ag5') ? String(c.html).replace(/US\$/g, 'USD') : c.html;
        o.classList.add('lendo'); resp.scrollTop = 0;
        if (c.ligar) c.ligar(resp.querySelector('.sr-corpo'), function () { fechar(true); });
        // 08/12 (Diego): a resposta não deixa um vão vazio; a folha encolhe para o tamanho do texto
        var fr = folha.getBoundingClientRect(), h = resp.querySelector('h2').getBoundingClientRect(), off = h.top - fr.top;
        var corpo = resp.querySelector('.sr-corpo'), precisa = (corpo.getBoundingClientRect().top - fr.top) + corpo.offsetHeight + 26;
        // e fica no meio da tela, com respiro em cima e embaixo
        var novoTopo = Math.max(110, Math.round((innerHeight - precisa) / 2));
        folha.style.top = novoTopo + 'px'; folha.style.bottom = Math.max(BAIXO, innerHeight - novoTopo - precisa) + 'px';
        var r = alvo.getBoundingClientRect();
        ator.surgir({ left: r.left, top: r.top, width: r.width, height: r.height }, XS, novoTopo + off + h.height / 2 - SPOT * .45, SPOT);
      });
    }
    volta.addEventListener('click', function () {
      o.classList.remove('lendo'); folha.style.top = topo + 'px'; folha.style.bottom = '';
      var l = lugar(); ator.el.style.opacity = '1'; ator.pos(l.x, l.y, SPOT, 500, MOLA);
      setTimeout(function () { balao.classList.add('on'); }, 350);
    });
    o.querySelector('.sr-fechar').addEventListener('click', function () { fechar(false); });
    o.querySelector('.sr-fundo').addEventListener('click', function () { fechar(false); });
    var fechado = false;
    function fechar(rapido) {
      if (fechado) return; fechado = true;
      document.documentElement.classList.remove('sr-aberto-menu');
      var dest = op.destino ? op.destino() : org;
      balao.classList.remove('on');
      o.classList.remove('on');
      if (!rapido && dest && dest.width) { ator.el.style.opacity = '1'; ator.pos(dest.left + dest.width / 2, dest.top, dest.width, 550, MOLA); }
      else ator.el.style.opacity = '0';
      setTimeout(function () { ator.fim(); if (o.parentNode) o.parentNode.removeChild(o); if (op.aoFechar) op.aoFechar(); }, rapido ? 250 : 560);
    }
    return { fechar: fechar };
  }

  raiz.SpotRoda = { inicio: inicio, menu: menu, LADOS: LADOS, ladosDe: ladosDe, quemDoPerfil: quemDoPerfil };
})(typeof globalThis !== 'undefined' ? globalThis : this);
