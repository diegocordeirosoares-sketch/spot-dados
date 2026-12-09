// Widget do $pot na tela de início e na tela de bloqueio do iPhone.
// Atualiza a cada 15 minutos com o mercado aberto (9h às 18h, dias úteis) e a cada hora fora dele.
import WidgetKit
import SwiftUI

struct Entrada: TimelineEntry {
    let date: Date
    let c: Cotacao?
}

struct Provedor: TimelineProvider {
    func placeholder(in context: Context) -> Entrada { Entrada(date: Date(), c: .exemplo) }

    func getSnapshot(in context: Context, completion: @escaping (Entrada) -> Void) {
        if context.isPreview { completion(Entrada(date: Date(), c: Loja.ultima() ?? .exemplo)); return }
        Task {
            let c = await Fonte.buscar()
            completion(Entrada(date: Date(), c: c ?? Loja.ultima()))
        }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Entrada>) -> Void) {
        Task {
            let c = await Fonte.buscar()
            let minutos = Mercado.aberto() ? 15 : 60
            let proxima = Calendar.current.date(byAdding: .minute, value: minutos, to: Date()) ?? Date().addingTimeInterval(900)
            completion(Timeline(entries: [Entrada(date: Date(), c: c ?? Loja.ultima())], policy: .after(proxima)))
        }
    }
}

struct VistaWidget: View {
    @Environment(\.widgetFamily) var familia
    let e: Entrada
    var body: some View {
        switch familia {
        case .systemMedium:
            WidgetMedio(c: e.c).containerBackground(Cores.fundo, for: .widget)
        case .accessoryRectangular:
            WidgetRetangular(c: e.c).containerBackground(.clear, for: .widget)
        case .accessoryInline:
            Text(e.c.map { "Dólar " + Formatar.reais($0.valor) + " " + Formatar.seta($0.variacaoPct) + Formatar.pct($0.variacaoPct) } ?? "Dólar no $pot")
                .containerBackground(.clear, for: .widget)
        default:
            WidgetPequeno(c: e.c).containerBackground(Cores.fundo, for: .widget)
        }
    }
}

@main
struct SpotWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SpotDolar", provider: Provedor()) { e in
            VistaWidget(e: e).widgetURL(URL(string: "spot://agora"))
        }
        .configurationDisplayName("Dólar agora")
        .description("O dólar à vista e a variação do dia, com o $pot.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryInline])
    }
}
