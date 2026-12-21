// 21/12 (Diego): aviso "menor/maior valor em 3 meses" (PTAX do dia). A regra do recorde é a mesma do app
// (app-previa/lib/caro-barato.js); ferramentas/teste-caro-barato.mjs confere que as duas dão igual.
// SÓ PARA A VERSÃO DE TESTE: quem usa o app da loja não tem o cartão que o aviso abre e não recebe (ver index.js).
// pontos: [{ d: 'AAAA-MM-DD', v: PTAX de venda }] em ordem de data (historico/ano.json)
export const JANELA = 63;      // dias úteis: 3 meses
export const INTERVALO = 21;   // dias úteis: no máximo um aviso de cada tipo por mês
export function limpos(p) { return (Array.isArray(p) ? p : []).filter(function (x) { return x && /^\d{4}-\d{2}-\d{2}$/.test(x.d) && x.v > 1; }); }
// 'menor' ou 'maior' quando o dia passa de todos os 63 dias úteis anteriores; senão null
export function recorde(p, i) {
  if (!(i >= JANELA) || !p[i]) return null;
  var min = Infinity, max = -Infinity;
  for (var k = i - JANELA; k < i; k++) { if (p[k].v < min) min = p[k].v; if (p[k].v > max) max = p[k].v; }
  return p[i].v < min ? 'menor' : p[i].v > max ? 'maior' : null;
}
// est: { dia: último dia conferido, menor: dia do último aviso, maior: idem }. Devolve o estado novo e, se for o caso, o aviso.
export function conferirCaro(pontos, est, hoje) {
  const p = limpos(pontos), i = p.length - 1, e = est || {};
  if (i < 0 || p[i].d !== hoje || e.dia === hoje) return null; // a PTAX de hoje ainda não chegou, ou já foi conferida
  const novo = { ...e, dia: hoje }, tipo = recorde(p, i);
  if (!tipo) return { est: novo, aviso: null };
  const antes = e[tipo] ? p.filter((x) => x.d > e[tipo]).length : Infinity; // dias úteis desde o último aviso deste tipo
  if (antes < INTERVALO) return { est: novo, aviso: null };
  novo[tipo] = hoje;
  return { est: novo, aviso: { tipo, dia: hoje, corpo: 'Cheguei a R$ ' + p[i].v.toFixed(3).replace('.', ',') + ', meu ' + tipo + ' valor em 3 meses. Veja no gráfico.' } };
}
// 21/12: historico/ano.json às vezes chega horas depois. Quem falta (a PTAX final de hoje e a do dia útil anterior) vem do
// Banco Central, por montarPtax (consulta.js). Parcial não entra; a lista guardada tem preferência.
export function completar(pontos, ptax, hoje) {
  const p = limpos(pontos), u = ptax || {}, f = (u.boletins || []).find((b) => b.tipo === 'final');
  const novos = limpos([u.anterior && { d: u.anterior.dia, v: u.anterior.venda }, f && { d: hoje, v: f.venda }]);
  novos.forEach((x) => { if (p.length && x.d > p[p.length - 1].d) p.push(x); });
  return p;
}
