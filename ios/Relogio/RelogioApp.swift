// $pot no Apple Watch: três telas (Dólar, Meu valor, Por quê?), o aviso de preço com a conta e o mostrador.
// Desenho aprovado pelo Diego em 25/12/2026; o $pot fica pequeno no alto de toda tela, para a pessoa saber de onde é o app.
import SwiftUI
import UserNotifications
import WatchKit
import WidgetKit

@main
struct RelogioApp: App {
    @WKApplicationDelegateAdaptor(DelegadoRelogio.self) var delegado
    @StateObject private var m = Modelo.unico
    var body: some Scene {
        WindowGroup { Telas().environmentObject(m) }
        WKNotificationScene(controller: ControleAviso.self, category: "spot-preco")
    }
}

final class DelegadoRelogio: NSObject, WKApplicationDelegate, UNUserNotificationCenterDelegate {
    func applicationDidFinishLaunching() {
        UNUserNotificationCenter.current().delegate = self
        Ligacao.unica.ligar()
    }
    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification) async -> UNNotificationPresentationOptions { [.banner, .sound] }
    func userNotificationCenter(_ c: UNUserNotificationCenter, didReceive r: UNNotificationResponse) async {
        let mesa = r.actionIdentifier == "spot-mesa"
        await MainActor.run { if mesa { Modelo.unico.falarComAMesa() } else { Modelo.unico.tela = 0; Modelo.unico.mesa = false } }
    }
}

@MainActor
final class Modelo: ObservableObject {
    static let unico = Modelo()
    @Published var dia: DiaDoDolar? = Guarda.dia
    @Published var meu = Guarda.meu
    @Published var tela = 0
    @Published var mesa = false
    @Published var falhou = false
    @Published var agora = Date()
    private var ultimaCompleta = Date.distantPast
    private var ultimoMostrador = Date.distantPast

    init() {
        #if DEBUG
        Ensaio.preparar(self)
        #endif
    }

    /// Com o app na tela: a taxa a cada 15 s e o resto a cada 2 min. Fora do pregão, tudo a cada 5 min.
    func acompanhar() async {
        #if DEBUG
        if Ensaio.ligado { return }
        #endif
        while !Task.isCancelled {
            await atualizar()
            try? await Task.sleep(nanoseconds: (falhou || Mercado.aberto() ? 15 : 300) * 1_000_000_000)
        }
    }
    func atualizar() async {
        let completo = Date().timeIntervalSince(ultimaCompleta) > 120
        let r = await FonteRelogio.buscar(completo: completo, antes: dia)
        guard !Task.isCancelled else { return }
        agora = Date()
        guard let r else { falhou = true; ultimaCompleta = .distantPast; return }
        falhou = false
        if completo { ultimaCompleta = Date() }
        dia = r
        Guarda.dia = r
        if Date().timeIntervalSince(ultimoMostrador) > 60 { ultimoMostrador = Date(); WidgetCenter.shared.reloadAllTimelines() }
    }
    func recebeu(_ v: MeuValor) {
        guard v != meu else { return }
        meu = v
        Guarda.meu = v
        WidgetCenter.shared.reloadAllTimelines()
    }
    func falarComAMesa() { mesa = true; Ligacao.unica.chamarMesa() }
}
