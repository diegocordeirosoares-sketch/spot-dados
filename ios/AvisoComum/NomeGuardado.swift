// 31/12/2026 (Diego): o primeiro nome da pessoa no alerta de preço dela. O nome fica só neste aparelho, no chaveiro do iPhone:
// o app guarda e a extensão do aviso (SpotAviso) lê quando o alerta chega. O servidor nunca recebe o nome.
import Foundation
import Security

enum NomeGuardado {
    private static var base: [String: Any] {
        var q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "spot-eu", kSecAttrAccount as String: "nome"]
        let g = Bundle.main.object(forInfoDictionaryKey: "SpotGrupoEu") as? String ?? ""
        if g.range(of: "^[A-Z0-9]{10}\\.", options: .regularExpression) != nil { q[kSecAttrAccessGroup as String] = g }
        return q
    }
    static func ler() -> String {
        var q = base, r: CFTypeRef?
        q[kSecReturnData as String] = true
        guard SecItemCopyMatching(q as CFDictionary, &r) == errSecSuccess, let d = r as? Data else { return "" }
        return String(data: d, encoding: .utf8) ?? ""
    }
    /// Nome vazio apaga.
    static func guardar(_ nome: String) {
        SecItemDelete(base as CFDictionary)
        let n = String(nome.prefix(20))
        guard !n.isEmpty else { return }
        var q = base
        q[kSecValueData as String] = Data(n.utf8)
        q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly   // o alerta chega com a tela bloqueada
        SecItemAdd(q as CFDictionary, nil)
    }
}
