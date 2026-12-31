// Teste das contas dos widgets do iPhone. Roda no Mac da nuvem, sem simulador (.github/workflows/widgets.yml).
import Foundation

var falhas = 0
func ok(_ c: Bool, _ n: String) { print((c ? "ok " : "FALHOU: ") + n); if !c { falhas += 1 } }
func D(_ s: String) -> Date { Leitura.data(s + ":00-03:00")! }
func J(_ o: Any) -> Data { try! JSONSerialization.data(withJSONObject: o) }
func S(_ dia: String, _ p: [(String, Double)]) -> (dia: String, pontos: [Ponto])? { Leitura.serie(J(["dia": dia, "pontos": p.map { ["em": dia + "T" + $0.0 + ":00-03:00", "valor": $0.1] as [String: Any] }])) }
func T(_ v: String, _ e: String) -> (valor: Double, pct: Double?, em: Date)? { Leitura.taxa(J(["USDBRL": ["bid": v, "create_date": e]])) }

// objetivo
let base: [String: Any] = ["objetivo": "Viagem", "rotulo": "Vou viajar", "lado": "paga", "valor": 10000, "moeda": "USD", "falta": 7000, "temParte": true, "taxaAnotada": 5.776, "anotadaEm": "2026-12-16T12:00:00-03:00", "aviso": 5.6]
let m = MeuObjetivo(base), a = D("2026-12-30T14:25")
var c = ContaObjetivo.fazer(m, taxa: 5.715, agora: a)!
ok(c.quanto == "Faltam US$ 7.000" && c.hoje == "R$ 40.005" && c.diferenca == "R$ 427 a menos" && c.desde == "que em 16/12" && c.bom == true, "o que falta custa menos: bom para quem paga \(c)")
var x = base; x["lado"] = "recebe"; ok(ContaObjetivo.fazer(MeuObjetivo(x), taxa: 5.715, agora: a)!.bom == false, "para quem recebe, dólar menor é ruim")
x = base; x["temParte"] = false; x["falta"] = 10000; ok(ContaObjetivo.fazer(MeuObjetivo(x), taxa: 5.715, agora: a)!.quanto == "US$ 10.000", "sem parte, só o valor")
x = base; x["falta"] = 0; ok(ContaObjetivo.fazer(MeuObjetivo(x), taxa: 5.715, agora: a)!.quanto == "Valor completo", "tudo comprado")
x = base; x["moeda"] = "BRL"; c = ContaObjetivo.fazer(MeuObjetivo(x), taxa: 5.715, agora: a)!; ok(c.quanto == "Faltam R$ 7.000" && c.hoje == "US$ 1.225" && c.bom == true, "valor em reais \(c)")
x = base; x["anotadaEm"] = "2026-12-30T09:30:00-03:00"; ok(ContaObjetivo.fazer(MeuObjetivo(x), taxa: 5.715, agora: a)!.diferenca == "Anotado hoje", "anotado hoje não compara")
ok(MeuObjetivo([:]) == MeuObjetivo() && ContaObjetivo.fazer(MeuObjetivo(), taxa: 5.7, agora: a) == nil, "quem saiu da conta não deixa nada")
ok(abs(m.distancia(5.715)! - 2.012) < 0.01 && MeuObjetivo().distancia(5.7) == nil, "distância até o alerta")

// dia do preço e fase
func iso(_ s: String) -> String { Leitura.iso(DiaWidget.diaDoPreco(D(s))) }
ok(iso("2026-12-30T08:59") == "2026-12-29" && iso("2026-12-30T09:00") == "2026-12-30" && iso("2026-12-31T11:00") == "2026-12-30" && iso("2027-01-04T07:00") == "2026-12-30", "o preço é do último pregão, sem contar véspera e feriado")
ok(DiaWidget.textoVolta(D("2026-12-31T11:00")) == "O dólar volta segunda, 04/01, às 9h", "quando volta: " + DiaWidget.textoVolta(D("2026-12-31T11:00")))
ok(DiaWidget.textoVolta(D("2027-02-09T11:00")) == "O dólar volta amanhã, 10/02, às 13h", "Cinzas abre às 13h: " + DiaWidget.textoVolta(D("2027-02-09T11:00")))
let hoje: [String: Any] = ["edicao": ["data": "2026-12-30"], "destaqueEvento": "a4", "analises": [["em": "2026-12-30T10:18:00-03:00", "titulo": "PTAX de fim de ano agita o dólar"], ["em": "2026-12-30T15:18:00-03:00", "titulo": "Dólar ganha força à tarde"]],
  "agenda": [["id": "a4", "em": "2026-12-30T16:00:00-03:00", "pais": "US", "titulo": "Ata do Fed"], ["id": "a5", "em": "2026-12-30T22:30:00-03:00", "pais": "CN", "titulo": "PMI da China de dezembro"]]]
let diego: [String: Any] = ["data": "2026-12-30", "audio": ["url": "x"], "textos": [["tipo": "expectativa"], ["tipo": "fechamento"]]]
let s = S("2026-12-30", [("09:00", 5.677), ("14:20", 5.7104), ("15:20", 5.7264), ("18:00", 5.7164), ("18:30", 5.9)])
let r = DiaWidget.montar(taxa: T("5.715", "2026-12-30 14:24:40"), serie: s, base: 5.677, hoje: J(hoje), diego: J(diego), antes: nil, agora: a)!
ok(r.valor == 5.715 && r.pontos.count == 3 && r.fase(a) == .aberto && abs(r.variacao - 0.669) < 0.01, "no pregão vale a taxa de agora, sem pontos do futuro \(r.valor) \(r.pontos.count)")
let noite = D("2026-12-30T19:00"), f = DiaWidget.montar(taxa: T("5.80", "2026-12-30 18:59:00"), serie: s, base: 5.677, hoje: J(hoje), diego: J(diego), antes: r, agora: noite)!
ok(f.valor == 5.7164 && f.fase(noite) == .fechado && f.temFechamento && f.frase == "Dólar ganha força à tarde", "depois das 18h vale o preço das 18h \(f.valor) \(f.frase)")
let folga = D("2026-12-31T11:00"), v = DiaWidget.montar(taxa: T("5.70", "2026-12-31 10:59:00"), serie: s, base: 5.677, hoje: J(hoje), diego: nil, antes: nil, agora: folga)!
ok(v.valor == 5.7164 && v.fase(folga) == .folga && v.quando(folga) == "30/12", "sem pregão, a cotação solta do dia não entra")
ok(DiaWidget.montar(taxa: nil, serie: nil, base: nil, hoje: nil, diego: nil, antes: r, agora: a) == r, "sem rede fica o que estava guardado")
ok(DiaWidget.montar(taxa: nil, serie: nil, base: nil, hoje: nil, diego: nil, antes: nil, agora: a) == nil, "sem rede e sem nada guardado")
ok(DiaWidget.montar(taxa: T("6.9", "2026-12-30 14:24:40"), serie: s, base: 5.677, hoje: nil, diego: nil, antes: nil, agora: a)!.valor == 5.7104, "taxa que foge 3% não entra")
let velho = DiaWidget.montar(taxa: nil, serie: nil, base: nil, hoje: J(hoje), diego: nil, antes: r, agora: D("2027-01-04T10:00"))!
ok(velho.fase(D("2027-01-04T10:00")) == .atrasado && r.fase(D("2027-01-04T07:00")) == .antes, "mercado aberto sem o preço de hoje")
let queda = DiaWidget.montar(taxa: T("5.640", "2026-12-30 16:00:00"), serie: S("2026-12-30", [("09:00", 5.677), ("15:18", 5.734), ("15:55", 5.645)]), base: 5.677, hoje: J(hoje), diego: nil, antes: nil, agora: D("2026-12-30T16:01"))!
ok(queda.frase == "", "o dólar virou, a frase sai")

let perdeu = DiaWidget.montar(taxa: nil, serie: S("2026-12-30", [("09:00", 5.677), ("15:20", 5.7343), ("18:00", 5.7164)]), base: 5.677, hoje: J(hoje), diego: nil, antes: nil, agora: noite)!
ok(perdeu.frase == "", "\"ganha força\" sai quando o dólar perdeu força até as 18h")

// agenda
var p = ProximoDado.achar(r.pauta, a)!
ok(p == ProximoDado(dia: "Hoje", hora: "16h", nome: "Ata do Fed", curto: "Ata Fed", depois: "Depois, 22h30, China"), "próximo dado \(p)")
p = ProximoDado.achar(r.pauta, D("2026-12-30T19:00"))!; ok(p.hora == "22h30" && p.curto == "China", "à noite, o da China \(p)")
p = ProximoDado.achar(nil, D("2027-01-26T10:00"))!; ok(p.dia == "Amanhã" && p.nome == "Juros: Copom e Fed" && p.curto == "Copom e Fed" && p.hora == "", "sem edição, a data certa \(p)")
ok(ProximoDado.encurta("Contas públicas de novembro", "BR", 10) == "Brasil", "nome comprido vira o país")
ok(r.viradas(a).first == D("2026-12-30T16:00").addingTimeInterval(5), "a tela muda na hora do dado")
let guardado = try! JSONDecoder().decode(DiaWidget.self, from: JSONEncoder().encode(r)); ok(guardado == r, "guarda e lê igual")
print(falhas == 0 ? "tudo certo" : "\(falhas) falhas"); exit(falhas == 0 ? 0 : 1)
