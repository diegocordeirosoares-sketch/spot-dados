// Só nos testes do Mac na nuvem: dia de exemplo fixo e a tela pedida, para as fotos. Não entra na versão da loja.
#if DEBUG
import SwiftUI

@MainActor
enum Ensaio {
    static let ligado = UserDefaults.standard.bool(forKey: "exemplo")
    static func preparar(_ m: Modelo) {
        m.tela = UserDefaults.standard.integer(forKey: "tela")
        guard ligado else { return }
        let hoje = Leitura.iso(Date()), v = [5.650, 5.661, 5.664, 5.669, 5.676, 5.671, 5.662, 5.667, 5.660, 5.654, 5.670, 5.652, 5.642, 5.655, 5.658, 5.656, 5.660, 5.665, 5.669, 5.667, 5.670, 5.668]
        let ini = Leitura.data(hoje + "T09:00:00-03:00")!
        let pts = v.enumerated().map { Ponto(em: ini.addingTimeInterval(Double($0.offset) * 925), valor: $0.element) }
        let fato = Leitura.data(hoje + "T12:00:00-03:00")!
        m.dia = DiaDoDolar(valor: 5.668, em: pts.last!.em, base: 5.650, variacaoPct: 0.3186, pontos: pts,
                           motivo: Motivo(texto: "Confiança do consumidor nos EUA: 92,2, abaixo dos 102 esperados.", em: fato, de: 5.652),
                           audio: URL(string: "https://app.mesadecambio.com.br/audios/20261223-091450.m4a"), audioEm: nil)
        m.agora = m.dia!.em
        if !UserDefaults.standard.bool(forKey: "semValor") {
            m.meu = MeuValor(["objetivo": "Viagem", "lado": "paga", "valor": 100000.0, "moeda": "USD", "taxaAnotada": 5.732, "anotadaEm": "2026-12-17T10:00:00-03:00", "aviso": 5.78])
        } else { m.meu = MeuValor() }
        Guarda.meu = m.meu
    }
    @ViewBuilder static var sobreposicao: some View {
        if UserDefaults.standard.bool(forKey: "aviso") {
            ZStack {
                Color.black.ignoresSafeArea()
                ScrollView {
                    VStack(spacing: 10) {
                        VistaAviso(titulo: "Dólar a R$ 5,780", texto: "Passou do seu alerta de R$ 5,780. Toque para ver o dia.", meu: Modelo.unico.meu)
                        Button("Falar com a Mesa") { Modelo.unico.falarComAMesa() }
                    }
                }
            }
        }
        // dois jeitos de montar o mostrador: com a peça grande, ou só com as pequenas
        if let k = mostrador, let d = Modelo.unico.dia {
            let r = Medida.largura * 0.27
            ZStack {
                Color.black.ignoresSafeArea()
                if k == "grande" {
                    VStack(alignment: .leading, spacing: 12) {
                        MostradorCirculo(numero: "5,780", nome: "aviso", cor: Tom.aviso).frame(width: r, height: r).background(Tom.quadro, in: Circle())
                        MostradorRetangular(d: d).frame(width: Medida.largura * 0.82, height: 64).padding(8).background(Tom.quadro, in: RoundedRectangle(cornerRadius: 16))
                    }
                } else {
                    HStack(spacing: 14) {
                        MostradorDolar(d: d).frame(width: r, height: r).background(Tom.quadro, in: Circle())
                        MostradorCirculo(numero: "5,780", nome: "aviso", cor: Tom.aviso).frame(width: r, height: r).background(Tom.quadro, in: Circle())
                    }
                }
            }
        }
    }
    static var mostrador: String? { UserDefaults.standard.string(forKey: "mostrador") }
    static var cobre: Bool { mostrador != nil || UserDefaults.standard.bool(forKey: "aviso") }
}
#endif
