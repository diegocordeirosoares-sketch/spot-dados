// Trava de tom do $pot (13/12/2026). Cópia em JS da lista PROIBIDO de ferramentas/conferir_texto.py.
// A mesma lista existe em app/lib/dados.js. ferramentas/teste-trava-sincronia.mjs garante que as três dão o mesmo resultado.
// Texto que cai aqui não vira aviso no celular até o Diego validar (campo "validado" no diego.json).
export const PROIBIDO = [
  [/\b(ACC|ACE|NDF)\b/, 'cita produto (ACC, ACE, NDF)'],
  [/\bD\s?\+\s?\d\b/, 'cita prazo (D+n)'],
  [/\bsem\s+tarifas?\b|\btarifas?\s+(de\s+contrato|banc[áa]rias?|da\s+remessa|do\s+c[âa]mbio)/i, 'cita tarifa da operação'],
  [/\bfech(e|ar|a)\s+(o\s+|seu\s+|o\s+seu\s+)?c[âa]mbio\b/i, 'chamada para fechar câmbio'],
  [/\b(vai|irá|ir[aá])\s+(subir|cair|disparar|despencar|chegar\s+a)\b|\bcom\s+certeza\b|\bcertamente\b|\bgarantid[oa]\b/i, 'previsão categórica']
];
export function proibido(texto) {
  const t = String(texto || '').replace(/[*_]/g, '');
  return PROIBIDO.filter(([rx]) => rx.test(t)).map(([, nome]) => nome);
}
// texto do diego.json que pode virar aviso: sem bloqueio da trava, ou validado pelo Diego
export function liberado(t) {
  if (!t || t.validado) return true;
  if (t.bloqueio && t.bloqueio.length) return false;
  return !proibido([t.titulo, t.texto, t.resumo].join('\n')).length;
}
