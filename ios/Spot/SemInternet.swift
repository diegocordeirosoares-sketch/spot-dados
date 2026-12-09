// Tela própria do iPhone quando não há internet: o $pot dormindo e a última cotação que o app viu.
import SwiftUI

struct SemInternet: View {
    @EnvironmentObject var nav: Navegador
    private let c = Loja.ultima()

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Rotulo(texto: "Mesa de Câmbio · $pot")
            Spacer()
            Image("spot-sono").resizable().scaledToFit().frame(width: 150).frame(maxWidth: .infinity)
            Text("Estou sem internet agora.")
                .font(.system(size: 30, weight: .regular, design: .serif))
                .foregroundStyle(Cores.texto)
                .padding(.top, 28)
            Text("Assim que a conexão voltar, eu te mostro o dólar ao vivo de novo.")
                .font(.system(size: 16)).foregroundStyle(Cores.apagado)
                .padding(.top, 8)
            if let c {
                VStack(alignment: .leading, spacing: 6) {
                    Rotulo(texto: "Última cotação que eu vi · " + Formatar.diaCurto(c.em) + " " + Formatar.hora(c.em))
                    HStack(alignment: .firstTextBaseline, spacing: 12) {
                        Text(Formatar.reais(c.valor)).font(.system(size: 34, design: .serif)).foregroundStyle(Cores.texto)
                        Variacao(v: c.variacaoPct, tamanho: 15)
                    }
                }
                .padding(16)
                .frame(maxWidth: .infinity, alignment: .leading)
                .overlay(RoundedRectangle(cornerRadius: 14).stroke(Cores.linha, lineWidth: 1))
                .padding(.top, 24)
            }
            Spacer()
            Button { nav.tentarDeNovo() } label: {
                Text("Tentar de novo")
                    .font(.system(size: 17, weight: .semibold))
                    .foregroundStyle(Color.black)
                    .frame(maxWidth: .infinity).padding(.vertical, 16)
                    .background(Capsule().fill(Cores.texto))
            }
            Text("Conteúdo informativo. Não constitui recomendação de investimento.")
                .font(.system(size: 11)).foregroundStyle(Cores.apagado)
                .padding(.top, 14).frame(maxWidth: .infinity)
        }
        .padding(.horizontal, 24).padding(.vertical, 20)
        .background(Cores.fundo.ignoresSafeArea())
    }
}
