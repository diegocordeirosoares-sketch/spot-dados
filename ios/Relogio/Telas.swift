import SwiftUI
import AVFoundation
import WatchKit

/// Tudo é desenhado para o relógio de 46 mm (208 pontos) e encolhe junto nos menores.
enum Medida {
    static let largura = WKInterfaceDevice.current().screenBounds.width
    static let k = min(1.06, max(0.8, largura / 208))
}
private func p(_ v: CGFloat) -> CGFloat { v * Medida.k }

struct Telas: View {
    @EnvironmentObject var m: Modelo
    @Environment(\.scenePhase) var fase
    var body: some View {
        #if DEBUG
        if Ensaio.cobre { Ensaio.sobreposicao } else { paginas }
        #else
        paginas
        #endif
    }
    private var paginas: some View {
        TabView(selection: $m.tela) {
            TelaDolar().tag(0)
            TelaValor().tag(1)
            TelaMotivo().tag(2)
            TelaNoticias().tag(3)
            TelaAgenda().tag(4)
        }
        .tabViewStyle(.verticalPage)
        .task(id: fase) { if fase == .active { await m.acompanhar() } }
        .sheet(isPresented: $m.mesa) { TelaMesa() }
    }
}

/// Fundo e o alto de toda tela: $pot pequeno e o nome, na linha da hora.
struct Moldura<C: View>: View {
    let titulo: String
    let imagem: String
    @ViewBuilder let conteudo: C
    var body: some View {
        GeometryReader { g in
            VStack(alignment: .leading, spacing: 0) { conteudo }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                .padding(.leading, p(10)).padding(.trailing, p(14))
                // o pé fica livre da curva do vidro, mas sem o vão que a Apple reserva
                .padding(.bottom, -max(0, g.safeAreaInsets.bottom - p(14)))
                .overlay(alignment: .topLeading) {
                    HStack(spacing: p(5)) {
                        SpotPequeno(imagem: imagem, largura: p(26))
                        Text(titulo).font(Letra.de(p(15), .medio)).foregroundStyle(Tom.titulo).lineLimit(1).minimumScaleFactor(0.75)
                    }
                    .frame(width: g.size.width * 0.56, height: p(26), alignment: .leading)
                    .padding(.leading, p(14))
                    .offset(y: -g.safeAreaInsets.top / 2 - p(14))
                    .accessibilityElement(children: .combine)
                    .accessibilityAddTraits(.isHeader)
                }
        }
        .containerBackground(LinearGradient(colors: [Tom.fundo, .black], startPoint: .top, endPoint: .bottom), for: .tabView)
    }
}

struct TelaDolar: View {
    @EnvironmentObject var m: Modelo
    var body: some View {
        Moldura(titulo: "Dólar", imagem: m.dia?.imagem ?? "relogio-neutro") {
            if let d = m.dia {
                Text(Formatar.numero(d.valor, casas: 3)).font(Letra.de(p(48), .forte)).tracking(p(-1.6)).foregroundStyle(Tom.texto)
                    .lineLimit(1).minimumScaleFactor(0.8).frame(height: p(50))
                    .accessibilityLabel("Dólar à vista, " + Formatar.reais(d.valor))
                VariacaoRelogio(v: d.variacaoPct, tamanho: p(16.5))
                if d.pontos.count >= 2 { LinhaRelogio(dia: d).padding(.top, p(8)) } else { Spacer(minLength: 0) }
                HStack {
                    if d.pontos.count >= 2 { Text("9h") }
                    Spacer()
                    if let r = d.rotuloHora(m.agora) { Text(r); Spacer() }
                    if d.pontos.count >= 2 { Text("18h") }
                }
                .font(Letra.de(p(12.5))).foregroundStyle(Tom.terceiro).lineLimit(1).padding(.top, p(3))
            } else if m.falhou {
                Text("Sem conexão agora. Tento de novo em instantes.").font(Letra.de(p(16))).foregroundStyle(Tom.texto).padding(.top, p(8))
            } else {
                ProgressView().frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        }
    }
}

struct TelaValor: View {
    @EnvironmentObject var m: Modelo
    var body: some View {
        Moldura(titulo: m.meu.temValor && !m.meu.objetivo.isEmpty ? m.meu.objetivo : "Meu valor", imagem: m.dia?.imagem ?? "relogio-neutro") {
            if let d = m.dia {
                // quem ainda não anotou vê a conta de USD 1.000, igual à Agora do iPhone
                let meu = m.meu.temValor ? m.meu : MeuValor(["valor": 1000.0])
                if let c = Conta.fazer(meu, taxa: d.valor) {
                    Text(c.titulo).font(Letra.de(p(15.5))).foregroundStyle(Tom.segundo).lineLimit(1).minimumScaleFactor(0.7)
                    HStack(alignment: .firstTextBaseline, spacing: p(3)) {
                        Text(c.simbolo).font(Letra.de(p(20), .medio))
                        Text(c.numero).font(Letra.de(p(33), .forte)).tracking(p(-1))
                    }
                    .foregroundStyle(Tom.texto).lineLimit(1).minimumScaleFactor(0.5).frame(height: p(40), alignment: .leading)
                    .accessibilityElement(children: .combine)
                    if let x = c.diferenca, let q = c.desde {
                        VStack(alignment: .leading, spacing: p(1)) {
                            Text(x).foregroundStyle(c.bom == nil ? Tom.texto : c.bom! ? Tom.cai : Tom.sobe)
                            Text(q).foregroundStyle(Tom.texto)
                        }.font(Letra.de(p(15.5), .medio)).lineLimit(1).minimumScaleFactor(0.7).padding(.top, p(4))
                    }
                }
                Spacer(minLength: p(4))
                if m.meu.temAviso {
                    HStack { Text("Te aviso em").foregroundStyle(Tom.segundo); Spacer(); Text(Formatar.numero(m.meu.aviso, casas: 3)).font(Letra.de(p(16), .forte)).foregroundStyle(Tom.aviso) }
                        .font(Letra.de(p(15))).lineLimit(1).minimumScaleFactor(0.8)
                        .padding(.horizontal, p(14)).frame(height: p(38)).background(Tom.quadro2, in: Capsule())
                        .accessibilityElement(children: .combine)
                } else {
                    Text(m.meu.temValor ? "Marque um aviso no app do iPhone." : "Ponha o seu valor no app do iPhone.")
                        .font(Letra.de(p(14.5))).foregroundStyle(Tom.segundo).fixedSize(horizontal: false, vertical: true)
                }
            }
        }
    }
}

struct TelaMotivo: View {
    @EnvironmentObject var m: Modelo
    @StateObject private var som = Som()
    var body: some View {
        // "Por que mexeu?" inteiro não cabe ao lado da hora com o $pot
        Moldura(titulo: "Por quê?", imagem: m.dia?.imagem ?? "relogio-neutro") {
            if let d = m.dia {
                ScrollView {
                    VStack(alignment: .leading, spacing: p(6)) {
                        if let x = d.motivo {
                            if !Calendar.brasilia.isDate(x.em, inSameDayAs: m.agora) {
                                Text("Em " + Formatar.diaCurto(x.em)).font(Letra.de(p(13.5))).foregroundStyle(Tom.segundo)
                            }
                            Text(x.texto).font(Letra.de(p(15.5), .medio)).foregroundStyle(Tom.texto).fixedSize(horizontal: false, vertical: true)
                            if let de = x.de, Calendar.brasilia.isDate(x.em, inSameDayAs: m.agora) {
                                Text("De " + Formatar.numero(de, casas: 3) + " para " + Formatar.numero(d.valor, casas: 3)).font(Letra.de(p(14.5))).foregroundStyle(Tom.segundo)
                            }
                        } else {
                            Text("Quando sair um dado ou a Mesa contar o motivo, aparece aqui.").font(Letra.de(p(15.5))).foregroundStyle(Tom.texto)
                        }
                    }.frame(maxWidth: .infinity, alignment: .leading)
                }
                if let u = d.audio {
                    Button { som.tocar(u) } label: {
                        HStack(spacing: p(7)) {
                            if som.estado == .carregando { ProgressView().frame(width: p(16), height: p(16)) }
                            else { Image(systemName: som.estado == .tocando ? "pause.fill" : "play.fill").font(.system(size: p(13))) }
                            Text(som.rotulo).font(Letra.de(p(15.5), .medio))
                        }
                        .foregroundStyle(Tom.texto).frame(maxWidth: .infinity).frame(height: p(38)).background(Tom.quadro2, in: Capsule())
                    }.buttonStyle(.plain).padding(.top, p(4))
                }
            }
        }
        .onDisappear { som.parar() }
    }
}

/// O pé de Agenda e Notícias: um quadro só, com até duas linhas.
private struct LinhasPauta: View {
    let linhas: [LinhaPauta]
    /// Em Notícias a direita é um número, que fica inteiro; na Agenda é a data, à esquerda.
    var numero = false
    var body: some View {
        VStack(spacing: p(7)) {
            ForEach(Array(linhas.enumerated()), id: \.offset) { _, l in
                HStack(alignment: .firstTextBaseline, spacing: 0) {
                    Text(l.quando).foregroundStyle(Tom.segundo).fixedSize(horizontal: !numero, vertical: true)
                    Spacer(minLength: p(8))
                    Text(l.oque).foregroundStyle(Tom.texto).multilineTextAlignment(.trailing).fixedSize(horizontal: numero, vertical: true)
                }
                .accessibilityElement(children: .combine)
            }
        }
        .font(Letra.de(p(14), .medio))
        .padding(.horizontal, p(12)).padding(.vertical, p(10))
        .background(Tom.quadro2, in: RoundedRectangle(cornerRadius: p(19)))
    }
}

/// Escolhe a maior forma que cabe inteira; se nem a menor couber, a tela rola. Nunca corta o texto.
private struct Cabe<C: View>: View {
    @ViewBuilder let forma: (_ k: CGFloat, _ linhas: Int) -> C
    var body: some View {
        ViewThatFits(in: .vertical) {
            forma(1, 2)
            forma(0.86, 2)
            forma(1, 1)
            forma(0.86, 1)
            ScrollView { forma(0.86, 1) }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

/// O último dado que saiu, com o número e como ele veio.
struct TelaNoticias: View {
    @EnvironmentObject var m: Modelo
    var body: some View {
        Moldura(titulo: "Notícias", imagem: m.dia?.imagem ?? "relogio-neutro") {
            if let v = m.dia?.pauta?.noticias(m.agora) {
                Cabe { k, _ in
                    VStack(alignment: .leading, spacing: p(2)) {
                        Text(v.rotulo).font(Letra.de(p(15) * k)).foregroundStyle(Tom.segundo).fixedSize(horizontal: false, vertical: true)
                        if v.numero.isEmpty {
                            Text(v.frase).font(Letra.de(p(18) * k, .medio)).foregroundStyle(Tom.texto).fixedSize(horizontal: false, vertical: true).padding(.top, p(3))
                        } else {
                            Text(v.numero).font(Letra.de(p(40) * k, .forte)).tracking(p(-1)).foregroundStyle(Tom.texto).lineLimit(1).minimumScaleFactor(0.5).frame(height: p(46) * k)
                            if !v.como.isEmpty { Text(v.como).font(Letra.de(p(14.5), .medio)).foregroundStyle(Tom.texto).fixedSize(horizontal: false, vertical: true) }
                        }
                        Spacer(minLength: p(6))
                        if let a = v.antes { LinhasPauta(linhas: [a], numero: true) }
                    }
                }
            } else if m.dia != nil, m.dia?.pauta == nil {
                Text("As notícias chegam em instantes.").font(Letra.de(p(16))).foregroundStyle(Tom.texto).fixedSize(horizontal: false, vertical: true)
            } else if m.dia != nil {
                Text("Ainda não saiu nada hoje.").font(Letra.de(p(19), .forte)).foregroundStyle(Tom.texto).fixedSize(horizontal: false, vertical: true)
                Text("O que vem está na Agenda.").font(Letra.de(p(15))).foregroundStyle(Tom.segundo).fixedSize(horizontal: false, vertical: true).padding(.top, p(4))
            }
        }
    }
}

/// O que vem: o destaque em cima; embaixo o feriado e os próximos.
struct TelaAgenda: View {
    @EnvironmentObject var m: Modelo
    var body: some View {
        Moldura(titulo: "Agenda", imagem: m.dia?.imagem ?? "relogio-neutro") {
            if let v = m.dia?.pauta?.agenda(m.agora) {
                Cabe { k, n in
                    VStack(alignment: .leading, spacing: p(2)) {
                        Text(v.rotulo).font(Letra.de(p(15) * k)).foregroundStyle(Tom.segundo).fixedSize(horizontal: false, vertical: true)
                        Text(v.titulo).font(Letra.de(p(22) * k, .forte)).tracking(p(-0.3)).foregroundStyle(Tom.texto).fixedSize(horizontal: false, vertical: true)
                        if !v.apoio.isEmpty { Text(v.apoio).font(Letra.de(p(15) * k)).foregroundStyle(Tom.segundo).fixedSize(horizontal: false, vertical: true) }
                        Spacer(minLength: p(6))
                        if !v.linhas.isEmpty { LinhasPauta(linhas: Array(v.linhas.prefix(n))) }
                    }
                }
            } else if m.dia != nil {
                Text("A agenda chega em instantes.").font(Letra.de(p(16))).foregroundStyle(Tom.texto).fixedSize(horizontal: false, vertical: true)
            }
        }
    }
}

/// O áudio da Mesa.
@MainActor
final class Som: ObservableObject {
    enum Estado { case parado, carregando, tocando, pausado, erro }
    @Published var estado = Estado.parado
    private var player: AVPlayer?
    private var vigias: [NSObjectProtocol] = []
    private var olho: NSKeyValueObservation?
    private var url: URL?
    var rotulo: String {
        switch estado {
        case .parado: return "Ouvir"
        case .carregando: return "Abrindo"
        case .tocando: return "Pausar"
        case .pausado: return "Continuar"
        case .erro: return "Tentar de novo"
        }
    }
    func tocar(_ u: URL) {
        if estado == .tocando { player?.pause(); estado = .pausado; return }
        if estado == .carregando { return }
        if estado == .pausado, url == u { player?.play(); return }
        parar()
        estado = .carregando; url = u
        do {
            try AVAudioSession.sharedInstance().setCategory(.playback, mode: .spokenAudio)
            try AVAudioSession.sharedInstance().setActive(true)
        } catch { estado = .erro; return }
        let item = AVPlayerItem(url: u), pl = AVPlayer(playerItem: item)
        player = pl
        olho = pl.observe(\.timeControlStatus) { [weak self] x, _ in
            let tocando = x.timeControlStatus == .playing
            Task { @MainActor in if tocando { self?.estado = .tocando } }
        }
        let c = NotificationCenter.default
        vigias = [c.addObserver(forName: AVPlayerItem.didPlayToEndTimeNotification, object: item, queue: .main) { [weak self] _ in Task { @MainActor in self?.parar() } },
                  c.addObserver(forName: AVPlayerItem.failedToPlayToEndTimeNotification, object: item, queue: .main) { [weak self] _ in Task { @MainActor in self?.parar(); self?.estado = .erro } }]
        pl.play()
        Task { [weak self] in
            try? await Task.sleep(nanoseconds: 15_000_000_000)
            if self?.player === pl, self?.estado == .carregando { self?.parar(); self?.estado = .erro }
        }
    }
    func parar() {
        player?.pause(); player = nil; olho = nil; url = nil
        vigias.forEach { NotificationCenter.default.removeObserver($0) }; vigias = []
        if estado != .parado { estado = .parado; try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation) }
    }
}

struct TelaMesa: View {
    var body: some View {
        ScrollView {
            VStack(spacing: p(6)) {
                SpotPequeno(largura: p(46))
                Text("Continue no iPhone").font(Letra.de(p(17), .forte)).foregroundStyle(Tom.texto)
                Text("Deixei lá um aviso que abre a conversa. Fale com a Mesa para assessorar você na sua operação.")
                    .font(Letra.de(p(14.5))).foregroundStyle(Tom.segundo).multilineTextAlignment(.center)
            }.padding(.horizontal, p(8))
        }
    }
}
