// 31/12/2026: o celular passou para o layout claro; iPad, Duo aberto e Mac continuam no visual azul. Os testes da composição azul rodam
// com este arquivo na frente (node -r ./ferramentas/visual-azul.js teste.js), que abre toda página com a chave spot-visual=azul.
// O layout claro tem os testes dele: teste-layout-claro.js, teste-stories-claros.js e os que rodam sem este arquivo.
const { chromium } = require('playwright'), abre = chromium.launch.bind(chromium);
chromium.launch = async (...a) => {
  const b = await abre(...a), novo = b.newContext.bind(b), azul = () => { try { localStorage.setItem('spot-visual', 'azul'); } catch (e) {} };
  b.newContext = async o => { const c = await novo(o); await c.addInitScript(azul); return c; };
  b.newPage = async o => { const c = await b.newContext(o); return c.newPage(); };
  return b;
};
