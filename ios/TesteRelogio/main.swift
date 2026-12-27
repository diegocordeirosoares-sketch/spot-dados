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
print(falhas == 0 ? "TUDO CERTO" : "\(falhas) falha(s)")
exit(falhas == 0 ? 0 : 1)
