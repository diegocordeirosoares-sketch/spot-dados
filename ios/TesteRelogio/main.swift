// Teste das contas e leituras do Apple Watch. Roda no Mac da nuvem, sem simulador (.github/workflows/relogio.yml).
import Foundation

var falhas = 0
func ok(_ c: Bool, _ n: String) { print((c ? "ok " : "FALHOU: ") + n); if !c { falhas += 1 } }
func D(_ s: String) -> Date { Leitura.data(s)! }
func J(_ o: Any) -> Data { try! JSONSerialization.data(withJSONObject: o) }

// ---- conta
let viagem = MeuValor(["objetivo": "Viagem", "lado": "paga", "valor": 100000, "moeda": "USD", "taxaAnotada": 5.732, "anotadaEm": "2026-12-17T10:00:00-03:00", "aviso": 5.78])
let agora = D("2026-12-22T14:25:00-03:00")
var c = Conta.fazer(viagem, taxa: 5.668, agora: agora)!
ok(c.titulo == "USD 100.000 hoje" && c.simbolo == "R$" && c.numero == "566.800", "conta em dólar")
ok(c.diferenca == "R$ 6.400 a menos" && c.bom == true && c.desde == "que em 17/12", "quem paga: dólar caiu é bom")
ok(Conta.fazer(viagem, taxa: 5.66804, agora: agora)!.numero == "566.800", "a conta usa a taxa que está escrita na tela")
var rec = viagem; rec.lado = "recebe"
ok(Conta.fazer(rec, taxa: 5.668, agora: agora)!.bom == false, "quem recebe: dólar caiu é ruim")
var reais = viagem; reais.moeda = "BRL"
c = Conta.fazer(reais, taxa: 5.668, agora: agora)!
ok(c.titulo == "R$ 100.000 hoje" && c.simbolo == "USD" && c.numero == "17.643" && c.bom == true, "valor em reais compra mais dólar")
ok(Conta.fazer(viagem, taxa: 5.732, agora: agora)!.diferenca == "O mesmo", "sem diferença")
ok(Conta.fazer(viagem, taxa: 5.668, agora: D("2026-12-17T15:00:00-03:00"))!.desde == "desde as 10h00", "anotado hoje mostra a hora")
ok(Conta.fazer(MeuValor(), taxa: 5.668) == nil, "sem valor não há conta")
ok(MeuValor(["valor": -5, "aviso": 57.8, "taxaAnotada": "x", "lado": "outro"]) == MeuValor(), "dado torto vira não anotado")
ok(MeuValor(viagem.dicionario) == viagem, "o que o iPhone manda chega igual no relógio")
ok(Conta.taxaDoTexto("Dólar a R$ 5,780") == 5.78 && Conta.taxaDoTexto("Pronto. Vou te avisar") == nil, "taxa lida do aviso")
ok(Conta.noAviso(viagem, taxa: 5.78) == "Seus USD 100.000 dariam R$ 578.000.", "frase do aviso")

// ---- leitura
func taxa(_ v: String, _ e: String) -> Data { J(["USDBRL": ["bid": v, "pctChange": "0.9", "create_date": e]]) }
func serie(_ dia: String, _ p: [(String, Double)]) -> Data { J(["dia": dia, "pontos": p.map { ["em": dia + "T" + $0.0 + ":00-03:00", "valor": $0.1] as [String: Any] }]) }
let s22 = serie("2026-12-22", [("09:00", 5.652), ("12:00", 5.652), ("14:20", 5.667)])
let hoje: [String: Any] = ["edicao": ["data": "2026-12-22"], "cotacao": ["fechamentoAnterior": 5.655], "resumo": "Resumo do dia", "atualizadoEm": "2026-12-22T18:10:00-03:00",
  "agenda": [["em": "2026-12-22T12:00:00-03:00", "resultado": ["frase": "Confiança do consumidor nos EUA: 92,2"]], ["em": "2026-12-22T16:00:00-03:00", "resultado": ["frase": "Dado do futuro"]], ["em": "2026-12-22T10:00:00-03:00"]]]
func monta(_ t: Data?, _ s: Data?, _ f: Double?, _ h: [String: Any]?, _ q: Date, _ antes: DiaDoDolar? = nil, _ g: [String: Any]? = nil) -> DiaDoDolar? {
    Leitura.montar(taxa: Leitura.taxa(t), serie: Leitura.serie(s), fechamento: f, hoje: h.map(J), diego: g.map(J), antes: antes, agora: q)
}
let r = monta(taxa("5.668", "2026-12-22 14:24:40"), s22, 5.650, hoje, agora)!
ok(abs(r.variacaoPct - 0.3186) < 0.001 && r.base == 5.650, "variação contra o fechamento de ontem do servidor, não a da fonte")
ok(r.pontos.count == 4 && r.pontos.last!.valor == 5.668, "a taxa de agora fecha a linha")
ok(r.motivo?.texto == "Confiança do consumidor nos EUA: 92,2." && r.motivo?.de == 5.652, "motivo é o último dado que já saiu")
ok(r.rotuloHora(agora) == nil && r.rotuloHora(D("2026-12-22T15:00:00-03:00")) == "Taxa das 14h24", "taxa velha no pregão diz a hora")
ok(r.rotuloHora(D("2026-12-22T19:00:00-03:00")) == "Fechou às 14h24" && r.rotuloHora(D("2026-12-23T07:00:00-03:00")) == "Fechou em 22/12", "fora do pregão diz quando fechou")
ok(abs(monta(taxa("5.668", "2026-12-22 14:24:40"), s22, nil, hoje, agora)!.variacaoPct - 0.2299) < 0.001, "sem o servidor, usa o fechamento da edição")
ok(monta(taxa("6.668", "2026-12-22 14:24:40"), s22, 5.65, hoje, agora)!.valor == 5.667, "taxa que foge 3% da linha do dia não entra")
ok(monta(nil, s22, 5.65, hoje, agora)!.valor == 5.667, "sem a taxa, vale o último ponto do servidor")
ok(monta(nil, nil, nil, nil, agora, r) == r, "sem rede, fica o que estava guardado")
let sab = monta(taxa("5.649", "2026-12-23 17:59:00"), serie("2026-12-23", [("09:00", 5.65), ("17:58", 5.649)]), 5.655, ["edicao": ["data": "2026-12-23"], "resumo": "Dólar caiu 0,10%", "atualizadoEm": "2026-12-23T18:05:00-03:00"], D("2026-12-26T10:00:00-03:00"))!
ok(sab.variacaoPct < 0 && sab.motivo?.texto == "Dólar caiu 0,10%." && sab.rotuloHora(D("2026-12-26T10:00:00-03:00")) == "Fechou em 23/12", "fim de semana mostra o último pregão, com a data")
// 26/12: a fonte mexeu em 24/12, dia sem pregão; vale a edição de 23/12, com a variação publicada
let natal = monta(taxa("5.649", "2026-12-24 12:00:00"), serie("2026-12-24", [("09:00", 5.649), ("17:55", 5.649)]), 5.649,
  ["edicao": ["data": "2026-12-23"], "cotacao": ["valor": 5.649, "fechamentoAnterior": 5.655, "observadoEm": "2026-12-23T17:00:00-03:00"],
   "fechamento": ["data": "2026-12-23", "itens": [["id": "usd", "variacaoPct": -0.10]]], "resumo": "Dólar caiu 0,10%",
   "serie": [["em": "2026-12-23T09:04:00-03:00", "valor": 5.655], ["em": "2026-12-23T17:00:00-03:00", "valor": 5.649]]], D("2026-12-26T10:00:00-03:00"))!
ok(natal.variacaoPct == -0.10 && natal.pontos.count == 2 && natal.rotuloHora(D("2026-12-26T10:00:00-03:00")) == "Fechou em 23/12", "feriado mostra o último pregão, igual ao iPhone")
// 31/12: véspera sem pregão, com a fonte mexendo no próprio dia. O relógio mostrava 0,00% e "Fechou às 19h00"
let vespera = monta(taxa("5.716", "2026-12-31 19:00:00"), serie("2026-12-31", [("09:00", 5.716), ("18:55", 5.716)]), 5.716,
  ["edicao": ["data": "2026-12-30"], "cotacao": ["valor": 5.716, "fechamentoAnterior": 5.679, "observadoEm": "2026-12-30T18:00:00-03:00"],
   "serie": [["em": "2026-12-30T09:04:00-03:00", "valor": 5.677], ["em": "2026-12-30T18:00:00-03:00", "valor": 5.716]]], D("2026-12-31T21:38:00-03:00"))!
ok(abs(vespera.variacaoPct - 0.6515) < 0.001 && vespera.pontos.count == 2 && vespera.rotuloHora(D("2026-12-31T21:38:00-03:00")) == "Fechou em 30/12", "véspera de Ano-Novo mostra o último pregão")
ok(["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-31", "2027-01-01"].allSatisfy(Datas.semPregao) && !Datas.semPregao("2026-12-30") && !Datas.semPregao("2027-01-04"), "os dias sem pregão são os do iPhone")
var comAnalise = hoje; comAnalise["analises"] = [["em": "2026-12-22T13:00:00-03:00", "texto": "Resposta da Mesa."], ["em": "2026-12-22T18:05:00-03:00", "texto": "Como fechou.", "fechamento": true]]
let s2 = serie("2026-12-22", [("09:00", 5.652), ("13:00", 5.664), ("14:20", 5.667)])
ok(monta(taxa("5.668", "2026-12-22 14:24:40"), s2, 5.65, comAnalise, agora)!.motivo?.texto == "Resposta da Mesa.", "a resposta da Mesa vem antes do dado")
ok(monta(taxa("5.630", "2026-12-22 14:24:40"), s2, 5.65, comAnalise, agora)!.motivo?.texto != "Resposta da Mesa.", "o dólar virou, a resposta sai")
ok(monta(taxa("5.668", "2026-12-22 17:59:40"), s2, 5.65, comAnalise, D("2026-12-22T18:30:00-03:00"))!.motivo?.texto == "Como fechou.", "depois do pregão, o fechamento")
ok(Leitura.fechamento(serie("2026-12-21", [("09:00", 5.6), ("17:55", 5.65), ("18:20", 5.7)]), dia: "2026-12-21") == 5.65, "fechamento até 18h05")
ok(Leitura.fechamento(serie("2026-12-21", [("09:00", 5.6), ("15:00", 5.65)]), dia: "2026-12-21") == nil, "linha pela metade não vale como fechamento")
ok(Leitura.iso(Leitura.utilAnterior(D("2026-12-28T10:00:00-03:00"))) == "2026-12-25", "segunda volta para sexta")
ok(monta(taxa("5.668", "2026-12-22 14:24:40"), s22, 5.65, hoje, agora, nil, ["audio": ["url": "https://outro.com/a.m4a"]])!.audio == nil, "áudio só do site da Mesa")
ok(Leitura.taxa(J(["USDBRL": ["bid": "abc", "create_date": "2026-12-22 14:24:40"]])) == nil && Leitura.taxa(Data("oi".utf8)) == nil, "resposta torta não vira taxa")
// ---- Agenda e Notícias: a mesma resposta do iPhone (esperado.json vem de ferramentas/teste-relogio-pauta.mjs)
func arq(_ p: String) -> [String: Any] { (try? JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: p)))) as? [String: Any] ?? [:] }
let E = arq("ios/TesteRelogio/esperado.json"), F = arq("ferramentas/fixtures/noticias-agenda-2026-12.json")
func confere(_ l: [String], _ nome: String) { ok(l.isEmpty, nome + (l.isEmpty ? "" : ": " + l.prefix(4).joined(separator: " // "))) }
let nums = E["numeros"] as? [[String]] ?? [], fers = E["feriados"] as? [String: String] ?? [:], adis = E["adiante"] as? [String: [String]] ?? [:], pxs = E["proximos"] as? [String: [String]] ?? [:]
ok(nums.count == 24 && fers.count > 280 && adis.count > 30 && pxs.count == 8 && F.count == 7, "as respostas do iPhone foram lidas")
confere(nums.compactMap { n in let q = Numero.ler(n[0]); return (q?.v ?? "") == n[1] && (q?.s ?? "") == n[2] ? nil : n[0] + " => " + (q?.v ?? "nada") + " " + (q?.s ?? "") + ", o iPhone diz " + n[1] + " " + n[2] }, "o número de cada resultado é o do iPhone")
confere(fers.compactMap { d, x in let r = Datas.feriadoPerto(d).map { [$0.nome, $0.ini, $0.fim, $0.paises.joined(separator: "+"), $0.efeito].joined(separator: "|") } ?? ""; return r == x ? nil : d + " " + r + " / " + x }, "o feriado de cada dia é o do iPhone")
confere(adis.compactMap { d, x in let r = Datas.adiante(d).map { [$0.data, $0.nome, $0.x].joined(separator: "|") }; return r == x ? nil : d + " \(r) / \(x)" }, "feriados e juros mais adiante, os do iPhone")
func pauta(_ k: String, _ mexe: (inout [String: Any]) -> Void = { _ in }) -> (Pauta, Date) {
    let f = F[k] as! [String: Any], em = D(f["em"] as! String); var h = f["hoje"] as! [String: Any]; mexe(&h)
    return (Pauta.ler(hoje: h, diego: f["diego"] as? [String: Any], agora: em)!, em)
}
confere(pxs.compactMap { k, x in
    if k == "pregao" { return nil }
    let r = pauta(k).0.adiante.map { $0.data + " " + $0.itens.map { ($0.hora.isEmpty ? "" : $0.hora + " ") + $0.nome + " " + $0.paises.joined(separator: "+") }.joined(separator: "; ") }
    return r == x ? nil : k + " \(r) / \(x)"
}, "os próximos dias lidos dos textos, os do iPhone")
func linhaA(_ v: VistaAgenda) -> String { [v.rotulo, v.titulo, v.apoio].joined(separator: " | ") + v.linhas.map { " || " + $0.quando + ": " + $0.oque }.joined() }
func linhaN(_ v: VistaNoticias?) -> String { v.map { [$0.rotulo, $0.numero, $0.como, $0.frase].joined(separator: " | ") + ($0.antes.map { " || " + $0.quando + ": " + $0.oque } ?? "") } ?? "nada" }
let certoA = [
    "cedo": "Destaque, em 1h20 | Desemprego (Pnad) às 9h | Previsão: 5,0% || Feriado 1/1: Ano-Novo || 8h: IGP-M de dezembro",
    "meio": "Previsto para as 9h | Contas do Governo Central | Ainda não chegou || Feriado 1/1: Ano-Novo || 17h: Fechamento do dólar",
    "tarde": "Próximo, em 1h00 | Fechamento do dólar às 17h |  || Feriado 1/1: Ano-Novo || Amanhã: Caged",
    "noite28": "Próximo, em 4h30 · China | Varejo, indústria e desemprego às 23h |  || Feriado 1/1: Ano-Novo || Amanhã, 8h: IGP-M",
    "dom27": "Feriado, em 5 dias | Ano-Novo | Sexta, 01/01. Sem câmbio no Brasil e lá fora || 18/01: Feriado nos EUA || 27/01: Juros: Copom e Fed",
    "fecha21": "Próximo, na quarta, 23/12 | Inflação nos EUA (PCE) e IPCA-15 |  || Feriado 25/12: Natal || 01/01: Ano-Novo",
    "meio21": "Próximo, em 35 min | Balança comercial semanal às 15h |  || Feriado 25/12: Natal || 17h: Fechamento do dólar",
]
let certoN = [
    "cedo": "nada",
    "meio": "9h45, desemprego (Pnad) | 5,0% | em linha com o esperado |  || IGP-M: +0,43%",
    "tarde": "15h20, contas do Governo Central | −R$ 9,1 bi | em linha com o esperado |  || Desemprego (Pnad): 5,0%",
    "noite28": "9h36, boletim Focus |  |  | Projeções quase paradas: dólar perto de R$ 5,68 no fim de 2026 e R$ 5,55 no fim de 2027",
    "dom27": "23/12, fluxo cambial semanal | −USD 2,84 bi |  |  || Inflação PCE: +0,1%",
    "fecha21": "15h18, balança comercial semanal | +USD 1,872 bi |  |  || Confiança do consumidor: −16,1",
    "meio21": "8h55, boletim Focus |  |  | Mercado sobe a projeção do dólar para 2026 e 2027",
]
for k in ["cedo", "meio", "tarde", "noite28", "dom27", "fecha21", "meio21"] {
    let (q, em) = pauta(k), a = linhaA(q.agenda(em)), n = linhaN(q.noticias(em))
    ok(a == certoA[k], k + ", Agenda: " + a); ok(n == certoN[k], k + ", Notícias: " + n)
}
// o que a Mesa já contou vale como saído, mesmo sem o número no arquivo; e sem nada marcado a tela não fica vazia
let (qc, ec) = pauta("meio") { h in h["agenda"] = (h["agenda"] as! [[String: Any]]).map { x in var y = x; if (x["id"] as? String) == "a1" { y["resultado"] = nil }; return y } }
ok(!linhaA(qc.agenda(ec)).contains("IGP-M") && qc.eventos.first { $0.id == "a1" }?.saiu == true, "dado já contado pela Mesa sai da Agenda")
let vz = Pauta(edicao: "2027-06-14", destaque: nil, eventos: [], adiante: [])
ok(linhaA(vz.agenda(D("2027-06-14T20:00:00-03:00"))) == "Próxima data, em 2 dias | Juros: Copom, 16/06 | Dólar pode oscilar mais || 05/07: Feriado nos EUA || 22/07: Juros da Europa", "noite sem nada marcado: " + linhaA(vz.agenda(D("2027-06-14T20:00:00-03:00"))))
ok(linhaA(vz.agenda(D("2027-01-01T10:00:00-03:00"))).hasPrefix("Hoje é feriado | Ano-Novo | Sem câmbio no Brasil e lá fora"), "no dia do feriado, diz que é hoje: " + linhaA(vz.agenda(D("2027-01-01T10:00:00-03:00"))))
ok(linhaA(vz.agenda(D("2027-07-05T10:00:00-03:00"))).hasPrefix("Próximo, em 7h00 | Fechamento do dólar às 17h |  || Feriado hoje: Independência dos EUA"), "feriado só lá fora não some com o fechamento daqui: " + linhaA(vz.agenda(D("2027-07-05T10:00:00-03:00"))))
ok(vz.noticias(D("2027-06-14T07:00:00-03:00")) == nil, "sem dado, Notícias diz que nada saiu")
let pg = Pauta(edicao: "2026-12-29", destaque: nil, eventos: [], adiante: Proximos.ler([TextoMesa(tipo: "fechamento", titulo: "", texto: "Amanhã (30/12): último pregão do ano, com Caged, contas públicas e ata do banco central dos EUA.", em: D("2026-12-29T17:50:00-03:00"))], hoje: "2026-12-29"))
ok(pg.adiante.map { $0.data + " " + $0.itens.map { $0.nome + " " + $0.paises.joined(separator: "+") }.joined(separator: "; ") } == pxs["pregao"], "o último pregão do ano, lido como no iPhone")
ok(linhaA(pg.agenda(D("2026-12-29T20:00:00-03:00"))) == "Próximo, amanhã, 30/12 | Último pregão do ano e Caged |  || Feriado 1/1: Ano-Novo || Amanhã: Contas públicas", "dia com muitos dados: dois no alto, o resto embaixo: " + linhaA(pg.agenda(D("2026-12-29T20:00:00-03:00"))))
// o mesmo dado nunca está nas duas telas, em nenhuma hora dos sete momentos
var dobro: [String] = []
for k in F.keys { let (q, em) = pauta(k); for n in 0..<96 { let t = em.addingTimeInterval(Double(n) * 900), a = linhaA(q.agenda(t)); for e in q.eventos where e.saiu && a.contains(e.titulo) { dobro.append(k + " " + e.titulo + " em " + a) } } }
ok(dobro.isEmpty, "nada se repete entre Agenda e Notícias " + (dobro.first ?? ""))
let guardado = try! JSONDecoder().decode(Pauta.self, from: JSONEncoder().encode(qc)); ok(guardado == qc, "a pauta guardada volta igual")
ok(monta(nil, s22, 5.65, F["cedo"].flatMap { ($0 as! [String: Any])["hoje"] as? [String: Any] }, D("2026-12-29T07:40:00-03:00"))?.pauta?.edicao == "2026-12-29", "a pauta chega com o dia")
print(falhas == 0 ? "TUDO CERTO" : "\(falhas) falha(s)")
exit(falhas == 0 ? 0 : 1)
