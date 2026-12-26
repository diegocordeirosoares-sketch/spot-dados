// O $pot no mostrador do Apple Watch: a taxa com a linha do dia, a taxa ou o aviso num círculo, e o $pot para abrir o app.
// A Apple decide quando o mostrador atualiza: pedimos de 15 em 15 min no pregão e de hora em hora fora dele.
import SwiftUI
import WidgetKit

struct Momento: TimelineEntry { let date: Date; let dia: DiaDoDolar?; let meu: MeuValor }

struct ProvedorRelogio: TimelineProvider {
    static let exemplo: DiaDoDolar = {
        let ini = Calendar.brasilia.date(bySettingHour: 9, minute: 0, second: 0, of: Date()) ?? Date()
        let v = [5.650, 5.664, 5.676, 5.662, 5.667, 5.654, 5.670, 5.642, 5.655, 5.660, 5.669, 5.668]
        return DiaDoDolar(valor: 5.668, em: Date(), base: 5.650, variacaoPct: 0.32,
                          pontos: v.enumerated().map { Ponto(em: ini.addingTimeInterval(Double($0.offset) * 1750), valor: $0.element) }, motivo: nil, audio: nil, audioEm: nil)
    }()
    func placeholder(in c: Context) -> Momento { Momento(date: Date(), dia: Self.exemplo, meu: MeuValor()) }
    func getSnapshot(in c: Context, completion: @escaping (Momento) -> Void) {
        completion(Momento(date: Date(), dia: Guarda.dia ?? (c.isPreview ? Self.exemplo : nil), meu: Guarda.meu))
    }
    func getTimeline(in c: Context, completion: @escaping (Timeline<Momento>) -> Void) {
        Task {
            var d = Guarda.dia
            // o app acabou de buscar: usa o dele
            if d == nil || Date().timeIntervalSince(d!.em) > 90 { if let r = await FonteRelogio.buscar(completo: true, antes: d) { d = r; Guarda.dia = r } }
            completion(Timeline(entries: [Momento(date: Date(), dia: d, meu: Guarda.meu)], policy: .after(Date().addingTimeInterval(Mercado.aberto() ? 900 : 3600))))
        }
    }
}

struct VistaDolar: View {
    @Environment(\.widgetFamily) var f
    let e: Momento
    var body: some View {
        let n = e.dia.map { Formatar.numero($0.valor, casas: 3) } ?? "-"
        Group {
            switch f {
            case .accessoryRectangular: MostradorRetangular(d: e.dia)
            case .accessoryInline: Text(e.dia.map { "Dólar " + n + " " + Formatar.seta($0.variacaoPct) + Formatar.pct($0.variacaoPct) } ?? "Dólar no Spot")
            case .accessoryCorner: SpotPequeno(imagem: e.dia?.imagem ?? "relogio-neutro", largura: 30).widgetLabel("Dólar " + n)
            default: ZStack { AccessoryWidgetBackground(); MostradorCirculo(numero: n, nome: "dólar") }
            }
        }.containerBackground(for: .widget) { Color.clear }
    }
}

struct VistaAvisoMarcado: View {
    @Environment(\.widgetFamily) var f
    let e: Momento
    var body: some View {
        let n = e.meu.temAviso ? Formatar.numero(e.meu.aviso, casas: 3) : "sem"
        Group {
            if f == .accessoryCorner { SpotPequeno(largura: 30).widgetLabel(e.meu.temAviso ? "Aviso em " + n : "Sem aviso") }
            else { ZStack { AccessoryWidgetBackground(); MostradorCirculo(numero: n, nome: "aviso", cor: Tom.aviso) } }
        }.containerBackground(for: .widget) { Color.clear }
    }
}

struct DolarNoMostrador: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SpotRelogioDolar", provider: ProvedorRelogio()) { VistaDolar(e: $0) }
            .configurationDisplayName("Dólar").description("O dólar à vista e a variação do dia.")
            .supportedFamilies([.accessoryRectangular, .accessoryCircular, .accessoryCorner, .accessoryInline])
    }
}
struct AvisoNoMostrador: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SpotRelogioAviso", provider: ProvedorRelogio()) { VistaAvisoMarcado(e: $0) }
            .configurationDisplayName("Meu aviso").description("O preço em que o Spot te avisa.")
            .supportedFamilies([.accessoryCircular, .accessoryCorner])
    }
}
struct SpotNoMostrador: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SpotRelogioAbrir", provider: ProvedorRelogio()) { e in
            ZStack { AccessoryWidgetBackground(); SpotPequeno(imagem: e.dia?.imagem ?? "relogio-neutro", largura: 36) }
                .containerBackground(for: .widget) { Color.clear }.accessibilityLabel("Abrir o Spot")
        }
        .configurationDisplayName("Spot").description("Abre o Spot.").supportedFamilies([.accessoryCircular])
    }
}

@main
struct PacoteRelogio: WidgetBundle {
    var body: some Widget { DolarNoMostrador(); AvisoNoMostrador(); SpotNoMostrador() }
}
