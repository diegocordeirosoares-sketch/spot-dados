// Ajudas só para os testes no Mac da nuvem (GitHub Actions): prepara o app para a foto da tela
// e desenha os widgets e o cartão da Siri em PNG, porque o simulador não deixa pôr widget na tela sozinho.
import SwiftUI
import UserNotifications

enum Ensaio {
    // mesmas preferências que os testes do app web usam (pula a tela de boas-vindas e o tour)
    static let prepararJS = """
    try {
      localStorage.setItem('spot-inicio-visto', '1'); localStorage.setItem('spot-apelido-perguntou', '1');
      localStorage.setItem('spot-perfil-perguntou', '1'); localStorage.setItem('spot-instalar-fechado', '9999999999999');
      localStorage.setItem('spot-usou', '{"tour":1}');
      localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 50000 }));
      // 15/12 (fotos da loja do iPad): sem os convites de alertas e de perfil cobrindo a tela
      localStorage.setItem('spot-convite-avisos', JSON.stringify({ n: 9, ult: Date.now(), fim: 1 }));
      localStorage.setItem('spot-convite-perfil', JSON.stringify({ n: 9, ult: Date.now(), fim: 1 }));
      if (!localStorage.getItem('spot-alertas')) localStorage.setItem('spot-alertas', JSON.stringify([{ valor: 6.20, dir: 'acima', criadoEm: Date.now() }]));
    } catch (e) {}
    """

    /// Nos testes, usa o dia já fechado que o site local mostra (hoje.json + linha do servidor daquele dia).
    @MainActor
    static func doDiaFechado() async -> Cotacao? {
        guard UserDefaults.standard.string(forKey: "base") != nil,
              let u = URL(string: "../hoje.json", relativeTo: Navegador.inicio)?.absoluteURL,
              let d = await Fonte.pedir(u),
              let j = try? JSONSerialization.jsonObject(with: d) as? [String: Any],
              let cot = j["cotacao"] as? [String: Any], let v = Fonte.numero(cot["valor"]),
              let ed = j["edicao"] as? [String: Any], let dia = ed["data"] as? String else { return nil }
        let ant = Fonte.numero(cot["fechamentoAnterior"])
        var em = ISO8601DateFormatter().date(from: (cot["observadoEm"] as? String) ?? "") ?? Date()
        if em.timeIntervalSince1970 < 1 { em = Date() }
        var pontos: [Double]? = nil
        if let su = URL(string: "https://spot-avisos.mesadecambio.workers.dev/serie?dia=" + dia), let sd = await Fonte.pedir(su),
           let sj = try? JSONSerialization.jsonObject(with: sd) as? [String: Any], let p = sj["pontos"] as? [[String: Any]] {
            let vs = p.compactMap { Fonte.numero($0["valor"]) }.filter { $0 > 1 }
            if vs.count >= 2 { pontos = vs }
        }
        if pontos == nil, let se = j["serie"] as? [[String: Any]] { pontos = se.compactMap { Fonte.numero($0["valor"]) } }
        let c = Cotacao(valor: v, variacaoPct: ant.map { (v / $0 - 1) * 100 } ?? 0, minima: pontos?.min(), maxima: pontos?.max(), em: em, pontos: pontos)
        Loja.guardar(c)
        return c
    }

    /// 31/12: cada widget em cada situação, no tamanho do iPhone (158 e 338 pontos), com as letras e o desenho de verdade.
    @MainActor
    static func fotosDosWidgets(_ pasta: URL) {
        func foto<V: View>(_ v: V, _ nome: String, _ w: CGFloat, _ h: CGFloat, fundo: Color? = Tinta.creme, margem: CGFloat = 16) {
            let r = ImageRenderer(content: v.padding(margem).frame(width: w, height: h).background(fundo ?? .clear).clipShape(RoundedRectangle(cornerRadius: fundo == nil ? 0 : 24, style: .continuous)))
            r.scale = 3
            if let p = r.uiImage?.pngData() { try? p.write(to: pasta.appendingPathComponent("w-" + nome + ".png")) }
        }
        let D = { (s: String) in Leitura.data(s + ":00-03:00")! }
        let a = Exemplo.agora, d = Exemplo.dia, m = Exemplo.meu, n = MeuObjetivo()
        foto(DolarMedio(d: d, m: m, agora: a), "medio-aberto", 338, 158); foto(DolarMedio(d: d, m: n, agora: a), "medio-sem-alerta", 338, 158)
        var longe = m; longe.alerta = 5.2; foto(DolarMedio(d: d, m: longe, agora: a), "medio-alerta-longe", 338, 158); longe.alerta = 6.25; foto(DolarMedio(d: d, m: longe, agora: a), "medio-alerta-acima", 338, 158)
        var cedo = d; cedo.pregao = "2026-12-29"; cedo.em = D("2026-12-29T18:00"); cedo.valor = 5.683; cedo.base = 5.687; cedo.temAbertura = true
        foto(DolarMedio(d: cedo, m: m, agora: D("2026-12-30T07:30")), "medio-manha", 338, 158); cedo.temAbertura = false; cedo.pauta = nil; foto(DolarMedio(d: cedo, m: m, agora: D("2026-12-30T05:30")), "medio-manha-vazia", 338, 158)
        foto(DolarMedio(d: cedo, m: m, agora: D("2026-12-30T10:30")), "medio-atrasado", 338, 158)
        var fim = d; fim.em = D("2026-12-30T18:00"); fim.valor = 5.716; fim.frase = "PTAX de fim de ano agita o dólar"; fim.temFechamento = true
        fim.pontos += [("15:10", 5.7229), ("15:25", 5.7389), ("15:40", 5.7264), ("16:05", 5.7214), ("16:40", 5.7303), ("17:10", 5.7264), ("17:40", 5.719), ("18:00", 5.716)].map { Ponto(em: D("2026-12-30T" + $0.0), valor: $0.1) }
        foto(DolarMedio(d: fim, m: m, agora: D("2026-12-30T19:00")), "medio-fechamento", 338, 158); foto(DolarMedio(d: fim, m: m, agora: D("2026-12-31T10:00")), "medio-folga", 338, 158)
        fim.frase = ""; fim.temFechamento = false; foto(DolarMedio(d: fim, m: m, agora: D("2026-12-30T18:10")), "medio-fechou-sem-texto", 338, 158)
        foto(DolarMedio(d: nil, m: n, agora: a), "medio-sem-dado", 338, 158)
        foto(DolarPequeno(d: d, m: m, agora: a), "pequeno", 158, 158); foto(DolarPequeno(d: d, m: n, agora: a), "pequeno-sem-alerta", 158, 158); foto(DolarPequeno(d: fim, m: m, agora: D("2027-01-02T10:00")), "pequeno-folga", 158, 158)
        foto(ObjetivoPequeno(d: d, m: m, agora: a), "objetivo", 158, 158); foto(ObjetivoPequeno(d: d, m: n, agora: a), "objetivo-vazio", 158, 158)
        var g = m; g.nome = "Importação de máquinas"; g.rotulo = "Importo"; g.valor = 9_850_000; g.temParte = false; g.falta = g.valor; g.taxaAnotada = 5.60; foto(ObjetivoPequeno(d: d, m: g, agora: a), "objetivo-grande", 158, 158)
        g = m; g.lado = "recebe"; g.nome = "Exportação"; g.rotulo = "Exporto"; g.taxaAnotada = 5.5; foto(ObjetivoPequeno(d: d, m: g, agora: a), "objetivo-recebe", 158, 158); g = m; g.falta = 0; foto(ObjetivoPequeno(d: d, m: g, agora: a), "objetivo-completo", 158, 158)
        let p = ProximoDado.achar(d.pauta, a)
        foto(AgendaPequena(p: p), "agenda", 158, 158); foto(AgendaPequena(p: ProximoDado.achar(nil, D("2026-12-31T10:00"))), "agenda-sem-edicao", 158, 158)
        foto(AgendaPequena(p: ProximoDado(dia: "Seg, 04/01", hora: "8h25", nome: "Boletim Focus", curto: "Focus", depois: "")), "agenda-outro-dia", 158, 158)
        foto(DolarBloqueio(d: d, agora: a).foregroundStyle(.white), "bloqueio-dolar", 160, 72, fundo: nil, margem: 0); foto(DolarBloqueio(d: fim, agora: D("2027-01-02T10:00")).foregroundStyle(.white), "bloqueio-dolar-folga", 160, 72, fundo: nil, margem: 0)
        foto(AlertaCirculo(d: d, m: m).foregroundStyle(.white).tint(.white), "bloqueio-alerta", 72, 72, fundo: nil, margem: 0); foto(AlertaCirculo(d: d, m: n).foregroundStyle(.white).tint(.white), "bloqueio-alerta-vazio", 72, 72, fundo: nil, margem: 0)
        foto(AgendaCirculo(p: p).foregroundStyle(.white), "bloqueio-agenda", 72, 72, fundo: nil, margem: 0)
        let e = Tinta(claro: false)
        foto(DolarPequeno(d: d, m: m, agora: a, t: e), "deitado-dolar", 158, 158, fundo: .black); foto(ObjetivoPequeno(d: d, m: m, agora: a, t: e), "deitado-objetivo", 158, 158, fundo: .black)
        foto(DolarMedio(d: d, m: m, agora: a, t: Tinta(claro: false, cheia: false)), "medio-tingido", 338, 158, fundo: Color.gray)
        try? DolarBloqueio.linha(d, a).write(to: pasta.appendingPathComponent("w-linha.txt"), atomically: true, encoding: .utf8)
    }

    @MainActor
    static func rodarSePedido() async {
        guard UserDefaults.standard.bool(forKey: "renderizarWidgets") else { return }
        var achou = await doDiaFechado()
        if achou == nil { achou = await Fonte.buscar() }
        let c = achou ?? Loja.ultima() ?? .exemplo
        if Loja.ultima() == nil { Loja.guardar(c) } // para a foto da tela sem internet
        let pasta = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("ensaio")
        try? FileManager.default.createDirectory(at: pasta, withIntermediateDirectories: true)
        func salvar<V: View>(_ v: V, _ nome: String, _ w: CGFloat, _ h: CGFloat, raio: CGFloat = 22, fundo: Color = Cores.fundo) {
            let r = ImageRenderer(content: v.padding(16).frame(width: w, height: h).background(fundo).clipShape(RoundedRectangle(cornerRadius: raio, style: .continuous)).environment(\.colorScheme, .dark))
            r.scale = 3
            if let img = r.uiImage, let png = img.pngData() { try? png.write(to: pasta.appendingPathComponent(nome + ".png")) }
        }
        fotosDosWidgets(pasta)
        salvar(CartaoSiri(c: c), "siri-cartao", 360, 110, raio: 20)
        try? Formatar.frase(c).write(to: pasta.appendingPathComponent("siri-frase.txt"), atomically: true, encoding: .utf8)
        try? "ok".write(to: pasta.appendingPathComponent("pronto.txt"), atomically: true, encoding: .utf8)
    }

    /// 31/12 (rodapé): "-medirPe YES" escreve em Documents/pe.json onde a página e a barra param no aparelho (.github/workflows/pe-iphone.yml).
    @MainActor
    static func medirPeSePedido() async {
        #if DEBUG
        guard UserDefaults.standard.bool(forKey: "medirPe"), let pasta = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first else { return }
        try? await Task.sleep(for: .seconds(20))
        let w = Navegador.compartilhado.web
        let r = try? await w.callAsyncJavaScript("""
        const s = document.querySelector('#ag5').shadowRoot, e = document.createElement('i'); e.style.cssText = 'position:fixed;height:env(safe-area-inset-bottom,0px)'; document.body.append(e);
        const env = e.getBoundingClientRect().height, b = s.querySelector('#nvc .tb').getBoundingClientRect(), a = s.querySelector('.app').getBoundingClientRect(); e.remove();
        return JSON.stringify({ claro: document.documentElement.className, pagina: innerHeight, larg: innerWidth, env, barra: b.bottom, app: a.bottom, molde: document.querySelector('meta[name=viewport]').content });
        """, contentWorld: .page)
        let q = w.convert(w.bounds, to: nil), tela = w.window?.bounds.height ?? 0
        // os dias úteis de 2027 em que o widget diz que não há pregão, para conferir com o calendário do app
        let cal = Calendar.brasilia, fd = DateFormatter(); fd.locale = Locale(identifier: "en_US_POSIX"); fd.timeZone = cal.timeZone; fd.dateFormat = "yyyy-MM-dd"
        let ini = cal.date(from: DateComponents(year: 2027, month: 1, day: 1, hour: 15))!
        let fechados = (0..<365).compactMap { cal.date(byAdding: .day, value: $0, to: ini) }.filter { !cal.isDateInWeekend($0) && !Mercado.aberto($0) }.map { fd.string(from: $0) }
        let cw = await Fonte.buscar(), wid = cw.map { Formatar.reais($0.valor) + " " + Formatar.seta($0.variacaoPct) + " " + Formatar.pct($0.variacaoPct) } ?? "sem cotação"
        // a fonte da taxa às vezes recusa as máquinas do GitHub: a base da variação é conferida à parte
        let base = await Fonte.fechamentoAntes(de: cal.date(from: DateComponents(year: 2026, month: 12, day: 30, hour: 18))!) ?? 0
        let cinzas = cal.date(from: DateComponents(year: 2027, month: 2, day: 10, hour: 12, minute: 30))!
        try? JSONSerialization.data(withJSONObject: ["widget": wid, "baseDoWidget": base, "semPregao": fechados, "cinzasAntesDas13": Mercado.aberto(cinzas), "pagina": (r as? String) ?? "sem resposta", "webAte": q.maxY, "webDe": q.minY, "tela": tela, "segura": w.window?.safeAreaInsets.bottom ?? -1], options: [.sortedKeys]).write(to: pasta.appendingPathComponent("pe.json"))
        #endif
    }

    /// 31/12 (vidro da Apple): "-ensaioBarra YES" passeia pelas telas, para as fotos de .github/workflows/barra-iphone.yml, e escreve em
    /// Documents/barra.json o que a página pediu e onde cada parte da barra parou no aparelho.
    @MainActor
    static func barraSePedido() async {
        #if DEBUG
        guard UserDefaults.standard.bool(forKey: "ensaioBarra"), let pasta = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first else { return }
        let n = Navegador.compartilhado, w = n.web
        var saida: [String: Any] = [:]
        func js(_ s: String) async -> String { ((try? await w.callAsyncJavaScript(s, contentWorld: .page)) as? String) ?? "sem resposta" }
        func passo(_ nome: String, _ s: String) async {
            _ = await js(s); try? await Task.sleep(for: .seconds(3))
            saida[nome] = ["visivel": n.barra.visivel, "marcada": n.barra.marcada, "pagina": await js("return JSON.stringify(window.SpotBarra ? { ...SpotBarra.estado(), some: getComputedStyle(document.querySelector('#ag5').shadowRoot.querySelector('#nvc')).opacity } : 0)")]
            if nome == "agora" { saida["partes"] = partes(w.window) }
            try? JSONSerialization.data(withJSONObject: saida, options: [.sortedKeys]).write(to: pasta.appendingPathComponent("barra.json"))
            try? nome.write(to: pasta.appendingPathComponent("passo.txt"), atomically: true, encoding: .utf8)
            // espera a foto: a máquina do GitHub escreve o nome do passo quando terminou
            for _ in 0..<60 { if (try? String(contentsOf: pasta.appendingPathComponent("foi.txt"), encoding: .utf8))?.contains(nome) == true { break }; try? await Task.sleep(for: .seconds(1)) }
        }
        func partes(_ j: UIWindow?) -> [String] {
            func acha(_ v: UIView) -> UITabBar? { (v as? UITabBar) ?? v.subviews.lazy.compactMap(acha).first }
            guard let j, let t = acha(j) else { return [] }
            var l: [String] = []
            func anda(_ v: UIView, _ f: Int) { let q = v.convert(v.bounds, to: nil); l.append(String(repeating: " ", count: f) + "\(type(of: v)) \(Int(q.minX)),\(Int(q.minY)) \(Int(q.width))x\(Int(q.height))"); if f < 5 { v.subviews.forEach { anda($0, f + 1) } } }
            anda(t, 0); return l
        }
        try? await Task.sleep(for: .seconds(20))
        let r = "const s=document.querySelector('#ag5').shadowRoot;"
        let rola = "const a=[...s.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+60&&e.clientHeight>400&&/auto|scroll/.test(getComputedStyle(e).overflowY));a.forEach(e=>e.scrollTop=PX);"
        await passo("agora", "return ''")
        await passo("noticias", r + "s.querySelector('#nvc [data-aba=\"1\"]').click();await new Promise(f=>setTimeout(f,900));" + rola.replacingOccurrences(of: "PX", with: "150"))
        await passo("agenda", r + "s.querySelector('#nvc [data-aba=\"2\"]').click();await new Promise(f=>setTimeout(f,900));" + rola.replacingOccurrences(of: "PX", with: "230"))
        await passo("mesa", r + "s.querySelector('#nvc [data-aba=\"4\"]').click()")
        await passo("folha", r + "s.querySelector('#nvc [data-aba=\"0\"]').click();await new Promise(f=>setTimeout(f,900));[...s.querySelectorAll('#cl button')].find(b=>b.textContent.trim().endsWith('Mudar')).click()")
        #endif
    }

    /// 31/12 (Diego marcou o aviso do Ano-Novo e ele não chegou): prova de verdade no simulador (.github/workflows/avisos-iphone.yml).
    /// "-avisoTeste 2027-01-04": marca pela mesma ponte da página o aviso das 9h desse dia. "-avisoConfere YES": diz o que chegou.
    @MainActor
    static func avisosSePedido() async {
        #if DEBUG
        let u = UserDefaults.standard, c = UNUserNotificationCenter.current()
        guard let pasta = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first else { return }
        func guarda(_ nome: String, _ v: [String: Any]) { try? JSONSerialization.data(withJSONObject: v, options: [.sortedKeys]).write(to: pasta.appendingPathComponent(nome)) }
        if let dia = u.string(forKey: "avisoTeste") {
            _ = try? await c.requestAuthorization(options: [.alert, .sound, .provisional]) // provisória: o simulador não tem quem toque em Permitir
            try? await Task.sleep(for: .seconds(15))
            let r = try? await Navegador.compartilhado.web.callAsyncJavaScript("const r = await SpotNativo.pedir('lembrete', { lembrete: 'cal-teste', dia: '" + dia + "', hora: 9, titulo: 'Mesa de Câmbio • $pot avisa', texto: 'Teste do aviso do calendário.' }); return JSON.stringify(r);", contentWorld: .page)
            let p = await c.pendingNotificationRequests()
            guarda("avisos-marcados.json", ["ponte": (r as? String) ?? "sem resposta", "pendentes": p.map { ["id": $0.identifier, "quando": (($0.trigger as? UNCalendarNotificationTrigger)?.nextTriggerDate()).map { ISO8601DateFormatter().string(from: $0) } ?? "sem data"] }])
        }
        if u.bool(forKey: "avisoConfere") {
            let e = await c.deliveredNotifications(), p = await c.pendingNotificationRequests()
            guarda("avisos-chegaram.json", ["chegaram": e.map { ["id": $0.request.identifier, "em": ISO8601DateFormatter().string(from: $0.date)] }, "pendentes": p.map(\.identifier)])
        }
        #endif
    }
}
