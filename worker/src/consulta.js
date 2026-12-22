// 18/12 (Diego): a tela Consulta anda ao longo do dia.
// GET /consulta devolve:
//  - ptax: os boletins do dia do Banco Central (1ª a 4ª parcial, por volta de 10h, 11h, 12h e 13h, e a PTAX final)
//    para dólar e euro, mais a PTAX final do dia útil anterior (para a variação);
//  - radar: EWZ, EEM, DXY, Treasury 10 anos e Nasdaq futuro, com o preço do momento.
// O app lê isto a cada minuto com a tela aberta; o servidor guarda a resposta por pouco tempo para não pedir
// a mesma coisa à fonte para cada celular. Sem resposta, o app continua com os números da manhã (hoje.json).
// A resposta não diz o nome da fonte (Diego 16/12 e 18/12: fontes e horários não aparecem no app).

const OLINDA = 'https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoMoedaPeriodo(moeda=@moeda,dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)';
export const RADAR = { ewz: 'EWZ', eem: 'EEM', dxy: 'DX-Y.NYB', ust10: '%5ETNX', nqf: 'NQ%3DF' };
// taxa de juros (Treasury) se lê em pontos, não em %: a manhã também não mostra variação
const SEM_VARIACAO = { ust10: true };

const num = (x) => { x = +x; return isFinite(x) && x > 0 ? x : null; };
function brDia(agora) { return new Date(agora.getTime() - 3 * 3600e3).toISOString().slice(0, 10); }
function mdY(iso) { const [a, m, d] = iso.split('-'); return m + '-' + d + '-' + a; }
function menosDias(iso, n) { return new Date(Date.parse(iso + 'T12:00:00Z') - n * 864e5).toISOString().slice(0, 10); }

// Boletins de um dia e PTAX final do dia útil anterior, a partir da lista do período (formato do BC).
export function montarPtax(valores, dia) {
  const lista = (valores || []).filter((v) => v && num(v.cotacaoVenda) && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(v.dataHoraCotacao || ''));
  const doDia = lista.filter((v) => v.dataHoraCotacao.slice(0, 10) === dia).sort((a, b) => a.dataHoraCotacao < b.dataHoraCotacao ? -1 : 1);
  const finaisAntes = lista.filter((v) => v.dataHoraCotacao.slice(0, 10) < dia && /fechamento/i.test(v.tipoBoletim || '')).sort((a, b) => a.dataHoraCotacao < b.dataHoraCotacao ? -1 : 1);
  const ant = finaisAntes[finaisAntes.length - 1];
  let parcial = 0;
  const boletins = doDia.map((v) => {
    const final = /fechamento/i.test(v.tipoBoletim || '');
    if (!final) parcial++;
    return { tipo: final ? 'final' : 'parcial', n: final ? null : parcial, venda: +v.cotacaoVenda, compra: num(v.cotacaoCompra), hora: v.dataHoraCotacao.slice(11, 16) };
  });
  return { boletins, anterior: ant ? { venda: +ant.cotacaoVenda, dia: ant.dataHoraCotacao.slice(0, 10) } : null };
}

export async function ptaxMoeda(moeda, dia, fetcher) {
  const u = OLINDA + "?@moeda='" + moeda + "'&@dataInicial='" + mdY(menosDias(dia, 10)) + "'&@dataFinalCotacao='" + mdY(dia) + "'&$format=json&$top=200";
  const r = await fetcher(u, { headers: { Accept: 'application/json', 'User-Agent': 'spot-avisos' } });
  if (!r.ok) throw new Error('bc ' + r.status);
  return montarPtax(((await r.json()) || {}).value, dia);
}

// estado do pregão do ativo: 'aberto' (dentro do horário normal), 'fechou' (já negociou hoje e encerrou) ou 'antes'
export function montarRadar(id, meta, agora) {
  const v = num(meta && meta.regularMarketPrice);
  if (!v) return null;
  const seg = agora.getTime() / 1000, reg = ((meta.currentTradingPeriod || {}).regular) || {};
  const t = +meta.regularMarketTime || 0;
  let estado = 'antes';
  if (reg.start && reg.end && seg >= reg.start && seg < reg.end) estado = 'aberto';
  else if (reg.start && t >= reg.start) estado = 'fechou';
  const ant = num(meta.chartPreviousClose) || num(meta.previousClose);
  const pct = SEM_VARIACAO[id] ? null : (isFinite(+meta.regularMarketChangePercent) && meta.regularMarketChangePercent !== undefined ? +meta.regularMarketChangePercent : (ant ? (v / ant - 1) * 100 : null));
  return { id, valor: v, variacaoPct: pct == null ? null : Math.round(pct * 100) / 100, estado, t };
}

async function radarItem(id, fetcher, agora) {
  const r = await fetcher('https://query1.finance.yahoo.com/v8/finance/chart/' + RADAR[id] + '?range=1d&interval=15m', { headers: { 'User-Agent': 'Mozilla/5.0 (spot-avisos)', Accept: 'application/json' } });
  if (!r.ok) throw new Error('radar ' + r.status);
  const j = await r.json();
  return montarRadar(id, (((j || {}).chart || {}).result || [])[0] ? j.chart.result[0].meta : null, agora);
}

// tempo que a resposta vale: 2 min no pregão (as parciais saem de hora em hora, o radar anda), 15 min fora
export function validadeConsulta(agora = new Date()) {
  const b = new Date(agora.getTime() - 3 * 3600e3), w = b.getUTCDay(), m = b.getUTCHours() * 60 + b.getUTCMinutes();
  if (w === 0 || w === 6) return 1800;
  return m >= 9 * 60 + 30 && m <= 18 * 60 + 30 ? 120 : 900;
}

export async function montarConsulta(agora = new Date(), fetcher = fetch, dia = null) {
  const d = dia && /^\d{4}-\d{2}-\d{2}$/.test(dia) ? dia : brDia(agora);
  const tarefas = [ptaxMoeda('USD', d, fetcher), ptaxMoeda('EUR', d, fetcher)];
  const ids = dia ? [] : Object.keys(RADAR);
  ids.forEach((id) => tarefas.push(radarItem(id, fetcher, agora)));
  const r = await Promise.allSettled(tarefas);
  const ok = (i) => r[i].status === 'fulfilled' ? r[i].value : null;
  return {
    dia: d,
    ptax: { USD: ok(0), EUR: ok(1) },
    radar: ids.map((id, i) => ok(i + 2)).filter(Boolean),
    em: agora.toISOString()
  };
}

// uma resposta guardada por isolado do servidor, por dia pedido
const guardado = new Map();
export async function consultaGuardada(agora = new Date(), fetcher = fetch, dia = null) {
  const k = dia || 'hoje', g = guardado.get(k);
  const val = dia ? 3600 : validadeConsulta(agora);
  if (g && agora.getTime() - g.t < val * 1000) return g.v;
  const v = await montarConsulta(agora, fetcher, dia);
  if (v.ptax.USD || v.radar.length) { guardado.set(k, { t: agora.getTime(), v }); if (guardado.size > 40) guardado.delete(guardado.keys().next().value); }
  return v;
}
export function limparConsulta() { guardado.clear(); }
