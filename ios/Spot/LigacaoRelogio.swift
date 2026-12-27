// O iPhone conta ao Apple Watch da pessoa o que ela anotou (objetivo, valor e aviso). Vai de aparelho para aparelho,
// pela ligação da própria Apple; não passa pelo servidor. Também abre a conversa com a Mesa quando o relógio pede.
import Foundation
import UIKit
import UserNotifications
import WatchConnectivity

final class LigacaoRelogio: NSObject, WCSessionDelegate {
    static let unica = LigacaoRelogio()
    static let mesa = URL(string: "https://wa.me/5527981145854?text=" + ("Olá! Vim pelo Apple Watch e quero falar com a Mesa.".addingPercentEncoding(withAllowedCharacters: .alphanumerics) ?? ""))!
    private let k = "relogio-meu"

    func ligar() {
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }
    /// A página manda o que mudou; {} apaga (saiu da conta).
    func guardar(_ d: [String: Any]) {
        let v = MeuValor(d).dicionario
        UserDefaults.standard.set(v, forKey: k)
        mandar()
    }
    private var contexto: [String: Any] { ["meu": UserDefaults.standard.dictionary(forKey: k) ?? [:]] }
    private func mandar() {
        guard WCSession.isSupported(), WCSession.default.activationState == .activated, WCSession.default.isPaired, WCSession.default.isWatchAppInstalled,
              UserDefaults.standard.dictionary(forKey: k) != nil else { return }
        try? WCSession.default.updateApplicationContext(contexto)
    }
    func session(_ s: WCSession, activationDidCompleteWith e: WCSessionActivationState, error: Error?) { mandar() }
    func sessionWatchStateDidChange(_ s: WCSession) { mandar() }
    func sessionDidBecomeInactive(_ s: WCSession) {}
    func sessionDidDeactivate(_ s: WCSession) { s.activate() }   // trocou de relógio
    func session(_ s: WCSession, didReceiveMessage m: [String: Any]) { atender(m) }
    func session(_ s: WCSession, didReceiveUserInfo m: [String: Any]) { atender(m) }
    func session(_ s: WCSession, didReceiveMessage m: [String: Any], replyHandler r: @escaping ([String: Any]) -> Void) { atender(m); r(contexto) }
    private func atender(_ m: [String: Any]) {
        guard m["pedir"] as? String == "mesa" else { return }
        DispatchQueue.main.async {
            if UIApplication.shared.applicationState == .active { UIApplication.shared.open(Self.mesa); return }
            let c = UNMutableNotificationContent()
            c.title = "Falar com a Mesa"
            c.body = "Toque para abrir a conversa no WhatsApp."
            c.sound = .default
            c.userInfo = ["url": Self.mesa.absoluteString]
            UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "relogio-mesa", content: c, trigger: nil))
        }
    }
    /// O botão "Falar com a Mesa" do aviso de preço, no iPhone e no relógio.
    static func registrarCategoria() {
        let a = UNNotificationAction(identifier: "spot-mesa", title: "Falar com a Mesa", options: [.foreground])
        UNUserNotificationCenter.current().setNotificationCategories([UNNotificationCategory(identifier: "spot-preco", actions: [a], intentIdentifiers: [])])
    }
}
