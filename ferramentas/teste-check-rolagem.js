// 17/12 (Diego, TestFlight): ao tocar para marcar uma etapa da checklist no Meu dólar, a tela pulou; deveria ficar onde estava.
// No iPhone, o redesenho da aba tira o botão tocado e a página corre. Aqui o teste imita isso (a rolagem vai a 0 no instante
// do redesenho) e confere que a tela volta e fica onde estava: marcar, concluir pela folha de aviso e desmarcar.
const {chromium,devices}=require('playwright');const fs=require('fs');const path=require('path');
let falhas=0;const ok=(c,m)=>{console.log((c?'ok ':'FALHA ')+m);if(!c)falhas++;};
const FX=n=>fs.readFileSync(path.join(__dirname,'fixtures',n));
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 14'],viewport:{width:402,height:777},serviceWorkers:'block'});
await ctx.route('**/hoje.json*',r=>r.fulfill({contentType:'application/json',body:FX('hoje-mesa-2026-12-17.json')}));
await ctx.route('**/diego.json*',r=>r.fulfill({contentType:'application/json',body:FX('diego-mesa-2026-12-17.json')}));
await ctx.route(/workers\.dev|awesomeapi|goatcounter/,r=>r.fulfill({contentType:'application/json',body:'{}'}));
const p=await ctx.newPage();p.on('pageerror',e=>ok(false,'erro na página: '+e.message));
await p.clock.install({time:new Date('2026-12-17T16:30:00-03:00').getTime()});
await p.addInitScript(()=>{if(sessionStorage.getItem('ja'))return;sessionStorage.setItem('ja','1');['spot-inicio-visto','spot-apelido-perguntou','spot-perfil-perguntou'].forEach(k=>localStorage.setItem(k,'1'));localStorage.setItem('spot-instalar-fechado','9999999999999');localStorage.setItem('spot-usou','{"tour":1,"alerta":1,"menu":1,"calc":1,"vencs":1}');localStorage.setItem('spot-convite-avisos',JSON.stringify({ult:Date.now(),n:5}));
const em=new Date('2026-12-13T12:00:00-03:00').getTime();localStorage.setItem('spot-perfil',JSON.stringify({lado:'paga',objetivo:'imovel',valor:0,cotAnotada:5.7445,em}));
localStorage.setItem('spot-vencs',JSON.stringify([{id:'v1',tipo:'pagar',lado:'paga',valor:300000,data:'2027-02-10',desc:'Casa Miami',cotAnotada:5.7445,em},{id:'v2',tipo:'viagem',lado:'paga',valor:20000,data:'2027-03-11',desc:'Viagem',cotAnotada:5.77,em}]));localStorage.setItem('spot-alertas',JSON.stringify([{valor:5.78,dir:'acima'}]));});
await p.goto(process.env.APP||'http://localhost:8765/app/');await p.waitForTimeout(2500);for(let i=0;i<3;i++){await p.clock.runFor(4000);await p.waitForTimeout(200);}
const st=()=>p.evaluate(()=>Math.round(document.querySelector('#rolagem').scrollTop));
await p.evaluate(()=>document.querySelector('#t-meu').click());await p.waitForTimeout(1200);
await p.evaluate(()=>document.querySelector('[data-mu-bloco="check"]').click());await p.waitForTimeout(900);
await p.evaluate(()=>{const pn=document.querySelector('#p-meu'),rl=document.querySelector('#rolagem');new MutationObserver(()=>{if(window.__imitarIOS)rl.scrollTop=0;}).observe(pn,{childList:true});});
await p.evaluate(()=>document.querySelector('#rolagem').scrollTop=380);await p.waitForTimeout(500);
const res=[];
for(const ios of [false,true]){await p.evaluate(v=>window.__imitarIOS=v,ios);for(const k of [0,1]){const a=await st();await p.evaluate(k=>document.querySelectorAll('#p-meu [data-mu-fase-ok]')[k].click(),k);await p.waitForTimeout(900);
 const sim=await p.$('[data-mu-fase-sim]');if(sim){await p.evaluate(()=>document.querySelector('[data-mu-fase-sim]').click());await p.waitForTimeout(900);}
 res.push([(ios?'iPhone ':'')+'marcar etapa '+(k+1)+(sim?' (pela folha de aviso)':''),a,await st()]);}
// desmarcar a 1a
for(const k of [0,1]){const a=await st();await p.evaluate(k=>document.querySelectorAll('#p-meu [data-mu-fase-ok]')[k].click(),k);await p.waitForTimeout(900);res.push([(ios?'iPhone ':'')+'desmarcar etapa '+(k+1),a,await st()]);}}
res.forEach(r=>ok(r[1]>300&&Math.abs(r[2]-r[1])<=2,'checklist: '+r[0]+', a tela fica onde estava ('+r[1]+' → '+r[2]+')'));
await b.close();console.log(falhas?'FALHAS: '+falhas:'TUDO CERTO');process.exit(falhas?1:0);})();
