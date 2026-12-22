// 21/12 (Diego): o @ não aceita palavrão, no servidor (vale para a loja e para a versão de teste). Números, ponto e _
// seguem valendo, nome de verdade não é barrado e nenhum @ que já existe é apagado. Rodar: node ferramentas/teste-arroba.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { tratar } from '../worker/src/index.js';
import { limparArroba } from '../worker/src/conta.js';
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const N = globalThis.SpotNome, lim = (t) => t.trim().split(/\s+/);
const BONS = lim(`puti putin cunha anacunha marcuss lucuta curt.silva cuca_br cusi10 picanco ana.pica pinto10 pau.gasol rola.saad phuc fukuda kuku porras.lima deputado
  computador reputacao disputa amputado marcusvinicius focus.cambio cutelo circuito percurso acucar cubatao sefora josefo josefonseca joseferreira boceto crl.silva tnc.exportacao krl_brasil joao10 maria_1985
  ana.b 4irmaos 3coracoes r2d2 dolar5673 hana55 sassa analuiza canal10 consulta bicharada assisoliveira amerdal merdan.k conta.usd importadora.sul jose.dputo`.replace(' jose.dputo', ''));
ok(BONS.every((a) => limparArroba(a) === a || a.length < 3), 'os exemplos bons são @ válidos: ' + JSON.stringify(BONS.filter((a) => limparArroba(a) !== a)));
ok(!BONS.some(N.arrobaFeio), BONS.length + ' @ de verdade passam; barrados por engano: ' + JSON.stringify(BONS.filter(N.arrobaFeio)));
const RUINS = lim(`puta puta10 10puta a.puta puta_br p.u.t.a p_u_t_a puuuta pu.ta put4 p0rra m3rda buceta minhabuceta bucetaa caralho carai0.caralho filhodaputa vai.tomar.no.cu vaitomarnocu cu.10 c_u_u1.cu
  c4ralho vaisefoder foda.se pqp vsf fdp fdp10 pica 1diota idiota otario fuck.you viado`);
ok(RUINS.every(N.arrobaFeio), RUINS.length + ' @ com palavrão não passam; escaparam: ' + JSON.stringify(RUINS.filter((a) => !N.arrobaFeio(a))));
const mapa = new Map(), KV = { get: async (k, t) => { const v = mapa.get(k); return v == null ? null : t === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => { mapa.set(k, String(v)); }, delete: async (k) => { mapa.delete(k); }, list: async () => ({ keys: [], list_complete: true }) };
const post = async (r, b) => { const x = await tratar(new Request('https://x' + r, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }), { INSCRICOES: KV }); return [x.status, await x.json()]; };
const K1 = 'a'.repeat(64), K2 = 'b'.repeat(64);
let [st, j] = await post('/conta/arroba/ver', { arroba: 'puta10' }); ok(st === 200 && j.livre === false && j.motivo === 'palavra' && !j.sugestoes.length, 'ver: não está livre e não sugere variação do palavrão');
[st, j] = await post('/conta/arroba/reservar', { arroba: 'Puta_', chave: K1 }); ok(st === 409 && j.erro === 'ocupado' && j.motivo === 'palavra' && !mapa.has('arroba:puta'), 'reservar: recusa com a resposta que o app da loja já entende');
[st, j] = await post('/conta/arroba/reservar', { arroba: 'puti', chave: K1 }); ok(st === 200 && mapa.has('arroba:puti'), 'puti é reservado');
// quem já tinha
await post('/conta/arroba/reservar', { arroba: 'temporario', chave: K2 }); mapa.set('arroba:puta', mapa.get('arroba:temporario')); mapa.delete('arroba:temporario');
[st, j] = await post('/conta/arroba/ver', { arroba: 'puta', chave: K2 }); ok(j.livre && j.seu, '@ antigo continua do dono');
[st] = await post('/conta/arroba/reservar', { arroba: 'puta', chave: K2 }); ok(st === 200 && mapa.has('arroba:puta'), 'e não é apagado nem recusado para ele');
[st, j] = await post('/conta/arroba/reservar', { arroba: 'puta', chave: K1 }); ok(st === 409, 'outra pessoa não pega');
// o contador da publicação não mostra nenhum @
const f = path.join(os.tmpdir(), 'arrobas-teste.json'); fs.writeFileSync(f, JSON.stringify([{ name: 'arroba:puta' }, { name: 'arroba:ana.b' }]));
const s = execFileSync('node', [new URL('./contar_arrobas.mjs', import.meta.url).pathname, f]).toString(); ok(/@ reservados: 2 · na trava de palavrão: 1/.test(s) && !/puta|ana/.test(s), 'contador: só números (' + s.trim() + ')');
console.log(falhas ? falhas + ' FALHA(S)' : 'tudo ok'); process.exit(falhas ? 1 : 0);
