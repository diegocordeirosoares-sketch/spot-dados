const { chromium, devices } = require('playwright');const mock=require('./teste-conteudo-mock.js');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();const er=[];
p.on('pageerror',e=>er.push(String(e)));const reg={puts:[],leituras:0};await mock(p,reg);
await p.goto('http://localhost:8765/gerencial/');await mock.cofre(p);await p.reload();
await p.waitForSelector('#tela-senha:not([hidden])');await p.fill('#senha','senha-teste');await p.click('#abrir');
await p.waitForSelector('#tela:not([hidden])');await p.waitForTimeout(800);
// recarrega o gerencial: não pede senha
await p.reload();await p.waitForTimeout(2500);const tela=await p.$eval('#tela',e=>!e.hidden),pede=await p.$eval('#tela-senha',e=>!e.hidden);
// conteúdo: abre a semana sozinho
await p.goto('http://localhost:8765/gerencial/conteudo/#agenda');await p.waitForSelector('.it[data-id^="2026"]',{state:'attached',timeout:15000}).catch(()=>er.push('semana não abriu sozinha'));
const senhaConteudo=await p.$eval('#senha-dlg',e=>!e.hidden);
// sair deste aparelho
await p.goto('http://localhost:8765/gerencial/');await p.waitForSelector('#tela:not([hidden])');await p.click('#sair-aparelho');await p.waitForTimeout(800);
const depoisSair=await p.$eval('#tela-senha',e=>!e.hidden);await p.reload();await p.waitForTimeout(1500);const pedeDepois=await p.$eval('#tela-senha',e=>!e.hidden);
console.log(JSON.stringify({telaSemSenha:tela,pediuSenha:pede,senhaConteudo,depoisSair,pedeDepois,er}));await b.close();})();
