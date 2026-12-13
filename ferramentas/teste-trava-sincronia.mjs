// A trava de tom existe em três lugares (robôs em Python, app e servidor de avisos). Este teste garante que dão o mesmo resultado.
// Uso: node ferramentas/teste-trava-sincronia.mjs
import { execFileSync } from 'child_process';
import { createRequire } from 'module';
import { proibido as doServidor, liberado } from '../worker/src/trava.js';
const require = createRequire(import.meta.url);
globalThis.window = globalThis; require('../app/lib/dados.js');
const doApp = globalThis.SpotDados.proibido;
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok ' : 'FALHA ') + m); if (!c) falhas++; };
const TEXTOS = [
  ['O dólar vai subir amanhã', true], ['Use ACC para antecipar', true], ['Liquidação em D+2', true], ['Câmbio sem tarifa', true],
  ['Feche o câmbio com a Mesa', true], ['hora de fechar câmbio', true], ['com certeza cai', true], ['retorno garantido', true],
  ['Tarifas de importação dos EUA sobem', false], ['O dólar subiu 0,5% hoje', false], ['Fale com a Mesa para assessorar você na sua operação.', false],
  ['O Copom manteve a Selic em 13,75%', false], ['O dólar pode subir se o payroll vier forte', false], ['Fechamento do câmbio às 17h', false],
  ['*ACC*', true], ['tarifa bancária', true], ['O IPCA veio em 0,36%', false]
];
const py = JSON.parse(execFileSync('python3', ['-c', 'import json,sys; sys.path.insert(0,"ferramentas"); from conferir_texto import problemas; print(json.dumps([bool(problemas(t, "texto")) for t in json.load(sys.stdin)]))'], { input: JSON.stringify(TEXTOS.map((x) => x[0])) }).toString());
TEXTOS.forEach(([t, esperado], i) => {
  const a = doApp(t), s = doServidor(t).length > 0, p = py[i];
  ok(a === esperado && s === esperado && p === esperado, `"${t}": app ${a}, servidor ${s}, robôs ${p} (esperado ${esperado})`);
});
ok(!liberado({ titulo: 'x', texto: 'y', bloqueio: ['cita produto'] }), 'texto com bloqueio não vira aviso');
ok(liberado({ titulo: 'Use ACC', texto: 'y', validado: { em: 'x' } }), 'texto validado pelo Diego vira aviso');
console.log('falhas: ' + falhas); process.exit(falhas ? 1 : 0);
