// Área Contatos do gerencial (15/12/2026, pedido do Diego): quem deu o telefone no Perfil do app e marcou
// "Aceito que o Diego me procure ... para saber da minha experiência".
// POST /admin/contatos {gh}  gh = a chave do GitHub que o gerencial já usa (fica trancada no aparelho do Diego).
// O servidor pergunta ao GitHub de quem é a chave: só a do dono do repositório abre a lista.
// Nada disso vai para o repositório (que é público): a lista só existe no KV e na tela do gerencial.

export const DONO = 'diegocordeirosoares-sketch';
const MAX_FALHAS_HORA = 10;

export async function donoDaChave(gh, fetcher) {
  if (typeof gh !== 'string' || gh.length < 20 || gh.length > 300 || /\s/.test(gh)) return false;
  try {
    const r = await fetcher('https://api.github.com/user', { headers: { Authorization: 'Bearer ' + gh, Accept: 'application/vnd.github+json', 'User-Agent': 'spot-avisos' } });
    if (!r.ok) return false;
    const u = await r.json();
    return !!u && typeof u.login === 'string' && u.login.toLowerCase() === DONO;
  } catch (e) { return false; }
}

// só quem autorizou E tem telefone; quem desmarcou ou tirou o telefone não aparece
export function contatoDe(c) {
  if (!c || !c.contato || !c.contato.sim || !c.telefone) return null;
  return { apelido: c.apelido || '', email: c.email || '', telefone: c.telefone, autorizouEm: c.contato.em || null, criadaEm: c.criadaEm || null };
}

export async function listarContatos(b, env, ip, fetcher) {
  const lim = 'lim:adm:' + (ip || 'sem-ip');
  const falhas = +(await env.INSCRICOES.get(lim)) || 0;
  if (falhas >= MAX_FALHAS_HORA) return [{ erro: 'espere' }, 429];
  if (!(await donoDaChave(b && b.gh, fetcher))) {
    await env.INSCRICOES.put(lim, String(falhas + 1), { expirationTtl: 3600 });
    return [{ erro: 'chave' }, 401];
  }
  const nomes = [];
  let cursor;
  do {
    const r = await env.INSCRICOES.list({ prefix: 'conta:', cursor });
    r.keys.forEach((k) => nomes.push(k.name));
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  const contatos = [];
  for (let i = 0; i < nomes.length; i += 20) {
    const lote = await Promise.all(nomes.slice(i, i + 20).map((n) => env.INSCRICOES.get(n, 'json').catch(() => null)));
    lote.forEach((c) => { const x = contatoDe(c); if (x) contatos.push(x); });
  }
  contatos.sort((a, b2) => String(b2.autorizouEm || '').localeCompare(String(a.autorizouEm || '')));
  return [{ contatos, contas: nomes.length, lidoEm: new Date().toISOString() }, 200];
}
