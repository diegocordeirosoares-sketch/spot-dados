// 21/12: conta quantos @ reservados cairiam na trava de palavrão (convite/nome.js). Mostra só números, nunca o @.
// Uso (worker.yml): node ferramentas/contar_arrobas.mjs lista-do-kv.json
import fs from 'node:fs';
import '../convite/nome.js';
let l = null; try { l = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); } catch (e) {}
if (!Array.isArray(l)) { console.log('não consegui ler a lista de @'); process.exit(1); }
const n = l.map((x) => String(x.name || '').replace(/^arroba:/, ''));
console.log('@ reservados: ' + n.length + ' · na trava de palavrão: ' + n.filter((a) => globalThis.SpotNome.arrobaFeio(a)).length);
