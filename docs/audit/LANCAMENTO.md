# Candidato a lançamento · web v124, servidor e iPhone 1.0.1

**Status: pronto no branch `claude/project-thread-wrgxbb`, NÃO publicado.** Precisa do OK do Diego.

## Notas da versão (para quem usa o app)

- O app não fica mais preso em "Carregando…" com internet fraca; avisa e tenta de novo sozinho.
- Segunda de manhã e fim de semana: a variação do dólar é sempre sobre o último fechamento certo.
- Quando a conexão cai no pregão, o app diz "Última taxa às … · sem conexão".
- Alertas de preço só disparam com cotação ao vivo recente.
- iPhone: quem bloqueou os avisos vê o botão "Abrir Ajustes"; widget mostra a data quando o valor não é de hoje.
- Textos revisados e mais segurança no login.

Texto curto para a App Store (1.0.1): "Correções de estabilidade com internet fraca, variação do dólar mais precisa no começo da semana, botão para liberar os avisos e melhorias de segurança."

## Ordem sugerida para publicar (depois do seu OK)

1. **Web v124:** juntar o branch ao `main` (o GitHub Pages publica sozinho). Rodar antes a lista de testes de COBERTURA.md.
2. **Servidor:** o workflow do Worker publica a partir do `main`. Antes, no painel da Cloudflare: criar o segredo `DIAG_TOKEN` (qualquer texto longo) e, se o plano permitir, ligar o freio `LIMITE_ENTRAR` no wrangler.toml.
3. **Observar um pregão inteiro** (abertura, meio do dia, fechamento).
4. **iPhone 1.0.1:** subir a versão no project.yml, rodar o workflow "App do iPhone" com "enviar" (vai ao TestFlight), testar no seu iPhone: avisos, "Abrir Ajustes", widget, Siri, letra grande.
5. Na App Store Connect: conferir que as etiquetas de privacidade batem com o PrivacyInfo (e-mail, telefone, nome e informação financeira ligados à conta, para o app funcionar; interação com o produto sem ligação, para análise; sem rastreamento). Enviar à revisão com lançamento manual.

## Plano de volta atrás

- **Web:** reverter o commit de junção no `main` (ou voltar o `main` para 59115a7). O app recarrega sozinho na versão anterior.
- **Servidor:** publicar de novo o Worker a partir de 59115a7. Contas, avisos e tokens continuam válidos (tokens antigos sem o campo novo seguem funcionando).
- **iPhone:** a 1.0 build 53 continua na loja até a 1.0.1 ser aprovada e lançada por você; se der problema no TestFlight, simplesmente não envia à revisão.

## Decisões pendentes (suas)

1. Publicar web v124 + servidor + iPhone 1.0.1 (e as 4 telas das prévias em app-previa/auditoria-13-12/).
2. Ligar o freio da Cloudflare `LIMITE_ENTRAR` e o segredo `DIAG_TOKEN` (pode exigir plano pago para o freio; sem ele o login continua protegido por e-mail e por hora).
3. Mover o gerencial para um subdomínio próprio (ex.: gerencial.mesadecambio.com.br).
4. Selo do resultado: verde = "melhor que o esperado" ou seguir vermelho = dólar subiu.
5. Frase do Hedge na lista de "leis"; padronizar "$pot" nos textos de WhatsApp e e-mail.
6. **Rotina (fora do repositório):** encontrei no histórico IPCA citado como 0,35% num texto e 0,37% em outro do mesmo dia, uma "leitura" com "antes de fechar câmbio" e uma "Leitura geral" com faixa de preço (R$ 5,50 a 5,60). A trava nova já barra esses casos, mas vale corrigir o roteiro da rotina.
7. Proteção do GitHub: ambiente "producao" com sua aprovação obrigatória.
