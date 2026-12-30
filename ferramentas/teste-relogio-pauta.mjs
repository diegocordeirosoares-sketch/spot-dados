// 29/12/2026 (Diego, sobre o Apple Watch: "sim também quero ver"): Agenda e Notícias do relógio seguem a mesma regra do iPhone.
// O relógio não roda o código do app, então a resposta do iPhone fica guardada em ios/TesteRelogio/esperado.json e o teste do relógio
// (ios/TesteRelogio/main.swift, no relogio.yml) exige a mesma. Aqui se confere que o arquivo guardado continua sendo o que o iPhone responde.
// Uso: node ferramentas/teste-relogio-pauta.mjs            GRAVAR=1 refaz o arquivo, depois de mudar a regra nos dois lados
import fs from 'node:fs'; import { createRequire } from 'node:module';
const req = createRequire(import.meta.url), L = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
req('../app-previa/lib/feriados.js'); req('../app-previa/lib/ordem-dia.js');
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; };
const O = globalThis.SpotOrdem, D = JSON.parse(L('ferramentas/fixtures/noticias-agenda-2026-12.json')), J = JSON.parse(L('ferramentas/juros-calendario.json')), P = L('app-previa/painel.js');
const i = P.indexOf('  function numeroN(frase) {'), numeroN = new Function(P.slice(i, P.indexOf('\n  }\n', i) + 4) + 'return numeroN;')();
const ano = l => l.filter(d => d.startsWith('2027-')), JUROS = { BR: ano(J.copom), US: ano(J.fomc), EU: ano(J.bce) };
const dia = iso => new Date(Date.parse(iso) - 108e5).toISOString().slice(0, 10), item = i => (i.hora ? i.hora + ' ' : '') + i.nome + ' ' + i.paises.join('+');

const frases = new Set(['Superávit de US$ 1,5 bilhão na semana', 'Déficit de R$ 2,3 bilhões', 'Saída líquida de US$ 320 milhões', 'Alta de 0,43% em dezembro, abaixo dos 0,50% esperados', 'Queda de 0,2%; mercado esperava alta de 0,1%',
  'Caiu para 92,2, abaixo da projeção de 102', '224 mil pedidos, acima do esperado', 'Estável, sem variação (0,0%)', 'Selic mantida em 14,75%', 'Projeção de alta de 4,1% em 2026', 'Ata sem novidade sobre os juros', '-0,3%, em linha', 'Juros de 3,50% a 3,75%']);
for (const k in D) for (const e of D[k].hoje.agenda || []) if (e.resultado && e.resultado.frase) frases.add(e.resultado.frase);
const PREGAO = 'Amanhã (30/12): último pregão do ano, com Caged, contas públicas e ata do banco central dos EUA.', feriados = {}, adiante = {};
for (let d = '2026-12-21', n = 0; d <= '2027-10-02'; d = O.soma(d, 1), n++) {
  const f = O.feriadoPerto(d); feriados[d] = f ? [f.nome, f.ini, f.fim, f.paises.join('+'), O.efeitoFeriado(f)].join('|') : '';
  if (n % 9 === 0) adiante[d] = O.adiante(d, JUROS, 99).map(x => [x.data, x.nome, x.x].join('|'));
}
const proximos = {}; for (const k in D) proximos[k] = O.proximos((D[k].diego.textos || []).filter(t => Date.parse(t.publicadoEm || t.criadoEm) <= Date.parse(D[k].em)), dia(D[k].em)).map(q => q.data + ' ' + q.itens.map(item).join('; '));
proximos.pregao = O.proximos([{ tipo: 'fechamento', texto: PREGAO, publicadoEm: '2026-12-29T17:50:00-03:00' }], '2026-12-29').map(q => q.data + ' ' + q.itens.map(item).join('; '));
const certo = JSON.stringify({ numeros: [...frases].map(f => { const q = numeroN(f); return [f, q ? q.v : '', q ? q.s : '']; }), feriados, adiante, proximos }, null, 1) + '\n';
const arq = new URL('../ios/TesteRelogio/esperado.json', import.meta.url); if (process.env.GRAVAR) fs.writeFileSync(arq, certo);
ok(fs.existsSync(arq) && fs.readFileSync(arq, 'utf8') === certo, 'a resposta do iPhone guardada para o relógio está em dia (senão: mude a regra em ios/RelogioComum/PautaRelogio.swift e rode com GRAVAR=1)');

const sw = L('ios/RelogioComum/PautaRelogio.swift'), telas = L('ios/Relogio/Telas.swift'), dados = L('ios/RelogioComum/DadosRelogio.swift'), wf = L('.github/workflows/relogio.yml');
for (const p in JUROS) ok(JUROS[p].length === 8 && JUROS[p].every(d => sw.includes('"' + d + '"')), 'juros de 2027 no relógio, ' + p);
ok(/TelaNoticias\(\)\.tag\(3\)[\s\S]{0,60}TelaAgenda\(\)\.tag\(4\)/.test(telas), 'as duas telas estão no relógio, depois do Por quê?');
for (const t of ['TelaNoticias', 'TelaAgenda']) { const a = telas.indexOf('struct ' + t + ':'), c = telas.slice(a, telas.indexOf('\n}\n', a)); ok(a > 0 && /Moldura\(titulo:/.test(c) && !/truncationMode|\.lineLimit\(1\)(?!\.minimumScaleFactor)/.test(c), t + ': tem o $pot e nada fica cortado com reticências'); }
ok(/r\.pauta = pauta/.test(dados) && /RelogioComum\/PautaRelogio\.swift/.test(L('ios/project.yml')) && /PautaRelogio\.swift/.test(wf), 'a pauta entra no dia guardado, no iPhone e no teste do Mac');
ok(!/análise|US\$ |fech(e|ar) o câmbio|tarifa|D\+\d/i.test((sw + telas).match(/"[^"\n\\]*"/g).join('\n')), 'tom: nada de análise, produto, tarifa ou prazo');
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
