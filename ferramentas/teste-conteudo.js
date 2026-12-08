// Teste do Conteúdo do gerencial (lista, foco, edição, prévia, agendar, ajuste, acontecimento). Uso: node ferramentas/teste-conteudo.js fone|pc, com servidor na raiz (python3 -m http.server 8765) e PRONTOS=caminho/do/prontos.json
const { chromium, devices } = require('playwright');const mock=require('./teste-conteudo-mock.js');
const modo=process.argv[2]||'fone';const O=(process.env.SAIDA||'/tmp/')+modo+'-';
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext(modo==='fone'?{...devices['iPhone 13']}:{viewport:{width:1366,height:900},deviceScaleFactor:1});
const p=await ctx.newPage();const er=[];const falhas=[];const ok=(c,m)=>{if(!c)falhas.push(m)};
p.on('pageerror',e=>er.push(String(e)));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))er.push(m.text())});p.setDefaultTimeout(20000);
const reg={puts:[],leituras:0};await mock(p,reg);
await p.goto('http://localhost:8765/gerencial/conteudo/');await mock.cofre(p);await p.reload();await p.evaluate(()=>localStorage.setItem('mesa-ig-v1',JSON.stringify([{id:'20261208-1500',postId:'v-2026-12-08',destinos:['reels'],n:1,video:true,quando:''},{id:'20261208-1400',postId:'2026-12-08-vespera',destinos:['feed'],n:1,quando:''}])));await p.reload();await p.waitForSelector('body.pronto');
await p.screenshot({path:O+'0-inicio.png'});
// 1. abrir a semana pede a senha uma vez
await p.click('#pr-abrir');await p.fill('#senha-in','senha-teste');await p.click('#senha-ok');
await p.waitForSelector('.it[data-id^="2026"]');await p.waitForTimeout(1500);
ok(reg.leituras===1,'semana não foi lida');
const sel=await p.$eval('.it.sel',e=>e.dataset.id);
await p.screenshot({path:O+'1-semana.png'});await p.screenshot({path:O+'1-semana-todo.png',fullPage:true});
// 2. recarrega: a semana abre sozinha, sem senha
await p.reload();await p.waitForSelector('.it[data-id^="2026"]',{timeout:15000}).catch(()=>falhas.push('semana não abriu sozinha depois de recarregar'));
ok(await p.$eval('#senha-dlg',e=>e.hidden),'pediu senha de novo');
// 3. cada item da lista abre no foco
const ids=await p.$$eval('.it',x=>x.map(e=>e.dataset.id));
for(const id of ids){await p.click(`.it[data-id="${id}"]`);await p.waitForTimeout(400);
  const t=await p.textContent('#fc-titulo');ok(t&&t.length>2,'foco vazio em '+id);
  if(id==='v-2026-12-08')ok(await p.isVisible('#fv-video'),'vídeo pronto não aparece'); else if(id.startsWith('v-'))ok(await p.isVisible('#rt-texto'),'roteiro não aparece '+id); else ok(await p.isVisible('#grande'),'slide não aparece '+id);}
// 4. carrossel da convenção: setas, arrastar, desenho
const conv=ids.find(i=>/convencao/.test(i));await p.click(`.it[data-id="${conv}"]`);await p.waitForTimeout(1200);
await p.screenshot({path:O+'2-foco.png'});
await p.click('#g-prox');await p.waitForTimeout(500);ok((await p.textContent('#g-n'))==='Slide 2 de 6','seta não passou');
await p.evaluate(()=>document.querySelector('#grande').scrollIntoView({block:'center'}));await p.waitForTimeout(200);
const bb=await (await p.$('#grande')).boundingBox();const a=await p.evaluate(()=>__post().slides[1].focoX);
await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/3);await p.mouse.down();await p.mouse.move(bb.x+bb.width/2+70,bb.y+bb.height/3+20,{steps:5});await p.mouse.up();await p.waitForTimeout(300);
const d=await p.evaluate(()=>__post().slides[1].focoX);ok(d!==a,'arrastar não moveu a foto');
await p.click('.lay >> nth=2');await p.waitForTimeout(500);ok(await p.evaluate(()=>__post().slides[1].layout)==='caixa','desenho não mudou');
await p.evaluate(()=>document.querySelector('#col-edicao').scrollIntoView());await p.waitForTimeout(300);await p.screenshot({path:O+'3-edicao.png'});
// mudança guardada: volta para outro post e retorna
await p.fill('#f-titulo','Título mudado no teste');await p.waitForTimeout(300);
await p.click(`.it[data-id="${ids[1]}"]`);await p.waitForTimeout(300);await p.click(`.it[data-id="${conv}"]`);await p.waitForTimeout(500);
ok(await p.evaluate(()=>__post().slides[1].titulo)==='Título mudado no teste','mudança perdida ao trocar de post');
ok(/mudanças suas/.test(await p.textContent(`.it[data-id="${conv}"] .chip`)),'selo de mudança não aparece');
// 5. prévia
await p.click('#bt-previa');await p.waitForSelector('#pv-dlg:not([hidden])');await p.waitForTimeout(600);await p.screenshot({path:O+'4-previa.png'});
await p.click('#pv-abas [data-v=perfil]');await p.waitForTimeout(500);await p.click('#pv-abas [data-v=stories]');await p.waitForTimeout(500);await p.click('#pv-fechar');
// 6. agendar
await p.click('#ig-post');await p.waitForSelector('#ig-dlg:not([hidden])');await p.waitForTimeout(300);
await p.screenshot({path:O+'5-agendar.png'});
await p.fill('#ig-hora','2026-12-30T19:00');await p.click('#ig-ok');await p.waitForSelector('#ig-lista .ed-item');await p.waitForTimeout(500);
ok(reg.pedido&&reg.pedido.quando==='2026-12-30T19:00:00-03:00','pedido de agendamento errado');
await p.click('#sm-atualizar');await p.waitForTimeout(1500);
ok(/Agendado/.test(await p.textContent(`.it[data-id="${conv}"] .chip`)),'selo Agendado não aparece');
// 7. pedir ajuste
await p.click(`.it[data-id="${ids[1]}"]`);await p.waitForTimeout(400);await p.click('#bt-ajuste');await p.fill('#aj-texto','teste de ajuste');await p.click('#aj-ok');await p.waitForTimeout(600);
ok(reg.ajuste&&reg.ajuste.pedido==='teste de ajuste','ajuste não gravado');ok(await p.isVisible('#fc-ajuste'),'aviso de ajuste não aparece');
// 7b. vídeo pronto: assiste e agenda
const vp=ids.find(i=>i==='v-2026-12-08');if(vp){await p.click(`.it[data-id="${vp}"]`);await p.waitForFunction(()=>document.querySelector('#fv-video').src.startsWith('blob:'),null,{timeout:15000}).catch(()=>falhas.push('vídeo pronto não carregou'));
  await p.waitForTimeout(800);await p.screenshot({path:O+'6b-video-pronto.png'});reg.pedido=null;
  await p.click('#fv-publicar');await p.waitForSelector('#ig-dlg:not([hidden])');const mv=await p.$$eval('#ig-dlg input[type=checkbox]:checked',x=>x.map(e=>e.value));ok(mv.join()==='reels','vídeo não veio marcado para Reels: '+mv);
  ok((await p.inputValue('#ig-hora'))==='2026-12-08T18:00','horário sugerido do vídeo errado');ok(/prazo e pela conta/.test(await p.inputValue('#ig-legenda')),'legenda do vídeo não veio');
  await p.screenshot({path:O+'6c-video-agendar.png'});await p.click('#ig-cancelar');}
// 8. vídeo da semana e novo vídeo
const vid=ids.find(i=>i.startsWith('v-')&&i!=='v-2026-12-08');await p.click(`.it[data-id="${vid}"]`);await p.waitForTimeout(400);await p.screenshot({path:O+'6-roteiro.png'});
await p.click('#rt-gravei');await p.waitForTimeout(400);ok(await p.isVisible('#v-canvas'),'modo vídeo não abriu');
await p.click('#nv-video');await p.waitForTimeout(300);ok(await p.isVisible('#ed-enviar'),'novo vídeo não abriu');
// 9. rascunho e novo post
await p.click('.it[data-id="rascunho"]');await p.waitForTimeout(400);ok(await p.isVisible('#grande'),'rascunho não abriu');
p.once('dialog',dl=>dl.accept());await p.click('#nv-post');await p.waitForTimeout(500);ok((await p.textContent('#fc-titulo'))==='Seu rascunho','novo post não abriu');
// 10. acontecimento
await p.click('#sm-acont');await p.fill('#ac-texto','Teste de acontecimento');await p.setInputFiles('#ac-fotos',require('path').join(__dirname,'../app/imagens/diego.jpg'));await p.click('#ac-ok');
await p.waitForSelector('#ac-dlg',{state:'hidden'});ok(reg.acont&&reg.acont.fotos.length===1,'acontecimento não gravado');
console.log(JSON.stringify({modo,sel,falhas,er}));await b.close();})();
