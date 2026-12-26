// Cores, letra e peças do relógio: o mesmo azul-marinho da Agora nova. Dólar subindo vermelho, caindo verde.
import SwiftUI

enum Tom {
    static func hex(_ h: UInt32) -> Color { Color(red: Double(h >> 16 & 255) / 255, green: Double(h >> 8 & 255) / 255, blue: Double(h & 255) / 255) }
    static let fundo = hex(0x0B1322), quadro = hex(0x0F1A2C), quadro2 = hex(0x1A2840), botao = hex(0x2F6BA8)
    static let titulo = hex(0x8FC0EE), texto = hex(0xF3F6FB), segundo = hex(0xA3AFC0), terceiro = hex(0x8B98AC)
    static let sobe = hex(0xEE7C7C), cai = hex(0x79D9A0), aviso = hex(0xEFC55E)
    static func variacao(_ v: Double) -> Color { v > 0.004 ? sobe : v < -0.004 ? cai : segundo }
}

enum Letra {
    enum Peso: String { case normal = "Regular", medio = "Medium", forte = "SemiBold" }
    static func de(_ t: CGFloat, _ p: Peso = .normal) -> Font { .custom("SpotManrope-" + p.rawValue, fixedSize: t) }
}

/// Triângulo da variação (a letra do app não tem ▲ ▼).
struct Triangulo: Shape {
    var paraCima = true
    func path(in r: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: r.midX, y: paraCima ? r.minY : r.maxY))
        p.addLine(to: CGPoint(x: r.maxX, y: paraCima ? r.maxY : r.minY))
        p.addLine(to: CGPoint(x: r.minX, y: paraCima ? r.maxY : r.minY))
        p.closeSubpath()
        return p
    }
}

struct VariacaoRelogio: View {
    let v: Double
    var tamanho: CGFloat = 16
    var sinal = true
    var body: some View {
        HStack(spacing: tamanho * 0.32) {
            if abs(v) > 0.004 { Triangulo(paraCima: v > 0).frame(width: tamanho * 0.68, height: tamanho * 0.58) }
            Text((sinal && abs(v) > 0.004 ? (v > 0 ? "+" : "-") : "") + Formatar.pct(v)).font(Letra.de(tamanho, .medio)).lineLimit(1).fixedSize()
        }
        .foregroundStyle(Tom.variacao(v))
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(abs(v) <= 0.004 ? "estável" : (v > 0 ? "alta de " : "queda de ") + Formatar.pct(v))
    }
}

/// Linha do dia, das 9h às 18h, com o fechamento de ontem tracejado.
struct LinhaRelogio: View {
    let dia: DiaDoDolar
    var grossura: CGFloat = 2
    var body: some View {
        GeometryReader { g in
            let v = dia.pontos.map(\.valor) + (dia.base.map { [$0] } ?? [])
            let mn = v.min() ?? 0, mx = v.max() ?? 1
            // folga mínima: num dia parado, um centésimo de centavo não pode parecer uma disparada
            let amp = max(mx - mn, (dia.valor * 0.0015)), meio = (mx + mn) / 2
            let y = { (x: Double) in g.size.height / 2 - CGFloat((x - meio) / amp) * (g.size.height - 6) }
            let c = Calendar.brasilia
            let x = { (e: Date) -> CGFloat in
                let m = Double(c.component(.hour, from: e) * 60 + c.component(.minute, from: e)) - 540
                return CGFloat(min(max(m / 540, 0), 1)) * (g.size.width - 4) + 2
            }
            if let b = dia.base {
                Path { p in p.move(to: CGPoint(x: 0, y: y(b))); p.addLine(to: CGPoint(x: g.size.width, y: y(b))) }
                    .stroke(Tom.terceiro, style: StrokeStyle(lineWidth: 1, dash: [2, 4]))
            }
            Path { p in
                for (i, q) in dia.pontos.enumerated() {
                    let pt = CGPoint(x: x(q.em), y: y(q.valor))
                    if i == 0 { p.move(to: pt) } else { p.addLine(to: pt) }
                }
            }
            .stroke(Tom.variacao(dia.variacaoPct), style: StrokeStyle(lineWidth: grossura, lineCap: .round, lineJoin: .round))
            if let u = dia.pontos.last {
                Circle().fill(Tom.texto).frame(width: grossura * 2.6, height: grossura * 2.6).position(x: x(u.em), y: y(u.valor))
            }
        }
        .accessibilityHidden(true)
    }
}

/// O $pot. No app e no mostrador ele diz de onde vem a informação.
struct SpotPequeno: View {
    var imagem = "relogio-neutro"
    var largura: CGFloat = 26
    var body: some View {
        Image(imagem).resizable().scaledToFit().frame(width: largura).accessibilityHidden(true)
    }
}

// ------------------------------------------------------------ mostrador

struct MostradorRetangular: View {
    let d: DiaDoDolar?
    var body: some View {
        if let d {
            VStack(alignment: .leading, spacing: 3) {
                // nos relógios menores o mostrador é mais estreito: a linha encolhe por igual em vez de ser cortada
                ViewThatFits(in: .horizontal) { alto(d, 1); alto(d, 0.86); alto(d, 0.74) }
                if d.pontos.count >= 2 { LinhaRelogio(dia: d, grossura: 1.6) }
                else { Text("Dólar à vista").font(Letra.de(13)).foregroundStyle(Tom.segundo) }
            }
        } else {
            HStack(spacing: 6) { SpotPequeno(largura: 28); Text("Abra o Spot para ver o dólar").font(Letra.de(13)).foregroundStyle(Tom.texto) }
        }
    }
    private func alto(_ d: DiaDoDolar, _ k: CGFloat) -> some View {
        HStack(spacing: 5 * k) {
            SpotPequeno(imagem: d.imagem, largura: 23 * k)
            Text(Formatar.numero(d.valor, casas: 3)).font(Letra.de(22 * k, .forte)).foregroundStyle(Tom.texto).lineLimit(1).fixedSize()
            Spacer(minLength: 4)
            if Calendar.brasilia.isDateInToday(d.em) { VariacaoRelogio(v: d.variacaoPct, tamanho: 13 * k, sinal: false) }
            else { Text(Formatar.diaCurto(d.em)).font(Letra.de(13 * k, .medio)).foregroundStyle(Tom.segundo).fixedSize() }
        }
    }
}

/// Círculo do dólar: o $pot em cima diz o que é o número. Serve ao mostrador que não tem lugar para a peça grande.
struct MostradorDolar: View {
    let d: DiaDoDolar?
    var body: some View {
        // o círculo do mostrador é menor nos relógios menores: tudo encolhe junto, sem encostar na borda
        GeometryReader { g in
            let k = min(g.size.width, g.size.height) / 52
            VStack(spacing: k) {
                SpotPequeno(imagem: d?.imagem ?? "relogio-neutro", largura: 21 * k)
                Text(d.map { Formatar.numero($0.valor, casas: 3) } ?? "-").font(Letra.de(14 * k, .forte)).foregroundStyle(Tom.texto).lineLimit(1).fixedSize()
            }.frame(width: g.size.width, height: g.size.height).offset(y: -2 * k)
        }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(d.map { "Dólar à vista, " + Formatar.reais($0.valor) } ?? "Dólar")
    }
}

/// Círculo com número e nome embaixo.
struct MostradorCirculo: View {
    let numero: String
    let nome: String
    var cor = Tom.texto
    var body: some View {
        GeometryReader { g in
            let k = min(g.size.width, g.size.height) / 52
            VStack(spacing: -1) {
                Text(numero).font(Letra.de(14.5 * k, .forte)).foregroundStyle(cor).lineLimit(1).fixedSize()
                Text(nome).font(Letra.de(10.5 * k, .medio)).foregroundStyle(Tom.segundo)
            }.frame(width: g.size.width, height: g.size.height)
        }
    }
}
