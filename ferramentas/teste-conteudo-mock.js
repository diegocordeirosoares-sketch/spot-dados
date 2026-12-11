// GitHub simulado com o comportamento real: acima de 1 MB a API JSON manda content vazio (encoding none)
const fs=require('fs');
module.exports=async function(p,reg){
 await p.route('https://api.github.com/**',async r=>{const u=r.request().url(),m=r.request().method(),h=r.request().headers();
  // árvore do git (apagar uma pasta num commit só)
  if(u.includes('/git/')){reg.git=reg.git||[];reg.git.push(m+' '+u.split('/git/')[1]);
    if(m==='GET'&&u.includes('/git/ref/'))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({object:{sha:'c0'}})});
    if(m==='GET'&&u.includes('/git/commits/'))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({tree:{sha:'t0'}})});
    if(m==='POST'&&u.endsWith('/git/trees')){const body=JSON.parse(r.request().postData());reg.apagados=(reg.apagados||[]).concat(body.tree.filter(x=>x.sha===null).map(x=>x.path));return r.fulfill({status:201,contentType:'application/json',body:JSON.stringify({sha:'t1'})});}
    if(m==='POST'&&u.endsWith('/git/commits'))return r.fulfill({status:201,contentType:'application/json',body:JSON.stringify({sha:'c1'})});
    if(m==='PATCH')return r.fulfill({status:200,contentType:'application/json',body:'{}'});}
  if(m==='DELETE'){const c=u.split('/contents/')[1];reg.deletes=reg.deletes||[];reg.deletes.push(c);if(reg.arquivos)reg.arquivos[c]=undefined;if(reg.dados)reg.dados[c]=undefined;return r.fulfill({status:200,contentType:'application/json',body:'{}'});}
  // spot-dados: pasta ig/ e arquivos do repositório local (REPO_DADOS), mais o que o teste gravou
  if(u.includes('/spot-dados/contents/')&&m==='GET'){const path=require('path');const c=decodeURIComponent(u.split('/contents/')[1].split('?')[0]);
    const raiz=process.env.REPO_DADOS||path.join(__dirname,'..');const ds=reg.dados||{};const local=path.join(raiz,c);
    if(c in ds){if(ds[c]===undefined)return r.fulfill({status:404,contentType:'application/json',body:'{}'});if(/raw/.test(h.accept||''))return r.fulfill({status:200,contentType:'application/octet-stream',body:ds[c]});return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({sha:'sha-novo-'+c,content:ds[c].toString('base64'),encoding:'base64'})});}
    if(fs.existsSync(local)&&fs.statSync(local).isFile()){if(/raw/.test(h.accept||''))return r.fulfill({status:200,contentType:'application/octet-stream',body:fs.readFileSync(local)});return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({sha:'sha-'+c,content:fs.readFileSync(local).toString('base64'),encoding:'base64'})});}
    if(fs.existsSync(local)&&fs.statSync(local).isDirectory())return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(fs.readdirSync(local).map(n=>({name:n,path:c+'/'+n,type:fs.statSync(path.join(local,n)).isDirectory()?'dir':'file'})))});
    return r.fulfill({status:404,contentType:'application/json',body:'{}'});}
  if(m==='PUT'){const body=JSON.parse(r.request().postData());const c=u.split('/contents/')[1];reg.puts.push(c);const txt=Buffer.from(body.content,'base64').toString();
    reg.arquivos=reg.arquivos||{};if(u.includes('spot-edicao/'))reg.arquivos[c]=Buffer.from(body.content,'base64');if(u.includes('spot-dados/')){reg.dados=reg.dados||{};reg.dados[c]=Buffer.from(body.content,'base64');}
    if(c.startsWith('ig/')&&c.endsWith('pedido.json'))reg.pedido=JSON.parse(txt); if(c.includes('acontecimentos')&&c.endsWith('pedido.json'))reg.acont=JSON.parse(txt); if(c.includes('semana/pedidos/')&&c.endsWith('.json'))reg.ajuste=JSON.parse(txt);
    return r.fulfill({status:201,contentType:'application/json',body:'{}'});}
  if(u.includes('spot-edicao/contents/semana/prontos.json')){reg.leituras++;const b=fs.readFileSync(process.env.PRONTOS||require('path').join(__dirname,'../../spot-edicao/semana/prontos.json'));
    if(/raw/.test(h.accept||''))return r.fulfill({status:200,contentType:'application/octet-stream',body:b,headers:{'access-control-allow-origin':'*'}});
    return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(b.length>1048576?{content:'',encoding:'none',size:b.length}:{content:b.toString('base64'),encoding:'base64'})});}
  if(u.includes('spot-edicao/contents/semana/videos/')){const path=require('path');const f=path.join(path.dirname(process.env.PRONTOS||require('path').join(__dirname,'../../spot-edicao/semana/prontos.json')),'videos',u.split('/semana/videos/')[1].split('?')[0]);
    if(fs.existsSync(f))return r.fulfill({status:200,contentType:'application/octet-stream',body:fs.readFileSync(f)});}
  // acervo (spot-edicao): arquivos gravados no teste e a pasta REPO_EDICAO, se houver
  if(u.includes('spot-edicao/contents/')&&m==='GET'){const path=require('path');const c=decodeURIComponent(u.split('/contents/')[1].split('?')[0]);
    const raiz=process.env.REPO_EDICAO;const arqs=reg.arquivos||{};const local=raiz?path.join(raiz,c):null;
    if(arqs[c])return r.fulfill({status:200,contentType:'application/octet-stream',body:arqs[c]});
    if(local&&fs.existsSync(local)&&fs.statSync(local).isFile())return r.fulfill({status:200,contentType:'application/octet-stream',body:fs.readFileSync(local)});
    const nomes=new Map();Object.keys(arqs).filter(k=>k.startsWith(c+'/')).forEach(k=>{const resto=k.slice(c.length+1);const n=resto.split('/')[0];nomes.set(n,resto.includes('/')?'dir':'file');});
    if(local&&fs.existsSync(local)&&fs.statSync(local).isDirectory())fs.readdirSync(local).forEach(n=>nomes.set(n,fs.statSync(path.join(local,n)).isDirectory()?'dir':'file'));
    if(nomes.size)return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([...nomes].map(([n,t])=>({name:n,path:c+'/'+n,type:t})))});}
  if(/spot-dados(\/|$)/.test(u)&&m==='GET'&&!u.includes('/contents/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
  return r.fulfill({status:404,contentType:'application/json',body:'{}'});});
};
module.exports.cofre=async function(p){await p.evaluate(async()=>{localStorage.clear();indexedDB.deleteDatabase('spot-sessao');const enc=new TextEncoder();const sal=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const base=await crypto.subtle.importKey('raw',enc.encode('senha-teste'),'PBKDF2',false,['deriveKey']);
 const k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:sal,iterations:310000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt']);
 const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,enc.encode('github_pat_TESTE'));const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u)));
 localStorage.setItem('spot-cofre',JSON.stringify({v:1,sal:b64(sal),iv:b64(iv),ct:b64(ct)}));});};
