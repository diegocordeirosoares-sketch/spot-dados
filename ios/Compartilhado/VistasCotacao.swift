// Desenho dos widgets e do cartão da Siri. Identidade da Mesa: preto, branco, ponto azul, serifa no número,
// letra de terminal nos rótulos. Verde só no $pot. Dólar subindo em vermelho, caindo em verde (igual ao app).
import SwiftUI

enum Cores {
    static let fundo = Color(red: 0x09 / 255, green: 0x0B / 255, blue: 0x0D / 255)
    static let texto = Color(red: 0xF2 / 255, green: 0xF2 / 255, blue: 0xF0 / 255)
    static let apagado = Color(red: 0xA0 / 255, green: 0xA6 / 255, blue: 0xAC / 255)
    static let linha = Color(red: 0x34 / 255, green: 0x38 / 255, blue: 0x3C / 255)
    static let azul = Color(red: 0x2F / 255, green: 0x6B / 255, blue: 0xFF / 255)
    static let sobe = Color(red: 0xFF / 255, green: 0x5C / 255, blue: 0x5C / 255)
    static let cai = Color(red: 0x3D / 255, green: 0xDC / 255, blue: 0x84 / 255)
    static func variacao(_ v: Double) -> Color { v > 0.004 ? sobe : v < -0.004 ? cai : apagado }
}

struct Rotulo: View {
    let texto: String
    var body: some View {
        HStack(spacing: 5) {
            Circle().fill(Cores.azul).frame(width: 5, height: 5)
            Text(texto.uppercased())
                .font(.system(size: 9.5, weight: .medium, design: .monospaced))
                .tracking(0.8)
                .foregroundStyle(Cores.apagado)
                .lineLimit(1)
        }
    }
}

struct Variacao: View {
    let v: Double
    var tamanho: CGFloat = 13
    var body: some View {
        Text(Formatar.seta(v) + " " + Formatar.pct(v))
            .font(.system(size: tamanho, weight: .semibold, design: .rounded))
            .foregroundStyle(Cores.variacao(v))
            .monospacedDigit()
    }
}

struct LinhaDoDia: View {
    let pontos: [Double]
    let cor: Color
    var body: some View {
        GeometryReader { g in
            let mn = pontos.min() ?? 0, mx = pontos.max() ?? 1, amp = max(mx - mn, 0.0001)
            let passo = g.size.width / CGFloat(max(pontos.count - 1, 1))
            let y: (Double) -> CGFloat = { g.size.height - CGFloat(($0 - mn) / amp) * (g.size.height - 6) - 3 }
            ZStack {
                Path { p in
                    for (i, v) in pontos.enumerated() {
                        let pt = CGPoint(x: CGFloat(i) * passo, y: y(v))
                        if i == 0 { p.move(to: pt) } else { p.addLine(to: pt) }
                    }
                }
                .stroke(cor, style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round))
                if let u = pontos.last {
                    Circle().fill(Cores.texto).frame(width: 6, height: 6)
                        .position(x: CGFloat(pontos.count - 1) * passo, y: y(u))
                }
            }
        }
    }
}

/// Widget pequeno: $pot, rótulo, valor grande e variação do dia.
struct WidgetPequeno: View {
    let c: Cotacao?
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .top) {
                Image(c?.imagem ?? "spot-sono").resizable().scaledToFit().frame(height: 50)
                Spacer(minLength: 4)
                if let c {
                    // horário da última cotação que o $pot recebeu (13/12: com a data quando não é de hoje)
                    VStack(alignment: .trailing, spacing: 1) {
                        Text("atualizado").font(.system(size: 9, design: .monospaced))
                        Text(Formatar.quando(c.em)).font(.system(size: 11, weight: .medium, design: .monospaced))
                    }.foregroundStyle(Cores.apagado)
                }
            }
            Spacer(minLength: 6)
            Rotulo(texto: "Dólar à vista")
            if let c {
                Text(Formatar.reais(c.valor))
                    .font(.system(size: 26, weight: .regular, design: .serif))
                    .foregroundStyle(Cores.texto)
                    .minimumScaleFactor(0.6).lineLimit(1)
                    .padding(.top, 2)
                Variacao(v: c.variacaoPct).padding(.top, 1)
            } else {
                Text("Abra o app para ver o dólar.")
                    .font(.system(size: 13)).foregroundStyle(Cores.texto).padding(.top, 4)
            }
        }
    }
}

/// Widget médio: o pequeno à esquerda e a linha do dia à direita, com mínima e máxima.
struct WidgetMedio: View {
    let c: Cotacao?
    var body: some View {
        HStack(spacing: 14) {
            WidgetPequeno(c: c).frame(maxWidth: 140)
            VStack(alignment: .leading, spacing: 6) {
                Rotulo(texto: Mercado.aberto() ? "Hoje, ao vivo" : "Linha do dia")
                if let c, let p = c.pontos, p.count >= 2 {
                    LinhaDoDia(pontos: p, cor: Cores.variacao(c.variacaoPct))
                } else {
                    Spacer()
                    Text("A linha do dia aparece quando o mercado abre, às 9h.")
                        .font(.system(size: 11)).foregroundStyle(Cores.apagado)
                    Spacer()
                }
                if let c, let mn = c.minima, let mx = c.maxima, mn > 1, mx > 1 {
                    HStack {
                        Text("mín " + Formatar.numero(mn, casas: 3))
                        Spacer()
                        Text("máx " + Formatar.numero(mx, casas: 3))
                    }
                    .font(.system(size: 10, design: .monospaced)).foregroundStyle(Cores.apagado)
                }
            }
        }
    }
}

/// Tela de bloqueio, retangular.
struct WidgetRetangular: View {
    let c: Cotacao?
    var body: some View {
        VStack(alignment: .leading, spacing: 1) {
            Text("$pot · Dólar").font(.system(size: 12, weight: .semibold))
            if let c {
                Text(Formatar.reais(c.valor)).font(.system(size: 20, weight: .regular, design: .serif))
                Text(Formatar.seta(c.variacaoPct) + " " + Formatar.pct(c.variacaoPct) + " · " + Formatar.quando(c.em))
                    .font(.system(size: 12, design: .monospaced))
            } else {
                Text("Abra o app").font(.system(size: 13))
            }
        }
    }
}

/// Cartão que a Siri mostra junto com a resposta.
struct CartaoSiri: View {
    let c: Cotacao
    var body: some View {
        HStack(spacing: 14) {
            Image(c.imagem).resizable().scaledToFit().frame(width: 64)
            VStack(alignment: .leading, spacing: 3) {
                Rotulo(texto: "Dólar à vista · " + Formatar.quando(c.em))
                Text(Formatar.reais(c.valor)).font(.system(size: 28, design: .serif)).foregroundStyle(Cores.texto)
                Variacao(v: c.variacaoPct, tamanho: 14)
            }
            Spacer()
        }
        .padding(16)
        .background(Cores.fundo)
    }
}
