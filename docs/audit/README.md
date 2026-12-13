# Auditoria do app $pot · 13/12/2026

Branch: `claude/project-thread-wrgxbb` (spot-dados). Base auditada: `main` 59115a7 (app web v123, iPhone 1.0 build 53 na App Store).
**Nada foi publicado.** O site, o servidor de avisos (Worker) e o app da App Store continuam exatamente como estavam.

Arquivos desta pasta:

| Arquivo | O que tem |
|---|---|
| README.md (este) | Resumo para quem não é programador, números, riscos e parecer |
| ACHADOS.md | Cada problema encontrado: onde, prova, causa, impacto, correção, teste |
| COBERTURA.md | O que foi verificado, como, e o que NÃO foi possível testar |
| LANCAMENTO.md | Notas da versão, passos para publicar, plano de volta atrás e decisões pendentes |
| evidencias/ | Saída dos testes antes (main) e depois (branch) |

---

## 1. Resumo em português simples

O app está bem construído e funciona no dia a dia normal. Os problemas sérios apareceram em **situações de borda**: segunda-feira cedo, fim de semana, internet lenta, primeira abertura sem dados, e quando a fonte de cotação ao vivo trava. Nesses casos o app podia:

- **Mostrar a variação do dólar sobre o dia errado** (segunda de manhã comparava com quinta, e às vezes com o sinal trocado: "queda" quando era alta).
- **Disparar ou apagar o alerta de preço do cliente com uma cotação velha** (das 9h, mostrada às 14h).
- **Ficar travado em "Carregando…" para sempre** se a internet estivesse lenta.
- **Mostrar os dados de exemplo de 02/12 como se fossem de hoje** na primeira abertura sem internet.
- **Escrever "Atualizado às 11h29"** quando na verdade a conexão tinha caído há uma hora.

Também havia **textos fora da regra de tom** (citação de NDF, "D+", "tarifa", "fechar câmbio"), **um jeito de adivinhar o código de login** mandando muitos pedidos ao mesmo tempo, **o iPhone sem o arquivo de privacidade que a Apple exige**, e **o robô dos juros do Fed olhando o dado um dia antes de ele sair**.

Tudo isso foi corrigido no branch, com um teste novo para cada correção. Os 8 testes que já existiam continuam com **0 falhas**.

## 2. Números

| | Quantidade |
|---|---|
| Achados registrados | 46 |
| P0 (grave: dado errado na tela ou ação errada para o cliente) | 2 confirmados |
| P1 (alto) | 12 |
| P2 (médio) | 18 |
| P3 (baixo) | 14 |
| Corrigidos no branch | 39 |
| Pendentes de decisão sua ou fora do repositório | 7 |
| Testes automáticos novos | 53 casos em 3 arquivos (teste-auditoria.js 18, teste-conta-ataques.mjs 8, teste-conferir-texto.py 27) |

Antes x depois (mesmos testes, mesma máquina):

| Teste | main 59115a7 (antes) | branch (depois) |
|---|---|---|
| teste-auditoria.js (18 situações de borda) | 15 falhas de 17 casos que existiam na hora* | 0 falhas, 18 ok |
| teste-conta-ataques.mjs (login) | 5 falhas | 0 falhas |
| 8 testes de sempre (navegação, falas, contraste etc.) | 0 falhas | 0 falhas (navegação 64 ok, contraste 228 telas) |

\* O 18º caso foi escrito depois, na segunda auditoria. Prova: `evidencias/antes-teste-auditoria-main-59115a7.log`.

## 3. O que melhorou, medido

| Medida | Antes | Depois |
|---|---|---|
| Internet lenta / fonte presa | app podia ficar em "Carregando…" sem fim | preço em até 6 s com o dia guardado (teste; cerca de 3 s na medição); sem nada guardado, aviso claro em ~8 s e nova tentativa a cada 15 s |
| Tempo até aparecer o preço (rede normal) | 411 ms (primeira vez 774 ms) | igual (nenhuma piora) |
| Primeira carga | 54 pedidos, 1,57 MB (painel.js 448 KB, 135 KB comprimido) | igual, sem crescimento relevante |
| Memória | 4 MB estável | igual |

## 4. Vulnerabilidades corrigidas

1. Login: era possível tentar muitos códigos de uma vez em paralelo. Agora há limite por e-mail (5 erros) e por hora (10), e o código novo zera a conta.
2. Conta apagada: o "passe" do aparelho continuava valendo. Agora morre junto com a conta, sem deslogar mais ninguém.
3. Rota de diagnóstico do servidor mostrava detalhes internos a qualquer pessoa. Agora só com chave.
4. Servidor aceitava corpo de pedido de qualquer tamanho. Agora tem limite.
5. iPhone: a ponte entre o app e a página aceitava pedidos de quadros internos e abria qualquer tipo de link externo. Agora só a página principal do domínio e só links https, WhatsApp, e-mail, telefone, Instagram e App Store.
6. iPhone: o inspetor de página ficava ligado na versão da loja. Agora só em teste.
7. Arquivo de privacidade da Apple (PrivacyInfo) criado para o app e o widget.

Nenhuma senha ou chave foi encontrada no código.

## 5. Riscos que continuam

- **Quem tem escrita no repositório publica o app e o servidor.** A proteção recomendada (aprovação obrigatória sua no ambiente "producao" do GitHub) depende de você.
- **O gerencial fica no mesmo endereço do app.** Se um dia entrar código malicioso no app, ele alcança a chave do GitHub guardada no gerencial. Mover o gerencial para outro subdomínio resolve (decisão pendente).
- **Os textos da rotina diária são escritos fora deste repositório.** Agora existe uma trava que barra texto fora do tom ou com número errado na hora de publicar, mas o roteiro da rotina em si não foi auditado (ver LANCAMENTO.md, item "Rotina").
- **Nada foi testado em um iPhone de verdade.** O app iOS foi compilado no GitHub (sucesso), mas avisos, widget, Siri e tamanho de letra grande não foram vistos em aparelho.
- **O limite de login entre servidores diferentes** só fica completo com o freio da Cloudflare (LIMITE_ENTRAR), que precisa ser ligado na conta.

## 6. Parecer técnico

O app está **apto a uma nova versão** depois que você aprovar: as correções são pequenas, localizadas, cobertas por teste e não mudam nenhuma regra de negócio (faixas ±0,30% / ±0,70%, cores, alertas). A única coisa que muda na tela são 4 detalhes de aviso (prévias em `app-previa/auditoria-13-12/`). Recomendo publicar primeiro a web (v124) e o servidor, observar um pregão inteiro, e só então mandar o iPhone 1.0.1 ao TestFlight e à revisão da Apple.
