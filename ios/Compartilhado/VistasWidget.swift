// Desenho dos widgets no layout claro do app (31/12/2026). Prévias aprovadas: app-previa/widgets-propostas-31-12.
// Sem fundo (carregador deitado, tela inicial transparente ou tingida) as letras passam para o claro sobre escuro.
import SwiftUI
import WidgetKit

struct Tinta {
    var claro = true          // fundo creme
    var cheia = true          // cores de verdade; falso quando a Apple pinta tudo de uma cor só
    private static func hex(_ h: UInt32) -> Color { Color(red: Double(h >> 16 & 255) / 255, green: Double(h >> 8 & 255) / 255, blue: Double(h & 255) / 255) }
    static let creme = hex(0xFFFDF8), marinho = hex(0x123A63), amarelo = hex(0xF9D34A), noAmarelo = hex(0x14203A)
    var letra: Color { claro ? Tinta.hex(0x0B1F3B) : .white }
    var apoio: Color { claro ? Tinta.hex(0x5A5F69) : Color.white.opacity(0.72) }
    var azul: Color { claro ? Tinta.hex(0x2F5D8C) : Tinta.hex(0xA9C7EA) }
    var areia: Color { claro ? Tinta.hex(0xEDE5D5) : Color.white.opacity(0.16) }
    var alerta: Color { claro ? Tinta.hex(0xD9A400) : Tinta.amarelo }
    var sobe: Color { claro ? Tinta.hex(0xD0142B) : Tinta.hex(0xFF6B66) }
    var cai: Color { claro ? Tinta.hex(0x007A32) : Tinta.hex(0x5FD98A) }
    func variacao(_ v: Double) -> Color { v > 0.004 ? sobe : v < -0.004 ? cai : apoio }
    func traco(_ v: Double) -> Color { !claro ? variacao(v) : v > 0.004 ? Tinta.hex(0xF0383E) : v < -0.004 ? Tinta.hex(0x1FA648) : apoio }
}

enum LetraW {
    enum Peso: String { case normal = "Regular", medio = "Medium", forte = "SemiBold" }
    static func de(_ t: CGFloat, _ p: Peso = .medio) -> Font { .custom("SpotManrope-" + p.rawValue, fixedSize: t) }
    static func serifa(_ t: CGFloat) -> Font { .custom("SpotSerifa-Regular", fixedSize: t) }
}

struct PontaW: Shape {
    var cima = true
    func path(in r: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: r.midX, y: cima ? r.minY : r.maxY)); p.addLine(to: CGPoint(x: r.maxX, y: cima ? r.maxY : r.minY)); p.addLine(to: CGPoint(x: r.minX, y: cima ? r.maxY : r.minY))
        p.closeSubpath(); return p
    }
}
struct VariacaoW: View {
    let v: Double, tamanho: CGFloat
    var body: some View {
        HStack(spacing: tamanho * 0.3) {
            if abs(v) > 0.004 { PontaW(cima: v > 0).frame(width: tamanho * 0.66, height: tamanho * 0.56) }
            Text(Formatar.pct(v)).font(LetraW.de(tamanho, .forte)).lineLimit(1).fixedSize()
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(abs(v) <= 0.004 ? "estável" : (v > 0 ? "alta de " : "queda de ") + Formatar.pct(v))
    }
}
struct SpotW: View {
    let imagem: String, altura: CGFloat
    var body: some View {
        Group {
            if #available(iOS 18.0, *) { Image(imagem).resizable().widgetAccentedRenderingMode(.fullColor).scaledToFit() }
            else { Image(imagem).resizable().scaledToFit() }
        }.frame(height: altura).accessibilityHidden(true)
    }
}
struct BotaoW: View {
    let nome: String, t: Tinta
    var body: some View {
        Link(destination: URL(string: "spot://ouvir")!) {
            HStack(spacing: 6) { Image(systemName: "play.fill").font(.system(size: 11)); Text(nome).font(LetraW.de(13, .forte)).fixedSize() }
                .foregroundStyle(.white).padding(.horizontal, 13).frame(height: 32)
                .background(t.claro ? Tinta.marinho : Color.white.opacity(0.18), in: Capsule())
        }.accessibilityLabel("Ouvir e ler: " + nome)
    }
}

/// A linha do dia das 9h às 18h, com o fechamento anterior pontilhado e o alerta em amarelo.
struct GraficoW: View {
    let d: DiaWidget
    var alerta = 0.0
    var t = Tinta()
    var cor: Color? = nil
    var grossura: CGFloat = 2
    var body: some View {
        GeometryReader { g in
            let v = d.pontos.map(\.valor) + (d.base.map { [$0] } ?? []), mn0 = v.min() ?? 0, mx0 = v.max() ?? 1
            // o alerta entra na escala quando está perto; longe, ele esmagaria a linha do dia: a etiqueta fica presa na borda dele
            let folga = max(mx0 - mn0, d.valor * 0.0015), perto = alerta > 1 && alerta > mn0 - folga * 2 && alerta < mx0 + folga * 2
            let mn = perto ? min(mn0, alerta) : mn0, mx = perto ? max(mx0, alerta) : mx0, amp = max(mx - mn, d.valor * 0.0015), meio = (mx + mn) / 2
            let L = g.size.width, H = g.size.height, em = alerta > 1 ? CGFloat(9) : 4
            let reserva: CGFloat = alerta > 1 && !perto ? 20 : 0, acima = alerta > d.valor
            let y = { (x: Double) -> CGFloat in (acima ? reserva : 0) + (H - reserva) / 2 - CGFloat((x - meio) / amp) * (H - reserva - em * 2) }
            let c = Calendar.brasilia, ini = Double(DiaWidget.abre(d.em) * 60)
            let x = { (e: Date) -> CGFloat in
                let m = Double(c.component(.hour, from: e) * 60 + c.component(.minute, from: e))
                return CGFloat(min(max((m - ini) / (1080 - ini), 0), 1)) * (L - 5)
            }
            let tr = cor ?? t.traco(d.variacao)
            let linha = Path { p in for (i, q) in d.pontos.enumerated() { let pt = CGPoint(x: x(q.em), y: y(q.valor)); if i == 0 { p.move(to: pt) } else { p.addLine(to: pt) } } }
            if let u = d.pontos.last, let a = d.pontos.first {
                Path { p in p.addPath(linha); p.addLine(to: CGPoint(x: x(u.em), y: H)); p.addLine(to: CGPoint(x: x(a.em), y: H)); p.closeSubpath() }
                    .fill(LinearGradient(colors: [tr.opacity(0.2), tr.opacity(0)], startPoint: .top, endPoint: .bottom))
            }
            if let b = d.base {
                Path { p in p.move(to: CGPoint(x: 0, y: y(b))); p.addLine(to: CGPoint(x: L, y: y(b))) }
                    .stroke((cor ?? t.apoio).opacity(0.55), style: StrokeStyle(lineWidth: 1, lineCap: .round, dash: [1.5, 4]))
            }
            if alerta > 1 {
                let ya = perto ? y(alerta) : acima ? 9 : H - 9
                Path { p in p.move(to: CGPoint(x: 0, y: ya)); p.addLine(to: CGPoint(x: L - 72, y: ya)) }.stroke(t.alerta, style: StrokeStyle(lineWidth: 1.6, dash: [5, 4]))
                Text("alerta " + Formatar.numero(alerta, casas: (alerta * 100).rounded() / 100 == (alerta * 1000).rounded() / 1000 ? 2 : 3)).font(LetraW.de(10.5, .forte)).fixedSize()
                    .foregroundStyle(t.cheia ? Tinta.noAmarelo : t.letra).frame(width: 68, height: 17)
                    .background { if t.cheia { Capsule().fill(Tinta.amarelo) } }.position(x: L - 34, y: ya)
            }
            linha.stroke(tr, style: StrokeStyle(lineWidth: grossura, lineCap: .round, lineJoin: .round))
            if let u = d.pontos.last {
                Circle().fill(tr.opacity(0.2)).frame(width: grossura * 6.4, height: grossura * 6.4).position(x: x(u.em), y: y(u.valor))
                Circle().fill(tr).frame(width: grossura * 3.4, height: grossura * 3.4).position(x: x(u.em), y: y(u.valor))
            }
        }.accessibilityHidden(true)
    }
}

struct SemDadoW: View {
    let t: Tinta, texto: String
    var icone = ""
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            if icone.isEmpty { SpotW(imagem: "spot-neutro", altura: 34) } else { IconeW(nome: icone, t: t) }
            Spacer(minLength: 6)
            Text(texto).font(LetraW.de(15, .forte)).foregroundStyle(t.letra).fixedSize(horizontal: false, vertical: true)
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
}
struct IconeW: View {
    let nome: String, t: Tinta
    var body: some View { Image(systemName: nome).font(.system(size: 14, weight: .medium)).foregroundStyle(t.letra).frame(width: 30, height: 30).background(t.areia, in: RoundedRectangle(cornerRadius: 9, style: .continuous)).accessibilityHidden(true) }
}

// ------------------------------------------------------------ dólar
struct DolarMedio: View {
    let d: DiaWidget?, m: MeuObjetivo, agora: Date
    var t = Tinta()
    var body: some View {
        if let d {
            switch d.fase(agora) {
            case .antes: antes(d)
            case .aberto: aberto(d)
            case .fechado, .folga, .atrasado: fechado(d)
            }
        } else { SemDadoW(t: t, texto: "Abra o app para ver o dólar") }
    }
    private func topo(_ d: DiaWidget, _ quando: String) -> some View {
        HStack(alignment: .center, spacing: 8) {
            HStack(alignment: .firstTextBaseline, spacing: 8) {
                Text(Formatar.numero(d.valor, casas: 3)).font(LetraW.de(32, .forte)).tracking(-1).foregroundStyle(t.letra).fixedSize().accessibilityLabel("Dólar a " + Formatar.reais(d.valor))
                if d.temVariacao { VariacaoW(v: d.variacao, tamanho: 14).foregroundStyle(t.variacao(d.variacao)) }
            }
            Spacer(minLength: 4)
            Text(quando).font(LetraW.de(11)).foregroundStyle(t.apoio).lineLimit(1).minimumScaleFactor(0.8)
            SpotW(imagem: d.imagem, altura: 30)
        }.frame(height: 34)
    }
    private func aberto(_ d: DiaWidget) -> some View {
        VStack(spacing: 6) { topo(d, "Dólar, " + d.quando(agora)); GraficoW(d: d, alerta: m.alerta, t: t) }
    }
    private func fechado(_ d: DiaWidget) -> some View {
        let f = d.fase(agora), folga = f != .fechado, texto = f == .folga ? DiaWidget.textoVolta(agora) : folga ? "O preço de hoje ainda não chegou" : d.frase, botao = !folga && d.temFechamento
        return VStack(spacing: 6) {
            topo(d, folga ? "Fechou em " + Formatar.diaCurto(d.em) : "Dólar, fechamento")
            GraficoW(d: d, alerta: texto.isEmpty && !botao ? m.alerta : 0, t: t)
            if !texto.isEmpty || botao {
                HStack(spacing: 10) {
                    Text(texto).font(LetraW.de(12.5)).foregroundStyle(t.letra).lineLimit(2).minimumScaleFactor(0.85).frame(maxWidth: .infinity, alignment: .leading)
                    if botao { BotaoW(nome: "Fechamento", t: t) }
                }.frame(height: botao || texto.count > 46 ? 32 : 18)
            }
        }
    }
    private func antes(_ d: DiaWidget) -> some View {
        let p = ProximoDado.achar(d.pauta, agora), hoje = p?.dia == "Hoje" && !(p?.hora.isEmpty ?? true)
        return VStack(alignment: .leading, spacing: 0) {
            HStack {
                Text("Antes da abertura, " + Formatar.diaCurto(agora)).font(LetraW.de(12.5)).foregroundStyle(t.apoio)
                Spacer(); SpotW(imagem: "spot-neutro", altura: 30)
            }
            Text(hoje ? p!.nome + (p!.hora == "1h" ? " à " : " às ") + p!.hora : "O dólar abre às \(DiaWidget.abre(agora))h").font(LetraW.serifa(21)).foregroundStyle(t.letra).lineLimit(2).minimumScaleFactor(0.8).padding(.top, 4)
            Spacer(minLength: 4)
            HStack(spacing: 8) {
                (Text("Último fechamento ") + Text(Formatar.numero(d.valor, casas: 3)).font(LetraW.de(13, .forte)).foregroundColor(t.letra)).font(LetraW.de(13)).foregroundStyle(t.apoio).lineLimit(1).minimumScaleFactor(0.8)
                Spacer(minLength: 0)
                if d.temAbertura { BotaoW(nome: "Abertura", t: t) }
            }.frame(height: 32)
        }
    }
}

struct DolarPequeno: View {
    let d: DiaWidget?, m: MeuObjetivo, agora: Date
    var t = Tinta()
    var body: some View {
        if let d {
            VStack(alignment: .leading, spacing: 0) {
                HStack(alignment: .top) {
                    VStack(alignment: .leading, spacing: 1) {
                        Text(Formatar.numero(d.valor, casas: 3)).font(LetraW.de(30, .forte)).tracking(-0.9).foregroundStyle(t.letra).fixedSize().accessibilityLabel("Dólar a " + Formatar.reais(d.valor))
                        if d.temVariacao { VariacaoW(v: d.variacao, tamanho: 13).foregroundStyle(t.variacao(d.variacao)) }
                    }
                    Spacer(minLength: 0)
                    VStack(alignment: .trailing, spacing: 3) { SpotW(imagem: d.imagem, altura: 26); Text(d.quando(agora)).font(LetraW.de(10.5)).foregroundStyle(t.apoio).fixedSize() }
                }
                Spacer(minLength: 6)
                GraficoW(d: d, alerta: m.alerta, t: t)
            }
        } else { SemDadoW(t: t, texto: "Abra o app para ver o dólar") }
    }
}

// ------------------------------------------------------------ objetivo e agenda
struct ObjetivoPequeno: View {
    let d: DiaWidget?, m: MeuObjetivo, agora: Date
    var t = Tinta()
    static func icone(_ m: MeuObjetivo) -> String {
        ["Vou viajar": "suitcase", "Estudo fora": "graduationcap", "Vou morar fora": "shippingbox", "Mando para a família": "person.2", "Pago contas lá fora": "creditcard", "Imóvel lá fora": "house",
         "Invisto lá fora": "chart.line.uptrend.xyaxis", "Importo": "shippingbox", "Capital lá fora": "building.2", "Exporto": "ferry", "Recebo da família": "person.2", "Recebo de imóvel": "house", "Trago investimento": "chart.line.uptrend.xyaxis"][m.rotulo]
            ?? (m.nome == "Viagem" ? "suitcase" : "banknote")
    }
    var body: some View {
        if let d, let c = ContaObjetivo.fazer(m, taxa: d.valor, agora: agora) {
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 8) {
                    IconeW(nome: Self.icone(m), t: t)
                    Text(m.nome.isEmpty ? "Meu valor" : m.nome).font(LetraW.de(14, .forte)).foregroundStyle(t.azul).lineLimit(2).minimumScaleFactor(0.75)
                }
                Spacer(minLength: 4)
                Text(c.quanto).font(LetraW.de(12.5)).foregroundStyle(t.apoio).lineLimit(1).minimumScaleFactor(0.75)
                Text(c.hoje).font(LetraW.de(25, .forte)).tracking(-0.7).foregroundStyle(t.letra).lineLimit(1).minimumScaleFactor(0.6)
                if !c.diferenca.isEmpty {
                    Text(c.desde.isEmpty ? c.diferenca : c.diferenca + "\n" + c.desde).font(LetraW.de(12, .forte)).foregroundStyle(c.bom.map { $0 ? t.cai : t.sobe } ?? t.apoio)
                        .lineLimit(2).minimumScaleFactor(0.75).padding(.top, 3)
                }
            }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        } else { SemDadoW(t: t, texto: m.temValor ? "Sem conexão agora" : "Conte seu objetivo no app", icone: "suitcase") }
    }
}

struct AgendaPequena: View {
    let p: ProximoDado?
    var t = Tinta()
    var body: some View {
        if let p {
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 8) { IconeW(nome: "calendar", t: t); Text(p.dia).font(LetraW.de(14, .forte)).foregroundStyle(t.azul).lineLimit(1).minimumScaleFactor(0.8) }
                Spacer(minLength: 4)
                if !p.hora.isEmpty { Text(p.hora).font(LetraW.de(29, .forte)).tracking(-0.8).foregroundStyle(t.letra) }
                Text(p.nome).font(LetraW.de(p.hora.isEmpty ? 18 : 15, .forte)).foregroundStyle(t.letra).lineLimit(2).minimumScaleFactor(0.8)
                if !p.depois.isEmpty { Text(p.depois).font(LetraW.de(12)).foregroundStyle(t.apoio).lineLimit(1).minimumScaleFactor(0.75).padding(.top, 4) }
            }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        } else { SemDadoW(t: t, texto: "Nada marcado", icone: "calendar") }
    }
}

// ------------------------------------------------------------ tela bloqueada (a Apple pinta tudo de uma cor só)
struct DolarBloqueio: View {
    let d: DiaWidget?, agora: Date
    static func linha(_ d: DiaWidget?, _ agora: Date) -> String {
        guard let d else { return "Dólar no Spot" }
        let hoje = d.pregao == Leitura.iso(agora)
        return "Dólar " + Formatar.numero(d.valor, casas: 3) + (hoje ? d.temVariacao ? " " + Formatar.seta(d.variacao) + " " + Formatar.pct(d.variacao) : "" : " em " + Formatar.diaCurto(d.em))
    }
    var body: some View {
        if let d {
            VStack(alignment: .leading, spacing: 4) {
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Text(Formatar.numero(d.valor, casas: 3)).font(LetraW.de(20, .forte)).fixedSize()
                    if d.pregao == Leitura.iso(agora) { if d.temVariacao { VariacaoW(v: d.variacao, tamanho: 13) } }
                    else { Text(Formatar.diaCurto(d.em)).font(LetraW.de(13, .forte)) }
                    Spacer(minLength: 0)
                }
                GraficoW(d: d, t: Tinta(claro: false, cheia: false), cor: .white, grossura: 1.7)
            }
        } else { Text("Abra o app para ver o dólar").font(LetraW.de(13, .forte)) }
    }
}
struct AlertaCirculo: View {
    let d: DiaWidget?, m: MeuObjetivo
    var body: some View {
        let dist = d.flatMap { m.distancia($0.valor) }
        // o arco enche quando o dólar chega perto: vazio a 5% ou mais, cheio no preço marcado
        Gauge(value: dist.map { 1 - min($0, 5) / 5 } ?? 0) { EmptyView() } currentValueLabel: {
            VStack(spacing: 0) {
                Image(systemName: "bell").font(.system(size: 11, weight: .semibold))
                Text(dist.map { Formatar.numero($0, casas: 1) + "%" } ?? "criar").font(LetraW.de(14, .forte)).minimumScaleFactor(0.7)
            }
        }
        .gaugeStyle(.accessoryCircularCapacity)
        .accessibilityLabel(dist.map { "Faltam " + Formatar.numero($0, casas: 1) + " por cento para o alerta em " + Formatar.reais(m.alerta) } ?? "Criar alerta de preço")
    }
}
struct AgendaCirculo: View {
    let p: ProximoDado?
    var body: some View {
        VStack(spacing: 0) {
            if let p {
                Text(p.hora.isEmpty ? String(p.dia.suffix(5)) : p.hora).font(LetraW.de(p.hora.count > 3 ? 15 : 19, .forte)).lineLimit(1).minimumScaleFactor(0.7)
                Text(p.dia == "Hoje" || p.hora.isEmpty ? p.curto : String(p.dia.prefix(3)) + " " + p.curto).font(LetraW.de(10.5, .forte)).lineLimit(1).minimumScaleFactor(0.7)
            } else { Image(systemName: "calendar") }
        }.padding(.horizontal, 5)
    }
}

// ------------------------------------------------------------ exemplo da galeria da Apple (dados de 30/12/2026)
enum Exemplo {
    static let agora = Leitura.data("2026-12-30T14:25:00-03:00")!
    static let meu = MeuObjetivo(["objetivo": "Viagem", "rotulo": "Vou viajar", "lado": "paga", "valor": 10000.0, "falta": 7000.0, "temParte": true, "taxaAnotada": 5.776, "anotadaEm": "2026-12-16T12:00:00-03:00", "aviso": 5.6])
    static let linha = [5.677, 5.654, 5.644, 5.658, 5.656, 5.674, 5.680, 5.691, 5.692, 5.676, 5.686, 5.676, 5.675, 5.679, 5.680, 5.682, 5.684, 5.688, 5.685, 5.702, 5.708, 5.711, 5.715]
    static let dia: DiaWidget = {
        let ini = Leitura.data("2026-12-30T09:00:00-03:00")!, passo = agora.timeIntervalSince(ini) / Double(linha.count - 1)
        let ev = { (id: String, h: String, p: String, t: String) in EventoRelogio(id: id, em: Leitura.data("2026-12-30T" + h + ":00-03:00")!, pais: p, titulo: t, previsao: "", frase: nil, saiuEm: nil) }
        return DiaWidget(pregao: "2026-12-30", valor: 5.715, em: agora, base: 5.677, pontos: linha.enumerated().map { Ponto(em: ini.addingTimeInterval(Double($0.offset) * passo), valor: $0.element) },
                         pauta: Pauta(edicao: "2026-12-30", destaque: "a4", eventos: [ev("a4", "16:00", "US", "Ata do Fed"), ev("a5", "22:30", "CN", "PMI da China de dezembro")], adiante: []))
    }()
}
