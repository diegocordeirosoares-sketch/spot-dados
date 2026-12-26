// O aviso de preço no pulso, com a conta de quem anotou. O botão "Falar com a Mesa" vem da categoria do aviso.
import SwiftUI
import UserNotifications
import WatchKit

final class ControleAviso: WKUserNotificationHostingController<VistaAviso> {
    private var titulo = "", texto = ""
    override var body: VistaAviso { VistaAviso(titulo: titulo, texto: texto, meu: Guarda.meu) }
    override func didReceive(_ n: UNNotification) { titulo = n.request.content.title; texto = n.request.content.body }
}

struct VistaAviso: View {
    let titulo: String, texto: String, meu: MeuValor
    private func p(_ v: CGFloat) -> CGFloat { v * Medida.k }
    var body: some View {
        let taxa = Conta.taxaDoTexto(titulo)
        VStack(spacing: p(4)) {
            SpotPequeno(largura: p(46))
            Text(taxa.map { "O dólar chegou em " + Formatar.numero($0, casas: 3) } ?? titulo).font(Letra.de(p(17), .forte)).foregroundStyle(Tom.texto)
            Text(taxa.flatMap { Conta.noAviso(meu, taxa: $0) } ?? texto).font(Letra.de(p(14.5))).foregroundStyle(Tom.segundo)
        }
        .padding(.horizontal, p(8)).multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true).frame(maxWidth: .infinity)
    }
}
