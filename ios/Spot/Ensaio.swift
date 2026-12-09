// Ajudas só para os testes no Mac da nuvem (GitHub Actions): prepara o app para a foto da tela
// e desenha os widgets e o cartão da Siri em PNG, porque o simulador não deixa pôr widget na tela sozinho.
import SwiftUI

enum Ensaio {
    // mesmas preferências que os testes do app web usam (pula a tela de boas-vindas e o tour)
    static let prepararJS = """
    try {
      localStorage.setItem('spot-inicio-visto', '1'); localStorage.setItem('spot-apelido-perguntou', '1');
      localStorage.setItem('spot-perfil-perguntou', '1'); localStorage.setItem('spot-instalar-fechado', '9999999999999');
      localStorage.setItem('spot-usou', '{"tour":1}');
      localStorage.setItem('spot-perfil', JSON.stringify({ lado: 'paga', objetivo: 'paga', valor: 50000 }));
      if (!localStorage.getItem('spot-alertas')) localStorage.setItem('spot-alertas', JSON.stringify([{ valor: 6.20, dir: 'acima', criadoEm: Date.now() }]));
    } catch (e) {}
    """

    @MainActor
    static func rodarSePedido() async {
        guard UserDefaults.standard.bool(forKey: "renderizarWidgets") else { return }
        let c = await Fonte.buscar() ?? Loja.ultima() ?? .exemplo
        if Loja.ultima() == nil { Loja.guardar(c) } // para a foto da tela sem internet
        let pasta = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("ensaio")
        try? FileManager.default.createDirectory(at: pasta, withIntermediateDirectories: true)
        func salvar<V: View>(_ v: V, _ nome: String, _ w: CGFloat, _ h: CGFloat, raio: CGFloat = 22, fundo: Color = Cores.fundo) {
            let r = ImageRenderer(content: v.padding(16).frame(width: w, height: h).background(fundo).clipShape(RoundedRectangle(cornerRadius: raio, style: .continuous)).environment(\.colorScheme, .dark))
            r.scale = 3
            if let img = r.uiImage, let png = img.pngData() { try? png.write(to: pasta.appendingPathComponent(nome + ".png")) }
        }
        salvar(WidgetPequeno(c: c), "widget-pequeno", 170, 170)
        salvar(WidgetMedio(c: c), "widget-medio", 364, 170)
        salvar(WidgetRetangular(c: c).foregroundStyle(.white), "widget-bloqueio", 172, 76, raio: 14, fundo: Color.white.opacity(0.18))
        salvar(CartaoSiri(c: c), "siri-cartao", 360, 110, raio: 20)
        salvar(WidgetPequeno(c: nil), "widget-sem-dado", 170, 170)
        try? Formatar.frase(c).write(to: pasta.appendingPathComponent("siri-frase.txt"), atomically: true, encoding: .utf8)
        try? "ok".write(to: pasta.appendingPathComponent("pronto.txt"), atomically: true, encoding: .utf8)
    }
}
