# Sistema de qualidade do $pot

Criado em 13/12/2026, depois da auditoria completa (relatório guardado em repositório privado). Pedido do Diego: a qualidade do app deixa de depender de auditoria manual e passa a fazer parte do próprio sistema.

**Regra:** nenhuma mudança de código, de texto da rotina (prompt), de dado ou de função nova vai ao ar sem passar por isto. Vale para qualquer pessoa ou Claude que mexer no projeto.

## As 4 camadas

| Camada | O que faz | Onde | Quando roda | O que bloqueia |
|---|---|---|---|---|
| 1. Suíte de testes | 18 testes: telas, cotação, gráfico, Meu dólar, alertas, textos, segurança, avisos | `ferramentas/qualidade.py` + `ferramentas/qualidade.json` | a cada push nos branches `claude/**` e no `main`; antes de publicar o servidor e antes do TestFlight | servidor de avisos e TestFlight não publicam com falha crítica |
| 2. Trava na entrada | recusa texto da IA com produto, prazo, tarifa, "fechar câmbio", previsão, ou % do dólar que não bate com os dados | `ferramentas/conferir_texto.py` (usada por `publicar_hoje.py` e `enviar_gerencial.py`) | toda vez que a rotina publica | o texto não vai ao ar (comando para, ou vai para a caixa do gerencial com o motivo) |
| 3. Vigia dos dados | confere cotação x gráfico, variação x conta, fechamento x base, pontos fora da curva, horas no futuro, notícia e agenda, esperado x resultado, textos, juros, edição atrasada, fontes paradas e fontes que se contradizem | `ferramentas/vigia_dados.py` + `.github/workflows/vigia.yml` | a cada mudança de hoje.json, diego.json, juros.json e a cada 30 min no pregão | texto errado sai do ar sozinho; problema crítico abre alerta |
| 4. Guarda no app e no servidor | mesmo sem o vigia, o app não mostra e o servidor não manda aviso de texto fora do tom ou retido pela trava; cotação inválida ou velha é ignorada; a que foge mais de 3% só entra, no servidor e nos dois apps, quando a variação da fonte ou outra leitura confirma, e nunca acima de 15% (Diego, 31/12) | `app/lib/dados.js`, `app/web.js`, `worker/src/trava.js` | em todo celular, a cada abertura; no servidor, a cada 5 min | a informação não aparece e o aviso não sai |

A trava de tom existe em três lugares (robôs, app, servidor). `ferramentas/teste-trava-sincronia.mjs` garante que as três dão o mesmo resultado; mudou uma, muda as três.

## Validação humana

- Texto retido pela trava fica na caixa do gerencial com o motivo (`bloqueio`). Se o Diego aprovar, o gerencial grava `validado` e aí ele aparece no app e vira aviso.
- Texto da edição do dia retirado pelo vigia fica nulo; a rotina publica de novo com o texto corrigido.
- Aviso no topo do celular (push), regra do Diego de 15/12: só expectativa do dólar, viés de abertura, áudio novo, vídeo novo, fechamento, decisão de juros do Copom/Fed e os alertas de taxa (do usuário e da escada). O resto aparece no $pot e no app, sem push (`viraAviso` em `worker/src/index.js`, teste `teste-avisos-topo.mjs`). Desde 21/12, só na versão de teste, também o menor e o maior dólar em 3 meses (no máximo um de cada por mês; `worker/src/caro.js`, teste `teste-caro-barato.mjs`). Quem usa o app da loja não recebe até o Diego levar isso à loja.
- Problema que não é texto (cotação, gráfico, fechamento, fontes) não se corrige sozinho: o alerta pede que alguém confira na fonte oficial.

## Alertas

- Ficam nas Issues do GitHub com o rótulo **vigia** (o GitHub manda e-mail para o dono do repositório). Um alerta aberto por vez; cada rodada nova com problema comenta nele; quando tudo volta ao normal, ele fecha sozinho.
- O repositório é público: o alerta descreve o dado errado, nunca contato, e-mail ou segredo.
- Crítico = informação errada, contraditória, desatualizada no horário em que deveria estar nova, ou fonte do gráfico parada no pregão. Aviso = atenção (link sem https, esperado diferente entre a agenda e o resultado, fonte externa lenta, juros sem conferência há 4 dias).

## Como rodar à mão

```
python3 ferramentas/qualidade.py            # tudo (~1 hora; sobe um servidor local na porta 8765)
python3 ferramentas/qualidade.py --parte=1/4  # um quarto; o GitHub roda as quatro partes ao mesmo tempo (~25 min)
python3 ferramentas/qualidade.py --rapido   # só os testes sem navegador (~1 min)
python3 ferramentas/vigia_dados.py --ao-vivo --fontes   # o estado dos dados agora
```

O resultado fica em `qualidade-saida/` (um registro por teste e `resumo.md`).

## Regras para quem mexer no projeto (obrigatórias)

1. Antes de juntar qualquer branch ao `main`: a verificação **Qualidade** do branch precisa estar verde. Com falha crítica confirmada, não junta. O site (GitHub Pages) publica direto do `main`, então este passo é a trava do site.
2. Corrigiu um erro: escreve um teste que falharia antes e passa depois, e põe o teste em `ferramentas/qualidade.json`.
3. Função nova ou tela nova: entra com teste na suíte no mesmo commit.
4. Mudou o texto da rotina (prompt) ou a forma de publicar: rode `python3 ferramentas/teste-conferir-texto.py` e `python3 ferramentas/teste-vigia.py`; regra de tom nova entra nas três cópias da trava.
5. Nenhum teste sai da suíte, nem fica mais frouxo, sem o OK do Diego. Teste que falha por estar desatualizado é atualizado, não apagado.
6. Mudança visual continua precisando da prévia aprovada pelo Diego (imagem do iPhone, 390 px) antes de ir ao ar.
7. Nunca afirmar que um teste passou sem a saída dele.
8. Teste não lê o `hoje.json` (nem `diego.json`) da raiz para conferir tela ou texto: os robôs trocam esses arquivos todo dia. Use a edição fixa de `ferramentas/fixtures/` (sexta 11/12, manhã e pregão de segunda 14/12) e relógio fixo. Em 14/12 a edição de segunda quebrou 3 testes que liam o arquivo do dia.

## Distribuição das telas nas imagens de compartilhar (regra permanente, Diego 15/12)

Vale para toda sequência de imagens (Stories 1080x1920 e feed 1080x1350) feita por `SpotCartaoImagem.stories` em `app/lib/cartao-imagem.js`, para qualquer card novo ou antigo. O Diego não corrige post a post: a regra tem que valer sozinha.

1. **Nada repete a capa.** Título ou frase do texto que só repete o título da capa (ex.: "Ata do Copom" num post "Ata do Copom · resultado") sai da sequência.
2. **Nenhuma tela só com título.** Título anda sempre junto com o que vem embaixo dele.
3. **Nenhuma tela com uma frase solta.** Tela de conteúdo com menos de 30% de altura ocupada e um bloco só é erro; a última tela pega o último bloco da anterior quando isso equilibra as duas.
4. **Menos telas possível.** Cada tela é preenchida antes de abrir a próxima. Se duas telas vizinhas cabem numa só, é erro. O que cabe abaixo do título da capa sobe para a capa (a foto encolhe até o mínimo aprovado).
5. **Continuam valendo os blocos inteiros por tela** (13/12): lista, tabela, agenda, número com a frase dele não se partem, a não ser que não caibam numa tela vazia (aí partem com pelo menos dois itens juntos). Relatório de banco (projeções) é um por tela. "O que é...? / Por que é importante saber?" e "Para se organizar" abrem tela própria. Fonte e referência nunca viram tela.
6. **Teste obrigatório:** `node ferramentas/teste-distribuicao-telas.js` passa por todos os cards da edição fixa de 15/12 (`ferramentas/fixtures/*-2026-12-15.json`, com Copom, Fed, Focus, IPCA, payroll, "Por que o dólar subiu/caiu", agenda, fechamento e relatórios) e reprova qualquer sequência que quebre as regras 1 a 4. Mudou a forma de montar as telas ou criou um tipo de card novo: rode o teste e mostre as imagens ao Diego antes de subir.

### Story e post contam a mesma história (Diego 21/12, versão nova em `app-previa/`)

- O Story da Mesa e a imagem de compartilhar saem do mesmo conteúdo (`prepararCartao` em `app-previa/painel.js`). Mudou um, muda o outro.
- Dado mostra em destaque o que saiu, o esperado e o anterior, e explica "O que é...?" e "Por que é importante saber?" (lista `SABER`). Dado novo sem explicação ganha uma, só com conceito, sem número.
- O que não cabe continua na tela seguinte do mesmo assunto. O toque passa a tela, o deslizar passa o assunto, e há um tracinho por assunto.
- Enviar, de qualquer tela, leva o conjunto inteiro na ordem.
- A seta fina no pé à direita aparece em toda tela que continua, no Story e na imagem. A última tela do assunto e o assunto de uma tela só não têm seta.
- As cores e a hierarquia do Story são as do post (Diego 22/12): linha de cima com dia e hora em branco e o resto em cinza, letra Plex, azul da Mesa (#4F86C6) nos detalhes, setas e cores iguais, a mesma foto. Nada de lilás.
- Dado com número sempre tem o número grande, também o índice em pontos e o que só vem na tabela do texto (`numerosDaFrase`, `quadroDoTexto`). Relatório com vários assuntos continua lista.
- O país é o do próprio dado (`eventoDoTexto`): dois dados de nome igual no mesmo dia não trocam texto, foto nem rótulo.
- Na imagem, nome e valor compridos quebram em linhas; nunca um em cima do outro.
- Focus e decisão do Copom sempre saem na imagem aprovada (Diego 28/12: o Focus do dia caiu no modelo comum porque o `focus.json` atrasou). Sem o arquivo da semana, o quadro do Focus usa os números do próprio texto e deixa de fora o que o texto não traz; nunca completa com número velho. No Copom, se a taxa mudou e o arquivo oficial ainda não foi conferido depois da reunião, vale o número do cartão. O robô do Focus roda também quando a rotina publica o resultado, e o vigia avisa se o arquivo continuar atrasado uma hora depois.
- O selo combina com o texto: diferença de até 0,02 ponto que o texto chama de "em linha" não vira "acima" nem "abaixo".
- **Teste obrigatório dos cards de resultado:** `ferramentas/teste-cards-resultado.js` (Focus, Copom, Fed, IPCA, IPCA-15, PCE e Payroll, com dias fixos).
- **Teste obrigatório:** `ferramentas/teste-stories-como-post.js` (edições fixas de 15, 17, 18, 21 e 22/12, no iPhone 16 e no SE).

## Pendente (depende de configuração no GitHub, só o dono pode fazer)

- **Travar o site de verdade:** em Settings, Branches, criar uma regra para `main` com "Require status checks to pass" marcando **Qualidade / testes**. Assim nem um push direto entra no `main` com a suíte vermelha. Enquanto isso não existe, vale a regra 1 acima.
- **Ambiente "producao" com aprovação do Diego** para o servidor e o TestFlight (proposto em 07/12).

## Testes antigos fora da suíte

`teste-valor-e-fotos`, `teste-semana`, `teste-ponto-noticia`, `teste-alerta`, `teste-eeu`, `teste-texto-imagem` falham igual no `main` desde antes da auditoria (escritos para telas que mudaram). `teste-arraste` e `teste-fala` oscilam. Ficam fora até serem atualizados; atualizar é tarefa pendente, não apagar.

## "Caro ou barato?" e a PTAX do dia (21/12/2026)

- 22/12: o rótulo é "Acima da média do ano", "Abaixo da média do ano" ou "Na média do ano" (menos de 1% de distância), contra a média da PTAX dos últimos 12 meses. Hoje, média e máxima aparecem juntas e o rótulo nunca contradiz os números (conferido em todos os dias desde 2022, `teste-caro-barato.mjs`). O aviso de menor ou maior em 3 meses não mudou.
- Na Agora ele aparece sem "do ano", que não cabe no iPhone. O toque em "Acima da média ›" e no aviso abre um Story de tela cheia; a prévia de encaminhamento só aparece no "Enviar". No celular nenhuma letra fica abaixo de 13 px e nada rola (`teste-caro-tela.js`).
- `historico/ano.json` depende do agendamento do GitHub, que atrasa horas. Em dia útil, depois das 13h, se falta a PTAX de hoje, o app (pelo `/consulta`) e o servidor (no Banco Central) pegam a PTAX **final**. Parcial nunca entra. Os dois completam a lista pela mesma regra (`teste-caro-barato.mjs`).

## Nome de pessoa (21/12/2026)

- Convite e Perfil da versão de teste usam `convite/nome.js` (cópia igual em `app-previa/lib/nome.js`): só letras de qualquer alfabeto, com apóstrofo e hífen entre letras; sem símbolo, número ou palavrão. O nome do link passa pela mesma regra; reprovado, o convite abre sem nome.
- Palavrão se compara com a palavra inteira, nunca com um pedaço. Nome real barrado por engano é erro: entra na lista `REAIS` de `ferramentas/teste-convite.js` junto com a correção.
- O @ do perfil usa a mesma lista, no servidor (`worker/src/conta.js` importa `convite/nome.js`): vale também para a loja. @ que já existe não é apagado; a publicação conta quantos cairiam na trava e mostra só o número (`ferramentas/contar_arrobas.mjs`).

## Gráfico da Agora: só os pontos (21/12/2026, versão de teste)

- Nada de linha reta, hora ou nome de acontecimento no gráfico. Ficam os pontos em cima da linha do dólar, a linha do alerta e o microfone pequeno do áudio.
- Dado novo: o $pot desce até perto do ponto e diz o que saiu, uma vez por abertura do app. Ele e o balão não cobrem a linha, os pontos nem os números; o que não cabe encolhe (só o nome do dado).
- O toque no ponto abre o Story daquele dado. A dica "Toque num ponto..." é rara (5 dias de folga, 6 ao todo), para depois do primeiro toque e nunca divide o dia com outro lembrete.
- **Teste obrigatório:** `ferramentas/teste-grafico-pontos.js` (iPhone 16 e SE).
- 22/12: a miniatura do áudio nunca começa antes da margem dos textos ("R$"). Rente à borda ela parecia entrar no celular. O fio liga ao ponto da hora do áudio, curto e sem cortar a linha do dólar. Sem nenhum lugar livre, a miniatura fica apagada onde cobre menos, e o toque continua abrindo o áudio.

- 22/12: o $pot do gráfico é medido parado, e o lugar dele já reserva o que ele sobe e balança. Medido no meio de um pulinho, às vezes ele parava em cima de um ponto.

## A resposta do "Por que mexeu?" (21/12/2026, versão de teste)

- Diego: o bloco precisa responder a pergunta, com contexto, dado e interpretação, também quando a causa está fora da agenda. Não pode parecer robô nem ficar enorme.
- Motivo primeiro, depois o dado. Causa provável leva "pode" ou "costuma". Sem causa clara, a resposta diz isso e conta o que o mercado espera. O tamanho está no item do texto único, abaixo.
- Vem de análise publicada com `publicar_hoje.py analise` (campo `analises` do `hoje.json`). O comando pede duas fontes (em `--parado`, uma) e recusa construção usada nos últimos 30 pregões.
- Na tela ela se chama "observações das 15h30", nunca "análise" nem "analista" (Diego, 22/12: ele é assessor, não analista).
- O app mostra a hora dela e a tira da tela se o dólar virar depois dela, se ela passar de 4 horas ou se sair um "Por que o dólar..." mais novo. Aí ficam os motivos publicados ou como o dólar está. **Nunca** montar resposta com molde nem deduzir motivo no app.
- **Texto único (28/12, aprovado pelo Diego):** Resposta e Complemento são um texto só. Na Agora, a hora e até 120 letras, inteiras, sem "Ler tudo". No post, nesta ordem: título (até 34), variação grande com o preço daquela hora, a mesma frase da Agora e a continuação (60 a 225; com a frase, até 325) no mesmo corpo, e a fonte. Os Stories levam só a resposta mais nova do dia.
- **Dia parado também tem resposta** (Diego, 28/12): o que segue no radar, como está o preço e o que vem depois. Sem motivo confirmado, o texto diz isso. Nunca inventar causa para preencher.
- Texto errado sai com `publicar_hoje.py retirar-analise`. Observação sobre a fonte ou o grau de certeza nunca vai para o `hoje.json`, que é público.
- **Teste obrigatório:** `ferramentas/teste-por-que-mexeu-post.js` (Agora nova, quatro tamanhos de tela, textos no limite).
- **Teste obrigatório:** `ferramentas/teste-analise-do-dia.js` (15 respostas de quatro pregões reais).

## O @ e a conta (22/12/2026)

- Com e-mail confirmado, o @ é da conta, não do aparelho (`worker/src/conta.js`: `arroba:<@>.c` = conta dona; `conta.arr` = o @ dela). Entrar com o e-mail em qualquer celular traz o @. O servidor decide; o apelido escrito pelo app nunca prova que o @ é de alguém, só a chave que o reservou.
- Um aparelho sem @ nunca apaga o @ da conta nem o de outro aparelho. Vale para o app da loja, que não mudou.
- Uma troca de @ a cada 14 dias; o antigo fica guardado para a pessoa nesse prazo e ela pode voltar a ele. Só quem manda `regra: 14` (versão de teste) segue o prazo; o app da loja, quando for atualizado.
- Trocar o e-mail pede código no e-mail novo; e-mail que já tem conta não é sobrescrito; o antigo recebe um aviso.
- O telefone não é confirmado por código e o Perfil diz isso.
- **Teste obrigatório:** `ferramentas/teste-arroba-conta.mjs` (servidor, app da loja e versão de teste juntos).

## A Agora no modelo do Diego (22/12/2026, versão de teste)

- 22/12: o fato escrito ("Saiu às...") não some por falta de espaço sem antes tentar caber: primeiro os espaços do bloco apertam, depois ele conta menos, sempre em frase inteira. Uma tela nunca pode depender de 1 ou 2 px, porque a letra muda de largura de um navegador para outro.
- 22/12: nenhum movimento do $pot no alto (parado, chamando, reagindo à alta ou à queda) passa da borda do cartão. O teste mede o pior encontro dos movimentos.

- No alto: marca, $pot, (?) e a pessoa. Com foto, a foto; sem foto, "Olá, <primeiro nome>". Nunca uma bolinha vazia. A data não fica no alto: ela vai com a cotação ("Hoje, 21/12 · 16h05" ou "Fechou ontem, 21/12 · 17h").
- A variação e o horário ficam ao lado e embaixo da taxa, fora do gráfico. No gráfico, do alerta só a linha amarela.
- No pé do gráfico só o alerta, em contorno fino e centralizado. O (?) do alto abre a escolha: enviar o gráfico; ver o gráfico de outro período; mínima, máxima e juros; como usar a tela. Os períodos (Hoje, Semana, Mês, Ano) só aparecem no passo seguinte, com a pergunta que diz que são do gráfico e sem nenhum marcado. Nada disso fica solto na tela.
- À direita do "Por que mexeu?", uma seta sem texto leva aos Stories da Mesa.
- "Por que mexeu?" fica abaixo do gráfico e o Meu objetivo por último. Do iPhone mini (375 x 728) ao Pro Max nada rola, nem com a resposta no limite de 180 letras e a fala do $pot; no SE o texto aparece inteiro e a tela rola até o objetivo. Com texto longo os vãos apertam em três passos (`ag3-aperta`, `ag3-aperta2`, `ag3-aperta3`) e o gráfico não passa do mínimo.
- O mínimo do gráfico do Dia é 146 px (era 170). As etiquetas que ocupavam 24 px do alto dele saíram, então a linha mantém a mesma altura.
- O gráfico do Dia tem a proporção da foto aprovada (154 px em 393 de largura) com texto longo ou curto; nunca estica para tapar vão. O espaço que sobra vira texto: o que saiu hoje e o que vem (`ag4-fatos`), só fatos publicados e com hora, sem dizer que foram a causa. O $pot não repete o que já está escrito ali.
- O áudio do dia sempre aparece no gráfico: publicado antes das 9h, no começo da linha; depois do fechamento, no fim.
- A foto da pessoa fica só no aparelho (`spot-foto`), nunca na conta nem no servidor. No app do iPhone a opção só aparece se o build tiver a permissão de câmera (`SPOT_NATIVO.camera`), senão "Tirar foto" fecharia o app.
- Antes das 9h a variação é a publicada do último pregão, e o texto diz de que dia ela é. Nunca a conta entre o preço das 17h e o das 18h do mesmo dia.
- Teste: `ferramentas/teste-agora-modelo.js`.

## Base visual da Agora (22/12/2026, versão de teste)

- Referência: Human Interface Guidelines da Apple (texto de pelo menos 11 pt, contraste de 4,5 para 1 no texto pequeno, área de toque de 44 pt). A ordem dos blocos e o tamanho do gráfico são os aprovados pelo Diego e não mudaram.
- Papel de cada letra: serifa na taxa e na resposta do "Por que mexeu?"; mono só nos dois rótulos ("Por que mexeu?" e "Meu objetivo"); Manrope no resto. Oito tamanhos: 36, 24, 16, 15, 14, 13, 12 e 11.
- O cartão do dólar é o azul-marinho liso #101D2F, da imagem de referência do Diego (22/12), só na Agora por enquanto. O ponto de agora e "Voltar ao dia" usam o tom claro do #385C85 da marca (`--azul-claro`), nunca lilás.
- Com o dedo no gráfico, a hora, a taxa e a variação ficam na linha da data, fora do gráfico; o "máx" e o "mín" cedem quando a bolinha passa por eles. Teste: `ferramentas/teste-leitura-dedo.js`.
- O nome do dado aparece uma vez só: se a primeira frase já o diz inteiro, ela vem sozinha (`SpotConversa.repeteNome`). Teste: `ferramentas/teste-fala-sem-repeticao.js`.
- No iPhone tudo começa a 24 px da borda, e os dois cartões têm a mesma largura.
- "R$" e o número nunca ficam em linhas diferentes (`semQuebra`).
- **Teste obrigatório:** `ferramentas/teste-base-visual.js` (SE, mini, 402 x 777 e Pro Max, com texto curto e de 180 letras).

## Padrão único do app (29/12/2026, versão de teste, aprovado pelo Diego)

Vale para toda tela nova. Não se inventa desenho próprio para uma tela: usa-se o que está em `app-previa/lib/padrao.css` (classes `n-`).

- **Letra:** título da tela ou da folha 24, peso 550; título de uma parte 18; linha e texto 16; apoio 14; rodapé 12; número grande 44. Nenhum outro tamanho.
- **Lista:** uma linha só (`.n-li`), solta, sem caixa, com 64 px ou mais, fio de 1 px entre elas, desenho ou bandeira redonda à esquerda, valor e seta à direita. Aviso marcado é o sino amarelo no lugar da seta. Um campo também é uma linha. No Plano, em tela baixa, a linha pode apertar para a folha caber sem rolar.
- **Quadro** (canto 22): só no destaque da aba, no feriado logo abaixo do destaque da Agenda, na grade do mês e nos objetos do Plano. Lista nunca fica dentro de quadro.
- **Folha:** uma só, presa embaixo, de ponta a ponta, canto 28, azul opaco (#263A61 a #14203A), X de 36 à direita, seta de voltar só quando vem de outra folha. Com foto, a foto fica no alto da mesma folha. Nada de vidro nem de `backdrop-filter`.
- **Cor:** um botão azul (#2F6BA8) por tela; secundário translúcido; ação de texto #A9C9EA; amarelo só no alerta; verde e vermelho só no dólar; #40587F só em dia sem câmbio no Brasil. A chave de escolha é neutra, nunca azul.
- **Branco (Diego, 29/12):** um só no app, o de cédula, #FFF8EB; apoio #B2BFD6 e rodapé #9BA9C3. Os quadros da Agora usam o azul das folhas (`--vidro`, `--vidro2`, `--solto`). As imagens de compartilhar não mudam.
- **Texto maior que o espaço:** o "Por que mexeu?" mostra as linhas que cabem e o "Ler tudo"; nunca some. Teste: `ferramentas/teste-texto-e-branco.js`.
- **Topo:** marca à esquerda, "Olá, nome" à direita e o título (ou a chave) logo abaixo, no mesmo lugar em todas as abas. A Agora aprovada em 29/12 não muda de lugar nem de dado; o acabamento dela é o de 30/12, abaixo.
- **Acabamento (Diego, 30/12):** quadro se separa do fundo pelo tom, nunca por fio, luz ou sombra (`--solto` é `none`). Na Agora, o quadro do valor é o azul mais forte (#26406F a #1B3058), os outros são recuados (#101B31), e o gráfico de quem tem valor fica solto no fundo. O "R$" e o dólar são menores que o valor. Letra de terminal ("Plex Mono") só em hora, data, par e eixo do gráfico; título e texto na letra do app. Na barra, só a aba aberta acende, "Mesa" inclusive. As bandeiras de quem só acompanha ficam a 10%. **O gráfico mostra o preço se movimentando** (Diego, 30/12): quem tem valor abre na linha de hoje e, antes das 9h ou na folga, na da semana; a linha desde a anotação fica no botão ao lado da taxa e usa todos os preços guardados. Só quando há dias antigos com um preço só ela anda dois preços reais por dia. Traço reto sempre: curva arredondada inventa preço. A taxa e a variação do alto são as do gráfico: seguem o período escolhido e, com o dedo na linha, o ponto tocado; ao soltar, volta o preço de agora. O quadro do valor segue o mesmo ponto ou o dia escolhido, sempre dizendo a data ou a hora, e a frase vira a diferença para agora; ao soltar, ao voltar a Hoje ou depois de 5 minutos fora do app, volta o valor de agora. Com o mercado aberto, e só quando o preço muda, os algarismos rolam, o número acende uma vez na cor da alta ou da queda e a ponta da linha desliza; o ponto de agora respira devagar. Mercado fechado ou redução de movimento ligada no aparelho: tudo parado. Nada de brilho constante nem fundo animado. O preço é lido a cada 15 s pelo servidor do $pot, na loja e na versão de teste. Teste: `ferramentas/teste-acabamento.js`.
- **Conta:** a tela abre pelo número, nunca por uma frase.
- **Notícias é o que já saiu; Agenda é o que vem** (29/12, aprovado pelo Diego; a regra está em `app-previa/lib/ordem-dia.js`):
  - Em Notícias, um dado é uma linha só, com o número. A expectativa e o resultado do mesmo dado são um item e um Story. Dado que ainda não saiu e o texto "Agenda do câmbio" não entram na lista. No alto: o fechamento; antes dele, o destaque do dia assim que sai; de manhã, a Expectativa.
  - Na Agenda, no alto, o dado de maior impacto do dia (`destaqueEvento`) até sair; depois, o próximo. Embaixo dele, o feriado perto (7 dias; só na China, 15). Depois os próximos, do mais perto ao mais longe: ainda hoje, amanhã, na semana e, sem nada marcado, as próximas datas do calendário. Dado que passou da hora sem chegar fica aqui, e o texto não afirma que ele não foi divulgado: só que o resultado não chegou.
  - "Amanhã" e "Na semana" são lidos dos textos da Mesa. Se o texto do dia não trouxer essas linhas, a aba mostra só hoje e as datas do calendário.
  - O calendário mora na Agenda (chave "Próximos | Calendário"; nas telas largas ele fica aberto à direita). O Plano só aponta para ele.
  - Testes: `ferramentas/teste-ordem-dia.mjs` (a regra) e `ferramentas/teste-noticias-agenda.js` (as telas, com sete momentos reais de dezembro).
  - No Apple Watch, as telas Notícias e Agenda seguem a mesma regra, escrita em `ios/RelogioComum/PautaRelogio.swift`. Mudou `ordem-dia.js`, `feriados.js`, os juros ou `numeroN`, muda lá também e refaz a resposta guardada com `GRAVAR=1 node ferramentas/teste-relogio-pauta.mjs`; o teste do relógio (`relogio.yml`) exige a mesma resposta do iPhone.
- **O número e a vida do $pot** (29/12, versão de teste, aprovado pelo Diego):
  - O número é a conta dos pontos azuis de Notícias (`novasN()` em `painel.js`), o mesmo na Agora, no Plano, em Notícias e na tela larga. Abrir uma coisa tira só ela. Nunca criar uma segunda conta.
  - Todo gesto quer dizer alguma coisa (chegou, saiu novidade, a taxa andou, está mostrando algo). Nada de balanço sem motivo. O motor é `app-previa/lib/spot-vida.js` e só mexe peças do desenho oficial.
  - Quem pede menos movimento no aparelho vê ele parado. Teste: `ferramentas/teste-spot-vida.js`.
  - A pessoa muda o $pot de lugar com o dedo, sem segurar antes, nas quatro abas do celular (30/12). O lugar é um só para todas. Ele pousa no vão livre mais perto, nunca em cima de texto, número ou botão, e volta para casa se largado no lugar dele na Agora ou no Plano. Teste: `ferramentas/teste-spot-arrasta.js`.
- **País e número:** o país fica na bandeira e na linha de apoio, não no título. O número do resultado só aparece quando `numeroN` o lê com clareza na frase; projeção nunca vira resultado.
- **Fechamento (30/12/2026):** abre pela variação com o selo na cor do dólar, os dois preços lado a lado e a frase do dia; depois as referências (linhas baixas, sem toque), o filme em linha do tempo e o que vem amanhã com bandeira. Verde e vermelho só no dólar, bolsa sem cor. O fechamento anterior é o que a Mesa publicou, não a base da cotação ao vivo.
- **Folha rola com o dedo até o fim:** em 30/12 ela travava no primeiro toque, porque a classe `rl` tinha outro desenho antigo. `teste-noticias-agenda.js` leva o dedo até o pé da folha.
- **Teste obrigatório:** `ferramentas/teste-padrao-unico.js` abre 21 folhas e as 5 telas de aba e confere tudo isso, com cada texto medido contra a imagem que está atrás dele.

## Layout claro no celular (31/12/2026, versão de teste, aprovado pelo Diego)

Nasceu no celular em pé e, desde 01/01/2027 (aprovado pelo Diego), vale também no iPhone Duo, no iPad, no Mac e na janela do computador; a loja (`app/`) não mudou. O visual anterior só volta com a chave `spot-visual` = `azul`, com as seções "Base visual da Agora" e "Padrão único do app".

- **Telas grandes são as mesmas telas do celular, só distribuídas de outro jeito.** `app-previa/lib/agora-larga.js` (`veste`) põe as classes: `lg` (tela grande), `lg-lado` (deitada, menu na lateral), `lg-mac` (menu com os nomes), `lg-duol` (menu à direita). O desenho mora na parte "telas grandes" de `ferramentas/claro-fonte.css`. Nunca criar uma segunda tela para o iPad ou o Mac: foi assim que número, sinal e texto ficaram diferentes dos do iPhone.
- **Testes das telas grandes:** `teste-telas-grandes-claro.js` (14 tamanhos, 5 abas, girar, folhas e Story). Os testes que olhavam o iPad no azul passaram a exigir o mesmo no layout novo; `teste-agora-larga.js` segue inteiro, guardando o visual anterior. O que mudou de lugar, igual ao celular: o menu da marca virou a aba Mesa, a fita do alto virou Cotações, o vídeo do dia mora no botão Abertura e em Notícias, e o alerta aparece na linha dele e no gráfico da folha.

- **Um lugar só para o desenho:** o CSS claro se escreve em `ferramentas/claro-fonte.css` e sai por `python3 ferramentas/gera-claro.py`. A Qualidade confere (`--conferir`) que ninguém editou os arquivos gerados à mão.
- **Alto marinho com a notícia da tela, quadros claros embaixo.** Botão forte marinho; amarelo só no alerta; verde e vermelho só no dólar e no bolso. Ação sempre escrita, listas sem subtexto.
- **Letra legível a cada toque:** `teste-agora-v30.js` mede as letras contra o fundo depois de cada toque e reprova abaixo de 3 (nasceu dos valores "5 mil, 10 mil" escuros sobre escuro).
- **Tocar de verdade:** os testes tocam com o dedo no meio do botão. Clicar por código numa peça escondida deixava o teste passar sem valer.
- **O áudio e a leitura são do mesmo dia:** áudio novo com o texto ainda por sair não abre o Fechamento de ontem no lugar dele.
- **O alto do quadro do dólar aperta só quando precisa** ("Semana" e "Último dia" passavam da borda), em seis tamanhos de iPhone.
- **Entrada em três toques** (lado, preço do alerta, permissão). O objetivo vem depois, por convite. Desde 01/01/2027 vale também no Duo, no iPad, no Mac e no computador, aprovada pelo Diego: `teste-entrada-telas-grandes.js` faz os três toques em 13 tamanhos. Os casos da entrada anterior rodam inteiros com `spot-visual` azul.
- **Vídeo do áudio ao compartilhar:** o do app de teste (`.previa.mp4`) segue o desenho aprovado em 31/12: quadro creme no marinho, foto do Diego no centro, $pot pequeno no canto dela, título antes da data e linha que mexe com a voz (30 quadros por segundo). `teste-video-audio-manha.js` confere. O da loja não mudou.

Em 31/12 o Diego aprovou refazer, um a um e com a mesma exigência, os testes que cobravam o layout anterior. Deixou de valer só o que cobrava peça que saiu do celular: gráfico grande ao tocar, luz no botão da Mesa, fita de moedas no alto (as moedas estão em Cotações), três pontinhos (agora "Enviar este gráfico", na lista de períodos), placa de taxa na cabeça do $pot, dias até a data no quadro da Agora (ficam no Plano e na folha do objetivo) e os dois quadros vazios (viraram linhas com convite).
- 31/12 (Diego, vídeo aprovado): o $pot se mexe como no app da loja. Ele passeia no lugar dele nas cinco abas, também em dia sem pregão, e em Notícias desce até a primeira notícia não aberta, sem cobrir texto; com tudo lido, a casa dele é o alto em todas as abas. `teste-spot-vida.js` confere os dois casos; `teste-layout-claro.js` e `teste-padrao-unico.js` conferem a casa com tudo lido, com a mesma folga de antes.

## Primeiro nome nos avisos (31/12/2026, versão de teste)

- O primeiro nome entra só nos avisos da pessoa: alerta de preço, dia do objetivo, checklist e calendário. Nunca nos que vão para todos, nunca o nome inteiro, nunca o @.
- Os textos ficam em `app-previa/lib/lembretes.js` (objetivo e checklist) e em `textoAviso` de `lib/calendario.js`. `{I}` e `{V}` marcam o lugar do nome; sem nome, a frase continua inteira. O valor em dólar não entra: aparece na tela bloqueada.
- Todo aviso das 9h passa por `SpotAviso9.marca` e `SpotAviso9.tira`, nunca direto pela ponte `lembrete`. É ali que valem: um aviso com nome por dia, um aviso só no dia do objetivo, e trocar o nome remarca o que falta tocar.
- O nome não vai ao servidor dos avisos (promessa da página de privacidade). No alerta de preço, quem escreve o nome é o celular, na chegada.
- **Teste obrigatório:** `ferramentas/teste-nome-avisos.js`.

## Mudar o alerta de preço (31/12/2026, versão de teste)

- Quem já tem alerta está mudando um preço. O botão fica apagado ("Confirmar novo preço") até o preço mudar, e então diz o número ("Confirmar 5,660"). "Me avise nesse preço" é só de quem marca o primeiro.
- A mesma folha confirma: o preço novo, o de antes, quanto falta e se o aviso chega. Ela só fecha quando a pessoa toca. "Desfazer" volta ao preço anterior, também depois de "Apagar alerta".
- Sair sem confirmar nunca é mudo: o app diz que o alerta continua no preço de antes.
- "Digitar" fica ao lado do número, porque embaixo do botão o teclado do iPhone cobria o "Pronto".
- Seta desenhada é seta que funciona: cada toque anda um centavo.
- A linha desde a anotação não usa a PTAX de dia sem pregão (24 e 31/12) e começa na hora em que a pessoa anotou.
- **Teste obrigatório:** `ferramentas/teste-mudar-alerta.js`.

## Gasto da viagem por dia (02/01/2027, versão de teste)

- Hotel por noite (dias da viagem menos um), Carro e Comida por dia, Passeios e Outro por quantidade. Presentes, Seguro e Passagem só com o total. Abre sempre "No total", a não ser que tenha sido guardado por unidade.
- Trocar de jeito nunca transforma o total em valor por dia: 900 no total não vira 900 por dia.
- O que se guarda é o total (`v`), mais o valor de cada um (`u`) e quantos (`q`). Mudar os dias da viagem não muda gasto já anotado. Passar dos dias avisa, oferece mudar a viagem e deixa guardar.
- Teste: `ferramentas/teste-gasto-por-dia.js`.
- Outros objetivos: por mês em intercâmbio (Curso por parcela), mudança, empresa lá fora e Condomínio; por porcentagem em importação (Frete por contêiner), compra de imóvel, Corretor da venda e Impostos da exportação. Imposto da venda de imóvel é sobre o lucro: só o total. Remessa única (família, pagamento e recebimento pessoal, investimento) segue só com o total.
- O app nunca sugere porcentagem. Ela se guarda como `pc` e o valor é refeito com o plano e o dólar de agora; o dólar em que a conta fecha leva isso em conta (`empata`). Teste: `ferramentas/teste-gasto-objetivos.js`.
- Folha "Meu objetivo" da Agora: a linha Gastos (Destino em quem recebe) mostra a mesma conta do Plano (`resumoG`) e abre o Plano já nos Gastos. Ela acompanha o valor que a pessoa escreve; só some sem data, com outro objetivo escolhido ou ao começar do zero. A folha não pode rolar do iPhone de 375 pontos para cima.
- Trocar a moeda do plano converte os gastos anotados (`trocaMoeda`): US$ 1.800 nunca vira R$ 1.800. Só olhar em reais não muda o plano. Teste: `ferramentas/teste-gastos-na-agora.js`.
