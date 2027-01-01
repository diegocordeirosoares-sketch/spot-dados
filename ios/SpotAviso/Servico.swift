// 31/12/2026: extensão que escreve o primeiro nome no alerta de preço, na chegada. Só o alerta da pessoa traz "corpoNome"
// (com {nome}); sem nome guardado, ou se algo falhar, aparece o texto sem nome que veio do servidor.
import UserNotifications

final class Servico: UNNotificationServiceExtension {
    private var fim: ((UNNotificationContent) -> Void)?
    private var original: UNNotificationContent?

    override func didReceive(_ r: UNNotificationRequest, withContentHandler h: @escaping (UNNotificationContent) -> Void) {
        fim = h; original = r.content
        let nome = NomeGuardado.ler()
        guard !nome.isEmpty, let molde = r.content.userInfo["corpoNome"] as? String,
              let c = r.content.mutableCopy() as? UNMutableNotificationContent else { h(r.content); return }
        c.body = molde.replacingOccurrences(of: "{nome}", with: nome)
        h(c)
    }
    override func serviceExtensionTimeWillExpire() { if let fim, let original { fim(original) } }
}
