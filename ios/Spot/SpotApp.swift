// App do $pot para iPhone. A tela é o app da web (app.mesadecambio.com.br/app/), com partes próprias do iPhone:
// aviso de preço pela Apple (APNs), widget, atalho da Siri, compartilhar e vibrar nativos e tela sem internet.
import SwiftUI
import UserNotifications
import WidgetKit

@main
struct SpotApp: App {
    @UIApplicationDelegateAdaptor(Delegado.self) var delegado
    @StateObject private var nav = Navegador.compartilhado

    var body: some Scene {
        WindowGroup {
            Raiz()
                .environmentObject(nav)
                .onOpenURL { nav.abrirLink($0) }
                .preferredColorScheme(.dark)
        }
    }
}

struct Raiz: View {
    @EnvironmentObject var nav: Navegador
    @Environment(\.scenePhase) var fase
    @Environment(\.verticalSizeClass) var altura // .compact = iPhone deitado
    var body: some View {
        ZStack {
            Cores.fundo.ignoresSafeArea()
            // mesma descida da página (--ceu-app): azul atrás do relógio, preto atrás da barra de baixo
            if let alto = nav.corDoAlto, !nav.semInternet {
                if let pe = nav.corDoPe {
                    // layout claro: marinho atrás do relógio e o fundo da página embaixo da barra (o meio fica atrás da página)
                    VStack(spacing: 0) { Color(alto); Color(pe) }.ignoresSafeArea()
                } else {
                    LinearGradient(stops: [.init(color: Color(alto), location: 0), .init(color: Color(alto), location: 0.08), .init(color: .black, location: 0.8)],
                                   startPoint: .top, endPoint: .bottom).ignoresSafeArea()
                }
            }
            GeometryReader { g in
                let m = Moldura.calcular(g.size)
                TelaWeb(nav: nav, zoom: m.zoom, largura: m.largura)
                    .frame(width: m.largura, height: g.size.height)
                    .overlay(alignment: .topLeading) { BarraVidro(barra: nav.barra, nav: nav) }
                    .frame(maxWidth: .infinity)
            }
            // deitado, a página vai até as beiradas (as cotações passam na largura toda); em pé nada muda
            // (31/12: no layout claro, em pé, ela vai só até a borda de baixo; ver Navegador.ateABorda)
            .ignoresSafeArea(.container, edges: altura == .compact ? .all : nav.ateABorda ? .bottom : [])
            .onChange(of: altura == .compact || nav.ateABorda, initial: true) { _, solta in nav.web.scrollView.contentInsetAdjustmentBehavior = solta ? .never : .automatic }
            .opacity(nav.semInternet ? 0 : 1)
            if nav.semInternet { SemInternet() }
        }
        .onAppear { nav.iniciar() }
        .onChange(of: fase) { _, f in if f == .active { nav.voltouParaATela() } }
        .task { await Ensaio.rodarSePedido(); await Ensaio.avisosSePedido(); await Ensaio.medirPeSePedido(); await Ensaio.barraSePedido() }
    }
}

final class Delegado: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ app: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        LigacaoRelogio.registrarCategoria()
        LigacaoRelogio.unica.ligar()
        #if DEBUG
        if UserDefaults.standard.bool(forKey: "relogioExemplo") {
            LigacaoRelogio.unica.guardar(["objetivo": "Intercâmbio", "lado": "paga", "valor": 20000, "moeda": "USD", "taxaAnotada": 5.700, "anotadaEm": "2026-12-20T10:00:00-03:00", "aviso": 5.6])
        }
        #endif
        // se o aviso já estava ligado, renova o token com a Apple a cada abertura
        UNUserNotificationCenter.current().getNotificationSettings { s in
            if s.authorizationStatus == .authorized { DispatchQueue.main.async { app.registerForRemoteNotifications() } }
        }
        return true
    }
    // em pé, a não ser que a página tenha a tela deitada (Navegador.podeGirar). No iPad, as quatro posições de sempre
    func application(_ app: UIApplication, supportedInterfaceOrientationsFor w: UIWindow?) -> UIInterfaceOrientationMask {
        if UIDevice.current.userInterfaceIdiom == .pad { return .all }
        return Navegador.compartilhado.podeGirar ? .allButUpsideDown : .portrait
    }
    func application(_ app: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken t: Data) {
        Avisos.compartilhado.recebeu(token: t.map { String(format: "%02x", $0) }.joined())
    }
    func application(_ app: UIApplication, didFailToRegisterForRemoteNotificationsWithError e: Error) {
        Avisos.compartilhado.falhou(e.localizedDescription)
    }
    // com o app aberto, o aviso aparece em cima, como nos outros apps
    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification) async -> UNNotificationPresentationOptions {
        [.banner, .sound, .list]
    }
    // toque no aviso: abre o app no endereço que veio junto
    func userNotificationCenter(_ c: UNUserNotificationCenter, didReceive r: UNNotificationResponse) async {
        if r.actionIdentifier == "spot-mesa" { await MainActor.run { UIApplication.shared.open(LigacaoRelogio.mesa) }; return }
        let u = (r.notification.request.content.userInfo["url"] as? String).flatMap(URL.init(string:))
        await MainActor.run { Navegador.compartilhado.abrirLink(u ?? Navegador.inicio) }
    }
}

/// Pedido de permissão e token da Apple para os avisos de preço.
final class Avisos {
    static let compartilhado = Avisos()
    private var esperando: [(Result<String, Error>) -> Void] = []
    private(set) var token: String?

    #if DEBUG
    let ambiente = "s"
    #else
    let ambiente = "p"
    #endif

    struct Erro: LocalizedError { let errorDescription: String? }

    func recebeu(token t: String) {
        token = t
        let fila = esperando; esperando = []
        fila.forEach { $0(.success(t)) }
    }
    func falhou(_ msg: String) {
        let fila = esperando; esperando = []
        fila.forEach { $0(.failure(Erro(errorDescription: msg))) }
    }

    /// Pede permissão (só pergunta na primeira vez) e devolve o token do aparelho.
    func ligar() async -> [String: Any] {
        let centro = UNUserNotificationCenter.current()
        let ok = (try? await centro.requestAuthorization(options: [.alert, .sound, .badge])) ?? false
        if !ok { return ["ok": false, "erro": "negado"] }
        do {
            let t: String = try await withCheckedThrowingContinuation { cont in
                DispatchQueue.main.async {
                    if let t = self.token { cont.resume(returning: t); return }
                    var feito = false
                    self.esperando.append { r in if !feito { feito = true; cont.resume(with: r) } }
                    UIApplication.shared.registerForRemoteNotifications()
                    DispatchQueue.main.asyncAfter(deadline: .now() + 15) {
                        if !feito { feito = true; cont.resume(throwing: Erro(errorDescription: "sem resposta da Apple")) }
                    }
                }
            }
            return ["ok": true, "token": t, "amb": ambiente]
        } catch {
            return ["ok": false, "erro": error.localizedDescription]
        }
    }
}
