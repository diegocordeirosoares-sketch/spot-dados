// 31/12/2026 (Diego: "não tenho a mesma sensação de Liquid Glass de outros app no que você fez ali"): a barra do rodapé com o vidro
// da própria Apple, no iOS 26 ou mais novo. A página diz onde a barra fica, qual aba está aberta e se há algo por cima
// (app-previa/lib/claro.js, "a barra com o vidro da Apple"); aqui só se desenha e se devolve o toque. Em sistema anterior nada disto
// existe e a barra da página continua aparecendo. O app da loja não pede a barra, então não muda.
import SwiftUI
import UIKit

@MainActor
final class EstadoBarra: ObservableObject {
    struct Peca: Identifiable { let id: Int; let nome: String; let img: UIImage; let imgOn: UIImage }
    struct Botao: Equatable { var nome = "", toca = false, parte = 0.0, novo = false, luz = false }

    static var temVidro: Bool {
        guard UIDevice.current.userInterfaceIdiom == .phone, !UserDefaults.standard.bool(forKey: "barraDaPagina") else { return false }
        if #available(iOS 26.0, *) { return true }
        return false
    }

    static let jeito = UserDefaults.standard.string(forKey: "barraJeito") ?? "justa"

    @Published private(set) var pecas: [Peca] = []
    @Published private(set) var icone: UIImage?
    @Published private(set) var visivel = false
    @Published private(set) var marcada = 0
    @Published private(set) var lugar = CGRect.zero
    @Published private(set) var lugarBotao = CGRect.zero
    @Published private(set) var botao = Botao()

    private static func imagem(_ v: Any?) -> UIImage? {
        guard let s = v as? String, let d = Data(base64Encoded: s) else { return nil }
        return UIImage(data: d, scale: 3)?.withRenderingMode(.alwaysTemplate)
    }
    func receberPecas(_ m: [String: Any]) -> Bool {
        let l = (m["itens"] as? [[String: Any]] ?? []).compactMap { p -> Peca? in
            guard let id = (p["id"] as? NSNumber)?.intValue, let n = p["nome"] as? String, let a = Self.imagem(p["img"]), let b = Self.imagem(p["imgOn"]) else { return nil }
            return Peca(id: id, nome: n, img: a, imgOn: b)
        }
        guard Self.temVidro, l.count == 5, let i = Self.imagem(m["ab"]) else { return false }
        pecas = l; icone = i
        return true
    }
    private static func caixa(_ v: Any?) -> CGRect {
        let n = (v as? [NSNumber] ?? []).map { CGFloat($0.doubleValue) }
        return n.count == 4 ? CGRect(x: n[0], y: n[1], width: n[2], height: n[3]) : .zero
    }
    func receber(_ m: [String: Any]) {
        let v = (m["v"] as? Bool ?? false) && !pecas.isEmpty
        if v {
            let l = Self.caixa(m["tb"]), b = Self.caixa(m["xd"])
            if l != lugar { lugar = l }
            if b != lugarBotao { lugarBotao = b }
            if let i = (m["m"] as? NSNumber)?.intValue, i != marcada { marcada = i }
            let n = Botao(nome: m["nome"] as? String ?? "", toca: m["toca"] as? Bool ?? false, parte: (m["parte"] as? NSNumber)?.doubleValue ?? 0, novo: m["novo"] as? Bool ?? false, luz: m["luz"] as? Bool ?? false)
            if n != botao { botao = n }
        }
        if v != visivel { visivel = v }
    }
}

enum CorBarra { static let marinho = UIColor(red: 18 / 255, green: 58 / 255, blue: 99 / 255, alpha: 1), azul = Color(red: 75 / 255, green: 159 / 255, blue: 234 / 255) }

struct BarraVidro: View {
    @ObservedObject var barra: EstadoBarra
    let nav: Navegador
    private func abre(_ i: Int) { nav.web.evaluateJavaScript("SpotBarra.aba(\(i))", completionHandler: nil) }
    var body: some View {
        if #available(iOS 26.0, *), barra.visivel, barra.lugar.width > 0 {
            ZStack(alignment: .topLeading) {
                Group {
                    if EstadoBarra.jeito == "propria" { AbasNossas(barra: barra, tocou: abre) } else { AbasDaApple(barra: barra, tocou: abre) }
                }
                    .frame(width: barra.lugar.width, height: barra.lugar.height)
                    .offset(x: barra.lugar.minX, y: barra.lugar.minY)
                BotaoDoDia(b: barra.botao, icone: barra.icone) { nav.web.evaluateJavaScript("SpotBarra.botao()", completionHandler: nil) }
                    .frame(width: barra.lugarBotao.width, height: barra.lugarBotao.height)
                    .offset(x: barra.lugarBotao.minX, y: barra.lugarBotao.minY)
            }
            .environment(\.colorScheme, .light)
        }
    }
}

/// As cinco abas são um UITabBar, a mesma peça do Telefone e da Música: o vidro, a pastilha que acompanha o dedo e a leitura do VoiceOver são da Apple.
@available(iOS 26.0, *)
struct AbasDaApple: UIViewRepresentable {
    @ObservedObject var barra: EstadoBarra
    let tocou: (Int) -> Void
    func makeCoordinator() -> Dono { Dono(tocou) }
    func makeUIView(context: Context) -> Caixa {
        let c = Caixa(), t = c.abas
        t.delegate = context.coordinator
        t.overrideUserInterfaceStyle = .light
        t.tintColor = CorBarra.marinho
        // cinco abas ao lado de um botão solto: cada pastilha com a largura da sua aba, sem entrar na vizinha
        if EstadoBarra.jeito == "justa" { t.itemPositioning = .centered; t.itemWidth = 52; t.itemSpacing = 0 }
        return c
    }
    func updateUIView(_ c: Caixa, context: Context) {
        context.coordinator.tocou = tocou
        if c.abas.items?.map(\.tag) != barra.pecas.map(\.id) {
            c.abas.items = barra.pecas.map { p in
                let i = UITabBarItem(title: p.nome, image: p.img, selectedImage: p.imgOn); i.tag = p.id
                if let f = UIFont(name: "SpotManrope-SemiBold", size: 10) { for e in [UIControl.State.normal, .selected] { i.setTitleTextAttributes([.font: f], for: e) } }
                return i
            }
        }
        if c.abas.selectedItem?.tag != barra.marcada { c.abas.selectedItem = c.abas.items?.first { $0.tag == barra.marcada } }
    }
    final class Dono: NSObject, UITabBarDelegate {
        var tocou: (Int) -> Void
        init(_ t: @escaping (Int) -> Void) { tocou = t }
        func tabBar(_ b: UITabBar, didSelect i: UITabBarItem) { tocou(i.tag) }
    }
    final class Caixa: UIView {
        let abas = UITabBar()
        override init(frame: CGRect) { super.init(frame: frame); addSubview(abas) }
        required init?(coder: NSCoder) { fatalError() }
        // a Apple deixa 21 pontos de folga dos lados e embaixo da cápsula; o quadro cresce essa folga para a cápsula cair no lugar
        // exato da barra da página. Se outra versão do iOS usar outra folga, a medida do próprio desenho corrige
        private var folga = UIEdgeInsets(top: 0, left: 21, bottom: 21, right: 21)
        override func layoutSubviews() {
            super.layoutSubviews()
            guard bounds.width > 0 else { return }
            for _ in 0..<2 {
                abas.frame = CGRect(x: -folga.left, y: -folga.top, width: bounds.width + folga.left + folga.right, height: bounds.height + folga.top + folga.bottom)
                abas.layoutIfNeeded()
                guard let c = abas.subviews.map(\.frame).max(by: { $0.width < $1.width }), c.width > 100, c.height > 30 else { return }
                let m = UIEdgeInsets(top: c.minY, left: c.minX, bottom: abas.bounds.height - c.maxY, right: abas.bounds.width - c.maxX)
                guard [m.top, m.left, m.bottom, m.right].allSatisfy({ $0 >= 0 && $0 < 40 }), m != folga else { return }
                folga = m
            }
        }
    }
}

/// As cinco abas com o vidro da Apple e a pastilha do tamanho da aba; o dedo pode correr pela barra, como no UITabBar.
@available(iOS 26.0, *)
struct AbasNossas: View {
    @ObservedObject var barra: EstadoBarra
    let tocou: (Int) -> Void
    @GestureState private var dedo: CGFloat?
    private let borda: CGFloat = 4
    var body: some View {
        GeometryReader { g in
            let n = CGFloat(max(1, barra.pecas.count)), w = (g.size.width - 2 * borda) / n
            let i = CGFloat(barra.pecas.firstIndex { $0.id == barra.marcada } ?? 0)
            let x = dedo.map { min(max($0 - w / 2, borda), g.size.width - borda - w) } ?? borda + i * w
            ZStack(alignment: .topLeading) {
                Capsule().fill(.primary.opacity(0.08)).frame(width: w, height: g.size.height - 2 * borda)
                    .scaleEffect(dedo == nil ? 1 : 1.08).offset(x: x, y: borda)
                    .animation(.spring(response: 0.32, dampingFraction: 0.78), value: x)
                HStack(spacing: 0) {
                    ForEach(barra.pecas) { p in
                        let on = p.id == barra.marcada
                        VStack(spacing: 3) {
                            Image(uiImage: on ? p.imgOn : p.img)
                            Text(p.nome).font(.custom("SpotManrope-SemiBold", size: 10.5)).lineLimit(1).fixedSize()
                        }
                        .foregroundStyle(on ? Color(CorBarra.marinho) : Color.primary)
                        .frame(width: w, height: g.size.height)
                        .accessibilityElement(children: .ignore).accessibilityLabel(p.nome)
                        .accessibilityAddTraits(on ? [.isButton, .isSelected] : .isButton).accessibilityAction { tocou(p.id) }
                    }
                }
                .padding(.horizontal, borda)
            }
            .contentShape(Capsule())
            .gesture(DragGesture(minimumDistance: 0).updating($dedo) { v, s, _ in s = v.location.x }
                .onEnded { v in
                    guard v.location.y > -30, !barra.pecas.isEmpty else { return }
                    let k = min(max(Int((v.location.x - borda) / w), 0), barra.pecas.count - 1)
                    UISelectionFeedbackGenerator().selectionChanged(); tocou(barra.pecas[k].id)
                })
        }
        .glassEffect(.regular.interactive(), in: .capsule)
    }
}

/// Abertura / Fechamento: solto, no marinho, com o mesmo vidro. Guarda o ponto azul de não ouvido, o andamento do áudio e a luz que corre pela borda.
@available(iOS 26.0, *)
struct BotaoDoDia: View {
    let b: EstadoBarra.Botao
    let icone: UIImage?
    let toque: () -> Void
    @Environment(\.accessibilityReduceMotion) private var parado
    @State private var volta = 0.0
    var body: some View {
        Button(action: toque) {
            VStack(spacing: 3) {
                if b.toca { Image(systemName: "pause.fill").font(.system(size: 17)).frame(height: 24) }
                else if let icone { Image(uiImage: icone).frame(width: 24, height: 24) }
                Text(b.nome).font(.custom("SpotManrope-SemiBold", size: 11)).lineLimit(1).minimumScaleFactor(0.8)
            }
            .foregroundStyle(.white)
            .padding(.bottom, b.toca ? 6 : 0)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .overlay(alignment: .bottom) {
                if b.toca {
                    GeometryReader { g in
                        Capsule().fill(.white.opacity(0.28))
                        Capsule().fill(.white).frame(width: g.size.width * min(1, max(0, b.parte)))
                    }
                    .frame(height: 3).padding(.horizontal, 16).padding(.bottom, 7)
                }
            }
            .contentShape(Capsule())
        }
        .buttonStyle(.plain)
        .glassEffect(.regular.tint(Color(CorBarra.marinho)).interactive(), in: .capsule)
        .overlay {
            if b.luz {
                Capsule().inset(by: 1.6).trim(from: parado ? 0 : max(0, volta - 0.3), to: parado ? 1 : min(1, volta))
                    .stroke(Color.white, style: StrokeStyle(lineWidth: 2.4, lineCap: .round))
                    .shadow(color: CorBarra.azul, radius: 6)
                    .allowsHitTesting(false)
                    .onAppear { volta = 0; withAnimation(.easeInOut(duration: 2.7)) { volta = 1.3 } }
            }
        }
        .overlay(alignment: .topTrailing) {
            if b.novo && !b.toca {
                Circle().fill(CorBarra.azul).frame(width: 10, height: 10).padding(2.5).background(Circle().fill(.white)).offset(x: -6, y: -1).allowsHitTesting(false)
            }
        }
        .accessibilityLabel(b.toca ? "Pausar o áudio" : b.nome + ": ouvir e ler" + (b.novo ? ", ainda não aberto" : ""))
    }
}
