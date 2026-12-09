// Atalho da Siri e do app Atalhos: "Quanto está o dólar no Spot?". Responde em voz e mostra o cartão do $pot.
import AppIntents
import SwiftUI

struct QuantoEstaODolar: AppIntent {
    static var title: LocalizedStringResource = "Quanto está o dólar"
    static var description = IntentDescription("Mostra o dólar à vista agora e a variação do dia, com o $pot.")
    static var openAppWhenRun = false

    func perform() async throws -> some IntentResult & ProvidesDialog & ShowsSnippetView {
        let c = await Fonte.buscar() ?? Loja.ultima()
        guard let c else {
            return .result(dialog: "Não consegui ver o dólar agora. Tente de novo em instantes.", view: AnyView(Text("Sem conexão").padding()))
        }
        return .result(dialog: IntentDialog(stringLiteral: Formatar.frase(c)), view: AnyView(CartaoSiri(c: c)))
    }
}

struct AbrirAlertas: AppIntent {
    static var title: LocalizedStringResource = "Criar alerta de preço do dólar"
    static var description = IntentDescription("Abre o $pot direto nos alertas de preço.")
    static var openAppWhenRun = true

    @MainActor
    func perform() async throws -> some IntentResult {
        Navegador.compartilhado.abrirLink(URL(string: "spot://alertas")!)
        return .result()
    }
}

struct AtalhosDoSpot: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: QuantoEstaODolar(),
                    phrases: ["Quanto está o dólar no \(.applicationName)",
                              "Dólar hoje no \(.applicationName)",
                              "Cotação do dólar no \(.applicationName)"],
                    shortTitle: "Dólar agora", systemImageName: "dollarsign.circle")
        AppShortcut(intent: AbrirAlertas(),
                    phrases: ["Criar alerta do dólar no \(.applicationName)"],
                    shortTitle: "Alerta de preço", systemImageName: "bell")
    }
}
