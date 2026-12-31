// O que os widgets do iPhone mostram (31/12/2026, escolha do Diego: tela inicial e tela bloqueada).
// Aqui só há conta e leitura, sem tela: ios/TesteWidget/main.swift roda isto sozinho no Mac da nuvem.
// Taxa e linha do dia: servidor spot-avisos. Dado do dia, frase e abertura: hoje.json e diego.json. Objetivo e alerta: o que a
// pessoa anotou, guardado no chaveiro do próprio iPhone (Guarda), sem passar pelo servidor.
import Foundation

/// O objetivo e o alerta que a página manda pela ponte "relogio" (contarRelogio, em app-previa/painel.js).
struct MeuObjetivo: Codable, Equatable {
    var nome = "", rotulo = "", lado = "", moeda = "USD"
    var valor = 0.0, falta = 0.0, taxaAnotada = 0.0, alerta = 0.0
    var temParte = false
    var anotadoEm: Date?

    init() {}
    init(_ d: [String: Any]) {
        let m = MeuValor(d)
        nome = m.objetivo; lado = m.lado; moeda = m.moeda; valor = m.valor; taxaAnotada = m.taxaAnotada; alerta = m.aviso; anotadoEm = m.anotadaEm
        if d["semObj"] as? Bool == true { nome = "" }
        rotulo = String(((d["rotulo"] as? String) ?? "").prefix(40))
        temParte = (d["temParte"] as? Bool) ?? false
        let f = Fonte.numero(d["falta"]) ?? valor
        falta = temParte ? min(max(f.isFinite ? f : valor, 0), valor) : valor
    }
    var temValor: Bool { valor > 0 }
    var temAlerta: Bool { alerta > 1 }
    static var guardado: MeuObjetivo { get { Guarda.ler(MeuObjetivo.self, "objetivo") ?? MeuObjetivo() } set { Guarda.gravar(newValue, "objetivo") } }

    /// Quanto falta para o alerta, em % do dólar de agora.
    func distancia(_ taxa: Double) -> Double? { temAlerta && taxa > 1 ? abs(alerta / taxa - 1) * 100 : nil }
}

/// As três linhas do widget Meu objetivo, com as mesmas palavras e contas da Agora (lib/claro.js).
struct ContaObjetivo: Equatable {
    var quanto: String       // "Faltam US$ 7.000"
    var hoje: String         // "R$ 40.005"
    var diferenca: String    // "R$ 427 a menos"
    var desde: String        // "que em 16/12"
    var bom: Bool?

    static func fazer(_ m: MeuObjetivo, taxa: Double, agora: Date) -> ContaObjetivo? {
        guard m.temValor, taxa > 1 else { return nil }
        let brl = m.moeda == "BRL", t = (taxa * 1000).rounded() / 1000
        let n = { (v: Double) in Formatar.numero(v.rounded(), casas: 0) }
        let anotado = { (v: Double) in (brl ? "R$ " : "US$ ") + n(v) }, outro = { (v: Double) in (brl ? "US$ " : "R$ ") + n(v) }
        if m.temParte, m.falta < 1 { return ContaObjetivo(quanto: "Valor completo", hoje: anotado(m.valor), diferenca: "", desde: "", bom: nil) }
        let f = m.falta, vale = { (p: Double) in brl ? f / p : f * p }
        var c = ContaObjetivo(quanto: m.temParte ? (f.rounded() == 1 ? "Falta " : "Faltam ") + anotado(f) : anotado(f), hoje: outro(vale(t)), diferenca: "", desde: "", bom: nil)
        guard m.taxaAnotada > 1, let em = m.anotadoEm else { return c }
        if Calendar.brasilia.isDate(em, inSameDayAs: agora) { c.diferenca = "Anotado hoje"; return c }
        let d = vale(t) - vale(m.taxaAnotada), dia = Formatar.diaCurto(em)
        if abs(d) < 0.5 { c.diferenca = "Igual a " + dia; return c }
        c.diferenca = outro(abs(d)) + (d < 0 ? " a menos" : " a mais"); c.desde = "que em " + dia
        if m.lado == "recebe" { c.bom = t > m.taxaAnotada } else if m.lado == "paga" { c.bom = t < m.taxaAnotada }
        return c
    }
}

/// O próximo dado marcado, para o widget da agenda e o círculo da tela bloqueada.
struct ProximoDado: Equatable {
    var dia: String, hora: String, nome: String, curto: String, depois: String

    static func achar(_ p: Pauta?, _ agora: Date) -> ProximoDado? {
        let hoje = Leitura.iso(agora)
        let h = { (d: Date) -> String in limpa(Formatar.hora(d)) }
        let quando = { (d: String) -> String in
            let n = Dia.dist(hoje, d)
            return n == 0 ? "Hoje" : n == 1 ? "Amanhã" : String(Dia.nomes[Dia.sem(d)].prefix(3)).capitalized + ", " + Dia.curto(d)
        }
        guard let p else { return daqui(hoje, quando) }
        if let a = p.noAlto(agora), !a.atrasado {
            let prox = p.eventos.filter { !$0.saiu && $0.em > a.ev.em && $0.id != a.ev.id }.min { $0.em < $1.em }
            let dep = prox.map { "Depois, " + (Leitura.iso($0.em) == hoje ? "" : "amanhã, ") + h($0.em) + ", " + encurta($0.titulo, $0.pais, 11) } ?? ""
            return ProximoDado(dia: "Hoje", hora: h(a.ev.em), nome: a.ev.titulo, curto: encurta(a.ev.titulo, a.ev.pais, 10), depois: dep)
        }
        if let q = p.adiante.first(where: { $0.data > hoje && !$0.itens.isEmpty }), Dia.dist(hoje, q.data) <= 10 {
            let i = q.itens.first { !$0.hora.isEmpty } ?? q.itens[0]
            return ProximoDado(dia: quando(q.data), hora: limpa(i.hora), nome: i.nome, curto: encurta(i.nome, i.paises.first ?? "", 10), depois: "")
        }
        return daqui(hoje, quando)
    }
    /// sem dado na edição: a próxima data certa do calendário (Copom, Fed, payroll)
    private static func daqui(_ hoje: String, _ quando: (String) -> String) -> ProximoDado? {
        Datas.adiante(hoje).first { $0.data > hoje }.map { ProximoDado(dia: quando($0.data), hora: "", nome: $0.nome, curto: $0.curto.replacingOccurrences(of: "Juros: ", with: ""), depois: "") }
    }
    private static func limpa(_ s: String) -> String { let x = s.hasPrefix("0") ? String(s.dropFirst()) : s; return x.hasSuffix("h00") ? String(x.dropLast(2)) : x }
    private static let sobra = Rx(" (?:de|do|da) (?:janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|semana)$")
    /// O nome que cabe no lugar pequeno; se não couber, o país. Nunca corta uma palavra ao meio.
    static func encurta(_ t: String, _ pais: String, _ max: Int) -> String {
        let s = sobra.troca(t).replacingOccurrences(of: "Ata do Fed", with: "Ata Fed").replacingOccurrences(of: "Ata do Copom", with: "Ata Copom").replacingOccurrences(of: "Boletim Focus", with: "Focus")
        return s.count <= max ? s : ["US": "EUA", "BR": "Brasil", "CN": "China", "EU": "Europa"][pais] ?? "Dado"
    }
}

/// O dólar do dia como o widget mostra.
struct DiaWidget: Codable, Equatable {
    var pregao: String            // dia do preço, "2026-12-30"
    var valor: Double, em: Date
    var base: Double?
    var pontos: [Ponto]
    var pauta: Pauta?
    var frase = ""                // título das observações da Mesa, para o fechamento
    var temAbertura = false, temFechamento = false

    enum Fase: Equatable { case antes, aberto, fechado, folga, atrasado }
    func fase(_ agora: Date) -> Fase {
        let hoje = Leitura.iso(agora)
        if !DiaWidget.temPregao(agora) { return .folga }
        if Calendar.brasilia.component(.hour, from: agora) < DiaWidget.abre(agora) { return .antes }
        if pregao != hoje { return .atrasado }   // o mercado abriu e o preço de hoje ainda não chegou
        return Mercado.aberto(agora) ? .aberto : .fechado
    }
    var variacao: Double { base.map { (valor / $0 - 1) * 100 } ?? 0 }
    var temVariacao: Bool { base != nil }
    var imagem: String { Cotacao(valor: valor, variacaoPct: variacao, em: em).imagem }
    /// "14h25" hoje, "30/12" quando o preço é de outro dia
    func quando(_ agora: Date) -> String { pregao == Leitura.iso(agora) ? Formatar.hora(em) : Formatar.diaCurto(em) }

    static func temPregao(_ d: Date) -> Bool { !Calendar.brasilia.isDateInWeekend(d) && !Mercado.semPregao(d) }
    static func abre(_ d: Date) -> Int { Mercado.pascoa(d) == 46 ? 13 : 9 }
    /// O dia do último preço: hoje depois da abertura, senão o pregão anterior.
    static func diaDoPreco(_ agora: Date) -> Date {
        if temPregao(agora), Calendar.brasilia.component(.hour, from: agora) >= abre(agora) { return agora }
        return pregaoAntes(agora)
    }
    static func pregaoAntes(_ d: Date) -> Date { var x = d; repeat { x = x.addingTimeInterval(-86400) } while !temPregao(x); return x }
    static func volta(_ agora: Date) -> Date { var x = agora; repeat { x = x.addingTimeInterval(86400) } while !temPregao(x); return x }
    /// "Volta segunda, 04/01, às 9h"
    static func textoVolta(_ agora: Date) -> String {
        let v = volta(agora), i = Leitura.iso(v), n = Dia.dist(Leitura.iso(agora), i)
        return "O dólar volta " + (n == 1 ? "amanhã" : Dia.nomes[Dia.sem(i)]) + ", " + Dia.curto(i) + ", às \(abre(v))h"
    }

    /// Monta com o que chegou; o que faltar vem do que já estava guardado.
    static func montar(taxa t: (valor: Double, pct: Double?, em: Date)?, serie s: (dia: String, pontos: [Ponto])?, base: Double?,
                       hoje h: Data?, diego g: Data?, antes: DiaWidget?, agora: Date) -> DiaWidget? {
        let dia = Leitura.iso(diaDoPreco(agora)), c = Calendar.brasilia
        // o fechamento que vale no app inteiro é o último preço, das 18h (Diego, 31/12)
        var pts = s?.dia == dia ? s!.pontos.filter { c.component(.hour, from: $0.em) * 60 + c.component(.minute, from: $0.em) <= 1085 && $0.em <= agora } : antes?.pregao == dia ? antes!.pontos : []
        if dia == Leitura.iso(agora), Mercado.aberto(agora), let t, Leitura.iso(t.em) == dia, t.em <= agora.addingTimeInterval(120),
           pts.last.map({ abs(t.valor / $0.valor - 1) <= 0.03 && t.em > $0.em }) ?? true { pts.append(Ponto(em: min(t.em, agora), valor: t.valor)) }
        var r: DiaWidget
        if let u = pts.last { r = DiaWidget(pregao: dia, valor: u.valor, em: u.em, base: base ?? (antes?.pregao == dia ? antes?.base : nil), pontos: pts) }
        else if let a = antes { r = a }
        else { return nil }
        if let b = r.base, abs(r.valor / b - 1) > 0.15 { r.base = nil }
        let jh = objeto(h), jg = objeto(g)
        guard let jh else { r.pauta = antes?.pauta; if antes?.pregao == r.pregao { r.frase = antes?.frase ?? "" }; r.temAbertura = antes?.temAbertura ?? false; r.temFechamento = antes?.temFechamento ?? false; return r }
        r.pauta = Pauta.ler(hoje: jh, diego: jg, agora: agora)
        r.frase = frase(jh, r)
        r.temAbertura = false; r.temFechamento = false
        if let jg, let d = jg["data"] as? String {
            let tipos = ((jg["textos"] as? [[String: Any]]) ?? []).compactMap { $0["tipo"] as? String }
            r.temAbertura = d == Leitura.iso(agora) && (tipos.contains("expectativa") || jg["audio"] is [String: Any])
            r.temFechamento = d == r.pregao && tipos.contains("fechamento")
        }
        return r
    }
    /// O título que a Mesa publicou no dia do preço. Se o dólar virou depois dele, sai: o widget nunca inventa motivo.
    static func frase(_ h: [String: Any], _ r: DiaWidget) -> String {
        let l = ((h["analises"] as? [[String: Any]]) ?? []).compactMap { a -> (t: String, em: Date, fim: Bool)? in
            guard let t = (a["titulo"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines), !t.isEmpty, t.count <= 70,
                  let e = (a["em"] as? String).flatMap({ Leitura.data($0) }), Leitura.iso(e) == r.pregao else { return nil }
            return (t, e, a["fechamento"] as? Bool ?? false)
        }.sorted { $0.em < $1.em }
        if let f = l.last(where: { $0.fim }) { return f.t }
        guard let u = l.last, let b = r.base, let de = Leitura.taxaEm(u.em, r.pontos), !Leitura.virou((de / b - 1) * 100, r.variacao) else { return "" }
        return u.t
    }
    private static func objeto(_ d: Data?) -> [String: Any]? { d.flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] } }

    static func buscar(_ agora: Date = Date()) async -> DiaWidget? {
        let antes = Guarda.ler(DiaWidget.self, "widget-dia"), quer = diaDoPreco(agora), dia = Leitura.iso(quer), k = Int(agora.timeIntervalSince1970)
        async let a = Fonte.pedir(URL(string: FonteRelogio.servidor + "/dolar")!)
        async let b = Fonte.pedir(URL(string: FonteRelogio.servidor + (dia == Leitura.iso(agora) ? "/serie" : "/serie?dia=" + dia))!)
        async let c = Fonte.pedir(URL(string: FonteRelogio.site + "hoje.json?t=\(k)")!)
        async let d = Fonte.pedir(URL(string: FonteRelogio.site + "diego.json?t=\(k)")!)
        async let f = Fonte.fechamentoAntes(de: quer)
        let r = montar(taxa: Leitura.taxa(await a), serie: Leitura.serie(await b), base: await f, hoje: await c, diego: await d, antes: antes, agora: agora)
        if let r { Guarda.gravar(r, "widget-dia") }
        return r
    }
    static var guardado: DiaWidget? { Guarda.ler(DiaWidget.self, "widget-dia") }

    /// Horas em que a tela muda mesmo sem preço novo: abertura, fim do pregão, meia-noite e cada dado marcado.
    func viradas(_ agora: Date) -> [Date] {
        let c = Calendar.brasilia
        var l = [DiaWidget.abre(agora), 18].compactMap { c.date(bySettingHour: $0, minute: 0, second: 5, of: agora) }
        if let m = c.date(byAdding: .day, value: 1, to: c.startOfDay(for: agora)) { l.append(m.addingTimeInterval(5)) }
        l += (pauta?.eventos ?? []).filter { !$0.saiu }.map { $0.em.addingTimeInterval(5) }
        return Array(Set(l)).filter { $0 > agora && $0.timeIntervalSince(agora) < 86400 }.sorted()
    }
}
