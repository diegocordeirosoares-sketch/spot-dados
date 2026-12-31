// Cotação do dólar usada pelo app, pelo widget e pelo atalho da Siri.
// Fonte ao vivo: AwesomeAPI (a mesma do app web). Linha do dia: servidor spot-avisos (pontos de 5 em 5 minutos).
// A última cotação fica guardada no grupo do app, para o widget e para a tela sem internet.
import Foundation

struct Cotacao: Codable, Equatable {
    var valor: Double
    var variacaoPct: Double
    var minima: Double?
    var maxima: Double?
    var em: Date
    var pontos: [Double]?

    static let exemplo = Cotacao(valor: 5.7240, variacaoPct: 0.58, minima: 5.7130, maxima: 5.7850,
                                 em: Date(), pontos: [5.691, 5.705, 5.722, 5.741, 5.766, 5.784, 5.770, 5.752, 5.741, 5.733, 5.726, 5.724])

    enum Estado { case lateral, alta, queda, altaForte, quedaForte }
    // Faixas do $pot desde 02/12/2026: até 0,30% lateral; até 0,70% alta/queda; além disso, forte.
    var estado: Estado {
        // 13/12 (auditoria): limpa o ruído da conta (0,7000000000000117 é 0,70%, alta comum)
        let v = (variacaoPct * 1_000_000).rounded() / 1_000_000
        if abs(v) <= 0.30 { return .lateral }
        if v > 0.70 { return .altaForte }
        if v < -0.70 { return .quedaForte }
        return v > 0 ? .alta : .queda
    }
    var imagem: String {
        switch estado {
        case .lateral: return "spot-neutro"
        case .alta: return "spot-alta"
        case .queda: return "spot-queda"
        case .altaForte: return "spot-altaf"
        case .quedaForte: return "spot-quedaf"
        }
    }
}

enum Loja {
    static let grupo = "group.br.com.mesadecambio.spot"
    static var defaults: UserDefaults { UserDefaults(suiteName: grupo) ?? .standard }

    static func ultima() -> Cotacao? {
        // lê do grupo do app (widget) e, se não houver, da cópia do próprio app
        guard let d = defaults.data(forKey: "cotacao") ?? UserDefaults.standard.data(forKey: "cotacao") else { return nil }
        return try? JSONDecoder().decode(Cotacao.self, from: d)
    }
    static func guardar(_ c: Cotacao) {
        var c = c
        if c.pontos == nil, let antes = ultima(), Calendar.brasilia.isDate(antes.em, inSameDayAs: c.em) { c.pontos = antes.pontos }
        if let d = try? JSONEncoder().encode(c) { defaults.set(d, forKey: "cotacao"); UserDefaults.standard.set(d, forKey: "cotacao") }
    }
}

extension Calendar {
    static var brasilia: Calendar {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = TimeZone(identifier: "America/Sao_Paulo") ?? .current
        return c
    }
}

enum Mercado {
    // dias úteis, das 9h às 18h de Brasília
    static func aberto(_ d: Date = Date()) -> Bool {
        let c = Calendar.brasilia
        let dia = c.component(.weekday, from: d), h = c.component(.hour, from: d)
        return dia >= 2 && dia <= 6 && !semPregao(d) && h >= (pascoa(d) == 46 ? 13 : 9) && h < 18
    }
    // 31/12 (foto do widget do Diego, que dizia "Hoje, ao vivo" num dia sem pregão): as mesmas datas de app-previa/lib/feriados.js
    static func semPregao(_ d: Date) -> Bool {
        let c = Calendar.brasilia.dateComponents([.month, .day], from: d), md = (c.month ?? 0) * 100 + (c.day ?? 0)
        return [101, 421, 501, 907, 1012, 1102, 1115, 1120, 1224, 1225, 1231].contains(md) || [48, 47, 2, -60].contains(pascoa(d))
    }
    /// quantos dias faltam para a Páscoa do ano (Carnaval 48 e 47, Cinzas 46, Sexta-feira Santa 2, Corpus Christi 60 depois)
    static func pascoa(_ d: Date) -> Int {
        let cal = Calendar.brasilia, y = cal.component(.year, from: d)
        let a = y % 19, b = y / 100, c = y % 100, e = b % 4, f = (b + 8) / 25, g = (b - f + 1) / 3
        let h = (19 * a + b - b / 4 - g + 15) % 30, i = c / 4, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = (a + 11 * h + 22 * l) / 451
        let n = h + l - 7 * m + 114
        guard let p = cal.date(from: DateComponents(year: y, month: n / 31, day: n % 31 + 1, hour: 12)), let q = cal.date(bySettingHour: 12, minute: 0, second: 0, of: d) else { return 999 }
        return Int((p.timeIntervalSince(q) / 86400).rounded())
    }
}

enum Fonte {
    static let urlViva = URL(string: "https://economia.awesomeapi.com.br/json/last/USD-BRL")!
    static let urlSerie = URL(string: "https://spot-avisos.mesadecambio.workers.dev/serie")!

    static func pedir(_ url: URL) async -> Data? {
        var req = URLRequest(url: url)
        req.cachePolicy = .reloadIgnoringLocalCacheData
        req.timeoutInterval = 12
        req.setValue("SpotApp-iOS", forHTTPHeaderField: "User-Agent")
        guard let r = try? await URLSession.shared.data(for: req),
              let http = r.1 as? HTTPURLResponse, http.statusCode == 200 else { return nil }
        return r.0
    }

    static func numero(_ x: Any?) -> Double? {
        if let d = x as? Double { return d }
        if let s = x as? String { return Double(s) }
        if let n = x as? NSNumber { return n.doubleValue }
        return nil
    }

    /// Busca a cotação agora e guarda. Se falhar, devolve nil (quem chama usa a última guardada).
    static func buscar() async -> Cotacao? {
        guard let data = await pedir(urlViva),
              let j = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let q = j["USDBRL"] as? [String: Any],
              let bid = numero(q["bid"]), bid > 1 else { return nil }
        var em = Date()
        if let s = q["create_date"] as? String {
            let f = DateFormatter()
            f.locale = Locale(identifier: "en_US_POSIX")
            f.timeZone = TimeZone(identifier: "America/Sao_Paulo")
            f.dateFormat = "yyyy-MM-dd HH:mm:ss"
            em = f.date(from: s) ?? em
        }
        // mesma regra do app: cotação que foge mais de 3% da última guardada é ignorada. 13/12 (auditoria): só vale
        // contra uma guardada há menos de 3 dias; antes, depois de semanas sem abrir o app, o widget congelava.
        if let antes = ultima(), Date().timeIntervalSince(antes.em) < 3 * 86400, abs(bid / antes.valor - 1) > 0.03 { return nil }
        if bid > 20 { return nil }
        var c = Cotacao(valor: bid, variacaoPct: numero(q["pctChange"]) ?? 0, minima: numero(q["low"]), maxima: numero(q["high"]), em: em, pontos: nil)
        c.pontos = await serie(dia: em)
        // 31/12 (Diego: um fechamento só no app inteiro, o das 18h): a variação do widget usa a mesma base do app, e não a da fonte
        if let base = await fechamentoAntes(de: em), abs(bid / base - 1) < 0.15 { c.variacaoPct = (bid / base - 1) * 100 }
        Loja.guardar(c)
        return Loja.ultima() ?? c
    }

    static func ultima() -> Cotacao? { Loja.ultima() }

    /// o último preço que o servidor gravou no pregão anterior; ele não muda mais, então fica guardado
    static func fechamentoAntes(de em: Date) async -> Double? {
        let cal = Calendar.brasilia; var d = em, n = 0
        repeat { d = d.addingTimeInterval(-86400); n += 1 } while n < 12 && (cal.isDateInWeekend(d) || Mercado.semPregao(d))
        let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.timeZone = TimeZone(identifier: "America/Sao_Paulo"); f.dateFormat = "yyyy-MM-dd"
        let dia = f.string(from: d), u = UserDefaults.standard
        if u.string(forKey: "fech18-dia") == dia { let v = u.double(forKey: "fech18-valor"); if v > 1 { return v } }
        guard let url = URL(string: urlSerie.absoluteString + "?dia=" + dia), let data = await pedir(url),
              let j = try? JSONSerialization.jsonObject(with: data) as? [String: Any], j["dia"] as? String == dia,
              let p = (j["pontos"] as? [[String: Any]])?.last, let v = numero(p["valor"]), v > 1,
              let h = (p["em"] as? String)?.dropFirst(11).prefix(5), h >= "17:30" else { return nil }
        let r = (v * 1000).rounded() / 1000
        u.set(dia, forKey: "fech18-dia"); u.set(r, forKey: "fech18-valor")
        return r
    }

    static func serie(dia: Date) async -> [Double]? {
        guard let data = await pedir(urlSerie),
              let j = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let p = j["pontos"] as? [[String: Any]] else { return nil }
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = TimeZone(identifier: "America/Sao_Paulo")
        f.dateFormat = "yyyy-MM-dd"
        if let d = j["dia"] as? String, d != f.string(from: dia) { return nil }
        let v = p.compactMap { numero($0["valor"]) }.filter { $0 > 1 }
        return v.count >= 2 ? v : nil
    }
}

enum Formatar {
    static func numero(_ v: Double, casas: Int) -> String {
        let f = NumberFormatter()
        f.locale = Locale(identifier: "pt_BR")
        f.numberStyle = .decimal
        f.minimumFractionDigits = casas
        f.maximumFractionDigits = casas
        return f.string(from: NSNumber(value: v)) ?? String(format: "%.\(casas)f", v)
    }
    static func reais(_ v: Double) -> String { "R$ " + numero(v, casas: 3) }
    static func pct(_ v: Double) -> String { numero(abs(v), casas: 2) + "%" }
    static func seta(_ v: Double) -> String { v > 0.004 ? "▲" : v < -0.004 ? "▼" : "=" }
    static func hora(_ d: Date) -> String {
        // 10/12 (Diego): sem locale fixo, iPhone em 12 horas virava "7h30 PM". Sempre 19h30, horário de Brasília.
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = TimeZone(identifier: "America/Sao_Paulo")
        f.dateFormat = "HH'h'mm"
        return f.string(from: d)
    }
    /// 13/12 (auditoria): no widget, a cotação de outro dia leva a data junto ("11/12 17h59"), para não passar por de hoje
    static func quando(_ d: Date) -> String {
        Calendar.brasilia.isDateInToday(d) ? hora(d) : diaCurto(d) + " " + hora(d)
    }
    static func diaCurto(_ d: Date) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "pt_BR")
        f.timeZone = TimeZone(identifier: "America/Sao_Paulo")
        f.dateFormat = "dd/MM"
        return f.string(from: d)
    }
    /// Frase falada pela Siri. Sem previsão de preço.
    static func frase(_ c: Cotacao) -> String {
        let quando = Calendar.brasilia.isDateInToday(c.em) ? "hoje, às " + hora(c.em) : diaCurto(c.em) + ", às " + hora(c.em)
        let mov: String
        if abs(c.variacaoPct) < 0.005 { mov = "estável no dia" }
        else if c.variacaoPct > 0 { mov = "alta de " + pct(c.variacaoPct) + " no dia" }
        else { mov = "queda de " + pct(c.variacaoPct) + " no dia" }
        return "O dólar à vista está em " + reais(c.valor) + ", " + mov + ". Cotação de " + quando + "."
    }
}
