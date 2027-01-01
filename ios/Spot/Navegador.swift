// A tela do app da web dentro do iPhone e a ponte com as partes nativas.
// A página fala com o iPhone por window.SpotNativo.pedir(acao, dados), que devolve uma Promise.
import SwiftUI
import WebKit
import WidgetKit
import UIKit
import UserNotifications
import Photos

@MainActor
final class Navegador: NSObject, ObservableObject {
    static let compartilhado = Navegador()
    static let dominio = "app.mesadecambio.com.br"
    static var inicio: URL {
        // nos testes do Mac na nuvem o app abre a cópia local do site (-base http://localhost:8765/app/)
        if let b = UserDefaults.standard.string(forKey: "base"), let u = URL(string: b) { return u }
        // 16/12: build de teste (TestFlight) pode abrir a prévia; só aceita endereço do próprio domínio
        if let b = Bundle.main.object(forInfoDictionaryKey: "SpotBase") as? String, b.hasPrefix("https://" + dominio + "/"), let u = URL(string: b) { return u }
        return URL(string: "https://app.mesadecambio.com.br/app/")!
    }
    static let versao = (Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String) ?? "1.0"

    @Published var semInternet = false
    // 28/12 (degradê do azul ao preto): a cor do alto da página (theme-color) pinta também a faixa do relógio; nil = fundo de sempre
    @Published var corDoAlto: UIColor?
    private var olhoDaCor: NSKeyValueObservation?
    // 31/12 (layout claro): a cor do fundo da página pinta o pé do aparelho, para não sobrar uma faixa preta embaixo da barra
    @Published var corDoPe: UIColor?
    private var olhoDoPe: NSKeyValueObservation?
    // 31/12 (Diego: "a cotação não está passando quando viro o celular"): o iPhone só gira quando a página diz que tem a tela
    // deitada pronta (lib/deitado.js). O app da loja não pede, então continua só em pé
    var podeGirar = false {
        didSet {
            guard podeGirar != oldValue else { return }
            for c in UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }) { for j in c.windows { j.rootViewController?.setNeedsUpdateOfSupportedInterfaceOrientations() } }
        }
    }
    // 31/12 (Diego: "tem um espaçamento entre o limite do app e a barra de ferramentas"): no layout claro a página vai até a borda de
    // baixo do vidro, como nos apps da Apple, e a barra flutua por cima. Só no iPhone em pé e só quando a página pede (lib/claro.js);
    // a escolha fica guardada por endereço para a abertura seguinte já nascer certa. O app da loja não pede, então não muda
    private static let chaveBorda = "ateABorda " + inicio.absoluteString
    @Published private(set) var ateABorda = UIDevice.current.userInterfaceIdiom == .phone && UserDefaults.standard.bool(forKey: Navegador.chaveBorda)
    private var zoomAtual: CGFloat = 1, larguraAtual: CGFloat = 0
    func irAteABorda(_ v: Bool) {
        guard UIDevice.current.userInterfaceIdiom == .phone else { return }
        UserDefaults.standard.set(v, forKey: Navegador.chaveBorda)
        guard v != ateABorda else { return }
        ateABorda = v
        ajustarMolde(zoom: zoomAtual, largura: larguraAtual)
    }
    // 31/12 (Diego: "não tenho a mesma sensação de Liquid Glass de outros app"): a barra do rodapé é a peça da Apple no iOS 26+
    let barra = EstadoBarra()
    let web: WKWebView
    private var iniciou = false
    private var saiuEm = Date()
    fileprivate var abriuEnsaio = false

    override init() {
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .default()
        cfg.allowsInlineMediaPlayback = true
        cfg.mediaTypesRequiringUserActionForPlayback = []
        cfg.applicationNameForUserAgent = "SpotApp-iOS/" + Navegador.versao
        // 14/12 (iPad): no iPad a Apple abre as páginas como computador; o $pot é app de celular
        cfg.defaultWebpagePreferences.preferredContentMode = .mobile
        let uc = WKUserContentController()
        Navegador.porScripts(uc, molde: nil)
        cfg.userContentController = uc
        web = WKWebView(frame: .zero, configuration: cfg)
        super.init()
        uc.add(PonteFraca(self), name: "spot")
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = UIColor(Cores.fundo)
        web.scrollView.backgroundColor = UIColor(Cores.fundo)
        web.allowsBackForwardNavigationGestures = false
        olhoDaCor = web.observe(\.themeColor, options: [.new]) { [weak self] w, _ in
            var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
            w.themeColor?.getRed(&r, green: &g, blue: &b, alpha: &a)
            // o app da loja diz #090B0D, a mesma cor do fundo: ali nada muda
            let cor = b > 0.12 ? w.themeColor : nil
            DispatchQueue.main.async { self?.corDoAlto = cor }
        }
        olhoDoPe = web.observe(\.underPageBackgroundColor, options: [.initial, .new]) { [weak self] w, _ in
            var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
            let c: UIColor? = w.underPageBackgroundColor
            c?.getRed(&r, green: &g, blue: &b, alpha: &a)
            // só o fundo claro da página vale; no visual escuro o pé continua preto
            let cor = a > 0.9 && min(r, g, b) > 0.8 ? c : nil
            DispatchQueue.main.async { self?.corDoPe = cor }
        }
        // 13/12 (auditoria): o inspetor do Safari só na versão de teste; na da loja ele deixaria ler os dados do app pelo Mac
        #if DEBUG
        if #available(iOS 16.4, *) { web.isInspectable = true }
        #endif
        // 10/12 (TestFlight): a página rola por dentro; a moldura não estica nem mostra fundo vazio
        web.scrollView.bounces = false
        web.scrollView.alwaysBounceVertical = false
        web.scrollView.alwaysBounceHorizontal = false
    }

    // Scripts que entram em toda página: a ponte, o preparo das fotos (só nos testes) e o molde da tela grande.
    private static func porScripts(_ uc: WKUserContentController, molde: String?) {
        uc.removeAllUserScripts()
        uc.addUserScript(WKUserScript(source: Navegador.ponteJS, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        if UserDefaults.standard.bool(forKey: "preparar") {
            uc.addUserScript(WKUserScript(source: Ensaio.prepararJS, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        if let molde { uc.addUserScript(WKUserScript(source: molde, injectionTime: .atDocumentEnd, forMainFrameOnly: true)) }
    }

    // 14/12 (iPad): em tela grande o app é ampliado trocando a "viewport" da página (largura de celular
    // + escala), como o Safari faz. O pageZoom do WebKit só aumentava o desenho: a página continuava
    // com a largura da tela toda (iPad 13": 1032) e o app saía cortado à direita, com a doca pela metade.
    private var moldeAtual = ""
    func ajustarMolde(zoom: CGFloat, largura: CGFloat) {
        zoomAtual = zoom; larguraAtual = largura
        let borda = ateABorda && zoom <= 1.001
        let js = Navegador.moldeJS(zoom: zoom, largura: largura, borda: borda)
        guard js != moldeAtual else { return }
        moldeAtual = js
        Navegador.porScripts(web.configuration.userContentController, molde: zoom > 1.001 || borda ? js : nil)
        web.evaluateJavaScript(js, completionHandler: nil)
    }
    static func moldeJS(zoom: CGFloat, largura: CGFloat, borda: Bool = false) -> String {
        let conteudo: String
        if zoom > 1.001 {
            let w = Int((largura / zoom).rounded(.down)), z = String(format: "%.3f", Double(zoom))
            conteudo = "width=\(w),initial-scale=\(z),minimum-scale=\(z),maximum-scale=\(z),user-scalable=no"
        } else {
            conteudo = "width=device-width,initial-scale=1,maximum-scale=1" + (borda ? ",viewport-fit=cover" : "")
        }
        return "(function(){var m=document.querySelector('meta[name=viewport]');if(!m){m=document.createElement('meta');m.name='viewport';(document.head||document.documentElement).appendChild(m);}if(m.content!=='\(conteudo)')m.content='\(conteudo)';})();"
    }

    func iniciar() {
        guard !iniciou else { return }
        iniciou = true
        if let u = UserDefaults.standard.string(forKey: "abrirWidget"), let h = URL(string: u)?.host { porta = Navegador.portas[h] }   // só nas fotos
        if UserDefaults.standard.bool(forKey: "forcarOffline") { semInternet = true; return }
        if UserDefaults.standard.bool(forKey: "preparar") {
            // fotos da loja com um dia já fechado: sem a cotação ao vivo misturando o dia de hoje
            let regra = #"[{"trigger":{"url-filter":"economia\\.awesomeapi\\.com\\.br"},"action":{"type":"block"}},{"trigger":{"url-filter":"goatcounter"},"action":{"type":"block"}}]"#
            WKContentRuleListStore.default().compileContentRuleList(forIdentifier: "ensaio", encodedContentRuleList: regra) { lista, _ in
                DispatchQueue.main.async {
                    if let lista { self.web.configuration.userContentController.add(lista) }
                    self.web.load(URLRequest(url: Navegador.inicio))
                }
            }
            return
        }
        web.load(URLRequest(url: Navegador.inicio))
    }

    func tentarDeNovo() {
        semInternet = false
        web.load(URLRequest(url: web.url ?? Navegador.inicio))
    }

    func voltouParaATela() {
        // depois de muito tempo fora, recarrega para pegar o dia novo
        if semInternet { if !UserDefaults.standard.bool(forKey: "forcarOffline") { tentarDeNovo() } }
        else if Date().timeIntervalSince(saiuEm) > 30 * 60 { web.reload() }
        saiuEm = Date()
    }

    func abrirLink(_ u: URL) {
        if u.scheme == "spot" {
            // spot://agora (widget) e spot://alertas
            if web.url == nil { web.load(URLRequest(url: Navegador.inicio)) }
            if let h = u.host, let js = Navegador.portas[h] { porta = js; if !web.isLoading, web.url != nil { abrirPorta() } }
            return
        }
        if u.host == Navegador.dominio || u.host == Navegador.inicio.host { semInternet = false; web.load(URLRequest(url: u)) }
        else { UIApplication.shared.open(u) }
    }

    /// O que o toque num widget abre. O app pode estar fechado: espera a página ficar pronta (até 20 s) e toca uma vez só.
    private static let portas = [
        "alertas": "var q=s&&Array.from(s.querySelectorAll('#cli .ln:not([data-k=falar]) .c-am,#dq2,#kq5 [data-i=lista],[data-a=alerta]')).filter(function(e){return e.getClientRects().length})[0];if(q){q.click();return true}var g=s&&s.querySelector('#nvc [data-aba=\"0\"]');if(g&&g.getAttribute('aria-current')!='page')g.click()",
        "ouvir": "var b=s&&Array.from(s.querySelectorAll('#cxd,#pl,[data-a=ouvir]')).filter(function(e){return e.textContent&&e.getClientRects().length})[0];if(b){if(!b.classList.contains('toca'))b.click();return true}",
        "agenda": "var b=s&&s.querySelector('#nvc [data-aba=\"2\"]');if(b){b.click();return true}"
    ]
    private var porta: String?
    fileprivate func abrirPorta() {
        guard let js = porta else { return }
        porta = nil
        web.evaluateJavaScript("(function(){var n=0;function v(){var a=document.querySelector('#ag5'),s=a&&a.shadowRoot;" + js + "}function t(){if(!v()&&++n<80)setTimeout(t,250)}t()})();", completionHandler: nil)
    }

    // ------------------------------------------------------------ ponte com a página
    static let ponteJS = """
    window.SPOT_NATIVO = { plataforma: 'ios', versao: '\(Navegador.versao)', camera: true, relogio: true, barra: \(EstadoBarra.temVidro) };
    (function () {
      var n = 0, esp = {};
      window.__spotResposta = function (id, r) { var f = esp[id]; delete esp[id]; if (f) f(r); };
      function mandar(m) { try { window.webkit.messageHandlers.spot.postMessage(m); } catch (e) {} }
      window.SpotNativo = { pedir: function (acao, dados) {
        return new Promise(function (ok) { var id = ++n; esp[id] = ok; var m = {}; for (var k in (dados || {})) m[k] = dados[k]; m.acao = acao; m.id = id; mandar(m); });
      } };
      function b64(f) { return new Promise(function (ok) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = function () { ok(''); }; r.readAsDataURL(f); }); }
      mandar({ acao: 'barra', v: false }); // página nova: a barra da Apple só volta quando ela pedir
      navigator.share = function (d) {
        d = d || {}; var fs = d.files || [];
        return Promise.all(fs.map(function (f) { return b64(f).then(function (x) { return { nome: f.name || 'spot', tipo: f.type || '', dados: x }; }); }))
          .then(function (arqs) { return window.SpotNativo.pedir('compartilhar', { titulo: d.title || '', texto: d.text || '', url: d.url || '', arquivos: arqs }); })
          .then(function (r) { if (!r || !r.ok) { var e = new Error('cancelado'); e.name = 'AbortError'; throw e; } });
      };
      navigator.canShare = function () { return true; };
      navigator.vibrate = function (p) { mandar({ acao: 'vibrar', padrao: p }); return true; };
    })();
    """

    fileprivate func receber(_ m: [String: Any]) {
        let acao = m["acao"] as? String ?? ""
        let id = m["id"] as? Int
        func responder(_ r: [String: Any]) {
            guard let id, let d = try? JSONSerialization.data(withJSONObject: r), let s = String(data: d, encoding: .utf8) else { return }
            web.evaluateJavaScript("window.__spotResposta(\(id), \(s))", completionHandler: nil)
        }
        switch acao {
        case "avisos-ligar":
            Task { let r = await Avisos.compartilhado.ligar(); responder(r) }
        case "avisos-estado":
            // 13/12 (auditoria): a página confere se a permissão de avisos foi liberada depois em Ajustes
            Task {
                let st = await UNUserNotificationCenter.current().notificationSettings().authorizationStatus
                responder(["ok": true, "estado": st == .denied ? "negado" : st == .notDetermined ? "pedir" : "liberado"])
            }
        case "abrir-ajustes":
            if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) }
            responder(["ok": true])
        case "cotacao":
            if let v = Fonte.numero(m["valor"]), v > 1 {
                var em = Date()
                if let s = m["em"] as? String { em = ISO8601DateFormatter().date(from: s) ?? em }
                Loja.guardar(Cotacao(valor: v, variacaoPct: Fonte.numero(m["variacaoPct"]) ?? 0, minima: Fonte.numero(m["minima"]), maxima: Fonte.numero(m["maxima"]), em: em, pontos: nil))
                WidgetCenter.shared.reloadAllTimelines()
            }
            responder(["ok": true])
        case "vibrar":
            let forte = (m["padrao"] as? [Any])?.count ?? 0 > 1
            if forte { UINotificationFeedbackGenerator().notificationOccurred(.success) }
            else { UIImpactFeedbackGenerator(style: .light).impactOccurred() }
            responder(["ok": true])
        case "compartilhar":
            compartilhar(m) { ok in responder(["ok": ok]) }
        // 17/12 noite (Diego: "Salvar imagem só vai para o Arquivos, por que não vai para a galeria?"): salva direto no Fotos
        case "salvar-fotos":
            Navegador.salvarNasFotos(m) { ok, erro in
                var r: [String: Any] = ["ok": ok]
                if !ok { r["erro"] = erro }
                responder(r)
            }
        case "relogio":
            // 25/12 (Diego): o que a pessoa anotou aparece no Apple Watch dela
            LigacaoRelogio.unica.guardar(m)
            // 31/12 (Diego): e nos widgets da tela inicial e da tela bloqueada
            let novo = MeuObjetivo(m)
            if novo != MeuObjetivo.guardado { MeuObjetivo.guardado = novo; WidgetCenter.shared.reloadAllTimelines() }
            responder(["ok": true])
        case "nome":
            // 31/12 (Diego): primeiro nome para o alerta de preço; fica só no aparelho
            NomeGuardado.guardar((m["nome"] as? String) ?? "")
            responder(["ok": true])
        case "girar":
            podeGirar = (m["pode"] as? Bool) ?? false
            responder(["ok": true])
        case "borda":
            irAteABorda((m["pode"] as? Bool) ?? false)
            responder(["ok": true])
        case "barra-pecas":
            responder(["ok": barra.receberPecas(m)])
        case "barra":
            barra.receber(m)
            responder(["ok": true])
        case "lembrete":
            // 17/12 (Diego): o relógio da checklist marca um aviso no próprio iPhone (chega com o app fechado)
            Task { responder(["ok": await Navegador.marcarLembrete(m)]) }
        case "lembrete-tirar":
            if let id = m["lembrete"] as? String { UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [id]) }
            responder(["ok": true])
        default:
            responder(["ok": false, "erro": "desconhecido"])
        }
    }

    static func marcarLembrete(_ m: [String: Any]) async -> Bool {
        guard let id = m["lembrete"] as? String, let dia = m["dia"] as? String else { return false }
        let p = dia.split(separator: "-").compactMap { Int($0) }
        guard p.count == 3 else { return false }
        let central = UNUserNotificationCenter.current()
        let st = await central.notificationSettings().authorizationStatus
        if st == .notDetermined { _ = try? await central.requestAuthorization(options: [.alert, .sound, .badge]) }
        else if st == .denied { return false }
        var quando = DateComponents(); quando.year = p[0]; quando.month = p[1]; quando.day = p[2]
        quando.hour = (m["hora"] as? Int) ?? 9; quando.minute = 0
        quando.timeZone = TimeZone(identifier: "America/Sao_Paulo")
        let c = UNMutableNotificationContent()
        c.title = (m["titulo"] as? String) ?? "$pot"
        c.body = (m["texto"] as? String) ?? ""
        c.sound = .default
        let gatilho = UNCalendarNotificationTrigger(dateMatching: quando, repeats: false)
        // dia de hoje e 9h já passou: avisa daqui a um minuto
        if gatilho.nextTriggerDate() == nil {
            let t = UNTimeIntervalNotificationTrigger(timeInterval: 60, repeats: false)
            try? await central.add(UNNotificationRequest(identifier: id, content: c, trigger: t)); return true
        }
        do { try await central.add(UNNotificationRequest(identifier: id, content: c, trigger: gatilho)); return true } catch { return false }
    }

    /// Grava as imagens (PNG/JPG) e vídeos (MP4) recebidos do app no Fotos do aparelho, na ordem dada.
    /// Pede só a permissão de ADICIONAR (não lê as fotos da pessoa).
    nonisolated static func salvarNasFotos(_ m: [String: Any], fim: @escaping (Bool, String) -> Void) {
        let arqs = (m["arquivos"] as? [[String: Any]]) ?? []
        guard !arqs.isEmpty else { fim(false, "vazio"); return }
        PHPhotoLibrary.requestAuthorization(for: .addOnly) { st in
            guard st == .authorized || st == .limited else { DispatchQueue.main.async { fim(false, "negado") }; return }
            var urls: [(URL, Bool)] = []
            for a in arqs {
                guard let b = a["dados"] as? String, let d = Data(base64Encoded: b) else { continue }
                let nome = ((a["nome"] as? String) ?? "spot").replacingOccurrences(of: "/", with: "-")
                let url = FileManager.default.temporaryDirectory.appendingPathComponent(nome)
                if (try? d.write(to: url)) != nil { urls.append((url, ((a["tipo"] as? String) ?? "").hasPrefix("video") || nome.hasSuffix(".mp4"))) }
            }
            PHPhotoLibrary.shared().performChanges({
                for (u, video) in urls {
                    if video { _ = PHAssetChangeRequest.creationRequestForAssetFromVideo(atFileURL: u) }
                    else { _ = PHAssetChangeRequest.creationRequestForAssetFromImage(atFileURL: u) }
                }
            }) { ok, _ in DispatchQueue.main.async { fim(ok, ok ? "" : "falhou") } }
        }
    }

    private func compartilhar(_ m: [String: Any], fim: @escaping (Bool) -> Void) {
        var itens: [Any] = []
        let texto = [m["texto"] as? String, m["url"] as? String].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: "\n")
        if !texto.isEmpty { itens.append(texto) }
        for a in (m["arquivos"] as? [[String: Any]]) ?? [] {
            guard let b = a["dados"] as? String, let d = Data(base64Encoded: b) else { continue }
            let nome = ((a["nome"] as? String) ?? "spot").replacingOccurrences(of: "/", with: "-")
            let url = FileManager.default.temporaryDirectory.appendingPathComponent(nome)
            // 17/12 noite: imagem vai como imagem (a folha do iPhone mostra "Salvar imagem", que manda para o Fotos);
            // arquivo (URL) só oferecia "Salvar em Arquivos"
            if ((a["tipo"] as? String) ?? "").hasPrefix("image"), let img = UIImage(data: d) { itens.append(img); continue }
            if (try? d.write(to: url)) != nil { itens.append(url) }
        }
        guard !itens.isEmpty, let topo = Navegador.telaDeCima() else { fim(false); return }
        let vc = UIActivityViewController(activityItems: itens, applicationActivities: nil)
        vc.popoverPresentationController?.sourceView = topo.view
        vc.completionWithItemsHandler = { _, ok, _, _ in fim(ok) }
        topo.present(vc, animated: true)
    }

    static func telaDeCima() -> UIViewController? {
        let cena = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
        var t = cena?.windows.first(where: { $0.isKeyWindow })?.rootViewController ?? cena?.windows.first?.rootViewController
        while let p = t?.presentedViewController { t = p }
        return t
    }
}

/// Evita que a ponte segure o navegador na memória.
private final class PonteFraca: NSObject, WKScriptMessageHandler {
    weak var nav: Navegador?
    init(_ n: Navegador) { nav = n }
    func userContentController(_ c: WKUserContentController, didReceive msg: WKScriptMessage) {
        guard let m = msg.body as? [String: Any] else { return }
        // 13/12 (auditoria): só a página principal do $pot fala com o iPhone (nunca um vídeo embutido de outro site)
        let principal = msg.frameInfo.isMainFrame, host = msg.frameInfo.securityOrigin.host
        Task { @MainActor in
            guard principal, host == Navegador.dominio || host == Navegador.inicio.host else { return }
            self.nav?.receber(m)
        }
    }
}

extension Navegador: WKNavigationDelegate, WKUIDelegate {
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let u = a.request.url else { return .cancel }
        if ["about", "data", "blob"].contains(u.scheme ?? "") { return .allow }
        // vídeos do Instagram e do YouTube dentro da página
        if a.targetFrame?.isMainFrame == false { return .allow }
        if u.host == Navegador.dominio || u.host == Navegador.inicio.host { return .allow }
        // WhatsApp, Instagram, LinkedIn, e-mail: fora do app (13/12, auditoria: só esquemas conhecidos)
        if ["https", "http", "whatsapp", "mailto", "tel", "instagram", "itms-apps"].contains((u.scheme ?? "").lowercased()) {
            await UIApplication.shared.open(u)
        }
        return .cancel
    }
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url { abrirLink(u) }
        return nil
    }
    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { falhou(e) }
    func webView(_ w: WKWebView, didFail n: WKNavigation!, withError e: Error) { falhou(e) }
    private func falhou(_ e: Error) {
        let c = (e as NSError).code
        if c == NSURLErrorCancelled { return }
        if [NSURLErrorNotConnectedToInternet, NSURLErrorTimedOut, NSURLErrorNetworkConnectionLost, NSURLErrorCannotFindHost,
            NSURLErrorCannotConnectToHost, NSURLErrorDNSLookupFailed, NSURLErrorDataNotAllowed, NSURLErrorInternationalRoamingOff].contains(c) {
            semInternet = true
        }
    }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.reload() }
    // só nos testes do Mac na nuvem: abre uma aba para a foto (-abrir alertas | mesa | semana)
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
        abrirPorta()
        guard let alvo = UserDefaults.standard.string(forKey: "abrir"), !abriuEnsaio else { return }
        abriuEnsaio = true
        let js: String
        switch alvo {
        case "alertas": js = "document.getElementById('t-alertas').click()"
        case "mesa": js = "document.querySelectorAll('.doca .tabbar [role=tab]')[1].click()"
        default: js = "var b=document.querySelector('[data-fita=\"" + alvo + "\"]');if(b)b.click()"
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 6) { w.evaluateJavaScript(js, completionHandler: nil) }
    }

    // alert() e confirm() da página
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage msg: String, initiatedByFrame f: WKFrameInfo) async {
        await withCheckedContinuation { (c: CheckedContinuation<Void, Never>) in
            let a = UIAlertController(title: nil, message: msg, preferredStyle: .alert)
            a.addAction(UIAlertAction(title: "OK", style: .default) { _ in c.resume() })
            if let t = Navegador.telaDeCima() { t.present(a, animated: true) } else { c.resume() }
        }
    }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage msg: String, initiatedByFrame f: WKFrameInfo) async -> Bool {
        await withCheckedContinuation { (c: CheckedContinuation<Bool, Never>) in
            let a = UIAlertController(title: nil, message: msg, preferredStyle: .alert)
            a.addAction(UIAlertAction(title: "Cancelar", style: .cancel) { _ in c.resume(returning: false) })
            a.addAction(UIAlertAction(title: "OK", style: .default) { _ in c.resume(returning: true) })
            if let t = Navegador.telaDeCima() { t.present(a, animated: true) } else { c.resume(returning: false) }
        }
    }
}

struct TelaWeb: UIViewRepresentable {
    let nav: Navegador
    var zoom: CGFloat = 1
    var largura: CGFloat = 0
    func makeUIView(context: Context) -> WKWebView { nav.web }
    func updateUIView(_ v: WKWebView, context: Context) {
        if abs(v.pageZoom - 1) > 0.005 { v.pageZoom = 1 }
        nav.ajustarMolde(zoom: zoom, largura: largura)
    }
}

// 14/12 (iPhone Duo): a tela de dentro do Duo (669 x 951 pontos) é bem maior que a de um iPhone.
// O app da web foi desenhado para a tela do iPhone (390 de largura). Em tela grande em pé, o app
// é ampliado por inteiro (viewport com escala, ver ajustarMolde), como se fosse um iPhone maior: ocupa a tela toda, sem faixas,
// e cada tela continua com a mesma arrumação aprovada. Deitado (16/12), o app ocupa a tela toda e a
// página se rearruma na largura (antes ficava numa coluna no meio com faixas dos lados).
// 14/12 (iPad): mesma regra. Em pé o iPad amplia até 2x (iPad 13": a página enxerga ~526 x 702,
// iPad 11": ~488 x 702, mini: ~462 x 703). Deitado, a escala segue a altura, para a
// letra não ficar miúda (iPad 11" deitado: página de ~1008 x 700 com 1,17x). Janela do Split View ou
// do Stage Manager estreita (até 500) fica igual ao iPhone.
enum Moldura {
    static let larguraBase: CGFloat = 390   // iPhone para o qual o app foi desenhado
    static let alturaMinima: CGFloat = 700  // altura que o app precisa para caber sem apertar
    static let zoomMaximo: CGFloat = 2.0

    static func calcular(_ t: CGSize) -> (zoom: CGFloat, largura: CGFloat) {
        let w = t.width, h = t.height
        guard w > 0, h > 0 else { return (1, w) }
        // iPhone comum, tela de fora do Duo (466 pontos), iPhone deitado e janela estreita do iPad: nada muda
        if w <= 500 || (w > h && h < 500) { return (1, w) }
        if h >= w {
            let z = min(w / larguraBase, h / alturaMinima, zoomMaximo)
            return (max(1, (z * 100).rounded(.down) / 100), w)
        }
        // 16/12 (Diego aprovou): deitado, o app ocupa a tela inteira e a página se rearruma na largura
        // (dólar e gráfico à esquerda, cartões à direita; ver body.largo no painel.css). A escala segue a altura.
        let z = max(1, (min(h / alturaMinima, zoomMaximo) * 100).rounded(.down) / 100)
        return (z, w)
    }
}
