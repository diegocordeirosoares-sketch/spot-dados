// Conversa com o iPhone da pessoa: recebe o que ela anotou e pede para abrir a conversa com a Mesa lá.
import Foundation
import WatchConnectivity

final class Ligacao: NSObject, WCSessionDelegate {
    static let unica = Ligacao()
    func ligar() {
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }
    private func usar(_ d: [String: Any]) {
        guard let m = d["meu"] as? [String: Any] else { return }
        let v = MeuValor(m)
        Task { @MainActor in Modelo.unico.recebeu(v) }
    }
    func session(_ s: WCSession, activationDidCompleteWith e: WCSessionActivationState, error: Error?) {
        usar(s.receivedApplicationContext)
        // relógio recém-instalado: pede ao iPhone o que já estava anotado
        if s.receivedApplicationContext.isEmpty, s.isReachable { s.sendMessage(["pedir": "meu"], replyHandler: { self.usar($0) }, errorHandler: { _ in }) }
    }
    func session(_ s: WCSession, didReceiveApplicationContext d: [String: Any]) { usar(d) }
    func chamarMesa() {
        let s = WCSession.default
        guard s.activationState == .activated else { return }
        if s.isReachable { s.sendMessage(["pedir": "mesa"], replyHandler: nil, errorHandler: { _ in s.transferUserInfo(["pedir": "mesa"]) }) }
        else { s.transferUserInfo(["pedir": "mesa"]) }
    }
}
