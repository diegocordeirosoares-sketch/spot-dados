// 29/12/2026 (Diego: "notícias e agenda existem redundâncias"; "Aprovado"): a regra de lib/ordem-dia.js, com textos reais de dezembro.
// Uso: node ferramentas/teste-ordem-dia.mjs
import fs from 'node:fs'; import { createRequire } from 'node:module';
const req = createRequire(import.meta.url); req('../app-previa/lib/feriados.js'); req('../app-previa/lib/ordem-dia.js');
const O = globalThis.SpotOrdem, D = JSON.parse(fs.readFileSync(new URL('./fixtures/noticias-agenda-2026-12.json', import.meta.url), 'utf8'));
let falhas = 0; const ok = (c, m) => { console.log((c ? 'ok    ' : 'FALHA ') + m); if (!c) falhas++; }, igual = (a, b, m) => { a = JSON.stringify(a); b = JSON.stringify(b); ok(a === b, m + (a === b ? '' : ': ' + a + ' em vez de ' + b)); };
const dia = (n, h = '07:00') => `2026-12-${n}T${h}:00-03:00`, tx = (tipo, texto, em, titulo = '') => ({ id: tipo + em, tipo, texto, titulo, publicadoEm: em }), curto = l => l.map(q => q.data.slice(5) + ' ' + q.itens.map(i => (i.hora ? i.hora + ' ' : '') + i.nome + ' ' + i.paises.join('+')).join('; '));
// os próximos dias
igual(curto(O.proximos(D.noite28.diego.textos, '2026-12-28')), ['12-29 8h00 IGP-M BR; 9h00 Desemprego da Pnad BR', '12-30 Caged BR; Contas públicas BR'], '28/12 à noite: amanhã com a hora e quarta pelo resumo da semana');
ok(O.proximos(D.cedo.diego.textos, '2026-12-29').every(q => q.data > '2026-12-29'), 'nunca traz o próprio dia nem o que passou');
igual(curto(O.proximos([tx('fechamento', 'Amanhã (22/12): PIB dos EUA (10h30) e feriado de Natal na sexta.', dia(21, '17:50'))], '2026-12-21')), ['12-22 10h30 PIB dos EUA US'], 'feriado não vira dado: tem cartão próprio');
igual(curto(O.proximos([tx('agenda', '• Na semana: IPCA na quarta; payroll na sexta', dia(28))], '2026-12-28')), ['12-30 IPCA BR', '01-01 Payroll US'], 'na semana: cada dia com o seu dado e o seu país, também na virada do ano');
igual(O.proximos([tx('agenda', 'Sexta: dólar R$ 5,750 | PTAX R$ 5,7412', dia(21))], '2026-12-21'), [], 'o que o dólar fez na sexta passada não vira próximo dia');
igual(O.proximos([tx('fechamento', 'Amanhã: IGP-M (8h).', dia(28, '17:50'))], '2026-12-29'), [], 'o "amanhã" de ontem sai quando o dia chega');
igual(curto(O.proximos([tx('fechamento', 'Amanhã (30/12): último pregão do ano, com Caged, contas públicas e ata do banco central dos EUA.', dia(29, '17:50'))], '2026-12-29')), ['12-30 Último pregão do ano BR; Caged BR; Contas públicas BR; Ata do banco central dos EUA US'], '"com Caged" vira só Caged (29/12)');
igual(O.proximos([], '2026-12-29'), [], 'sem texto, sem próximos dias');
// o destaque
const E = (id, h, saiu) => ({ id, titulo: id, em: dia(29, h), resultado: saiu ? { frase: 'x' } : null }), de = (l, id, h) => { const r = O.destaque(l, id, dia(29, h)); return r && [r.ev.id, r.tipo, r.atrasado]; };
igual(de([E('a', '08:00'), E('b', '09:00')], 'b', '07:30'), ['b', 'dia', false], 'o dado de maior impacto fica no alto, mesmo com outro antes dele');
igual(de([E('a', '08:00'), E('b', '09:00', 1), E('c', '15:00')], 'b', '10:00'), ['c', 'proximo', false], 'depois que ele sai, o alto é do próximo');
igual(de([E('b', '09:00')], 'b', '11:00'), ['b', 'dia', true], 'passou da hora sem chegar: continua no alto, marcado como atrasado'); igual(de([E('b', '09:00')], 'b', '18:30'), null, 'de noite, o que não veio sai do alto'); igual(de([], '', '10:00'), null, 'dia sem dado');
// o feriado
const f = h => { const x = O.feriadoPerto(h); return x && [x.nome, x.ini, x.paises.join('+'), x.hoje, O.efeitoFeriado(x)]; };
igual(f('2026-12-29'), ['Ano-Novo', '2027-01-01', 'BR+US+EU+CN', false, 'Sem câmbio no Brasil e lá fora'], 'Ano-Novo uma vez só, com todos os países'); igual(f('2027-01-01').slice(0, 4), ['Ano-Novo', '2027-01-01', 'BR+US+EU+CN', true], 'no dia, diz que é hoje');
igual(f('2027-01-06'), null, 'feriado a mais de 7 dias não ocupa o segundo quadro'); igual(f('2027-01-13'), ['Martin Luther King', '2027-01-18', 'US', false, 'Crédito nos EUA pode atrasar'], 'feriado só lá fora não diz que falta câmbio aqui'); igual(f('2027-01-25').slice(0, 3), ['Ano-Novo Chinês', '2027-02-05', 'CN'], 'China com 15 dias de antecedência');
// mais adiante
const ad = O.adiante('2026-12-29', { BR: ['2027-01-27'], US: ['2027-01-27'], EU: ['2027-02-04'] }, 4, O.feriadoPerto('2026-12-29')).map(x => x.data.slice(5) + ' ' + x.nome); ok(ad.length === 4 && /Martin Luther King/.test(ad[0]) && ad[1] === '01-27 Juros: Copom e Fed' && /Juros da Europa/.test(ad[2]), 'mais adiante: feriados e juros em ordem, sem repetir o do quadro: ' + ad.join(', '));
// um dado por linha
const T = [{ id: 'e1', tipo: 'expectativa-dado', titulo: 'Expectativa · IGP-M - 29/12' }, { id: 'd1', tipo: 'dado', titulo: 'Resultado · IGP-M - 29/12' }, { id: 'e2', tipo: 'expectativa-dado', titulo: 'Expectativa · Pnad' }, { id: 'e3', tipo: 'expectativa-dado', titulo: 'Expectativa · Caged' }, { id: 'e4', tipo: 'expectativa-dado', titulo: 'Expectativa · Sem par' }, { id: 'a', tipo: 'agenda', titulo: 'Agenda do câmbio' }, { id: 'x', tipo: 'expectativa', titulo: 'Expectativa do dólar' }], EV = { e1: { id: 'v1', resultado: {} }, d1: { id: 'v1', resultado: {} }, e2: { id: 'v2' }, e3: { id: 'v3', resultado: {} } }, L = O.linhas(T, t => EV[t.id] || null);
igual(L.textos.map(t => t.id), ['d1', 'x', 'e4'], 'a lista fica com o resultado, os textos do dia e o que não tem dado na agenda'); ok(L.par.d1.id === 'e1' && L.par['ev:v3'].id === 'e3' && L.espera.v2.id === 'e2' && L.agenda.id === 'a', 'a expectativa vai para dentro do resultado, ou espera na Agenda');
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
