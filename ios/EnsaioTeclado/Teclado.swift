// 01/01/2027 (Diego: "Não estou conseguindo anotar os valores"): abre o app num iPhone simulado, toca no campo com o dedo, deixa o teclado
// de verdade subir e mede se o campo e o Guardar ficam acima dele. Roda com a página de antes e com a corrigida.
import XCTest

final class Teclado: XCTestCase {
    let app = XCUIApplication()
    // os botões da página que têm conteúdo dentro chegam ao iPhone como "outro": vale o menor elemento cujo nome começa com o texto
    func todos(_ t: String) -> [XCUIElement] { app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH[c] %@", t)).allElementsBoundByIndex.filter { $0.frame.height >= 20 && $0.frame.height < 200 }.sorted { $0.frame.width * $0.frame.height > $1.frame.width * $1.frame.height } }
    func acha(_ t: String, _ s: TimeInterval = 20) -> XCUIElement? { let fim = Date().addingTimeInterval(s); while true { let l = todos(t); if let e = l.first(where: { $0.isHittable }) ?? l.first { return e }; if Date() > fim { return nil }; sleep(1) } }
    func foto(_ n: String) { let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = n; a.lifetime = .keepAlways; add(a) }
    func toca(_ t: String) { guard let e = acha(t) else { foto("nao-achei-" + t); print("ARVORE " + app.debugDescription); XCTFail("não achei " + t); return }; e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
    func abre(_ porta: Int) {
        continueAfterFailure = false
        app.launchArguments = ["-base", "http://localhost:\(porta)/app-previa/", "-preparar", "YES"]
        app.launch(); sleep(18)
    }
    @discardableResult
    func mede(_ n: String, _ campo: XCUIElement) -> Bool {
        XCTAssertTrue(campo.waitForExistence(timeout: 10), "campo"); campo.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.5)).tap()
        let k = app.keyboards.firstMatch; XCTAssertTrue(k.waitForExistence(timeout: 10), "o teclado não subiu"); sleep(3); foto(n)
        let barra = app.toolbars.firstMatch, topo = min(k.frame.minY, barra.exists ? barra.frame.minY : k.frame.minY), g = acha("Guardar", 1)
        let ok = campo.frame.maxY <= topo && campo.frame.minY > 50
        print("MEDIDA \(n): campo \(campo.frame) teclado \(topo) guardar \(g.map { "\($0.frame)" } ?? "nao") \(ok ? "A VISTA" : "COBERTO")")
        return ok
    }
    // o primeiro toque na barra às vezes se perde no simulador: conta e toca de novo
    func aba(_ n: String, _ prova: String) -> Bool { let p = app.tabBars.buttons[n].firstMatch; if p.waitForExistence(timeout: 20) { p.tap() } else { toca(n) }; return acha(prova, 5) != nil }
    func plano() { if !aba("Plano", "Gastos") { print("MEDIDA toque perdido na barra"); _ = aba("Plano", "Gastos") }; sleep(1) }
    func hotel(_ porta: Int, _ n: String) -> Bool { abre(porta); plano(); foto(n + "-plano"); toca("Gastos"); sleep(2); toca("Hotel"); sleep(2); foto(n + "-folha"); return mede(n + "-teclado", app.textFields.firstMatch) }
    func testAntes() { XCTAssertFalse(hotel(8774, "antes"), "a página de antes devia mostrar o defeito") }
    func testDepois() {
        XCTAssertTrue(hotel(8765, "depois"), "o campo ficou atrás do teclado")
        app.typeText("1500"); sleep(1); foto("depois-digitado")
        guard let g = acha("Guardar", 5) else { print("ARVORE " + app.debugDescription); return XCTFail("não achei o Guardar") }
        let k = app.keyboards.firstMatch; if k.exists { XCTAssertTrue(g.frame.maxY <= k.frame.minY, "o Guardar ficou atrás do teclado") }; g.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap(); sleep(3); foto("depois-guardado")
        XCTAssertTrue(app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@ AND label CONTAINS[c] %@", "1.500", "Hotel")).firstMatch.exists, "o valor não ficou anotado: " + app.debugDescription)
    }
    // Diego, 01/01: "ela estava de lado, quando voltei ela ficou travada assim"
    func vira(_ porta: Int, _ n: String) -> (CGRect, CGRect) {
        abre(porta); plano(); toca("Gastos"); sleep(2); toca("Comida"); sleep(3)
        let campo = app.textFields.firstMatch; XCTAssertTrue(campo.waitForExistence(timeout: 10), "campo"); let a = campo.frame; foto(n + "-1-em-pe")
        XCUIDevice.shared.orientation = .landscapeLeft; sleep(5); foto(n + "-2-deitado"); XCUIDevice.shared.orientation = .portrait; sleep(5); foto(n + "-3-de-volta")
        let d = campo.frame; print("MEDIDA \(n): tela \(app.frame.size) campo em pe \(a) de volta \(d)"); return (a, d)
    }
    func testViraAntes() { _ = vira(8775, "vira-antes") }
    func testViraDepois() { let (a, d) = vira(8765, "vira-depois"); XCTAssertEqual(a.minX, d.minX, accuracy: 2, "a folha ficou de lado"); XCTAssertEqual(a.width, d.width, accuracy: 2); XCTAssertEqual(a.minY, d.minY, accuracy: 2, "a folha mudou de altura") }
    // a mesma barra nas duas páginas: o toque não pode se perder mais na nova do que na de antes
    func testBarra() { var l = [Int: Int](); for porta in [8775, 8765] { abre(porta); l[porta] = 0; for _ in 1...6 { if !aba("Plano", "Gastos") { l[porta]! += 1 }; if !aba("Agora", "Já tenho parte") { l[porta]! += 1 } } }; print("MEDIDA toques perdidos em 12: antes \(l[8775]!) depois \(l[8765]!)"); XCTAssertLessThanOrEqual(l[8765]!, l[8775]! + 1, "a barra perde toques") }
    // Diego, 02/01: "Não consegui alterar o valor ou a data do meu objetivo lá na aba Plano"
    func tem(_ x: String) -> Bool { app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", x)).firstMatch.waitForExistence(timeout: 6) }
    // o botão inteiro se chama "100 dias até a viagem, 68 úteis Mudar": a palavra vem no fim do nome
    func mudar() { let b = app.buttons.matching(NSPredicate(format: "label ENDSWITH %@", "Mudar")).firstMatch; if !b.waitForExistence(timeout: 20) { foto("nao-achei-Mudar"); print("ARVORE " + app.debugDescription); return XCTFail("não achei o Mudar do Plano") }; b.tap() }
    func muda(_ porta: Int, _ n: String) -> (valor: Bool, calendario: Bool) {
        abre(porta); plano(); mudar(); sleep(2); toca("Mudar o valor ou o objetivo"); sleep(3); foto(n + "-valor"); let v = tem("Meu objetivo") && app.textFields.firstMatch.exists
        app.terminate(); abre(porta); plano(); mudar(); sleep(2); toca("Dia da viagem"); sleep(3); foto(n + "-calendario"); print("ARVORE " + app.debugDescription)
        let cal = app.datePickers.firstMatch, abriu = cal.waitForExistence(timeout: 5); let dia = app.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", "20 de abril")).firstMatch, achei = dia.exists
        if achei { dia.tap(); sleep(2) }; foto(n + "-calendario-tocado"); print("MEDIDA \(n): valor abriu \(v), calendario abriu \(abriu), achei o dia \(achei), continua aberto \(cal.exists)"); return (v, abriu && cal.exists)
    }
    func testMudaAntes() { _ = muda(8776, "muda-antes") }
    func testMudaDepois() { let r = muda(8765, "muda-depois"); XCTAssertTrue(r.valor, "Meu objetivo não abriu"); XCTAssertTrue(r.calendario, "o calendário fechou sozinho") }
}
