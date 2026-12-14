// 14/12 (Diego): o texto de EXPECTATIVA de um dado (ex.: Focus antes de sair) precisa dizer no título que é expectativa,
// para não parecer repetido com o resultado. Confere SpotDados.tituloClaro e a passagem pelo juntarDiego.
global.window = global; require('../app/lib/dados.js');
const T = SpotDados.tituloClaro; let falhas = 0;
const casos = [
  [{ tipo: 'expectativa-dado', titulo: 'Boletim Focus · 8h25', texto: '*EXPECTATIVA - Boletim Focus (8h25) - 14/12*' }, 'Boletim Focus · expectativa'],
  [{ tipo: 'expectativa-dado', titulo: 'Payroll - 10h30' }, 'Payroll · expectativa'],
  [{ tipo: 'expectativa-dado', titulo: 'IPCA (9h)' }, 'IPCA · expectativa'],
  [{ tipo: 'expectativa-dado', titulo: 'Expectativa para o IPCA' }, 'Expectativa para o IPCA'],
  [{ tipo: 'outro', titulo: 'Payroll', texto: '*EXPECTATIVA - Payroll (10h30)*' }, 'Payroll · expectativa'],
  [{ tipo: 'dado', titulo: 'Boletim Focus · resultado', texto: '*RESULTADO - Boletim Focus*' }, 'Boletim Focus · resultado'],
  [{ tipo: 'expectativa', titulo: 'Expectativa do dólar · 14/12 (8h45)', texto: '*EXPECTATIVA DO DÓLAR HOJE*' }, 'Expectativa do dólar · 14/12 (8h45)'],
  [{ tipo: 'vies', titulo: 'Viés para a abertura · 14/12', texto: '*Viés*' }, 'Viés para a abertura · 14/12'],
];
casos.forEach(([t, esp]) => { const r = T(t); const ok = r === esp; if (!ok) falhas++; console.log(ok ? 'ok' : 'FALHOU', JSON.stringify(t.titulo), '=>', JSON.stringify(r)); });
// pelo caminho real: o título que chega na tela (d.diego.textos e linha do tempo)
const hoje = SpotDados.hojeBR();
const tela = { edicao: { data: hoje }, linhaDoTempo: [] };
const dg = { versao: 1, data: hoje, textos: [casos[0][0], casos[5][0]].map((t, i) => Object.assign({ id: 'x' + i, publicadoEm: hoje + 'T08:1' + i + ':00-03:00' }, t)) };
const r = SpotDados._juntarDiego ? SpotDados._juntarDiego(tela, dg) : null;
if (r) { const tits = r.diego.textos.map(t => t.titulo); const ok = tits.includes('Boletim Focus · expectativa') && tits.includes('Boletim Focus · resultado'); if (!ok) falhas++; console.log(ok ? 'ok' : 'FALHOU', 'juntarDiego', tits); }
else { falhas++; console.log('FALHOU juntarDiego não exposto'); }
console.log('falhas:', falhas); process.exit(falhas ? 1 : 0);
