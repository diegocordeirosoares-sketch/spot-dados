// Agenda e Notícias no Apple Watch (29/12/2026, aprovado pelo Diego): Notícias é o que já saiu, Agenda é o que vem.
// É a mesma regra do iPhone (app-previa/lib/ordem-dia.js, lib/feriados.js e numeroN, em painel.js), escrita de novo porque o
// relógio não roda aquele código. Mudou lá, muda aqui: ferramentas/teste-relogio-pauta.mjs guarda o que o iPhone responde em
// ios/TesteRelogio/esperado.json, e ios/TesteRelogio/main.swift exige a mesma resposta daqui.
import Foundation

/// Busca em texto com as mesmas expressões do iPhone.
struct Rx {
    let r: NSRegularExpression
    init(_ p: String, caixa: Bool = false) { r = try! NSRegularExpression(pattern: p, options: caixa ? [] : [.caseInsensitive]) }
    func acha(_ s: String) -> [String?]? {
        guard let m = r.firstMatch(in: s, range: NSRange(s.startIndex..., in: s)) else { return nil }
        return (0..<m.numberOfRanges).map { Range(m.range(at: $0), in: s).map { String(s[$0]) } }
    }
    func tem(_ s: String) -> Bool { r.firstMatch(in: s, range: NSRange(s.startIndex..., in: s)) != nil }
    func onde(_ s: String) -> Range<String.Index>? { r.firstMatch(in: s, range: NSRange(s.startIndex..., in: s)).flatMap { Range($0.range, in: s) } }
    func troca(_ s: String, _ por: String = "") -> String { r.stringByReplacingMatches(in: s, range: NSRange(s.startIndex..., in: s), withTemplate: por) }
    func divide(_ s: String) -> [String] {
        var out: [String] = [], i = s.startIndex
        for m in r.matches(in: s, range: NSRange(s.startIndex..., in: s)) {
            guard let q = Range(m.range, in: s) else { continue }
            out.append(String(s[i..<q.lowerBound])); i = q.upperBound
        }
        return out + [String(s[i...])]
    }
}

extension String {
    var aparado: String { trimmingCharacters(in: .whitespacesAndNewlines) }
    var comMaiuscula: String { let t = aparado; return t.prefix(1).uppercased() + t.dropFirst() }
    /// "Desemprego (Pnad)" no meio da frase; sigla e nome próprio ficam como estão
    var noMeio: String {
        guard Rx("^\\p{Lu}\\p{Ll}+(\\s|$)", caixa: true).tem(self), !Rx("^(Caged|Copom|Fed|Selic|Focus|Payroll|Congresso)\\b").tem(self) else { return self }
        return prefix(1).lowercased() + dropFirst()
    }
    var comUSD: String { replacingOccurrences(of: "US$", with: "USD") }
    /// sem acento e em minúscula
    var plano: String { lowercased().decomposedStringWithCanonicalMapping.unicodeScalars.filter { !(0x300...0x36F).contains($0.value) }.reduce(into: "") { $0.unicodeScalars.append($1) } }
}

/// Datas em AAAA-MM-DD, no horário de Brasília.
enum Dia {
    private static let utc: Calendar = { var c = Calendar(identifier: .gregorian); c.timeZone = TimeZone(identifier: "UTC")!; return c }()
    static let nomes = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"]
    private static func meio(_ d: String) -> Date {
        let p = d.split(separator: "-").compactMap { Int($0) }
        guard p.count == 3 else { return .distantPast }
        return utc.date(from: DateComponents(year: p[0], month: p[1], day: p[2], hour: 12)) ?? .distantPast
    }
    static func iso(_ y: Int, _ m: Int, _ d: Int) -> String { String(format: "%04d-%02d-%02d", y, m, d) }
    static func soma(_ d: String, _ n: Int) -> String {
        let c = utc.dateComponents([.year, .month, .day], from: meio(d).addingTimeInterval(Double(n) * 86400))
        return iso(c.year!, c.month!, c.day!)
    }
    static func sem(_ d: String) -> Int { utc.component(.weekday, from: meio(d)) - 1 }
    static func dist(_ a: String, _ b: String) -> Int { Int((meio(b).timeIntervalSince(meio(a)) / 86400).rounded()) }
    static func curto(_ d: String) -> String { d.suffix(2) + "/" + d.dropFirst(5).prefix(2) }
    static func fimDeSemana(_ d: String) -> Bool { [0, 6].contains(sem(d)) }
}

// ------------------------------------------------------------ feriados e juros

struct Feriado: Codable, Equatable {
    var ini: String, fim: String, nome: String, paises: [String]
    /// O que ele faz com o câmbio, em poucas palavras.
    var efeito: String {
        let em = ["US": "nos EUA", "CN": "na China", "EU": "na Europa"], fora = paises.filter { $0 != "BR" }
        if paises.contains("BR") { return fora.isEmpty ? "Sem câmbio no Brasil" : "Sem câmbio no Brasil e lá fora" }
        return "Crédito " + Datas.lista(fora.compactMap { em[$0] }) + " pode atrasar"
    }
}
struct DataCerta: Codable, Equatable {
    var data: String, nome: String, x: String
    /// Numa linha estreita, "Martin Luther King" sozinho não diz que é feriado, nem onde.
    var curto: String { x.hasPrefix("Crédito ") ? "Feriado " + x.dropFirst(8).replacingOccurrences(of: " pode atrasar", with: "") : nome }
}

enum Datas {
    // iguais às do app (Fed e Copom também em ferramentas/juros-calendario.json)
    static let juros: [String: [String]] = [
        "BR": ["2027-01-27", "2027-03-17", "2027-04-28", "2027-06-16", "2027-08-04", "2027-09-22", "2027-10-27", "2027-12-08"],
        "US": ["2027-01-27", "2027-03-17", "2027-04-28", "2027-06-09", "2027-07-28", "2027-09-15", "2027-10-27", "2027-11-17"],
        "EU": ["2027-02-04", "2027-03-18", "2027-04-29", "2027-06-10", "2027-07-22", "2027-09-09", "2027-10-28", "2027-12-16"]]
    private static let china: [Int: [(String, String, String)]] = [
        2026: [("2026-10-01", "2026-10-07", "Dia Nacional (Semana Dourada)")],
        2027: [("2027-01-01", "2027-01-03", "Ano-Novo"), ("2027-02-05", "2027-02-13", "Ano-Novo Chinês"), ("2027-04-03", "2027-04-05", "Qingming"),
               ("2027-05-01", "2027-05-05", "Dia do Trabalho"), ("2027-06-09", "2027-06-09", "Festival do Barco-Dragão"),
               ("2027-09-15", "2027-09-15", "Festival do Meio do Outono"), ("2027-10-01", "2027-10-07", "Dia Nacional (Semana Dourada)")]]

    static func lista(_ l: [String]) -> String { l.count < 2 ? l.joined() : l.dropLast().joined(separator: ", ") + " e " + l.last! }

    static func pascoa(_ y: Int) -> String {
        let a = y % 19, b = y / 100, c = y % 100, d = b / 4, e = b % 4, f = (b + 8) / 25, g = (b - f + 1) / 3
        let h = (19 * a + b - d - g + 15) % 30, i = c / 4, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = (a + 11 * h + 22 * l) / 451
        let n = h + l - 7 * m + 114
        return Dia.iso(y, n / 31, n % 31 + 1)
    }
    private static func enesimo(_ y: Int, _ m: Int, _ dow: Int, _ n: Int) -> String {
        if n < 0 { var d = Dia.soma(m == 12 ? Dia.iso(y + 1, 1, 1) : Dia.iso(y, m + 1, 1), -1); while Dia.sem(d) != dow { d = Dia.soma(d, -1) }; return d }
        var d = Dia.iso(y, m, 1)
        while Dia.sem(d) != dow { d = Dia.soma(d, 1) }
        return Dia.soma(d, (n - 1) * 7)
    }
    private struct Um { var pais: String, ini: String, fim: String, nome: String }
    private static func ano(_ y: Int) -> [Um] {
        let p = pascoa(y)
        var out: [Um] = []
        let poe = { (c: String, d: String, n: String) in out.append(Um(pais: c, ini: d, fim: d, nome: n)) }
        for (m, d, n) in [(1, 1, "Ano-Novo"), (4, 21, "Tiradentes"), (5, 1, "Dia do Trabalho"), (9, 7, "Independência"), (10, 12, "Nossa Senhora Aparecida"),
                          (11, 2, "Finados"), (11, 15, "Proclamação da República"), (11, 20, "Consciência Negra"), (12, 25, "Natal")] { poe("BR", Dia.iso(y, m, d), n) }
        for (d, n) in [(-48, "Carnaval"), (-47, "Carnaval"), (-2, "Sexta-feira Santa"), (60, "Corpus Christi")] { poe("BR", Dia.soma(p, d), n) }
        // EUA: caiu no domingo, vale a segunda; no sábado não há folga
        for (m, d, n) in [(1, 1, "Ano-Novo"), (6, 19, "Juneteenth"), (7, 4, "Independência dos EUA"), (11, 11, "Dia dos Veteranos"), (12, 25, "Natal")] {
            let x = Dia.iso(y, m, d), w = Dia.sem(x)
            if w != 6 { poe("US", w == 0 ? Dia.soma(x, 1) : x, n) }
        }
        for (m, w, k, n) in [(1, 1, 3, "Martin Luther King"), (2, 1, 3, "Dia dos Presidentes"), (5, 1, -1, "Memorial Day"), (9, 1, 1, "Dia do Trabalho"),
                             (10, 1, 2, "Dia de Colombo"), (11, 4, 4, "Ação de Graças")] { poe("US", enesimo(y, m, w, k), n) }
        for (m, d, n) in [(1, 1, "Ano-Novo"), (5, 1, "Dia do Trabalho"), (12, 25, "Natal"), (12, 26, "Segundo dia de Natal")] { poe("EU", Dia.iso(y, m, d), n) }
        poe("EU", Dia.soma(p, -2), "Sexta-feira Santa"); poe("EU", Dia.soma(p, 1), "Segunda de Páscoa")
        for x in china[y] ?? [] { out.append(Um(pais: "CN", ini: x.0, fim: x.1, nome: x.2)) }
        return out
    }
    private static func entre(_ de: String, _ ate: String) -> [Um] {
        let l = ((Int(de.prefix(4)) ?? 0)...(Int(ate.prefix(4)) ?? 0)).flatMap(ano).filter { $0.fim >= de && $0.ini <= ate }.sorted { ($0.ini, $0.pais) < ($1.ini, $1.pais) }
        var j: [Um] = []
        for f in l { if let u = j.last, u.pais == f.pais, u.nome == f.nome, Dia.soma(u.fim, 1) == f.ini { j[j.count - 1].fim = f.fim } else { j.append(f) } }
        return j
    }
    static func feriadoBR(_ d: String) -> Bool { entre(d, d).contains { $0.pais == "BR" } }
    /// Dia sem pregão aqui: fim de semana, feriado e as vésperas de Natal e de Ano-Novo. A mesma regra de app-previa/lib/feriados.js (semPregao).
    static func semPregao(_ d: String) -> Bool { Dia.fimDeSemana(d) || feriadoBR(d) || d.hasSuffix("-12-24") || d.hasSuffix("-12-31") }

    static func feriados(_ hoje: String, _ ate: Int = 90) -> [Feriado] {
        var out: [Feriado] = []
        for f in entre(hoje, Dia.soma(hoje, ate)) where f.ini != f.fim || !Dia.fimDeSemana(f.ini) {   // um dia só, no fim de semana, não muda nada
            if let i = out.firstIndex(where: { $0.ini == f.ini && $0.nome.plano == f.nome.plano }) { out[i].paises.append(f.pais) }
            else { out.append(Feriado(ini: f.ini, fim: f.fim, nome: f.nome, paises: [f.pais])) }
        }
        return out.map { x in
            var f = x
            if f.paises.contains("BR"), f.ini > hoje || feriadoBR(hoje) { f.fim = f.ini; while feriadoBR(Dia.soma(f.fim, 1)) { f.fim = Dia.soma(f.fim, 1) } }
            let ordem = ["BR", "US", "EU", "CN"]
            f.paises.sort { ordem.firstIndex(of: $0)! < ordem.firstIndex(of: $1)! }
            return f
        }
    }
    /// Brasil, EUA e Europa a 7 dias; só na China, a 15.
    static func feriadoPerto(_ hoje: String) -> Feriado? {
        feriados(hoje, 15).first { ($0.ini <= hoje && $0.fim >= hoje) || Dia.dist(hoje, $0.ini) <= ($0.paises[0] == "CN" ? 15 : 7) }
    }
    static func adiante(_ hoje: String) -> [DataCerta] {
        var l = feriados(hoje).filter { $0.ini > hoje }.map { DataCerta(data: $0.ini, nome: $0.nome, x: $0.efeito) }
        var dj: [String: [String]] = [:]
        for p in ["BR", "US", "EU"] { for d in juros[p]! where d > hoje && Dia.dist(hoje, d) <= 90 { dj[d, default: []].append(p) } }
        let bc = ["BR": "Copom", "US": "Fed", "EU": "BCE"]
        for (d, p) in dj { l.append(p == ["EU"] ? DataCerta(data: d, nome: "Juros da Europa", x: "Decisão do BCE") : DataCerta(data: d, nome: "Juros: " + lista(p.map { bc[$0]! }), x: "Dólar pode oscilar mais")) }
        return l.enumerated().sorted { ($0.element.data, $0.offset) < ($1.element.data, $1.offset) }.map(\.element)
    }
}

// ------------------------------------------------------------ o número do resultado

struct Numero: Codable, Equatable {
    var v: String, s: String
    private static let n = "[-−+]?\\d+(?:[.,]\\d+)*"
    private static let neg = Rx("^(?:\\S+\\s+){0,3}?(queda|ca[ií]\\S*|recu\\S*|baixa)(?=\\s)"), pos = Rx("^(?:\\S+\\s+){0,3}?(alta|sub\\S*|avan\\S*|cresc\\S*)(?=\\s)")
    private static let projecao = Rx("^\\D*(?:proje[çc]|meta )"), corta = Rx(";|\\.\\s")
    private static let saldo = Rx("^(super[áa]vit|saldo positivo|entrada(?: l[íi]quida)?|d[ée]ficit|sa[íi]da(?: l[íi]quida)?)(?: de)? (US\\$|R\\$) (\(n)) (bilh|milh)")
    private static let puro = Rx("^(\(n)%?)( mil(?:h[õo]es)?)?(?=[\\s,.]|$)"), estavel = Rx("^est[áa]vel\\b.*\\((\(n)%)\\)")
    private static let para = Rx("^\\D{0,40}?(?:\(n)[^,(]{0,24}, )?para (\(n)%?)(?: a (\(n)%))?"), pct = Rx("^\\D*?(?:-\\d+\\D+?)?(\(n)%)")
    private static let em = Rx("^[^,(]{0,34}?(?:mantida em|em|de) (\(n)%)")
    private static let lado = Rx("\\b(acima|abaixo)\\s+d[aoe]s?\\s+[^;]{0,40}?(?:espera|proje|previs|consenso|estim)"), linha = Rx("em linha|dentro d[ao]|como esperado")
    private static let esperava = Rx("mercado esperava[^;.]*?para (\(n))"), sinal = Rx("^[-−+]")

    /// Só copia o que está escrito na frase. Sem certeza, não mostra número nenhum.
    static func ler(_ frase: String) -> Numero? {
        let fr = frase.replacingOccurrences(of: "*", with: "").replacingOccurrences(of: "_", with: "").aparado, a = corta.divide(fr)[0]
        if projecao.tem(a) { return nil }
        let desce = neg.tem(a), sobe = pos.tem(a)
        var v = ""
        if let m = saldo.acha(a) {
            v = (m[1]!.lowercased().hasPrefix("d") || m[1]!.plano.hasPrefix("saida") ? "−" : "+") + m[2]! + " " + m[3]! + (m[4]!.lowercased() == "bilh" ? " bi" : " mi")
        } else if let m = puro.acha(a) { v = m[1]! + (m[2] ?? "") }
        else if let m = estavel.acha(a) { v = m[1]! }
        else if desce || sobe, let m = para.acha(a) { v = m[1]! + (m[2].map { " a " + $0 } ?? "") }
        else if desce || sobe, let m = pct.acha(a), m[0]!.utf16.count < 48 { v = (desce ? "−" : "+") + sinal.troca(m[1]!) }
        else if let m = em.acha(a) { v = m[1]! }
        if v.isEmpty { return nil }
        var s = lado.acha(a)?[1]?.lowercased() ?? (linha.tem(a) ? "em linha" : "")
        if s.isEmpty, let m = esperava.acha(fr) {
            let num = { (x: String) in Double(Rx("[^\\d,-]").troca(x.replacingOccurrences(of: "−", with: "-")).replacingOccurrences(of: ",", with: ".")) ?? 0 }
            let d = num(v) - num(m[1]!)
            s = d > 0 ? "acima" : d < 0 ? "abaixo" : "em linha"
        }
        return Numero(v: v.hasPrefix("-") ? "−" + v.dropFirst() : v, s: s)
    }
}

// ------------------------------------------------------------ os próximos dias, lidos dos textos da Mesa

struct ItemAdiante: Codable, Equatable { var hora: String, nome: String, paises: [String] }
struct DiaAdiante: Codable, Equatable { var data: String, itens: [ItemAdiante] }
struct TextoMesa { var tipo: String, titulo: String, texto: String, em: Date }

enum Proximos {
    private static let SEM = "(amanh[ãa]|segunda|ter[çc]a|quarta|quinta|sexta|s[áa]bado|domingo)(?:-feira)?", DATA = "(\\d{1,2})[ºo°]?\\/(\\d{1,2})"
    private static let linhaDia = Rx("^[•\\-]?\\s*\(SEM)\\s*(?:\\(\(DATA)\\))?\\s*:\\s*(.+)$"), fraseDia = Rx("^\(SEM)\\s*(?:\\(\(DATA)\\))?\\s*:\\s*(.+)$")
    private static let dentro = Rx("(?:^|\\s)(?:n[ao]\\s+)?\(SEM)(?:,?\\s*\\(?\(DATA)\\)?)?,?(?=\\s|$|\\.)")
    private static let semana = Rx("^[•\\-]?\\s*Na semana\\s*:\\s*(.+)$"), passou = Rx("R\\$\\s*\\d|PTAX"), mexeu = Rx("d[óo]lar (caiu|subiu)"), hojeNoComeco = Rx("^hoje(?![\\p{L}])")
    private static let feriado = Rx("feriado|natal|ano-?novo|carnaval|n[ãa]o abre|fechad[ao]|fecha mais cedo")
    private static let feriadoNoFim = Rx("(?:,|\\s+e)\\s+(?:o\\s+)?(?:feriado|natal|ano-?novo|carnaval)[^,;]*$")
    private static let separa = Rx("\\s*;\\s*|,\\s+|\\s+e\\s+(?!n[oa]s?\\s|d[oea]s?\\s|em\\s)"), ponto = Rx("\\s*;\\s*"), parenteses = Rx("\\([^)]*\\)"), espacos = Rx("\\s+")
    private static let hora = Rx("\\(?(?:[àa]s\\s+)?\\b(\\d{1,2})h(\\d{2})?\\)?"), horaP = Rx("\\s*\\((?:[àa]s\\s+)?\\d{1,2}h\\d{0,2}\\)"), horaV = Rx(",?\\s*[àa]s\\s+\\d{1,2}h\\d{0,2}")
    private static let verbo = Rx("^\\s*(?:tem|com|sai|saem|é|e|h[áa]|sai o|sai a)\\s+"), fim = Rx("[.:\\s]+$"), que = Rx("^que\\s")
    private static let us = Rx("\\bfed\\b|\\bfomc\\b|\\beua\\b|estados unidos|payroll|\\bpce\\b|\\bcpi\\b|\\bppi\\b|nova york"), cn = Rx("china|chines")
    private static let eu = Rx("zona do euro|\\bbce\\b|europ|alemanha"), br = Rx("\\bbrasil\\b|copom|selic|ipca|igp|pnad|caged|focus")

    static func paises(_ t: String) -> [String] {
        let p = t.plano
        var l: [String] = []
        if us.tem(p) { l.append("US") }
        if cn.tem(p) { l.append("CN") }
        if eu.tem(p) { l.append("EU") }
        if l.isEmpty || br.tem(p) { l.insert("BR", at: 0) }
        return l
    }
    private static func resolve(_ base: String, _ nome: String?, _ d: String?, _ m: String?) -> String? {
        if let d = d.flatMap({ Int($0) }), let m = m.flatMap({ Int($0) }) {
            let a = Int(base.prefix(4)) ?? 0, x = Dia.iso(a, m, d)
            return Dia.dist(base, x) < -180 ? Dia.iso(a + 1, m, d) : x
        }
        let n = (nome ?? "").plano
        if n.hasPrefix("amanha") { return Dia.soma(base, 1) }
        guard let w = Dia.nomes.firstIndex(where: { $0.plano == n }) else { return nil }
        return Dia.soma(base, (w - Dia.sem(base) + 6) % 7 + 1)
    }
    private static func itens(_ t: String) -> [ItemAdiante] {
        var guarda: [String] = [], x = t
        while let r = parenteses.onde(x) { guarda.append(String(x[r])); x.replaceSubrange(r, with: "\u{1}\(guarda.count - 1)\u{2}") }
        return separa.divide(x).compactMap { p0 in
            var p = p0
            for (i, g) in guarda.enumerated() { p = p.replacingOccurrences(of: "\u{1}\(i)\u{2}", with: g) }
            let h = hora.acha(p)
            let n = fim.troca(verbo.troca(horaV.troca(horaP.troca(p)))).aparado
            guard n.utf16.count > 2, !que.tem(n), !feriado.tem(n.comMaiuscula) else { return nil }
            return ItemAdiante(hora: h.map { "\(Int($0[1]!) ?? 0)h" + ($0[2] ?? "00") } ?? "", nome: n.comMaiuscula, paises: paises(n))
        }
    }
    /// acha o dia dentro do pedaço: "Caged e ata do Fed na quarta"
    private static func noDia(_ p: String, _ base: String) -> (data: String?, t: String)? {
        guard let m = dentro.acha(p), let r = dentro.onde(p) else { return nil }
        return (resolve(base, m[1], m[2], m[3]), espacos.troca(String(p[..<r.lowerBound]) + " " + String(p[r.upperBound...]), " ").aparado)
    }
    // "Amanhã: ... Sexta: IPCA (9h)." separa na frase que começa com maiúscula
    private static func frases(_ s: String) -> [String] {
        let r = try! NSRegularExpression(pattern: "\\.\\s+(?=[A-ZÀ-Ú])")
        var out: [String] = [], i = s.startIndex
        for m in r.matches(in: s, range: NSRange(s.startIndex..., in: s)) { if let q = Range(m.range, in: s) { out.append(String(s[i..<q.lowerBound])); i = q.upperBound } }
        return out + [String(s[i...])]
    }
    static func ler(_ textos: [TextoMesa], hoje: String) -> [DiaAdiante] {
        var dias: [String: (itens: [ItemAdiante], forte: Int)] = [:]
        func poe(_ d: String, _ l: [ItemAdiante], _ forte: Int) {
            guard d > hoje, Dia.dist(hoje, d) <= 14, !l.isEmpty else { return }
            if let v = dias[d], forte < v.forte { return }
            dias[d] = (l, forte)
        }
        for t in textos.sorted(by: { $0.em < $1.em }) where ["agenda", "fechamento", "expectativa"].contains(t.tipo) {
            let base = Leitura.iso(t.em)
            for l0 in t.texto.filter({ !"*_\r".contains($0) }).components(separatedBy: "\n") {
                let l = l0.aparado
                if passou.tem(l) { continue }
                if let m = linhaDia.acha(l) {
                    let atual = resolve(base, m[1], m[2], m[3])
                    var por: [String: [ItemAdiante]] = [:]
                    for (i, f0) in frases(m[4]!).enumerated() {
                        var f = f0, dt = atual
                        if let o = fraseDia.acha(f0) { dt = resolve(base, o[1], o[2], o[3]); f = o[4]! } else if i > 0 || hojeNoComeco.tem(f0) { continue }
                        for p0 in ponto.divide(f) {
                            let p = feriadoNoFim.troca(p0), q = noDia(p, base)
                            if let k = q == nil ? dt : q!.data { por[k, default: []] += itens(q?.t ?? p) }
                        }
                    }
                    for (k, v) in por { poe(k, v, k == atual ? 2 : 1) }
                    continue
                }
                guard let m = semana.acha(l), !mexeu.tem(m[1]!) else { continue }
                var por: [String: [ItemAdiante]] = [:]
                for p in ponto.divide(m[1]!) { if let q = noDia(p, base), let k = q.data { por[k, default: []] += itens(q.t) } }
                for (k, v) in por { poe(k, v, 1) }
            }
        }
        return dias.keys.sorted().map { DiaAdiante(data: $0, itens: dias[$0]!.itens) }
    }
}

// ------------------------------------------------------------ a pauta do dia

struct EventoRelogio: Codable, Equatable {
    var id: String, em: Date, pais: String, titulo: String, previsao: String
    var frase: String?       // o resultado publicado
    var saiuEm: Date?        // quando a Mesa contou; sem texto, quando o número saiu
    var saiu: Bool { frase != nil || saiuEm != nil }
}

/// Uma linha do pé da tela: quando e o quê.
struct LinhaPauta: Equatable { var quando: String, oque: String }
struct VistaAgenda: Equatable { var rotulo: String, titulo: String, apoio: String, linhas: [LinhaPauta] }
struct VistaNoticias: Equatable { var rotulo: String, numero: String, como: String, frase: String, antes: LinhaPauta? }

struct Pauta: Codable, Equatable {
    var edicao: String
    var destaque: String?
    var eventos: [EventoRelogio]
    var adiante: [DiaAdiante]

    // ---------- leitura
    private static let pais = Rx("^(zona do euro|eua|estados unidos|brasil|china|alemanha)\\s*:\\s*")
    private static let preve = Rx("(?:previs[ãa]o|proje[çc][ãa]o)(?: de)?:?\\s+((?:[^.;)]|\\.(?=\\d))+)")
    private static let vazias: Set<String> = ["dos", "das", "del", "que", "com", "para", "eua", "novembro", "dezembro", "outubro", "resultado"]
    private static let us = Rx("\\beua\\b|estados unidos|american[oa]s?\\b|\\bfed\\b|fomc|federal reserve|payroll|powell|treasur|\\bcpi\\b|\\bpce\\b|\\bjolts\\b|nova york|wall street|\\bs&p\\b|nasdaq|dow jones|casa branca|trump")
    private static let br = Rx("copom|selic|ipca|\\bigp|\\bbc\\b|banco central do brasil|galípolo|haddad|ibovespa|\\bptax\\b|tesouro nacional|\\bibge\\b|caged|brasil(?!eiro em)")
    private static let cn = Rx("\\bchina\\b|chin[eê]s|chinesa|pequim|xangai|\\byuan\\b|xi jinping"), fora = Rx("zona do euro|\\beuro(peu|peia|pa)\\b|\\bBCE\\b|jap[ãa]o|reino unido|argentina")

    private static func doTexto(_ t: String) -> String {
        if fora.tem(t) { return "FORA" }
        if cn.tem(t) { return "CN" }
        let u = us.tem(t), b = br.tem(t)
        return u && !b ? "US" : b && !u ? "BR" : ""
    }
    private static func palavras(_ t: String) -> [String] { t.plano.split { !($0.isASCII && ($0.isLetter || $0.isNumber)) }.map(String.init).filter { $0.count >= 3 && !vazias.contains($0) } }
    /// De que dado o texto fala: mesmo país e mais palavras em comum; com uma palavra só, vale se um dado apenas serve.
    private static func liga(_ t: TextoMesa, _ ag: [(id: String, em: Date, pais: String, titulo: String)]) -> String? {
        let w = palavras(t.titulo), p1 = doTexto(t.titulo), pt = p1.isEmpty ? doTexto(t.texto.components(separatedBy: "\n")[0]) : p1
        let pe = { (e: (id: String, em: Date, pais: String, titulo: String)) in ["US", "BR", "CN"].contains(e.pais) ? e.pais : e.pais.isEmpty ? doTexto(e.titulo) : "FORA" }
        var melhor: (id: String, n: Double, dt: Double)?
        for e in ag {
            let n = palavras(e.titulo).filter(w.contains).count, q = pe(e)
            if n < 2 || (!pt.isEmpty && !q.isEmpty && pt != q) { continue }
            let x = (id: e.id, n: Double(n) + (pt.isEmpty && q == "BR" ? 0.5 : 0), dt: abs(t.em.timeIntervalSince(e.em)))
            if melhor == nil || x.n > melhor!.n || (x.n == melhor!.n && x.dt < melhor!.dt) { melhor = x }
        }
        if let m = melhor { return m.id }
        let w2 = palavras(Rx("expectativa|\\d{2}/\\d{2}").troca(t.titulo))
        let l = w2.isEmpty ? [] : ag.filter { e in let v = palavras(e.titulo), q = pe(e); return !(!p1.isEmpty && !q.isEmpty && p1 != q) && w2.allSatisfy(v.contains) }
        return l.count == 1 ? l[0].id : nil
    }

    static func ler(hoje h: [String: Any], diego g: [String: Any]?, agora: Date) -> Pauta? {
        guard let ed = (h["edicao"] as? [String: Any])?["data"] as? String else { return nil }
        let textos = ((g?["textos"] as? [[String: Any]]) ?? []).compactMap { t -> TextoMesa? in
            guard let s = (t["publicadoEm"] ?? t["criadoEm"]) as? String, let em = Leitura.data(s), em <= agora else { return nil }
            return TextoMesa(tipo: t["tipo"] as? String ?? "", titulo: t["titulo"] as? String ?? "", texto: t["texto"] as? String ?? "", em: em)
        }
        let ag = ((h["agenda"] as? [[String: Any]]) ?? []).compactMap { e -> (id: String, em: Date, pais: String, titulo: String, desc: String, r: [String: Any]?)? in
            guard let id = e["id"] as? String, let em = (e["em"] as? String).flatMap({ Leitura.data($0) }), let t = e["titulo"] as? String else { return nil }
            return (id, em, e["pais"] as? String ?? "", t, e["descricao"] as? String ?? "", e["resultado"] as? [String: Any])
        }
        // o dado que a Mesa já contou vale como saído, mesmo que o número ainda não tenha chegado ao arquivo
        var contado: [String: Date] = [:]
        for t in textos where t.tipo == "dado" && Leitura.iso(t.em) == ed {
            if let id = liga(t, ag.map { (id: $0.id, em: $0.em, pais: $0.pais, titulo: $0.titulo) }) { contado[id] = contado[id].map { max($0, t.em) } ?? t.em }
        }
        let ev = ag.map { e -> EventoRelogio in
            let fr = (e.r?["frase"] as? String)?.aparado
            return EventoRelogio(id: e.id, em: e.em, pais: e.pais, titulo: e.pais.isEmpty ? e.titulo : pais.troca(e.titulo).comMaiuscula,
                                 previsao: preve.acha(e.desc)?[1]?.aparado ?? "", frase: fr?.isEmpty == false ? fr : nil,
                                 saiuEm: contado[e.id] ?? (e.r?["em"] as? String).flatMap { Leitura.data($0) } ?? (e.r == nil ? nil : e.em))
        }
        return Pauta(edicao: ed, destaque: h["destaqueEvento"] as? String, eventos: ev, adiante: Proximos.ler(textos, hoje: Leitura.iso(agora)))
    }

    // ---------- Agenda: só o que vem
    private static func h(_ d: Date) -> String { hora(Formatar.hora(d)) }
    private static func hora(_ s: String) -> String { let x = s.hasPrefix("0") ? String(s.dropFirst()) : s; return x.hasSuffix("h00") ? String(x.dropLast(2)) : x }
    private static func as_(_ h: String) -> String { (h.hasPrefix("1h") ? " à " : " às ") + h }
    static func falta(_ d: Date, _ agora: Date) -> String {
        let m = max(1, Int((d.timeIntervalSince(agora) / 60).rounded()))
        return m < 60 ? "em \(m) min" : m < 1440 ? "em \(m / 60)h" + String(format: "%02d", m % 60) : Dia.nomes[Dia.sem(Leitura.iso(d))]
    }
    private static let nome = ["US": "EUA", "EU": "zona do euro", "CN": "China"]
    private static func horaBR(_ d: Date) -> Int { Calendar.brasilia.component(.hour, from: d) }

    /// O dado que fica no alto: o mais forte do dia enquanto não sai; depois, o próximo de hoje ou o que está atrasado.
    func noAlto(_ agora: Date) -> (ev: EventoRelogio, doDia: Bool, atrasado: Bool)? {
        let hoje = Leitura.iso(agora), pend = eventos.filter { !$0.saiu && Leitura.iso($0.em) == hoje }.sorted { $0.em < $1.em }, dia = Pauta.horaBR(agora) < 18
        if let f = pend.first(where: { $0.id == destaque }), f.em > agora || dia { return (f, true, f.em <= agora) }
        if let f = pend.first(where: { $0.em > agora }) { return (f, false, false) }
        return dia ? pend.first.map { ($0, false, true) } : nil
    }

    func agenda(_ agora: Date) -> VistaAgenda {
        let hoje = Leitura.iso(agora), fer = Datas.feriadoPerto(hoje), px = adiante.filter { $0.data > hoje }
        let dia = { (d: String) -> String in Dia.dist(hoje, d) == 1 ? "Amanhã" : Dia.dist(hoje, d) < 7 ? Dia.nomes[Dia.sem(d)].comMaiuscula : Dia.curto(d) }
        // "na quarta, 23/12"; mais longe, só a data
        let no = { (d: String) -> String in
            if Dia.dist(hoje, d) == 1 { return "amanhã, " + Dia.curto(d) }
            return Dia.dist(hoje, d) < 7 ? ([0, 6].contains(Dia.sem(d)) ? "no " : "na ") + Dia.nomes[Dia.sem(d)] + ", " + Dia.curto(d) : "em " + Dia.curto(d)
        }
        let ate = fer.map { $0.fim > $0.ini ? ", até " + Dia.curto($0.fim) : "" } ?? ""
        // o que ainda vem, na ordem: hoje, com o fechamento, e os próximos dias
        var fila: [(id: String, l: LinhaPauta)] = eventos.filter { !$0.saiu && $0.em > agora }.sorted { $0.em < $1.em }.map { e in
            let d = Leitura.iso(e.em)
            return (e.id, LinhaPauta(quando: (d == hoje ? "" : dia(d) + ", ") + Pauta.h(e.em), oque: e.titulo))
        }
        let fecha = Leitura.data(hoje + "T17:00:00-03:00")!, abre = !Datas.semPregao(hoje) && agora < fecha
        if abre {
            let i = eventos.filter { !$0.saiu && $0.em > agora && $0.em <= fecha }.count
            fila.insert(("fecha", LinhaPauta(quando: "17h", oque: "Fechamento do dólar")), at: i)
        }
        let datados = Set(eventos.filter { !$0.saiu && $0.em > agora }.map { Leitura.iso($0.em) })
        for q in px where !datados.contains(q.data) {
            for i in q.itens { fila.append(("px" + q.data + i.nome, LinhaPauta(quando: dia(q.data) + (i.hora.isEmpty ? "" : ", " + Pauta.hora(i.hora)), oque: i.nome))) }
        }

        var alto: VistaAgenda?, usou: Set<String> = [], feriadoNoAlto = false
        if let a = noAlto(agora) {
            let hh = Pauta.h(a.ev.em), pa = Pauta.nome[a.ev.pais].map { " · " + $0 } ?? ""
            usou = [a.ev.id]
            alto = a.atrasado
                ? VistaAgenda(rotulo: "Previsto para " + (hh.hasPrefix("1h") ? "a " : "as ") + hh, titulo: a.ev.titulo, apoio: "Ainda não chegou", linhas: [])
                : VistaAgenda(rotulo: (a.doDia ? "Destaque, " : "Próximo, ") + Pauta.falta(a.ev.em, agora) + pa, titulo: a.ev.titulo + Pauta.as_(hh), apoio: a.ev.previsao.isEmpty ? "" : "Previsão: " + a.ev.previsao, linhas: [])
        } else if abre {
            usou = ["fecha"]
            alto = VistaAgenda(rotulo: "Próximo, " + Pauta.falta(fecha, agora), titulo: "Fechamento do dólar às 17h", apoio: "", linhas: [])
        } else if let q = px.first, let i = q.itens.first(where: { !$0.hora.isEmpty }) {
            usou = ["px" + q.data + i.nome]
            alto = VistaAgenda(rotulo: "Próximo, " + no(q.data), titulo: i.nome + Pauta.as_(Pauta.hora(i.hora)), apoio: "", linhas: [])
        } else if let q = px.first, fer == nil || q.data < fer!.ini {
            let l = q.itens.prefix(2)   // o resto do dia desce para as linhas
            usou = Set(l.map { "px" + q.data + $0.nome })
            alto = VistaAgenda(rotulo: "Próximo, " + no(q.data), titulo: Datas.lista(l.enumerated().map { $0.offset == 0 ? $0.element.nome : $0.element.nome.noMeio }), apoio: "", linhas: [])
        } else if let f = fer {
            feriadoNoAlto = true
            let n = Dia.dist(hoje, f.ini)
            alto = f.ini <= hoje
                ? VistaAgenda(rotulo: "Hoje é feriado", titulo: f.nome, apoio: f.efeito + ate, linhas: [])
                : VistaAgenda(rotulo: "Feriado, " + (n == 1 ? "amanhã" : "em \(n) dias"), titulo: f.nome, apoio: Dia.nomes[Dia.sem(f.ini)].comMaiuscula + ", " + Dia.curto(f.ini) + ". " + f.efeito + ate, linhas: [])
        }
        // sem nada marcado: a próxima data certa do calendário
        let certas = Datas.adiante(hoje).filter { d in !(fer.map { $0.ini == d.data && $0.nome == d.nome } ?? false) }
        var resto = certas[...]
        if alto == nil, let a = resto.popFirst() { alto = VistaAgenda(rotulo: "Próxima data, em \(Dia.dist(hoje, a.data)) dias", titulo: a.nome + ", " + Dia.curto(a.data), apoio: a.x, linhas: []) }
        guard var v = alto else { return VistaAgenda(rotulo: "Agenda", titulo: "Nada marcado", apoio: "Os dados de cada dia saem às 6h.", linhas: []) }
        // embaixo: o feriado, que vem logo depois do destaque, e os próximos até completar duas linhas
        if let f = fer, !feriadoNoAlto { v.linhas.append(LinhaPauta(quando: "Feriado " + (f.ini <= hoje ? "hoje" : "\(Int(f.ini.suffix(2)) ?? 0)/\(Int(f.ini.dropFirst(5).prefix(2)) ?? 0)"), oque: f.nome)) }
        for x in fila where v.linhas.count < 2 && !usou.contains(x.id) { v.linhas.append(x.l) }
        if fila.allSatisfy({ usou.contains($0.id) }) { while v.linhas.count < 2, let a = resto.popFirst() { v.linhas.append(LinhaPauta(quando: Dia.curto(a.data), oque: a.curto)) } }
        return v
    }

    // ---------- Notícias: o último que saiu
    private static let corta = Rx(";|\\.\\s|\\.$"), mes = Rx(" de (?:janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)$")
    func noticias(_ agora: Date) -> VistaNoticias? {
        let l = eventos.filter { $0.saiu && Leitura.iso($0.em) == edicao && $0.em <= agora }.sorted { ($0.saiuEm ?? $0.em, $0.em) > ($1.saiuEm ?? $1.em, $1.em) }
        guard let u = l.first else { return nil }
        let q = u.frase.flatMap(Numero.ler), em = u.saiuEm ?? u.em
        let r = (edicao == Leitura.iso(agora) ? Pauta.h(em) : Dia.curto(edicao)) + ", " + u.titulo.noMeio + (Pauta.nome[u.pais].map { " · " + $0 } ?? "")
        let a = l.dropFirst().lazy.compactMap { e -> LinhaPauta? in e.frase.flatMap(Numero.ler).map { LinhaPauta(quando: Pauta.mes.troca(e.titulo), oque: $0.v.comUSD) } }.first
        return VistaNoticias(rotulo: r.comUSD, numero: q?.v.comUSD ?? "", como: q.map { $0.s.isEmpty ? "" : $0.s + ($0.s == "em linha" ? " com o esperado" : " do esperado") } ?? "",
                             frase: q != nil ? "" : u.frase.map { Pauta.corta.divide($0)[0].aparado.comUSD } ?? "O número está no app do iPhone.", antes: a)
    }
}
