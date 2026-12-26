// Os testes da Agora anterior (a "v3", que segue guardada no app e volta com spot-agora = 'v3') rodam com ela ligada.
// Uso: node -r ./ferramentas/com-agora-anterior.js ferramentas/teste-...js
const pw = require('playwright'), abre = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async (...a) => {
  const b = await abre(...a), novo = b.newContext.bind(b);
  const liga = c => c.addInitScript(() => { try { if (!localStorage.getItem('spot-agora')) localStorage.setItem('spot-agora', 'v3'); } catch (e) {} });
  b.newContext = async (...x) => { const c = await novo(...x); await liga(c); return c; };
  const pag = b.newPage.bind(b); b.newPage = async (...x) => { const p = await pag(...x); await liga(p); return p; };
  return b;
};
