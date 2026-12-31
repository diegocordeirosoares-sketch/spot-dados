// Desenho do cartão da Siri e da tela sem internet (os widgets estão em VistasWidget.swift). Identidade da Mesa: preto, branco, ponto azul, serifa no número,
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
