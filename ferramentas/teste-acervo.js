// Teste de uso real do Conteúdo: abas, Seus vídeos, Suas fotos, voltar (botão, Esc, navegador), vídeo pronto (trocar trecho, texto da tela),
// vídeo para gravar (levar para Seus vídeos), ajuste sem Claude. Uso: PRONTOS=.../semana/prontos.json REPO_EDICAO=<raiz do spot-edicao> SAIDA=/tmp/x/ node ferramentas/teste-acervo.js pc|fone
const { chromium, devices } = require('playwright');const mock=require('./teste-conteudo-mock.js');const fs=require('fs');
const modo=process.argv[2]||'pc';const fone=modo==='fone';const O=(process.env.SAIDA||'/tmp/')+'acervo-'+modo+'-';
const dados=JSON.parse(fs.readFileSync(process.env.PRONTOS));
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext(fone?{...devices['iPhone 13']}:{viewport:{width:1440,height:900}});
const p=await ctx.newPage();const er=[],falhas=[];const ok=(c,m)=>{if(!c)falhas.push(m)};
p.on('pageerror',e=>er.push(String(e)));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))er.push(m.text())});p.setDefaultTimeout(15000);
p.on('dialog',d=>d.accept());const reg={puts:[],leituras:0};await mock(p,reg);
await p.goto('http://localhost:8765/gerencial/conteudo/#agenda');await mock.cofre(p);await p.reload();
await p.click('#pr-abrir');await p.fill('#senha-in','senha-teste');await p.click('#senha-ok');
await p.waitForSelector('#pr-lista .it[data-id^="2026"]',{state:'attached'});await p.waitForTimeout(800);
const aberto=()=>p.evaluate(()=>document.body.classList.contains('v-aberto'));
async function abrir(id){
  if(await aberto()){await p.click('#ab-voltar');await p.waitForTimeout(200);}
  if(!(await p.isVisible('#semana'))){await p.evaluate(()=>location.hash='agenda');await p.waitForTimeout(300);}
  while(await p.isVisible('#sm-ant')){await p.click('#sm-ant');await p.waitForTimeout(100);}
  for(let k=0;k<6&&!(await p.$(`#pr-lista .it[data-id="${id}"]`));k++){await p.click('#sm-prox');await p.waitForTimeout(150);}
  if(fone){const k=await p.$eval(`#pr-lista .it[data-id="${id}"]`,e=>[...document.querySelectorAll('#pr-lista .dia')].indexOf(e.closest('.dia')));await p.click(`.sm-dia >> nth=${k}`);await p.waitForTimeout(150);}
  await p.click(`#pr-lista .it[data-id="${id}"]`);await p.waitForTimeout(700);
}
// 1. abas
ok(await p.isVisible(fone?'#pl-baixo':'#pl-menu'),'menu não aparece');
await p.evaluate(()=>location.hash='acervo/videos');await p.waitForTimeout(1500);
ok(await p.isVisible('#sec-videos')&&!(await p.isVisible('#semana')),'Acervo, gravações, não abriu');
ok(await p.isVisible('#ac-abas'),'abas do Acervo não aparecem');
ok(await p.$$eval('#av-lista .av-t',x=>x.length)>0,'trechos do acervo não aparecem');
ok(/Em uso/.test(await p.textContent('#av-lista')),'trecho em uso não aparece');
await p.waitForSelector('#av-lista .av-t .av-bom');
// prévia do trecho: tocar ali mesmo antes de marcar Bom
{const pl=await p.$('#av-lista .av-t .av-play');ok(!!pl,'trecho sem botão de ver');if(pl){await pl.click();await p.waitForSelector('#av-lista .av-t video',{timeout:8000}).catch(()=>{});
 const tv=await p.evaluate(()=>new Promise(r=>{const v=document.querySelector('#av-lista .av-t video');if(!v)return r(null);setTimeout(()=>r({rs:v.readyState,t:v.currentTime}),1500);}));
 ok(tv&&tv.rs>=2,'trecho não tocou: '+JSON.stringify(tv));await p.screenshot({path:(process.env.SAIDA||'/tmp/')+'acervo-'+modo+'-previa-trecho.png'});
 await p.evaluate(()=>document.querySelector('#av-lista .av-t video').pause());}}
// escolher trechos: Bom, Descartar livre, Descartar em uso (remonta o vídeo)
const livre=await p.$('#av-lista .av-t:not(.usado)');await livre.$eval('.av-bom',b=>b.click());await p.waitForTimeout(600);
let ej=reg.puts.filter(c=>/escolhas\.json$/.test(c)).pop();ok(ej&&JSON.parse(reg.arquivos[ej]).favoritos.length===1,'Bom não gravou o favorito');
ok(await livre.evaluate(e=>e.classList.contains('favorito')),'trecho bom sem destaque');
const livre2=await p.$('#av-lista .av-t:not(.usado):not(.favorito)');await livre2.$eval('.av-desc',b=>b.click());await p.waitForTimeout(600);
ej=reg.puts.filter(c=>/escolhas\.json$/.test(c)).pop();ok(ej&&JSON.parse(reg.arquivos[ej]).descartados.length===1,'Descartar não gravou');
ok(await livre2.evaluate(e=>e.classList.contains('descartado')),'trecho descartado sem marca');
const usado=await p.$('#av-lista .av-t.usado');
if(usado){await usado.$eval('.av-desc',b=>b.click());await p.waitForTimeout(900);
  const pv=reg.puts.filter(c=>c.startsWith('semana/pedidos-video/')).pop();ok(pv&&JSON.parse(reg.arquivos[pv]).trecho==='auto','descartar trecho em uso não pediu outra cena');}
await p.screenshot({path:O+'1-seus-videos.png',fullPage:true});
// sobe um vídeo
await p.setInputFiles('#av-arquivo','/tmp/ux/fake.mp4');await p.waitForTimeout(1500);
ok(reg.puts.some(c=>/^acervo\/videos\/[\d-]+\/entrada\.mp4$/.test(c)),'vídeo não subiu');ok(reg.puts.some(c=>/^acervo\/videos\/[\d-]+\/info\.json$/.test(c)),'info do vídeo não subiu');
ok(reg.puts.findIndex(c=>c.endsWith('info.json'))>reg.puts.findIndex(c=>c.includes('entrada')),'info.json precisa ir depois do vídeo');
ok(/Enviado/.test(await p.textContent('#av-status')),'aviso de enviado não aparece');
// 2. fotos
await p.evaluate(()=>location.hash='fotos');await p.waitForTimeout(1200);
ok(await p.isVisible('#sec-fotos'),'aba Suas fotos não abriu');ok(await p.$$eval('#af-lista .af-f',x=>x.length)>0,'fotos do acervo não aparecem');
await p.fill('#af-nota-nova','teste de nota');await p.setInputFiles('#af-arquivo','/tmp/build/ilustracao_agenda.jpg');await p.waitForTimeout(2000);
ok(reg.puts.some(c=>/^acervo\/fotos\/[\d-]+\.jpg$/.test(c)),'foto não subiu');const nj=reg.puts.find(c=>/^acervo\/fotos\/[\d-]+\.json$/.test(c));
ok(nj&&/teste de nota/.test(reg.arquivos[nj].toString()),'nota da foto não foi junto');
await p.waitForTimeout(800);ok(await p.$$eval('#af-lista .af-f',x=>x.length)>=2,'foto nova não aparece na lista');
ok(p.url().includes('#acervo/fotos'),'#fotos não levou ao Acervo');
await p.screenshot({path:O+'2-suas-fotos.png',fullPage:true});
const nFotos=await p.$$eval('#af-lista .af-item',x=>x.length);ok(nFotos>0,'fotos sem botão Apagar');
await p.click('#af-lista .af-item >> nth=0 >> .af-apagar');await p.waitForTimeout(900);
ok((reg.apagados||[]).some(x=>/^acervo\/fotos\/.+\.jpg$/.test(x)),'Apagar não apagou a foto');
ok(await p.$$eval('#af-lista .af-item',x=>x.length)===nFotos-1,'foto apagada continua na lista');
// 3. post: foto do acervo, voltar pelo botão, Esc e navegador, cabeçalho fixo
const car=dados.posts.find(x=>x.post&&x.post.tipo==='B'&&x.sugestao.quando>'2026-12-10');
await abrir(car.id);ok(await aberto(),'post não abriu');
ok(/Agenda|Semana|Planejamento/.test(await p.textContent('#ab-voltar')),'botão Voltar sem nome');
await p.click('#tira >> .mini >> nth=0').catch(()=>{});
await p.click('#bt-acervo-foto');await p.waitForSelector('#fo-dlg:not([hidden]) .af-f');await p.waitForTimeout(500);
await p.screenshot({path:O+'3-escolher-foto.png'});
await p.click('#fo-grade .af-f >> nth=0');await p.waitForTimeout(1500);
ok(await p.evaluate(()=>/^data:image\/jpeg/.test(window.__post().slides[0].imagem)&&window.__post().slides[0].imagem.length>20000),'foto do acervo não entrou no slide');
await p.mouse.wheel(0,1500);await p.waitForTimeout(300);
ok(await p.evaluate(()=>{const r=document.querySelector('#ab-voltar').getBoundingClientRect();return r.top>=0&&r.top<120}),'Voltar some ao rolar');
await p.screenshot({path:O+'4-post-rolado.png'});
await p.click('#ab-voltar');await p.waitForTimeout(400);ok(!(await aberto()),'Voltar não voltou');
await abrir(car.id);await p.keyboard.press('Escape');await p.waitForTimeout(400);ok(!(await aberto()),'Esc não voltou');
await abrir(car.id);await p.goBack();await p.waitForTimeout(400);ok(!(await aberto()),'voltar do navegador não voltou');
ok(p.url().includes('/gerencial/conteudo'),'voltar do navegador saiu do Conteúdo');
// 4. ajuste sem Claude
const aj=dados.posts.find(x=>x.ajuste&&x.ajuste.estado==='sem-claude');
if(aj){await abrir(aj.id);ok(/ainda não foi ligado/.test(await p.textContent('#fc-ajuste')),'aviso de ajuste sem Claude não aparece');await p.screenshot({path:O+'5-ajuste.png'});}
// 5. vídeo pronto do acervo: trocar trecho e texto da tela
const vp=dados.videos.find(v=>v.trecho);
if(vp){await abrir(vp.id);await p.waitForTimeout(1500);ok(await p.isVisible('#fv-tela'),'texto da tela não aparece no vídeo pronto');
  ok((await p.inputValue('#fv-topo')).length>5,'texto da tela veio vazio');
  await p.screenshot({path:O+'6-video-pronto.png'});
  await p.click('#fv-trecho');await p.waitForSelector('#tr-dlg:not([hidden]) .av-t');await p.waitForTimeout(400);await p.screenshot({path:O+'7-trocar-trecho.png'});
  const outro=await p.$('#tr-grade .av-t:not(.atual)');if(outro){await outro.click();await p.waitForTimeout(800);
   const pv=reg.puts.find(c=>c.startsWith('semana/pedidos-video/'));ok(pv&&JSON.parse(reg.arquivos[pv]).trecho,'pedido de trocar trecho não gravado');ok(await p.isVisible('#fv-montando'),'aviso de montando não aparece');}
  await p.fill('#fv-topo','Texto novo *teste*');await p.click('#fv-montar');await p.waitForTimeout(800);
  const pv2=reg.puts.filter(c=>c.startsWith('semana/pedidos-video/')).pop();ok(pv2&&JSON.parse(reg.arquivos[pv2]).tela.topo==='Texto novo *teste*','pedido de texto da tela não gravado');}
// 6. vídeo para gravar leva a Seus vídeos
const vg=dados.videos.find(v=>!v.arquivo&&!/^Fala \(1 min/.test(v.roteiro));
await abrir(vg.id);ok(await p.isVisible('#rt-acervo'),'botão Subir gravação não aparece');ok(await p.isVisible('#rt-leg'),'legenda do vídeo para gravar não aparece');
await p.screenshot({path:O+'8-para-gravar.png',fullPage:true});
await p.click('#rt-acervo');await p.waitForTimeout(800);ok(!(await aberto())&&(await p.isVisible('#sec-videos'))&&p.url().includes('#acervo/videos'),'Subir gravação não levou ao Acervo');
console.log(JSON.stringify({modo,falhas,er}));await b.close();})();
