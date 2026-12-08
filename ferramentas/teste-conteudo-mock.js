// GitHub simulado com o comportamento real: acima de 1 MB a API JSON manda content vazio (encoding none)
const fs=require('fs');
module.exports=async function(p,reg){
 await p.route('https://api.github.com/**',async r=>{const u=r.request().url(),m=r.request().method(),h=r.request().headers();
  if(m==='PUT'){const body=JSON.parse(r.request().postData());const c=u.split('/contents/')[1];reg.puts.push(c);const txt=Buffer.from(body.content,'base64').toString();
    if(c.startsWith('ig/')&&c.endsWith('pedido.json'))reg.pedido=JSON.parse(txt); if(c.includes('acontecimentos')&&c.endsWith('pedido.json'))reg.acont=JSON.parse(txt); if(c.includes('semana/pedidos/'))reg.ajuste=JSON.parse(txt);
    return r.fulfill({status:201,contentType:'application/json',body:'{}'});}
  if(u.includes('spot-edicao/contents/semana/prontos.json')){reg.leituras++;const b=fs.readFileSync(process.env.PRONTOS||require('path').join(__dirname,'../../spot-edicao/semana/prontos.json'));
    if(/raw/.test(h.accept||''))return r.fulfill({status:200,contentType:'application/octet-stream',body:b,headers:{'access-control-allow-origin':'*'}});
    return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(b.length>1048576?{content:'',encoding:'none',size:b.length}:{content:b.toString('base64'),encoding:'base64'})});}
  if(u.includes('spot-edicao/contents/semana/videos/')){const path=require('path');const f=path.join(path.dirname(process.env.PRONTOS||require('path').join(__dirname,'../../spot-edicao/semana/prontos.json')),'videos',u.split('/semana/videos/')[1].split('?')[0]);
    if(fs.existsSync(f))return r.fulfill({status:200,contentType:'application/octet-stream',body:fs.readFileSync(f)});}
  if(/spot-dados(\/|$)/.test(u)&&m==='GET'&&!u.includes('/contents/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
  return r.fulfill({status:404,contentType:'application/json',body:'{}'});});
};
module.exports.cofre=async function(p){await p.evaluate(async()=>{localStorage.clear();indexedDB.deleteDatabase('spot-sessao');const enc=new TextEncoder();const sal=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const base=await crypto.subtle.importKey('raw',enc.encode('senha-teste'),'PBKDF2',false,['deriveKey']);
 const k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:sal,iterations:310000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt']);
 const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,enc.encode('github_pat_TESTE'));const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u)));
 localStorage.setItem('spot-cofre',JSON.stringify({v:1,sal:b64(sal),iv:b64(iv),ct:b64(ct)}));});};
