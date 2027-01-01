// O que o app do Apple Watch e o mostrador precisam saber. Tudo aqui é conta e leitura de arquivo, sem tela,
// para o teste (ios/TesteRelogio/main.swift) rodar sozinho no Mac da nuvem.
// Taxa: servidor spot-avisos (/dolar). Linha do dia e fechamento de ontem: /serie. Motivo e áudio: hoje.json e diego.json.
import Foundation

struct Ponto: Codable, Equatable { var em: Date; var valor: Double }

struct Motivo: Codable, Equatable {
    var texto: String
    var em: Date
    var de: Double?      // taxa na hora do fato, só no dia dele
}

/// O dia do dólar, como o relógio mostra.
struct DiaDoDolar: Codable, Equatable {
    var valor: Double
    var em: Date
    var base: Double?          // fechamento de ontem
    var variacaoPct: Double
    var pontos: [Ponto]
    var motivo: Motivo?
    var audio: URL?
    var audioEm: Date?
    var pauta: Pauta?          // Agenda e Notícias

    var estado: Cotacao.Estado { Cotacao(valor: valor, variacaoPct: variacaoPct, em: em).estado }
    var imagem: String {
        switch estado {
        case .lateral: return "relogio-neutro"
        case .alta: return "relogio-alta"
        case .queda: return "relogio-queda"
        case .altaForte: return "relogio-altaf"
        case .quedaForte: return "relogio-quedaf"
        }
    }
    /// O mercado está aberto e a taxa é de agora há pouco. Senão a tela diz de quando ela é.
    func aoVivo(_ agora: Date = Date()) -> Bool { Mercado.aberto(agora) && agora.timeIntervalSince(em) < 10 * 60 }
    func rotuloHora(_ agora: Date = Date()) -> String? {
        if aoVivo(agora) { return nil }
        if Calendar.brasilia.isDate(em, inSameDayAs: agora) {
            return (Mercado.aberto(agora) ? "Taxa das " : "Fechou às ") + Formatar.hora(em)
        }
        return "Fechou em " + Formatar.diaCurto(em)
    }
}

/// O que a pessoa anotou no iPhone. Vai do iPhone direto para o relógio dela; não passa pelo servidor.
struct MeuValor: Codable, Equatable {
    var objetivo = ""
    var lado = ""              // "paga", "recebe" ou "" (só acompanha)
    var valor = 0.0
    var moeda = "USD"          // "USD" ou "BRL"
    var taxaAnotada = 0.0
    var anotadaEm: Date?
    var aviso = 0.0

    var temValor: Bool { valor > 0 }
    var temAviso: Bool { aviso > 0 }

    init() {}
    /// Só entra o que faz sentido: valor torto ou taxa fora de 1 a 20 vira "não anotado".
    init(_ d: [String: Any]) {
        objetivo = String(((d["objetivo"] as? String) ?? "").trimmingCharacters(in: .whitespacesAndNewlines).prefix(24))
        let l = (d["lado"] as? String) ?? ""
        lado = ["paga", "recebe"].contains(l) ? l : ""
        if let v = Fonte.numero(d["valor"]), v.isFinite, v > 0, v <= 1_000_000_000 { valor = v }
        moeda = (d["moeda"] as? String) == "BRL" ? "BRL" : "USD"
        if let t = Fonte.numero(d["taxaAnotada"]), t > 1, t < 20 { taxaAnotada = t }
        if let t = Fonte.numero(d["aviso"]), t > 1, t < 20 { aviso = t }
        if let s = d["anotadaEm"] as? String { anotadaEm = Leitura.data(s) }
    }
    var dicionario: [String: Any] {
        var d: [String: Any] = ["objetivo": objetivo, "lado": lado, "valor": valor, "moeda": moeda, "taxaAnotada": taxaAnotada, "aviso": aviso]
        if let e = anotadaEm { d["anotadaEm"] = ISO8601DateFormatter().string(from: e) }
        return d
    }
}

/// A conta da segunda tela.
struct Conta: Equatable {
    var titulo: String        // "USD 100.000 hoje"
    var simbolo: String       // "R$" ou "USD"
    var numero: String        // "566.800"
    var diferenca: String?    // "R$ 6.400 a menos"
    var bom: Bool?            // a cor segue o bolso de quem anotou
    var desde: String?        // "que em 17/12"

    static func fazer(_ m: MeuValor, taxa: Double, agora: Date = Date()) -> Conta? {
        guard m.temValor, taxa > 1 else { return nil }
        // a mesma taxa de 3 casas que está escrita na primeira tela, para a conta bater com ela
        let t = (taxa * 1000).rounded() / 1000
        let emReais = m.moeda == "BRL"
        let hoje = emReais ? m.valor / t : m.valor * t
        var c = Conta(titulo: (emReais ? "R$ " : "USD ") + inteiro(m.valor) + " hoje", simbolo: emReais ? "USD" : "R$",
                      numero: inteiro(hoje), diferenca: nil, bom: nil, desde: nil)
        guard m.taxaAnotada > 1, let em = m.anotadaEm else { return c }
        let antes = emReais ? m.valor / m.taxaAnotada : m.valor * m.taxaAnotada
        let d = (hoje - antes).rounded()
        c.desde = Calendar.brasilia.isDate(em, inSameDayAs: agora) ? "desde as " + Formatar.hora(em) : "que em " + Formatar.diaCurto(em)
        if abs(d) < 1 {
            c.diferenca = "O mesmo"
            return c
        }
        c.diferenca = c.simbolo + " " + inteiro(abs(d)) + (d > 0 ? " a mais" : " a menos")
        // quem paga em dólar quer gastar menos reais; quem recebe em dólar quer mais reais. Com o valor em reais, o contrário
        if m.lado == "paga" { c.bom = emReais ? d > 0 : d < 0 }
        if m.lado == "recebe" { c.bom = emReais ? d < 0 : d > 0 }
        return c
    }
    static func inteiro(_ v: Double) -> String { Formatar.numero(v.rounded(), casas: 0) }

    /// O aviso que chegou: "Seus USD 100.000 dariam R$ 578.000."
    static func noAviso(_ m: MeuValor, taxa: Double) -> String? {
        guard let c = fazer(m, taxa: taxa) else { return nil }
        return "Seus " + c.titulo.replacingOccurrences(of: " hoje", with: "") + " dariam " + c.simbolo + " " + c.numero + "."
    }
    /// A taxa escrita no aviso do servidor ("Dólar a R$ 5,780").
    static func taxaDoTexto(_ s: String) -> Double? {
        guard let r = s.range(of: #"\d{1,2},\d{2,4}"#, options: .regularExpression) else { return nil }
        let v = Double(s[r].replacingOccurrences(of: ",", with: "."))
        return v.flatMap { $0 > 1 && $0 < 20 ? $0 : nil }
    }
}

enum Leitura {
    static func data(_ s: String) -> Date? {
        let f = ISO8601DateFormatter()
        if let d = f.date(from: s) { return d }
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return f.date(from: s)
    }
    static func iso(_ d: Date) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX"); f.timeZone = TimeZone(identifier: "America/Sao_Paulo"); f.dateFormat = "yyyy-MM-dd"
        return f.string(from: d)
    }
    private static func objeto(_ d: Data?) -> [String: Any]? {
        d.flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] }
    }

    static func taxa(_ d: Data?) -> (valor: Double, pct: Double?, em: Date)? {
        guard let q = objeto(d)?["USDBRL"] as? [String: Any], let v = Fonte.numero(q["bid"]), v > 1, v < 20,
              let s = q["create_date"] as? String, let em = data(s.replacingOccurrences(of: " ", with: "T") + "-03:00") else { return nil }
        return (v, Fonte.numero(q["pctChange"]), em)
    }
    static func serie(_ d: Data?) -> (dia: String, pontos: [Ponto])? {
        guard let j = objeto(d), let dia = j["dia"] as? String, let l = j["pontos"] as? [[String: Any]] else { return nil }
        let p = l.compactMap { x -> Ponto? in
            guard let v = Fonte.numero(x["valor"]), v > 1, let s = x["em"] as? String, let em = data(s) else { return nil }
            return Ponto(em: em, valor: v)
        }.sorted { $0.em < $1.em }
        return p.isEmpty ? nil : (dia, p)
    }
    /// O último preço de ontem, se a linha de ontem está quase inteira (mesma regra do app: entre 17h30 e 18h05).
    static func fechamento(_ d: Data?, dia: String) -> Double? {
        guard let s = serie(d), s.dia == dia else { return nil }
        let c = Calendar.brasilia
        let minuto = { (x: Date) in c.component(.hour, from: x) * 60 + c.component(.minute, from: x) }
        guard let u = s.pontos.last(where: { minuto($0.em) <= 18 * 60 + 5 }), minuto(u.em) >= 17 * 60 + 30 else { return nil }
        return u.valor
    }
    static func utilAnterior(_ d: Date) -> Date {
        var x = d
        repeat { x = Calendar.brasilia.date(byAdding: .day, value: -1, to: x) ?? x.addingTimeInterval(-86400) }
        while [1, 7].contains(Calendar.brasilia.component(.weekday, from: x))
        return x
    }

    /// Junta as leituras num dia só. `antes` é o que já estava guardado no relógio.
    static func montar(taxa t: (valor: Double, pct: Double?, em: Date)?, serie s: (dia: String, pontos: [Ponto])?,
                       fechamento: Double?, hoje: Data?, diego: Data?, antes: DiaDoDolar?, agora: Date = Date()) -> DiaDoDolar? {
        var valor: Double, em: Date, pct: Double?
        if let t, s.map({ abs(t.valor / $0.pontos.last!.valor - 1) <= 0.03 || $0.dia != iso(t.em) }) ?? true { valor = t.valor; em = t.em; pct = t.pct }
        else if let u = s?.pontos.last { valor = u.valor; em = u.em; pct = nil }   // taxa que foge mais de 3% da linha do dia não entra
        else { return antes }
        if em > agora { em = agora }
        let pauta = objeto(hoje).flatMap { Pauta.ler(hoje: $0, diego: objeto(diego), agora: agora) } ?? antes?.pauta
        let h = objeto(hoje), cot = h?["cotacao"] as? [String: Any]
        let edicao = (h?["edicao"] as? [String: Any])?["data"] as? String
        // fim de semana e feriado: vale o último pregão, o mesmo que o iPhone mostra, e não uma cotação solta de um dia
        // em que a bolsa não abriu (25/12: a fonte ainda mexia em 24/12, sem pregão, e a variação saía 0,00%)
        if let e = edicao, iso(em) != iso(agora) || Datas.semPregao(iso(em)), iso(em) != e, let v = Fonte.numero(cot?["valor"]), v > 1, v < 20,
           let q = (cot?["observadoEm"] as? String).flatMap({ data($0) }), iso(q) == e {
            let fe = h?["fechamento"] as? [String: Any]
            let usd = fe?["data"] as? String == e ? ((fe?["itens"] as? [[String: Any]]) ?? []).first { $0["id"] as? String == "usd" } : nil
            let b = Fonte.numero(cot?["fechamentoAnterior"])
            let daEdicao = ((h?["serie"] as? [[String: Any]]) ?? []).compactMap { x -> Ponto? in
                guard let n = Fonte.numero(x["valor"]), n > 1, let d = (x["em"] as? String).flatMap({ data($0) }) else { return nil }
                return Ponto(em: d, valor: n)
            }.sorted { $0.em < $1.em }
            let p = s?.dia == e ? s!.pontos : daEdicao
            var r = DiaDoDolar(valor: v, em: q, base: b, variacaoPct: Fonte.numero(usd?["variacaoPct"]) ?? b.map { (v / $0 - 1) * 100 } ?? 0, pontos: p, motivo: nil, audio: nil, audioEm: nil)
            r.motivo = motivo(h!, dia: e, valor: v, base: b, pontos: p, agora: agora)
            comAudio(&r, diego, antes)
            r.pauta = pauta
            return r
        }
        let dia = iso(em)
        var pontos = s?.dia == dia ? s!.pontos : (antes.flatMap { iso($0.em) == dia ? $0.pontos : nil } ?? [])
        if let u = pontos.last, em.timeIntervalSince(u.em) > 30 { pontos.append(Ponto(em: em, valor: valor)) }

        var base = fechamento
        if base == nil, edicao == dia { base = Fonte.numero(cot?["fechamentoAnterior"]) }
        if base == nil, let a = antes, iso(a.em) == dia { base = a.base }
        if let b = base, abs(valor / b - 1) > 0.08 { base = nil }
        if let b = base { pct = (valor / b - 1) * 100 }

        var r = DiaDoDolar(valor: valor, em: em, base: base, variacaoPct: pct ?? 0, pontos: pontos, motivo: nil, audio: nil, audioEm: nil)
        r.motivo = h == nil ? antes?.motivo : motivo(h!, dia: dia, valor: valor, base: base, pontos: pontos, agora: agora)
        comAudio(&r, diego, antes)
        r.pauta = pauta
        return r
    }
    private static func comAudio(_ r: inout DiaDoDolar, _ diego: Data?, _ antes: DiaDoDolar?) {
        if let g = objeto(diego) {
            if let a = g["audio"] as? [String: Any], let u = (a["url"] as? String).flatMap(URL.init(string:)),
               u.scheme == "https", u.host == "app.mesadecambio.com.br" {
                r.audio = u; r.audioEm = (a["em"] as? String).flatMap { data($0) }
            }
        } else { r.audio = antes?.audio; r.audioEm = antes?.audioEm }
    }

    static func taxaEm(_ q: Date, _ pontos: [Ponto]) -> Double? {
        pontos.min { abs($0.em.timeIntervalSince(q)) < abs($1.em.timeIntervalSince(q)) }.flatMap { abs($0.em.timeIntervalSince(q)) <= 15 * 60 ? $0.valor : nil }
    }

    /// "Por que mexeu?": a resposta escrita pela Mesa; sem ela, o último dado que saiu; sem dado, o resumo do dia.
    /// Aqui ninguém deduz motivo nem monta frase: só entra o texto publicado, que já passou pela trava de tom.
    static func motivo(_ h: [String: Any], dia: String, valor: Double, base: Double?, pontos: [Ponto], agora: Date) -> Motivo? {
        let limpo = { (x: Any?) -> String? in
            guard let s = (x as? String)?.trimmingCharacters(in: .whitespacesAndNewlines), !s.isEmpty else { return nil }
            return s.hasSuffix(".") || s.hasSuffix("?") || s.hasSuffix("!") ? s : s + "."
        }
        let doDia = { (e: Date) in iso(e) == dia && e <= agora }
        let fechou = !Mercado.aberto(agora) && Calendar.brasilia.component(.hour, from: agora) >= 18 || iso(agora) != dia
        let analises = ((h["analises"] as? [[String: Any]]) ?? []).compactMap { a -> (Motivo, Bool)? in
            guard let t = limpo(a["texto"]), let e = (a["em"] as? String).flatMap({ data($0) }), doDia(e) else { return nil }
            return (Motivo(texto: t, em: e, de: nil), a["fechamento"] as? Bool ?? false)
        }.sorted { $0.0.em < $1.0.em }
        if fechou, let f = analises.last(where: { $0.1 }) { return f.0 }
        if !fechou, let a = analises.last(where: { !$0.1 })?.0, agora.timeIntervalSince(a.em) <= 4 * 3600,
           let de = taxaEm(a.em, pontos), let b = base, !virou((de / b - 1) * 100, (valor / b - 1) * 100) { return a }
        let edicao = (h["edicao"] as? [String: Any])?["data"] as? String
        if !fechou, edicao == dia {
            let dados = ((h["agenda"] as? [[String: Any]]) ?? []).compactMap { x -> Motivo? in
                guard let r = x["resultado"] as? [String: Any], let t = limpo(r["frase"]),
                      let e = ((x["em"] as? String) ?? (r["em"] as? String)).flatMap({ data($0) }), doDia(e) else { return nil }
                return Motivo(texto: t, em: e, de: taxaEm(e, pontos))
            }
            if let u = dados.max(by: { $0.em < $1.em }) { return u }
        }
        guard let t = limpo(h["resumo"]) else { return nil }
        let e = (h["atualizadoEm"] as? String).flatMap { data($0) } ?? edicao.flatMap { data($0 + "T12:00:00-03:00") } ?? agora
        return Motivo(texto: t, em: e, de: nil)
    }
    // mesma regra de app-previa/lib/analise-dia.js: o dólar virou depois da resposta, ela sai
    static func virou(_ de: Double, _ x: Double) -> Bool {
        if abs(de) < 0.15 { return abs(x - de) > 0.30 }
        let lado = de > 0 ? 1.0 : -1.0, anda = (x - de) * lado
        return anda < -0.30 || anda > 0.70 || x * lado < -0.05
    }
}

enum FonteRelogio {
    static let servidor = "https://spot-avisos.mesadecambio.workers.dev"
    static let site = "https://app.mesadecambio.com.br/"

    /// `completo` busca também a linha do dia, o motivo e o áudio; a taxa vem sempre.
    static func buscar(completo: Bool, antes: DiaDoDolar?) async -> DiaDoDolar? {
        async let a = Fonte.pedir(URL(string: servidor + "/dolar")!)
        guard completo || antes == nil else {
            guard var r = antes, let t = Leitura.taxa(await a) else { return nil }
            let hj = Leitura.iso(Date())
            if Leitura.iso(r.em) != hj, Leitura.iso(t.em) != hj || Datas.semPregao(hj) { return r }   // dia sem pregão: nada mudou
            guard Leitura.iso(t.em) == Leitura.iso(r.em), abs(t.valor / r.valor - 1) <= 0.03 else { return nil }
            r.valor = t.valor; r.em = min(t.em, Date())
            if let b = r.base { r.variacaoPct = (t.valor / b - 1) * 100 } else if let p = t.pct { r.variacaoPct = p }
            if let u = r.pontos.last, r.em.timeIntervalSince(u.em) > 60 { r.pontos.append(Ponto(em: r.em, valor: r.valor)) }
            return r
        }
        let agora = Int(Date().timeIntervalSince1970)
        async let b = Fonte.pedir(URL(string: servidor + "/serie")!)
        async let c = Fonte.pedir(URL(string: site + "hoje.json?t=\(agora)")!)
        async let d = Fonte.pedir(URL(string: site + "diego.json?t=\(agora)")!)
        let t = Leitura.taxa(await a), s = Leitura.serie(await b)
        var fech: Double?
        if let em = t?.em ?? s?.pontos.last?.em {
            // feriado: anda para trás até achar um dia com linha
            var x = em
            for _ in 0..<4 where fech == nil {
                x = Leitura.utilAnterior(x)
                fech = await fechamentoDe(Leitura.iso(x))
            }
        }
        return Leitura.montar(taxa: t, serie: s, fechamento: fech, hoje: await c, diego: await d, antes: antes)
    }
    // ontem não muda mais: fica guardado
    private static func fechamentoDe(_ dia: String) async -> Double? {
        let k = "fech-" + dia
        let g = UserDefaults.standard.double(forKey: k)
        if g > 1 { return g }
        guard let v = Leitura.fechamento(await Fonte.pedir(URL(string: servidor + "/serie?dia=" + dia)!), dia: dia) else { return nil }
        for x in UserDefaults.standard.dictionaryRepresentation().keys where x.hasPrefix("fech-") { UserDefaults.standard.removeObject(forKey: x) }
        UserDefaults.standard.set(v, forKey: k)
        return v
    }
}
