// 01/01/2027 (Diego: "Não estou conseguindo anotar os valores"): abre o app num iPhone simulado, toca no campo com o dedo, deixa o teclado
// de verdade subir e mede se o campo e o Guardar ficam acima dele. Roda com a página de antes e com a corrigida.
import XCTest

final class Teclado: XCTestCase {
    let app = XCUIApplication()
    func tem(_ t: String) -> XCUIElement { app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@ AND (elementType == %d OR elementType == %d)", t, XCUIElement.ElementType.button.rawValue, XCUIElement.ElementType.staticText.rawValue)).firstMatch }
    func foto(_ n: String) { let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = n; a.lifetime = .keepAlways; add(a) }
    func toca(_ t: String, _ s: TimeInterval = 20) { let e = tem(t); if !e.waitForExistence(timeout: s) { foto("nao-achei-" + t); print("ARVORE " + app.debugDescription); XCTFail("não achei " + t); return }; if e.isHittable { e.tap() } else { e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() } }
    func abre(_ porta: Int) {
        continueAfterFailure = false
        app.launchArguments = ["-base", "http://localhost:\(porta)/app-previa/", "-preparar", "YES"]
        app.launch(); sleep(18)
    }
    @discardableResult
    func mede(_ n: String, _ campo: XCUIElement) -> Bool {
        XCTAssertTrue(campo.waitForExistence(timeout: 10), "campo"); campo.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        let k = app.keyboards.firstMatch; XCTAssertTrue(k.waitForExistence(timeout: 10), "o teclado não subiu"); sleep(3); foto(n)
        let barra = app.toolbars.firstMatch, topo = min(k.frame.minY, barra.exists ? barra.frame.minY : k.frame.minY), g = app.buttons["Guardar"].firstMatch
        let ok = campo.frame.maxY <= topo && campo.frame.minY > 50
        print("MEDIDA \(n): campo \(campo.frame) teclado \(topo) guardar \(g.exists ? "\(g.frame)" : "nao") \(ok ? "A VISTA" : "COBERTO")")
        return ok
    }
    func hotel(_ porta: Int, _ n: String) -> Bool { abre(porta); toca("Plano"); sleep(2); foto(n + "-plano"); toca("Gastos"); sleep(2); toca("Hotel"); sleep(2); foto(n + "-folha"); return mede(n + "-teclado", app.textFields.firstMatch) }
    func testAntes() { XCTAssertFalse(hotel(8774, "antes"), "a página de antes devia mostrar o defeito") }
    func testDepois() {
        XCTAssertTrue(hotel(8765, "depois"), "o campo ficou atrás do teclado")
        app.typeText("1500"); sleep(1); foto("depois-digitado")
        let g = app.buttons["Guardar"].firstMatch; XCTAssertTrue(g.exists && g.isHittable, "o Guardar não dá para tocar"); g.tap(); sleep(2); foto("depois-guardado")
        XCTAssertTrue(tem("1.500").exists || tem("1,5").exists, "o valor não ficou anotado")
    }
}
