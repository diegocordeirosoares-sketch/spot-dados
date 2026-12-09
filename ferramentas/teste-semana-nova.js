// Abre cada post e vídeo do prontos.json atual e confere que desenha sem erro. Uso: PRONTOS=... SAIDA=/tmp/x/ node ferramentas/teste-semana-nova.js pc|fone
const { chromium, devices } = require('playwright');const mock=require('./teste-conteudo-mock.js');const fs=require('fs');
const modo=process.argv[2]||'pc';const O=(process.env.SAIDA||'/tmp/')+modo+'-';const fone=modo==='fone';
const dados=JSON.parse(fs.readFileSync(process.env.PRONTOS));
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext(fone?{...devices['iPhone 13']}:{viewport:{width:1440,height:900},deviceScaleFactor:1});
const p=await ctx.newPage();const er=[],falhas=[];p.on('pageerror',e=>er.push(String(e)));p.setDefaultTimeout(20000);
const reg={puts:[],leituras:0};await mock(p,reg);
await p.goto('http://localhost:8765/gerencial/conteudo/#agenda');await mock.cofre(p);await p.reload();
await p.click('#pr-abrir');await p.fill('#senha-in','senha-teste');await p.click('#senha-ok');
await p.waitForSelector('#pr-lista .it[data-id^="2026"]',{state:'attached'});await p.waitForTimeout(1500);
await p.screenshot({path:O+'semana.png'});
// setas de semana: avança até a última semana e volta
let semanas=1;while(await p.isVisible('#sm-prox')){await p.click('#sm-prox');await p.waitForTimeout(300);semanas++;await p.screenshot({path:O+'semana-'+semanas+'.png'});if(semanas>8)break;}
if(semanas<2&&dados.posts.some(x=>x.sugestao.quando>'2026-12-16'))falhas.push('seta de próxima semana não aparece');
while(await p.isVisible('#sm-ant')){await p.click('#sm-ant');await p.waitForTimeout(200);}
const ids=[...dados.posts.map(x=>x.id),...dados.videos.map(x=>x.id)];
async function irPara(id){for(let k=0;k<8;k++){if(await p.$(`#pr-lista .it[data-id="${id}"]`))return;await p.click('#sm-prox');await p.waitForTimeout(200);}}
for(const id of ids){
  if(await p.evaluate(()=>document.body.classList.contains('v-aberto'))){await p.click('#ab-voltar');await p.waitForTimeout(300);}
  while(await p.isVisible('#sm-ant')){await p.click('#sm-ant');await p.waitForTimeout(150);}
  await irPara(id);
  if(fone){const k=await p.$eval(`#pr-lista .it[data-id="${id}"]`,e=>[...document.querySelectorAll('#pr-lista .dia')].indexOf(e.closest('.dia')));await p.click(`.sm-dia >> nth=${k}`);await p.waitForTimeout(150);}
  await p.click(`#pr-lista .it[data-id="${id}"]`);await p.waitForTimeout(1200);
  if(id.startsWith('v-')&&dados.videos.find(v=>v.id===id).arquivo){await p.waitForFunction(()=>document.querySelector('#fv-video').src.startsWith('blob:'),null,{timeout:15000}).catch(()=>falhas.push(id+': vídeo não carregou'));await p.waitForTimeout(800);}
  await p.screenshot({path:O+id+'.png'});
}
console.log(JSON.stringify({modo,semanas,itens:ids.length,falhas,er}));await b.close();})();
