// O que o relógio guarda para o app e o mostrador lerem juntos: a última taxa e o que a pessoa anotou.
// Fica no chaveiro do próprio relógio, dividido só entre as duas partes do $pot (grupo com o número da equipe).
// Sem chaveiro (simulador sem assinatura), cai no arquivo de preferências de cada parte.
import Foundation
import Security

enum Guarda {
    private static var grupo: String? {
        let g = Bundle.main.object(forInfoDictionaryKey: "SpotGrupo") as? String ?? ""
        return g.hasPrefix("br.com") || g.isEmpty ? nil : g      // sem a equipe na frente não é um grupo de verdade
    }
    private static func base(_ k: String) -> [String: Any] {
        var q: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "spot-relogio", kSecAttrAccount as String: k]
        if let g = grupo { q[kSecAttrAccessGroup as String] = g }
        return q
    }
    static func gravar<T: Encodable>(_ v: T, _ k: String) {
        guard let d = try? JSONEncoder().encode(v) else { return }
        UserDefaults.standard.set(d, forKey: k)
        guard grupo != nil else { return }
        let st = SecItemUpdate(base(k) as CFDictionary, [kSecValueData as String: d] as CFDictionary)
        if st == errSecItemNotFound {
            var q = base(k)
            q[kSecValueData as String] = d
            q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
            SecItemAdd(q as CFDictionary, nil)
        }
    }
    static func ler<T: Decodable>(_ t: T.Type, _ k: String) -> T? {
        var d: Data?
        if grupo != nil {
            var q = base(k), r: CFTypeRef?
            q[kSecReturnData as String] = true
            if SecItemCopyMatching(q as CFDictionary, &r) == errSecSuccess { d = r as? Data }
        }
        return (d ?? UserDefaults.standard.data(forKey: k)).flatMap { try? JSONDecoder().decode(t, from: $0) }
    }
    static var dia: DiaDoDolar? { get { ler(DiaDoDolar.self, "dia") } set { if let v = newValue { gravar(v, "dia") } } }
    static var meu: MeuValor { get { ler(MeuValor.self, "meu") ?? MeuValor() } set { gravar(newValue, "meu") } }
}
