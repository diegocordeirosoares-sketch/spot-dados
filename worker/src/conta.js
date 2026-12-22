// Perfil do $pot (07/12/2026, pedido do Diego): entrar com e-mail e código de 6 dígitos, sem senha.
// - /conta/codigo  {email, aceite}  manda o código por e-mail (Resend) e guarda só o resumo (hash) por 10 min
// - /conta/entrar  {email, codigo}  confere (até 5 tentativas) e devolve uma chave do aparelho (token)
// - /conta/ler     {token}          devolve o perfil guardado
// - /conta/salvar  {token, apelido, telefone, dados}  grava (dados = preferências do app, até 12 KB)
// - /conta/sair    {token}          esquece este aparelho
// - /conta/apagar  {token}          apaga a conta inteira e todos os aparelhos ligados a ela
// Sem senha, não existe "esqueci a senha". O código só é pedido no primeiro cadastro, num celular novo ou depois
// de "Sair": o acesso fica salvo no celular e se renova sozinho a cada uso.
// Guardado no KV INSCRICOES: conta:<sha do e-mail>, tok:<sha do token>, cod:<sha do e-mail>, lim:*.
// 18/12 (Diego): o @ de cada pessoa é único. Sem precisar de e-mail, cada aparelho tem uma chave secreta (64 letras)
// e o servidor guarda arroba:<@> = {h: sha da chave, em}. Só quem tem a chave troca ou solta aquele @.
// - /conta/arroba/ver       {arroba, chave?}          livre? (e até 3 sugestões livres se não estiver)
// - /conta/arroba/reservar  {arroba, chave, antiga?}  reserva para o aparelho e solta o @ anterior dele
// - /conta/arroba/soltar    {arroba, chave}           devolve o @
// 22/12 (Diego): com e-mail confirmado, o @ é da CONTA, não do aparelho: arroba:<@> ganha c = conta dona, e a conta
// guarda arr = {a, k}. O servidor é quem manda: ler, entrar e salvar sempre devolvem em dados['spot-arroba'] o @ da
// conta, e um aparelho sem @ não apaga mais o @ dos outros. O apelido escrito pelo app nunca prova que o @ é de alguém:
// só liga quem mandar a chave que reservou. Vale para o app da loja sem mexer nele.
// 22/12 (Diego): uma troca de @ a cada 14 dias, e o antigo fica guardado para a pessoa nesse prazo (arroba:<antigo> ganha
// ate e o KV o apaga sozinho no fim). Voltar para o antigo pode sempre. Só vale para quem manda regra: 14 (versão de
// teste): o app da loja não sabe explicar o prazo e segue como antes até ser atualizado.
// - /conta/email/codigo     {token, email}            manda um código para o e-mail NOVO
// - /conta/email/trocar     {token, codigo}           confere e muda a conta inteira para ele; os aparelhos seguem dentro
// (O KV é eventual: dois pedidos do mesmo @ no mesmo segundo, em lugares diferentes, podem passar os dois. Para um
// app deste tamanho serve; se crescer muito, trocar por um Durable Object.)

// a regra de palavrão é a mesma do convite e do Perfil, no mesmo arquivo; ele cria globalThis.SpotNome
import '../../convite/nome.js';
const SpotNome = globalThis.SpotNome;
export const VERSAO_TERMOS = '2026-12-07';
const DIA_MS = 86400e3;
const VIDA_TOKEN = 180 * 86400; // segundos
const MAX_ENVIOS_DIA = 90; // o plano grátis do Resend manda 100 por dia
const te = new TextEncoder();

async function sha(txt) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(txt)));
  return Array.from(h).map((x) => x.toString(16).padStart(2, '0')).join('');
}
function aleatorio(n) {
  const b = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(b).map((x) => x.toString(16).padStart(2, '0')).join('');
}
export function limparEmail(e) {
  e = String(e || '').trim().toLowerCase();
  return e.length <= 120 && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e) ? e : null;
}
export function limparApelido(a) {
  a = String(a || '').trim().replace(/^@+/, '').replace(/\s+/g, ' ');
  if (!a) return '';
  return a.slice(0, 24).replace(/[<>"'`\\]/g, '');
}
// mesma regra do app (app/lib/spot-perfil.js): 3 a 20 letras a-z, 0-9, ponto e sublinhado
export function limparArroba(a) {
  a = String(a || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^@+/, '').replace(/\s+/g, '.').replace(/[^a-z0-9._]/g, '')
    .replace(/[._]{2,}/g, (m) => m[0]).replace(/^[._]+/, '').slice(0, 20).replace(/[._]+$/, '');
  return /^[a-z0-9][a-z0-9._]{1,18}[a-z0-9]$/.test(a) ? a : null;
}
// nomes da marca e do Diego ficam guardados (ninguém se passa pela Mesa)
export const ARROBAS_GUARDADOS = new Set(['spot', 'pot', 'mesa', 'mesadecambio', 'mesa.de.cambio', 'mesa_de_cambio', 'mesadecambio_', 'admin', 'suporte', 'ajuda', 'oficial', 'contato', 'app', 'diegocordeiro', 'diego.cordeiro', 'diego_cordeiro', 'diegocordeirosoares', 'goldeninvest', 'golden.invest']);
// 21/12 (Diego): palavrão não vira @ novo. Quem já tinha o seu continua com ele: nenhum é apagado
// ce = conta de quem pede (com sessão). @ ligado a uma conta só é dela; sem sessão, vale a chave do aparelho
const meuArroba = (r, hk, ce) => !!r && (r.c && ce ? r.c === ce : !!hk && r.h === hk);
async function arrobaLivre(KV, a, hk, ce) {
  if (ARROBAS_GUARDADOS.has(a)) return false;
  const r = await KV.get('arroba:' + a, 'json');
  return r ? meuArroba(r, hk, ce) : !SpotNome.arrobaFeio(a);
}
const chaveValida = (k) => (typeof k === 'string' && /^[0-9a-f]{64}$/.test(k) ? k : null);
const PRAZO_ARROBA = 14 * DIA_MS;
// larga o @ antigo: na regra dos 14 dias ele fica guardado para a pessoa; senão, volta a ficar livre na hora
async function largarArroba(KV, a, r, guardar) {
  if (guardar) await KV.put('arroba:' + a, JSON.stringify({ ...r, ate: Date.now() + PRAZO_ARROBA }), { expirationTtl: PRAZO_ARROBA / 1000 });
  else await KV.delete('arroba:' + a);
}
// liga o @ à conta e larga o anterior dela
async function ligarArroba(KV, ce, c, a, k, t, guardar) {
  const ant = c.arr && c.arr.a !== a ? c.arr.a : null, r = await KV.get('arroba:' + a, 'json');
  await KV.put('arroba:' + a, JSON.stringify({ h: await sha('arroba:' + k), em: (r && r.em) || Date.now(), c: ce, t: t || (r && r.t) || undefined }));
  if (ant) { const ra = await KV.get('arroba:' + ant, 'json'); if (ra && ra.c === ce) await largarArroba(KV, ant, ra, guardar); }
  c.arr = { a, k, ...(ant && guardar ? { ant } : {}) }; c.apelido = a;
}
// confere o @ que um aparelho mandou junto dos dados. Devolve 'ligou', 'de-outra' (tem outro dono) ou ''
async function acertarArroba(KV, ce, c, dados) {
  let v = null; try { v = JSON.parse(dados['spot-arroba']); } catch (e) {}
  const a = v && v.a ? limparArroba(v.a) : null, k = v && chaveValida(v.k);
  if (!a || !k || (c.arr && c.arr.a === a && c.arr.k === k)) return '';
  const r = await KV.get('arroba:' + a, 'json');
  // sem registro: só serve para a conta que ainda não tem @ (senão é um celular atrasado mandando o @ antigo)
  if (!r) { if (c.arr || !(await arrobaLivre(KV, a, null))) return ''; await ligarArroba(KV, ce, c, a, k); return 'ligou'; }
  if (r.c ? r.c !== ce : r.h !== (await sha('arroba:' + k))) return 'de-outra';
  if (r.ate || r.h !== (await sha('arroba:' + k))) return ''; // r.ate: celular atrasado mandando o @ que já foi trocado
  if (!c.arr || c.arr.k === k) { await ligarArroba(KV, ce, c, a, k); return 'ligou'; }
  // a conta já tem o seu @ e este aparelho tinha outro, solto: fica o da conta e o solto volta a ficar livre
  if (!r.c) await KV.delete('arroba:' + a);
  return '';
}
// os dados como o app recebe: o @ é sempre o da conta. Conta sem @ não devolve a chave, para não apagar a de um aparelho
function dadosDaConta(c) {
  if (!c.dados && !c.arr) return null;
  const d = { ...(c.dados || {}) };
  if (c.arr) d['spot-arroba'] = JSON.stringify({ a: c.arr.a, k: c.arr.k }); else delete d['spot-arroba'];
  return d;
}
async function sugerirArrobas(KV, a) {
  if (SpotNome.arrobaFeio(a)) return [];
  const base = a.slice(0, 17), fim = [];
  const cand = [base + '.br', base + '_'];
  for (let i = 0; i < 4; i++) cand.push(base + (10 + (crypto.getRandomValues(new Uint8Array(1))[0] % 90)));
  for (const c of cand) {
    const x = limparArroba(c);
    if (x && x !== a && fim.indexOf(x) < 0 && (await arrobaLivre(KV, x, null))) fim.push(x);
    if (fim.length === 3) break;
  }
  return fim;
}
function limparTelefone(t) {
  t = String(t || '').replace(/[^\d+]/g, '');
  return t.length >= 10 && t.length <= 16 ? t : '';
}
function codigo6() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  return String(n).padStart(6, '0');
}
function publico(c) {
  return { email: c.email, apelido: c.apelido || '', telefone: c.telefone || '', contato: !!(c.contato && c.contato.sim), arroba: (c.arr && c.arr.a) || '', dados: dadosDaConta(c), atualizadoEm: c.atualizadoEm || null, criadaEm: c.criadaEm, aceite: c.aceite || null };
}
async function contaDoToken(env, token) {
  if (typeof token !== 'string' || token.length !== 64) return null;
  const ts = await sha(token), t = await env.INSCRICOES.get('tok:' + ts, 'json');
  if (!t || !t.c) return null;
  let c = await env.INSCRICOES.get('conta:' + t.c, 'json');
  // 22/12: a conta trocou de e-mail e este servidor ainda lê a chave antiga (o KV leva até 1 min para se espalhar)
  if (!c) { const novo = await env.INSCRICOES.get('mudou:' + t.c); if (novo) { t.c = novo; t.r = 0; c = await env.INSCRICOES.get('conta:' + novo, 'json'); } }
  if (!c) return null;
  // 13/12 (auditoria): chave de uma conta anterior (apagada e depois criada de novo com o mesmo e-mail) não vale.
  // Toda chave da conta atual foi criada (e renovada, t.r) depois de criadaEm; a da conta apagada, antes.
  // (Revisão: não usar a lista toks para isso: com o KV eventual, uma gravação atrasada deslogaria gente.)
  // chaves novas guardam a data de criação da conta (cr); as de antes de 13/12 usam a data da última renovação (r)
  const criada = Date.parse(c.criadaEm || '');
  if (criada && (t.cr != null ? t.cr !== criada : t.r && t.r < criada)) { await env.INSCRICOES.delete('tok:' + ts); return null; }
  // acesso fica salvo: cada uso renova o prazo (no máximo 1 gravação a cada 7 dias); só vence se o
  // celular ficar 180 dias sem abrir o app
  if (!t.r || Date.now() - t.r > 7 * DIA_MS) await env.INSCRICOES.put('tok:' + ts, JSON.stringify({ c: t.c, r: Date.now(), cr: criada || undefined }), { expirationTtl: VIDA_TOKEN });
  return { chave: t.c, conta: c, tokSha: ts };
}
// contador simples com prazo (KV é eventual: serve de freio, não de cofre)
async function contar(env, chave, ttl) {
  const n = +(await env.INSCRICOES.get(chave)) || 0;
  await env.INSCRICOES.put(chave, String(n + 1), { expirationTtl: ttl });
  return n + 1;
}

async function mandarEmail(env, para, subject, texto, html, fetcher) {
  const r = await fetcher('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.EMAIL_DE || 'Mesa de Câmbio <codigo@envio.mesadecambio.com.br>', to: [para], subject, text: texto, html }),
  });
  return r.status;
}
export async function enviarEmail(env, para, cod, fetcher, troca) {
  const oque = troca ? 'Seu código para confirmar o novo e-mail no app:' : 'Seu código para entrar no app:';
  const texto = (troca ? 'Seu código para confirmar o novo e-mail no $pot, da Mesa de Câmbio: ' : 'Seu código para entrar no $pot, da Mesa de Câmbio: ') + cod + '\n\nEle vale por 10 minutos. Se não foi você que pediu, é só ignorar este e-mail.\n\nMesa de Câmbio';
  const html = '<div style="font-family:Arial,sans-serif;color:#111;max-width:420px">' +
    '<p style="margin:0 0 6px;font-size:13px;color:#555">Mesa de Câmbio · $pot</p>' +
    '<p style="margin:0 0 18px;font-size:16px">' + oque + '</p>' +
    '<p style="margin:0 0 18px;font:600 34px/1 monospace;letter-spacing:8px">' + cod + '</p>' +
    '<p style="margin:0 0 6px;font-size:14px;color:#555">Ele vale por 10 minutos. Se não foi você que pediu, é só ignorar este e-mail.</p></div>';
  return mandarEmail(env, para, 'Seu código do $pot: ' + cod, texto, html, fetcher);
}
// aviso ao e-mail ANTIGO: se alguém com o celular destravado trocar o e-mail, o dono fica sabendo
function avisarTroca(env, para, fetcher) {
  const t = 'O e-mail da sua conta no $pot, da Mesa de Câmbio, acabou de ser trocado por outro. A partir de agora, este endereço não entra mais nela.';
  const n = 'Se não foi você, escreva para diego@mesadecambio.com.br.';
  return mandarEmail(env, para, 'O e-mail da sua conta no $pot foi trocado', t + '\n\n' + n + '\n\nMesa de Câmbio', '<div style="font-family:Arial,sans-serif;color:#111;max-width:420px"><p style="margin:0 0 6px;font-size:13px;color:#555">Mesa de Câmbio · $pot</p><p style="font-size:16px">' + t + '</p><p style="font-size:14px;color:#555">' + n + '</p></div>', fetcher);
}
const diaBR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
// manda um código e guarda só o resumo dele em chaveReg. Devolve null se foi, ou a resposta de erro
async function mandarCodigo(env, email, ip, chaveReg, sal, extra, fetcher, troca) {
  const KV = env.INSCRICOES, ce = await sha('e:' + email), ci = await sha('ip:' + (ip || '?'));
  const ant = await KV.get(chaveReg, 'json');
  if (ant && Date.now() - ant.em < 60e3) return [{ erro: 'espere', segundos: Math.ceil((60e3 - (Date.now() - ant.em)) / 1000) }, 429];
  const dia = diaBR();
  if ((+(await KV.get('lim:dia:' + dia)) || 0) >= MAX_ENVIOS_DIA) return [{ erro: 'limite-dia' }, 429];
  if ((+(await KV.get('lim:ip:' + ci)) || 0) >= 8) return [{ erro: 'limite' }, 429];
  if ((+(await KV.get('lim:em:' + ce)) || 0) >= 5) return [{ erro: 'limite' }, 429];
  const cod = codigo6();
  let st; try { st = await enviarEmail(env, email, cod, fetcher, troca); } catch (e) { st = 0; }
  if (st < 200 || st >= 300) return [{ erro: 'envio', status: st }, 502];
  await KV.put(chaveReg, JSON.stringify({ h: await sha(sal + ':' + cod), em: Date.now(), t: 0, ...extra }), { expirationTtl: 600 });
  tentativas.delete(chaveReg);
  await contar(env, 'lim:dia:' + dia, 2 * 86400);
  await contar(env, 'lim:ip:' + ci, 3600);
  await contar(env, 'lim:em:' + ce, 3600);
  return null;
}
// confere o código guardado em chaveReg. Devolve {reg} se bateu (e o código morre) ou {erro: resposta}
async function conferirCodigo(env, chaveReg, id, salDe, cod) {
  const KV = env.INSCRICOES;
  // 13/12 (auditoria): o limite de 5 tentativas era contado só no KV (ler, somar, gravar), que não é atômico:
  // palpites em paralelo passavam todos. Agora há três freios: (1) o limitador da Cloudflare por e-mail, se o
  // binding LIMITE_ENTRAR existir; (2) um contador em memória por e-mail neste servidor; (3) os erros somados
  // por e-mail durante 1 hora (antes zeravam a cada código novo).
  if (env.LIMITE_ENTRAR) { try { const r = await env.LIMITE_ENTRAR.limit({ key: 'e:' + id }); if (!r.success) return { erro: [{ erro: 'limite' }, 429] }; } catch (e) {} }
  const reg = await KV.get(chaveReg, 'json');
  if (!reg) return { erro: [{ erro: 'expirou' }, 400] };
  const mem = tentativas.get(chaveReg) || { n: 0, desde: Date.now() };
  // código novo (pedido depois da contagem começar, mesmo em outro servidor) zera a contagem deste servidor
  if (Date.now() - mem.desde > 600e3 || reg.em > mem.desde) { mem.n = 0; mem.desde = Date.now(); }
  if (++mem.n > 5) { tentativas.set(chaveReg, mem); return { erro: [{ erro: 'limite' }, 429] }; }
  tentativas.set(chaveReg, mem); if (tentativas.size > 5000) tentativas.clear();
  const errosHora = +(await KV.get('lim:ent:' + id)) || 0;
  if (errosHora >= 10) return { erro: [{ erro: 'limite' }, 429] };
  if (reg.h !== (await sha(salDe(reg) + ':' + cod))) {
    reg.t = (reg.t || 0) + 1;
    await contar(env, 'lim:ent:' + id, 3600);
    if (reg.t >= 5) { await KV.delete(chaveReg); return { erro: [{ erro: 'expirou' }, 400] }; }
    await KV.put(chaveReg, JSON.stringify(reg), { expirationTtl: 600 });
    return { erro: [{ erro: 'codigo', restam: 5 - reg.t }, 400] };
  }
  await KV.delete(chaveReg); tentativas.delete(chaveReg);
  return { reg };
}

// devolve [obj, status] ou null se a rota não é de conta
// tentativas de código por e-mail neste servidor (some quando o servidor recicla; os outros freios continuam)
const tentativas = new Map();
export async function tratarConta(path, b, env, ip, fetcher) {
  if (!path.startsWith('/conta/')) return null;
  const KV = env.INSCRICOES;

  if (path === '/conta/codigo') {
    if (!env.RESEND_API_KEY) return [{ erro: 'email-desligado' }, 503];
    const email = limparEmail(b.email); if (!email) return [{ erro: 'email' }, 400];
    if (b.aceite !== VERSAO_TERMOS) return [{ erro: 'aceite' }, 400];
    const erro = await mandarCodigo(env, email, ip, 'cod:' + (await sha('e:' + email)), email, { aceite: b.aceite }, fetcher);
    if (erro) return erro;
    return [{ ok: true }, 200];
  }

  if (path === '/conta/entrar') {
    const email = limparEmail(b.email), cod = String(b.codigo || '').replace(/\D/g, '');
    if (!email || cod.length !== 6) return [{ erro: 'codigo' }, 400];
    const ce = await sha('e:' + email);
    const cf = await conferirCodigo(env, 'cod:' + ce, ce, () => email, cod); if (cf.erro) return cf.erro;
    const reg = cf.reg;
    let c = await KV.get('conta:' + ce, 'json');
    const agora = new Date().toISOString();
    if (!c) c = { email, criadaEm: agora, toks: [] };
    c.aceite = { versao: reg.aceite || VERSAO_TERMOS, em: agora };
    const token = aleatorio(32), ts = await sha(token);
    const antigos = (c.toks || []).concat(ts);
    c.toks = antigos.slice(-10);
    if (!c.arr && c.dados) await acertarArroba(KV, ce, c, c.dados);
    for (const velho of antigos.slice(0, -10)) await KV.delete('tok:' + velho); // a chave que sai da lista morre junto
    await KV.put('conta:' + ce, JSON.stringify(c));
    await KV.put('tok:' + ts, JSON.stringify({ c: ce, r: Date.now(), cr: Date.parse(c.criadaEm) || undefined }), { expirationTtl: VIDA_TOKEN });
    return [{ ok: true, token, conta: publico(c) }, 200];
  }

  if (path.startsWith('/conta/arroba/')) {
    const ci = await sha('ip:' + (ip || '?'));
    const a = limparArroba(b.arroba);
    const k = chaveValida(b.chave);
    const hk = k ? await sha('arroba:' + k) : null;
    const s = b.token ? await contaDoToken(env, b.token) : null, ce = s ? s.chave : null; // 22/12: com sessão, o @ é da conta
    if (path === '/conta/arroba/ver') {
      // conferir enquanto a pessoa digita: freio largo por IP
      if ((+(await KV.get('lim:av:' + ci)) || 0) >= 300) return [{ erro: 'limite' }, 429];
      await contar(env, 'lim:av:' + ci, 3600);
      if (!a) return [{ ok: true, valido: false, livre: false }, 200];
      const r = await KV.get('arroba:' + a, 'json'), seu = meuArroba(r, hk, ce);
      const livre = await arrobaLivre(KV, a, hk, ce), palavra = !livre && !r && SpotNome.arrobaFeio(a);
      return [{ ok: true, valido: true, arroba: a, livre, seu, ...(palavra ? { motivo: 'palavra' } : {}), sugestoes: livre ? [] : await sugerirArrobas(KV, a) }, 200];
    }
    if (!k) return [{ erro: 'chave' }, 400];
    if (!a) return [{ erro: 'arroba' }, 400];
    if (path === '/conta/arroba/reservar') {
      if ((+(await KV.get('lim:ar:' + ci)) || 0) >= 20) return [{ erro: 'limite' }, 429];
      await contar(env, 'lim:ar:' + ci, 3600);
      if (!(await arrobaLivre(KV, a, hk, ce))) return [{ erro: 'ocupado', ...(SpotNome.arrobaFeio(a) ? { motivo: 'palavra' } : {}), arroba: a, sugestoes: await sugerirArrobas(KV, a) }, 409];
      // o @ de agora: o da conta ou, sem conta, o que este aparelho tinha sozinho
      const regra = b.regra === 14, atual = s && s.conta.arr ? s.conta.arr.a : limparArroba(b.antiga);
      const ra = atual && atual !== a ? await KV.get('arroba:' + atual, 'json') : null, trocando = meuArroba(ra, hk, ce);
      const r = await KV.get('arroba:' + a, 'json'), volta = !!(r && r.ate);
      if (regra && trocando && !volta && ra.t && Date.now() - ra.t < PRAZO_ARROBA) return [{ erro: 'prazo', dias: Math.ceil((PRAZO_ARROBA - (Date.now() - ra.t)) / DIA_MS), arroba: atual }, 409];
      const t = trocando ? (volta ? ra.t : Date.now()) : r && r.t, guardar = regra && trocando && !volta;
      if (s) {
        const kc = s.conta.arr ? s.conta.arr.k : k;
        await ligarArroba(KV, ce, s.conta, a, kc, t, guardar);
        if (trocando && !ra.c) await largarArroba(KV, atual, ra, guardar);
        s.conta.atualizadoEm = new Date().toISOString();
        await KV.put('conta:' + ce, JSON.stringify(s.conta));
        return [{ ok: true, arroba: a, chave: kc }, 200];
      }
      if (!r || r.ate || trocando) await KV.put('arroba:' + a, JSON.stringify({ h: hk, em: (r && r.em) || Date.now(), c: (r && r.c) || undefined, t: t || undefined }));
      // o que é de uma conta só muda pela conta
      if (trocando && !ra.c) await largarArroba(KV, atual, ra, guardar);
      return [{ ok: true, arroba: a }, 200];
    }
    if (path === '/conta/arroba/soltar') {
      const r = await KV.get('arroba:' + a, 'json');
      if (r && !r.c && r.h === hk) await KV.delete('arroba:' + a);
      return [{ ok: true }, 200];
    }
    return [{ erro: 'não encontrado' }, 404];
  }

  const s = await contaDoToken(env, b.token);
  if (!s) return [{ erro: 'sessao' }, 401];

  if (path === '/conta/ler') {
    // contas de antes de 22/12: se os dados guardados trazem a chave que reservou o @, ele passa a ser da conta
    if (!s.conta.arr && s.conta.dados && (await acertarArroba(KV, s.chave, s.conta, s.conta.dados)) === 'ligou') await KV.put('conta:' + s.chave, JSON.stringify(s.conta));
    return [{ ok: true, conta: publico(s.conta) }, 200];
  }

  if (path === '/conta/salvar') {
    const c = s.conta; let arr = '';
    if ('apelido' in b) c.apelido = limparApelido(b.apelido);
    if ('telefone' in b) c.telefone = limparTelefone(b.telefone);
    // 07/12 (Diego): consentimento opcional para o Diego ligar e saber da experiência no app (só com telefone)
    if ('contato' in b) c.contato = b.contato && c.telefone ? { sim: true, em: new Date().toISOString() } : { sim: false, em: new Date().toISOString() };
    if (!c.telefone && c.contato && c.contato.sim) c.contato = { sim: false, em: new Date().toISOString() };
    if ('dados' in b) {
      const txt = JSON.stringify(b.dados || null);
      if (txt.length > 12000) return [{ erro: 'grande' }, 413];
      if (b.dados && typeof b.dados === 'object') arr = await acertarArroba(KV, s.chave, c, b.dados);
      c.dados = b.dados || null;
    }
    if (c.arr) c.apelido = c.arr.a;
    c.atualizadoEm = new Date().toISOString();
    await KV.put('conta:' + s.chave, JSON.stringify(c));
    return [{ ok: true, conta: publico(c), ...(arr === 'de-outra' ? { arrobaDeOutra: true } : {}) }, 200];
  }

  if (path === '/conta/email/codigo') {
    if (!env.RESEND_API_KEY) return [{ erro: 'email-desligado' }, 503];
    const email = limparEmail(b.email); if (!email) return [{ erro: 'email' }, 400];
    if (email === s.conta.email) return [{ erro: 'mesmo-email' }, 400];
    // o código fica preso a ESTA conta e a ESTE e-mail: não serve para entrar nem para outra conta
    const erro = await mandarCodigo(env, email, ip, 'codt:' + s.chave, s.chave + ':' + email, { email }, fetcher, true);
    return erro || [{ ok: true }, 200];
  }

  if (path === '/conta/email/trocar') {
    const cod = String(b.codigo || '').replace(/\D/g, ''); if (cod.length !== 6) return [{ erro: 'codigo' }, 400];
    const velha = s.chave, cf = await conferirCodigo(env, 'codt:' + velha, 't:' + velha, (g) => velha + ':' + g.email, cod);
    if (cf.erro) return cf.erro;
    const c = s.conta, email = cf.reg.email, antigo = c.email, nova = await sha('e:' + email);
    // só quem provou que o e-mail é seu fica sabendo que ele já tem conta; nada se mistura nem se apaga
    if (await KV.get('conta:' + nova)) return [{ erro: 'email-em-uso' }, 409];
    c.email = email; c.atualizadoEm = new Date().toISOString();
    // primeiro a conta nova, por último apaga a antiga: se cair no meio, nada se perde
    await KV.put('conta:' + nova, JSON.stringify(c));
    await KV.put('mudou:' + velha, nova, { expirationTtl: 2 * 86400 });
    await KV.delete('mudou:' + nova);
    for (const t of new Set([...(c.toks || []), s.tokSha])) await KV.put('tok:' + t, JSON.stringify({ c: nova, r: Date.now(), cr: Date.parse(c.criadaEm) || undefined }), { expirationTtl: VIDA_TOKEN });
    for (const a of c.arr ? [c.arr.a, c.arr.ant].filter(Boolean) : []) {
      const r = await KV.get('arroba:' + a, 'json'); if (!r || r.c !== velha) continue;
      r.c = nova; await KV.put('arroba:' + a, JSON.stringify(r), r.ate ? { expirationTtl: Math.max(60, Math.ceil((r.ate - Date.now()) / 1000)) } : undefined);
    }
    await KV.delete('conta:' + velha);
    try { await avisarTroca(env, antigo, fetcher); await contar(env, 'lim:dia:' + diaBR(), 2 * 86400); } catch (e) {}
    return [{ ok: true, conta: publico(c) }, 200];
  }

  if (path === '/conta/sair') {
    await KV.delete('tok:' + s.tokSha);
    s.conta.toks = (s.conta.toks || []).filter((x) => x !== s.tokSha);
    await KV.put('conta:' + s.chave, JSON.stringify(s.conta));
    return [{ ok: true }, 200];
  }

  if (path === '/conta/apagar') {
    for (const t of s.conta.toks || []) await KV.delete('tok:' + t);
    await KV.delete('conta:' + s.chave);
    for (const a of s.conta.arr ? [s.conta.arr.a, s.conta.arr.ant].filter(Boolean) : []) { const r = await KV.get('arroba:' + a, 'json'); if (r && r.c === s.chave) await KV.delete('arroba:' + a); }
    return [{ ok: true, apagada: true }, 200];
  }
  return [{ erro: 'não encontrado' }, 404];
}
