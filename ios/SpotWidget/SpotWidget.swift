// Widgets do $pot no iPhone: Dólar, Meu objetivo, Próximo dado e Meu alerta (tela inicial, tela bloqueada e carregador deitado).
// Atualiza a cada 15 minutos com o mercado aberto e a cada hora fora dele; a Apple dá de 40 a 70 atualizações por dia.
import WidgetKit
import SwiftUI

struct Entrada: TimelineEntry {
    let date: Date
    let d: DiaWidget?
    let m: MeuObjetivo
}

struct Provedor: TimelineProvider {
    func placeholder(in context: Context) -> Entrada { Entrada(date: Exemplo.agora, d: Exemplo.dia, m: Exemplo.meu) }

    func getSnapshot(in context: Context, completion: @escaping (Entrada) -> Void) {
        if context.isPreview {
            // na galeria, quem ainda não anotou nada vê um exemplo
            let m = MeuObjetivo.guardado, tem = m.temValor || m.temAlerta
            if tem, let d = DiaWidget.guardado { completion(Entrada(date: Date(), d: d, m: m)) } else { completion(placeholder(in: context)) }
            return
        }
        Task { completion(Entrada(date: Date(), d: await DiaWidget.buscar() ?? DiaWidget.guardado, m: MeuObjetivo.guardado)) }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Entrada>) -> Void) {
        Task {
            let agora = Date(), d = await DiaWidget.buscar(agora) ?? DiaWidget.guardado, m = MeuObjetivo.guardado
            let v = d?.viradas(agora) ?? [], passo = agora.addingTimeInterval(Mercado.aberto(agora) ? 900 : 3600)
            let l = [agora] + v.prefix(6)
            completion(Timeline(entries: l.map { Entrada(date: $0, d: d, m: m) }, policy: .after(min(passo, v.first?.addingTimeInterval(20) ?? passo))))
        }
    }
}

struct VistaDolar: View {
    @Environment(\.widgetFamily) var familia
    @Environment(\.showsWidgetContainerBackground) var comFundo
    @Environment(\.widgetRenderingMode) var modo
    let e: Entrada
    var body: some View {
        let t = Tinta(claro: comFundo && modo == .fullColor, cheia: modo == .fullColor)
        Group {
            switch familia {
            case .systemMedium: DolarMedio(d: e.d, m: e.m, agora: e.date, t: t)
            case .accessoryRectangular: DolarBloqueio(d: e.d, agora: e.date)
            case .accessoryInline: Text(DolarBloqueio.linha(e.d, e.date))
            default: DolarPequeno(d: e.d, m: e.m, agora: e.date, t: t)
            }
        }
        .containerBackground(for: .widget) { if familia == .systemSmall || familia == .systemMedium { Tinta.creme } else { Color.clear } }
        .widgetURL(URL(string: "spot://agora"))
    }
}

struct VistaObjetivo: View {
    @Environment(\.showsWidgetContainerBackground) var comFundo
    @Environment(\.widgetRenderingMode) var modo
    let e: Entrada
    var body: some View {
        ObjetivoPequeno(d: e.d, m: e.m, agora: e.date, t: Tinta(claro: comFundo && modo == .fullColor, cheia: modo == .fullColor))
            .containerBackground(Tinta.creme, for: .widget).widgetURL(URL(string: "spot://agora"))
    }
}

struct VistaAgendaWidget: View {
    @Environment(\.widgetFamily) var familia
    @Environment(\.showsWidgetContainerBackground) var comFundo
    @Environment(\.widgetRenderingMode) var modo
    let e: Entrada
    var body: some View {
        let p = ProximoDado.achar(e.d?.pauta, e.date)
        Group {
            if familia == .accessoryCircular { ZStack { AccessoryWidgetBackground(); AgendaCirculo(p: p) } }
            else { AgendaPequena(p: p, t: Tinta(claro: comFundo && modo == .fullColor, cheia: modo == .fullColor)) }
        }
        .containerBackground(for: .widget) { if familia == .systemSmall { Tinta.creme } else { Color.clear } }
        .widgetURL(URL(string: "spot://agenda"))
    }
}

struct VistaAlerta: View {
    let e: Entrada
    var body: some View {
        AlertaCirculo(d: e.d, m: e.m).containerBackground(.clear, for: .widget).widgetURL(URL(string: "spot://alertas"))
    }
}

struct WidgetDolar: Widget {
    var body: some WidgetConfiguration {
        // o nome interno é o do widget que as pessoas já têm na tela: ele troca de desenho sozinho
        StaticConfiguration(kind: "SpotDolar", provider: Provedor()) { VistaDolar(e: $0) }
            .configurationDisplayName("Dólar").description("O preço, a linha do dia e o seu alerta.")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryInline])
    }
}
struct WidgetObjetivo: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SpotObjetivo", provider: Provedor()) { VistaObjetivo(e: $0) }
            .configurationDisplayName("Meu objetivo").description("Quanto custa hoje o que ainda falta.")
            .supportedFamilies([.systemSmall])
    }
}
struct WidgetAgenda: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SpotAgenda", provider: Provedor()) { VistaAgendaWidget(e: $0) }
            .configurationDisplayName("Próximo dado").description("A hora do que pode mexer com o dólar.")
            .supportedFamilies([.systemSmall, .accessoryCircular])
    }
}
struct WidgetAlerta: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SpotAlerta", provider: Provedor()) { VistaAlerta(e: $0) }
            .configurationDisplayName("Meu alerta").description("Quanto falta para o preço que você marcou.")
            .supportedFamilies([.accessoryCircular])
    }
}

@main
struct PacoteSpot: WidgetBundle {
    var body: some Widget { WidgetDolar(); WidgetObjetivo(); WidgetAgenda(); WidgetAlerta() }
}
