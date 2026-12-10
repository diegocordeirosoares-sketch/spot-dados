// Senha lembrada e entrada pela raiz do gerencial: abre a plataforma; ?spot abre a tela do $pot. Uso: PRONTOS=... node ferramentas/teste-conteudo-senha.js
const { chromium, devices } = require('playwright');const mock=require('./teste-conteudo-mock.js');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1366,height:900}});const p=await ctx.newPage();const er=[];
p.on('pageerror',e=>er.push(String(e)));const reg={puts:[],leituras:0};await mock(p,reg);
const R='http://localhost:8765/gerencial/';
await p.goto(R);await mock.cofre(p);await p.reload();
await p.waitForSelector('#tela-senha:not([hidden])');await p.fill('#senha','senha-teste');await p.click('#abrir');
// depois da senha vai para a plataforma, no Início, sem pedir senha de novo
await p.waitForURL(/conteudo\/#inicio/,{timeout:10000}).catch(()=>er.push('senha na raiz não levou à plataforma: '+p.url()));
await p.waitForSelector('#pl-menu',{state:'visible',timeout:10000}).catch(()=>er.push('menu da plataforma não aparece'));
await p.waitForSelector('.it[data-id^="2026"]',{state:'attached',timeout:15000}).catch(()=>er.push('semana não abriu sozinha'));
const senhaConteudo=await p.$eval('#senha-dlg',e=>!e.hidden);
// entrar de novo pela raiz (como o favorito do Diego): vai direto para a plataforma
await p.goto(R);await p.waitForURL(/conteudo\/#inicio/,{timeout:10000}).catch(()=>er.push('raiz com senha lembrada não foi para a plataforma'));
// link do $pot abre a tela antiga, que tem volta
await p.goto(R+'conteudo/#spot');await p.click('#sec-spot a[href="../?spot"]');await p.waitForSelector('#tela:not([hidden])',{timeout:10000}).catch(()=>er.push('$pot não abriu a tela do $pot'));
const tela=await p.$eval('#tela',e=>!e.hidden);
await p.click('.pl-volta a');await p.waitForURL(/conteudo\/#inicio/,{timeout:10000}).catch(()=>er.push('voltar da tela do $pot não voltou'));
// sair deste aparelho (na tela do $pot) e entrar de novo pede a senha e leva à plataforma
await p.goto(R+'?spot');await p.waitForSelector('#tela:not([hidden])');await p.click('#sair-aparelho');await p.waitForTimeout(800);
const depoisSair=await p.$eval('#tela-senha',e=>!e.hidden);await p.goto(R);await p.waitForTimeout(1500);const pedeDepois=await p.$eval('#tela-senha',e=>!e.hidden);
await p.fill('#senha','senha-teste');await p.click('#abrir');await p.waitForURL(/conteudo\/#inicio/,{timeout:10000}).catch(()=>er.push('depois de sair, a senha não levou à plataforma'));
await p.screenshot({path:'/tmp/raiz-plataforma.png'});
console.log(JSON.stringify({telaSpot:tela,senhaConteudo,depoisSair,pedeDepois,er}));await b.close();})();
