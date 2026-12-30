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
        // os momentos das fotos de Agenda e Notícias (dados reais de 29/12/2026 e os casos mais compridos)
        let k = UserDefaults.standard.string(forKey: "pauta") ?? "meio"
        let D = { (s: String) in Leitura.data("2026-12-" + s + ":00-03:00")! }
        func e(_ id: String, _ em: String, _ pais: String, _ t: String, _ pv: String = "", _ fr: String? = nil, _ saiu: String? = nil) -> EventoRelogio {
            EventoRelogio(id: id, em: D(em), pais: pais, titulo: t, previsao: pv, frase: fr, saiuEm: saiu.map(D))
        }
        let caged = [DiaAdiante(data: "2026-12-30", itens: [ItemAdiante(hora: "", nome: "Caged", paises: ["BR"])])]
        switch k {
        case "cedo":
            m.dia!.pauta = Pauta(edicao: "2026-12-29", destaque: "b", eventos: [e("a", "29T08:00", "BR", "IGP-M de dezembro"), e("b", "29T09:00", "BR", "Desemprego (Pnad)", "5,0%")], adiante: caged)
            m.agora = D("29T07:40")
        case "feriado":
            m.dia!.pauta = Pauta(edicao: "2026-12-23", destaque: nil, eventos: [e("a", "23T14:30", "BR", "Fluxo cambial semanal", "", "Saída líquida de US$ 2,84 bilhões na semana", "23T15:10"), e("b", "23T10:30", "US", "Inflação PCE", "", "+0,1% no mês", "23T10:40")], adiante: [])
            m.agora = D("27T18:00")
        case "longo":
            m.dia!.pauta = Pauta(edicao: "2026-12-28", destaque: nil, eventos: [e("a", "28T23:00", "CN", "Varejo, indústria e desemprego"), e("b", "28T08:30", "BR", "Boletim Focus", "", "Projeções quase paradas: dólar perto de R$ 5,68 no fim de 2026 e R$ 5,55 no fim de 2027", "28T09:36")], adiante: [DiaAdiante(data: "2026-12-29", itens: [ItemAdiante(hora: "8h00", nome: "IGP-M", paises: ["BR"])])])
            m.agora = D("28T18:30")
        case "numero":
            m.dia!.pauta = Pauta(edicao: "2026-12-29", destaque: nil, eventos: [e("a", "29T09:00", "BR", "Contas do Governo Central", "", "Déficit de R$ 9,1 bilhões, em linha com o esperado", "29T15:20"), e("b", "29T09:00", "BR", "Desemprego (Pnad)", "", "5,0%, em linha", "29T09:45")], adiante: caged)
            m.agora = D("29T16:00")
        case "pregao":
            m.dia!.pauta = Pauta(edicao: "2026-12-29", destaque: nil, eventos: [e("a", "29T12:00", "EU", "Confiança do consumidor", "", "-16,1, acima do esperado", "29T12:05"), e("b", "29T09:00", "BR", "Contas do Governo Central", "", "Déficit de R$ 9,1 bilhões", "29T09:45")], adiante: [DiaAdiante(data: "2026-12-30", itens: ["Último pregão do ano", "Caged", "Contas públicas", "Ata do Fed"].map { ItemAdiante(hora: "", nome: $0, paises: ["BR"]) })])
            m.agora = D("29T20:00")
        case "vazio":
            m.dia!.pauta = Pauta(edicao: "2026-12-29", destaque: nil, eventos: [], adiante: [])
            m.agora = D("29T07:10")
        default:
            m.dia!.pauta = Pauta(edicao: "2026-12-29", destaque: "b", eventos: [e("a", "29T08:00", "BR", "IGP-M de dezembro", "", "Alta de 0,43% em dezembro", "29T08:11"), e("b", "29T09:00", "BR", "Desemprego (Pnad)", "", "5,0%, em linha com o esperado", "29T09:45"), e("c", "29T09:00", "BR", "Contas do Governo Central")], adiante: caged)
            m.agora = D("29T10:01")
        }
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
