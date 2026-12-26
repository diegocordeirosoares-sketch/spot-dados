# Revisão de UX e UI do $pot com as skills da Apple

25 e 26/12/2026 (Brasília). Revisão e propostas. **Nada foi alterado no aplicativo.**

Código lido na revisão `37bb14e`. As linhas citadas são dessa revisão e mudam quando o app mudar.

## Qual versão foi olhada

| Sigla | Versão | Onde |
|---|---|---|
| **L** | Loja, a que o público usa | `app/` |
| **T** | Versão de teste, `?v=140p53` | `app-previa/` |
| **N** | Desenho novo aprovado em 25/12: Agora v30 e entrada | protótipo, fora do repositório (`prova-v30.src.html`) |

A Agora nova já está sendo montada na versão de teste em outro branch (`claude/project-thread-9xfurq`, commit `ed81bd6`, "em construção"). Ela não foi revisada montada, só como protótipo.

## A. Instalação e uso das skills

| | Skill do dickwu | Skill do Emil |
|---|---|---|
| Nome local | `apple-hig-dickwu` | `apple-motion-emil` |
| Fonte | `dickwu/apple-design-skill` | `emilkowalski/skills`, pasta `skills/apple-design` |
| Commit | `1a49b22` | `82d613b` |
| Pasta | `.claude/skills/apple-hig-dickwu/` | `.claude/skills/apple-motion-emil/` |
| Escopo | Projeto | Projeto |
| Está no disco | Sim | Sim |
| `skills list --json` | Aparece como `project` | Aparece como `project` |
| Reconhecida em sessão nova | Sim | Sim |
| Carregada nesta conversa | Sim, pela ferramenta de skills | Sim, pela ferramenta de skills |

- No começo, esta conversa respondeu "Unknown skill", porque a lista tinha sido montada antes da instalação. As duas carregaram depois. Antes disso, foram lidas direto do arquivo.
- **Os arquivos das skills não vão para o GitHub.** O repositório é público e o texto das diretrizes, em `references/hig/`, pertence à Apple e não está coberto pela licença MIT da skill (o próprio README avisa). Ficam no repositório o `skills-lock.json`, com fonte, commit e código de conferência, e duas linhas no `.gitignore`. Para restaurar: `npx skills@latest install`.
- A skill do Emil cita `animation-performance`, que é outra skill do mesmo autor. Ela foi lida na fonte e não foi instalada, porque o pedido era instalar só as duas.
- O papel de cada uma: dickwu para estrutura, HIG, acessibilidade e cor; Emil para toque, gesto e movimento. As regras de decisão do projeto (`CLAUDE.md`, `docs/QUALIDADE.md`) valeram acima das duas.

Quando uma linha cita `color.md › Best practices`, a página foi aberta na skill e a regra está lá. **Julgamento de design** quer dizer que é opinião da revisão, não regra da Apple.

## B. Diagnóstico executivo

**Situação geral: precisa de trabalho.** A direção nova está certa, e o maior risco não é visual. Está no que o app afirma sobre dados, horário e avisos.

**O que está bem e deve ficar**

- O desenho novo resolve boa parte dos problemas: uma letra só, um menu só, ícone com texto nas abas e quase todo o contraste dentro da meta.
- Alta e queda nunca dependem só da cor: sempre há ▲ ou ▼ e o número.
- O gráfico tem descrição para leitor de tela, com hora, fato e preço de cada ponto.
- O app diferencia "última taxa", "antes da abertura" e "sem conexão". A lógica existe; falha no prazo e na apresentação.
- Tela própria do iPhone sem internet, com a última cotação e a hora dela (`ios/Spot/SemInternet.swift`).
- Quem ligou "reduzir movimento" recebe um app quase parado: das 6 animações contínuas visíveis em repouso, sobra uma.

**O que mais importa**

1. **O app diz que os dados ficam só no aparelho, e isso não vale para quem tem conta.** Está na loja hoje.
2. **"Ao vivo" continua aceso por até 20 minutos sem taxa nova.**
3. **A Mesa mostra preço de dólar em horário sem pregão.** Uma notícia das 6h aparece com o preço das 9h.
4. **O alerta aparece em lugar errado nos gráficos**, perto do preço, quando ainda está longe.
5. **Quem cria um alerta com os avisos desligados pode achar que será avisado.**
6. **O tamanho da letra do iPhone é ignorado.**
7. **Carregando e sem dados mostram a casca de um app antigo.**

**Prioridade:** primeiro o que o app afirma (C1 a A5), depois acessibilidade de base (A6 a A8), depois a transição para o desenho novo.

## C. Inventário do que foi revisado

| Tela ou fluxo | L | T | N | Como |
|---|---|---|---|---|
| Agora | Sim | Sim | Sim | Foto, medição, código |
| Agora sem objetivo | Não | Sim | Sim | Foto, medição |
| Agora antes das 9h | Não | Sim | Não | Foto |
| Gráfico de mês | Não | Sim | Não | Foto, medição |
| Mesa | Parte de cima | Inteira | Não existe | Foto, medição |
| Agenda | Não | Inteira | Não existe | Foto, medição |
| Objetivo / Plano | Não | Inteira | Inteira | Foto, medição |
| Stories | Não | 4 telas | 1 tela | Foto |
| Criar e mudar alerta | Não | Sim | Sim | Foto, medição, teclado |
| Menu da marca | Sim | Sim | Sim | Foto |
| Menu do $pot e "?" | Não | Sim | Não | Foto |
| Perfil, avisos, checklist, convite, vencimentos, lado, falar | Não | Primeira tela de cada | Não | Foto, medição |
| "Caro ou barato" | Não | Sim | Não | Foto |
| Entrada | Não | 1ª tela | 4 passos | Foto |
| Áudio | Não | Só o cartão | Tocando e tela cheia | Foto |
| Carregando, sem dados, sem cotação, queda da rede | Não | Sim | Não | Simulado |
| Segunda abertura sem internet, no navegador | Não | Sim | Não | Simulado |
| iPhone SE, 15, Pro Max | Só 393 px | Sim | SE e 393 px | Foto |
| Duo aberto, iPad em pé, iPhone deitado | Não | Só Agora (iPad também Mesa) | Não | Foto |
| Letra 150%, movimento reduzido, teclado | Não | Agora e Objetivo | Movimento e teclado | Simulado |
| Widget | Código e imagens antigas | mesmo | Não | Leitura |

**Não revisado:** iPhone físico, VoiceOver real, Android, Apple Watch, Siri, cadastro de e-mail com código, compra guardada, imagens de compartilhar, vídeos, gerencial e extensão.

## D. Achados

**Gravidade.** Crítica: afirma algo falso sobre dados da pessoa ou perde dados. Alta: pode levar a decisão errada, ou impede o uso por parte das pessoas. Média: atrapalha, mas há caminho. Baixa: acabamento.
**Tipo.** Comprovada: vista, medida ou lida no código. Hipótese: falta teste em aparelho. Oportunidade: melhoria, não erro.

### Críticos

| ID | Onde | Problema e impacto | Evidência | Tipo | Correção | Aceite | Referência |
|---|---|---|---|---|---|---|---|
| **C1** | L e T. Objetivo e vencimentos | A frase "Fica guardado só neste aparelho. A Mesa não recebe esses dados." aparece sempre. Com conta por e-mail, objetivos, valores e alertas vão para o servidor. É uma afirmação de privacidade falsa sobre dado financeiro. | `app/painel.js:3801`; `app-previa/painel.js:6242`, `7322`, `7434`. Lista enviada, com `spot-vencs`: `app/lib/spot-perfil.js:14`, `app-previa/lib/spot-perfil.js:16`. | Comprovada no código. Já estava na análise de 23/12 | Dois textos. Sem conta: "Fica guardado só neste aparelho." Com conta: "Guardado na sua conta, para voltar se você trocar de celular." Conferir também com a política de privacidade. | Teste automático abre a tela com e sem conta e confere a frase de cada caso. | `design-principles.md`, Responsabilidade |
| **C2** | L e T. "Já uso o app" | Entrar com o e-mail num celular que já respondeu a entrada mantém as respostas novas, e não os dados guardados na conta. Depois elas são enviadas por cima. | Condição em `app/lib/spot-perfil.js:120-121` e `app-previa/lib/spot-perfil.js:134-135`. | Condição relida no código. A perda foi reproduzida em 23/12 e **não foi repetida agora** | Se houver dados nos dois lados, perguntar qual manter antes de enviar qualquer coisa. | Teste com conta cheia e aparelho preenchido: nada é apagado sem escolha. | `design-principles.md`, Autonomia |

### Altos

| ID | Onde | Problema e impacto | Evidência | Tipo | Correção | Aceite | Referência |
|---|---|---|---|---|---|---|---|
| **A1** | T. Agora, queda da rede | "Ao vivo" segue verde e piscando por até 20 min sem taxa nova, embora a cotação se renove a cada 15 s. A hora ao lado fica parada, mas a palavra contradiz. | Simulado: sem rede, "ao vivo" aos 5 e aos 15 min; mudou aos 23. Limite em `painel.js:411-416`. Alerta usa 15 min: `painel.js:5557`. | Comprovada | Tirar "ao vivo" após 2 min sem taxa nova e escrever "Última taxa às 16h05". Aos 5 min, dizer "sem conexão". Os prazos são sugestão. | Cortar a rede: em até 2 min a palavra some. Fora do pregão nada muda. | `feedback.md › Best practices`; prazo é julgamento |
| **A2** | T. Mesa, "Fatos do dia" | Itens das 6h00, 7h01, 8h15, 8h38 e 8h55 mostram "dólar R$ 5,674", que é o primeiro preço das 9h. O app atribui ao horário um preço que não existia. | `valorEm` devolve o primeiro ponto quando o horário é anterior: `painel.js:2000-2006`; uso em `4513` e `4519`. Figura 4. A loja tem a mesma função (`app/painel.js:691`), sem conferência na tela. | Comprovada | Antes do primeiro ponto, não mostrar preço, ou mostrar "sexta fechou a 5,659". | Nenhum item anterior às 9h exibe preço do dia. Conferir as outras telas que usam `valorEm`. | Julgamento de design (exatidão) |
| **A3** | T. Agora e Objetivo | O alerta fora da escala aparece perto do preço. Na Agora, 5,600 fica no pé do gráfico, colado a 5,66. No Objetivo, "alerta ↓ 5,600" fica no **alto**, junto da linha de 5,720. | `painel.js:2045-2057`; `painel.js:7216-7224` e `painel.css:3886`. Figura 2. | Comprovada | Fora da escala, não desenhar linha. Pôr a etiqueta na borda do lado certo, com a distância: "Alerta 5,600 ↓ faltam 1,1%". | Alerta abaixo aparece embaixo; acima, em cima. Linha só quando está na escala. | `charts.md › Axes`; `charts.md › Descriptive content` |
| **A4** | T. Folha do alerta | Com os avisos desligados, a pessoa salva o alerta e só uma nota de 12 px, a 3,39:1, diz que o $pot avisa "com o app aberto". Não há botão para ligar ali. | `painel.js:5355`, `5429`. Figura 2. | Comprovada | Trocar a nota por uma linha visível antes de salvar: "Os avisos estão desligados. [Ligar avisos]". Depois de salvar, dizer o que vai acontecer. | Sem permissão, o botão aparece. Com permissão negada, o texto leva aos Ajustes. | `feedback.md › Best practices`; `accessibility.md › Vision` |
| **A5** | T. Carregando e sem dados do dia | Aparece a casca antiga: outro cabeçalho e abas que não existem mais (Checklist, Vem aí, Alertas), com letra de 10,5 px. Tocar nas abas não leva a nada. | `app-previa/index.html:24-42`. Figura 1. | Comprovada quando o arquivo do dia demora ou falha. A tela sem internet do iPhone é outra e está boa | Já abrir com o cabeçalho e as abas atuais, espaços reservados e a última cotação com a hora. No erro, manter essa tela com "Tentar de novo". | Com o arquivo do dia bloqueado, nenhuma aba antiga aparece e a última taxa tem hora. | `loading.md › Best practices` |
| **A6** | L, T e N | O tamanho de letra do iPhone não muda nada, e o zoom com os dedos está travado. Quem enxerga pouco não tem saída. | `font-size` em px; `maximum-scale=1` em `app-previa/index.html:7` e `ios/Spot/Navegador.swift:81-83`. Com 150% simulado, no Objetivo as abas cortam e na Agora "R$ 566.150" encosta em "desde 18/12". Figura 5. | Comprovada no código; o efeito foi simulado | Etapa 1: aceitar até 135% nos textos de leitura, com o cartão crescendo. Etapa 2: 200%. Não basta liberar o zoom. | Em 135% e 200%, nada corta nem se sobrepõe em SE e 393 px. | `accessibility.md › Vision` ("at least 200 percent"); `typography.md › Supporting Dynamic Type` |
| **A7** | T. Folhas claras e botões | Texto cinza e verde abaixo da meta em quase todas as folhas. O botão do WhatsApp fica em 2,87:1. | Medido na tela, valores na parte E. `painel.css:1725`, `1868`, `1910`, `2864`. | Comprovada | Trocar os cinco valores da tabela de mudanças. Se as folhas forem escuras na fase nova, usar os tokens novos direto. | Texto comum a 4,5:1 ou mais; negrito ou grande a 3:1 ou mais. | `accessibility.md › Vision` |

### Médios

| ID | Onde | Problema e impacto | Evidência | Tipo | Correção | Aceite | Referência |
|---|---|---|---|---|---|---|---|
| **M1** | T. Agora | Textos colados: "17h00última taxa recebida", "16h05sem conexão". | `painel.js:434` e `438` separam só para leitor de tela; `953` usa sem o "·". Figura 1. | Comprovada | Incluir " · " no texto. | Os dois estados com separador visível. | Julgamento de design |
| **M2** | T | Três menus que se cruzam: marca (7 itens), $pot (10) e "?" (4). Alertas, vencimentos e Falar com a Mesa estão em dois. | `painel.js:6440`, `8452`, `358`. Figura 3. | Comprovada | Manter o menu único da fase nova. O $pot conversa; não vira outro menu. | Cada destino tem um caminho principal. | `design-principles.md`, Simplicidade |
| **M3** | T e N | Nomes diferentes para a mesma coisa: Vencimentos, Meu objetivo e Plano; Vem aí e Agenda; Consultas, "Fechamentos e indicadores" e "Dados para consulta". | `painel.js:4521`, `4557`, `4978`, `6447-6448`. | Comprovada | Um nome por coisa: **Plano** (aba), **Objetivo** (o item), **Alerta**, **Agenda**, **Indicadores**. | Busca nos textos não acha os nomes antigos. | `writing.md › Best practices` |
| **M4** | T | O canto direito muda de função: na Agora abre o perfil; nas outras abas, a foto do Diego abre o contato. | Figuras 2 e 4. | Comprovada | Uma função fixa. Na fase nova, a foto do Diego abre o mesmo menu da marca: usar só para Falar com a Mesa, ou tirar. | O mesmo lugar faz a mesma coisa em toda aba. | `design-principles.md`, Familiaridade |
| **M5** | T. Mesa e Agenda | O $pot flutua sobre títulos e setas das listas. | Figura 4; no SE também. | Comprovada | Nas listas, encaixar o $pot no cabeçalho. | Nenhum texto ou seta coberto em SE, 393 e 430 px, em qualquer rolagem. | `layout.md › Visual hierarchy` |
| **M6** | T. Barra das abas | O texto da lista passa por trás e dá para ler junto com os nomes das abas. | `painel.css:3730`: fundo a 55%. Figura 4. | Comprovada no Chrome; conferir o desfoque no iPhone | Fundo a 88% ou mais, e um degradê atrás da barra. Sólido com "reduzir transparência". | Nenhuma palavra de trás legível durante a rolagem. | `color.md › Best practices`; Emil, seção 12 |
| **M7** | T. Agora | Semana, mês e ano ficam atrás do "?", que promete ajuda. A pessoa não descobre que existem. | `painel.js:358-368`. | Comprovada | Usar o seletor visível Hoje, Semana, Mês e Ano, como na fase nova. | Trocar de período com um toque, sem abrir menu. | Julgamento de design |
| **M8** | T. Folhas | O foco não entra na folha ao abrir, sai dela com Tab e Esc não fecha. | Teste de teclado na folha do alerta; `painel.js:5235-5255`. | Comprovada no teclado. Efeito no VoiceOver é hipótese | Levar o foco ao título, prender enquanto aberta, devolver ao botão ao fechar, aceitar Esc. | Tab não sai da folha; ao fechar, volta para "Alerta". | `accessibility.md › Mobility` |
| **M9** | T. Stories | Avançar depende de tocar à direita ou deslizar. Não há botão com nome para próxima ou anterior. | Botões expostos: Fechar, Voltar à Agora e Enviar. `painel.js:1345-1354`. | Comprovada; VoiceOver a testar | Dois botões transparentes nas bordas, com nome "Próxima" e "Anterior". | Dá para percorrer tudo só com foco e toque duplo. | `accessibility.md › Mobility`; `gestures.md › Custom gestures` |
| **M10** | T. Trocar de aba e fechar Stories | O gesto só é lido no fim. A tela não acompanha o dedo, e não dá para ver que vai mudar nem desistir no meio. | `painel.js:5026-5042`, `1350-1354`: só `touchstart` e `touchend`. | Comprovada | Nos Stories, acompanhar o dedo para baixo e voltar se soltar antes. Nas abas, tirar o gesto: o toque já resolve e ele disputa com carrosséis. | O conteúdo segue o dedo; soltar cedo cancela. | `gestures.md › Best practices`; Emil, seções 1 a 3 |
| **M11** | T | Itens da Mesa, abas, alerta e botões das folhas não reagem ao toque. | Em `painel.css` só alguns componentes têm `:active`; não há regra para `.me3-li`, `.ag4-al` nem abas da AG3. | Comprovada | Reação no toque: leve clareada nas linhas; escala 0,98 nos botões, em 100 ms. | Todo item tocável responde antes de soltar. | `buttons.md › Best practices`; Emil, seção 1 |
| **M12** | T. Agora | Áreas de toque abaixo de 44: "Acima da média" 14 px de altura, seta de notícias 37, $pot 43×38; nas outras abas foto do Diego 38, $pot 34×31, dia anterior e próximo 40×32. Fechar folha, 36. | Medido por toque real no ponto. "Acima da média" também fica abaixo do mínimo de 28. | Comprovada | Aumentar a área sem aumentar o desenho. | 44×44 nos controles principais; nunca menos de 28. | `accessibility.md › Mobility`; `buttons.md › Best practices` |
| **M13** | T e L | Verde quer dizer dólar caindo, botão, link, etapa feita e "ao vivo". Vermelho quer dizer alta, "agora" e "acima do esperado". | Parte E. Na Mesa, "Ver a sequência" é verde como a queda. | Comprovada | Ação em azul, como na fase nova. Verde e vermelho só para direção e resultado. | Nenhum botão ou link em verde, fora o do WhatsApp. | `color.md › Best practices` |
| **M14** | T. Agora | Dois preços para o mesmo momento: 5,662 no alto e 5,6615 na etiqueta. | Figura 2. | Comprovada | Três casas nos dois. | O valor do alto e o da etiqueta são iguais. | Julgamento de design |
| **M15** | T. Mês | Metade do quadro vazia, rótulos de 9,5 px a 3,36:1 e a data da PTAX em caixa-alta miúda. | `painel.js:3331`; Figura 3. | Comprovada | Rótulos a 12 px na cor secundária, gráfico ocupando o espaço, unidade por extenso. | Nenhum texto do gráfico abaixo de 11 px ou de 4,5:1. | `typography.md › Ensuring legibility`; `charting-data.md` |
| **M17** | L. Agora | Eixos com 10 px e 3,16:1; rodapé a 3,72:1. A etiqueta do alerta cobre as horas do gráfico. | `app/painel.css:88`. Figura 6. | Comprovada | Eixos a 12 px na cor `#A3AFC0`. Etiqueta fora das horas. | Texto do gráfico a 4,5:1 ou mais. | `accessibility.md › Vision` |
| **M18** | N. Topo | O preço principal aparece como "5,669", sem "R$". A fonte da cotação e o que ela representa também não aparecem. | `prova-v30.src.html:785`. Figura 7. | Comprovada no protótipo | "R$ 5,669". No menu ou ao tocar na taxa: "Dólar comercial à vista, referência. O preço da sua operação pode ser outro." | Unidade sempre junto do preço. | `charting-data.md`; julgamento de design |
| **M19** | N. Cartão do objetivo | "Seus USD 100.000 hoje **dariam** R$ 566.900" serve a quem recebe. Logo abaixo: "Você **pagaria**". | `prova-v30.src.html:908`, `1074`. Figura 7. | Comprovada | Quem paga: "USD 100.000 hoje custariam". Quem recebe: "hoje renderiam". | Verbo e lado combinam em viagem, pagamento e recebimento. | `writing.md › Best practices` |
| **M20** | N. Meu acompanhamento | "Minha previsão" é, na verdade, o preço que a pessoa espera. Bate com a regra do projeto de nunca falar em previsão de preço. | `prova-v30.src.html:796`, `1115`; `CLAUDE.md`. | Comprovada. O texto veio numa tela aprovada, então a troca é decisão do Diego | "Meu preço". | A palavra "previsão" não aparece ligada a preço. | Regra do projeto |
| **M21** | N. Mudar alerta | A mesma ação "Me avise nesse preço" é amarela na entrada e azul na Agora. | Figuras 7 e 8. | Comprovada | Azul nas duas. Amarelo fica para a linha e o preço do alerta. | Uma ação, uma cor. | `color.md › Best practices` |
| **M22** | N. Agora com quadro puxado | O quadro corta a leitura do dia e a linha das 17h; a fita de moedas entra com o primeiro item cortado. | Figura 7. | Comprovada em 393 px | O quadro para no fim de um bloco inteiro. Fita alinhada no primeiro item. | Em SE, 393 e 430 px, nenhuma linha cortada em repouso. | `layout.md › Visual hierarchy` |

M16 foi retirado na conferência: o app já usa o fechamento de cada dia no gráfico do Objetivo. A reta da figura 2 vem da conta fictícia, anotada na sexta e vista na segunda.

### Baixos

| ID | Onde | Problema e impacto | Evidência | Tipo | Correção | Aceite | Referência |
|---|---|---|---|---|---|---|---|
| **B1** | T | Com "reduzir movimento", o ponto de "ao vivo" ainda pulsa. | `painel.css:3693`, sem regra de redução. | Comprovada | Ponto parado. | Zero animações contínuas nesse modo. | `accessibility.md › Cognitive` |
| **B2** | T | Em repouso há 6 animações contínuas visíveis, 5 delas do $pot. | Contagem do navegador. | Oportunidade | Mexer só quando há novidade; descansar após 10 s. | Repouso com no máximo uma. | `motion.md › Best practices` |
| **B3** | T | Com processador 4 vezes mais lento, abrir Stories travou a tela por 748 ms; trocar de aba, de 75 a 339 ms por tarefa. | Medição no Chrome, uma vez. | Hipótese | Medir em iPhone antes de mexer. | Nenhuma espera percebida ao abrir. | Emil, `animation-performance` |
| **B4** | T. iPad e deitado | No iPad em pé a Agora usa uma coluna central e sobra o terço de baixo. Com o celular deitado, no navegador, a barra cobre o alerta. | Figura 9; `ios/project.yml:54`. | Comprovada no navegador. O app do iPhone não gira, então lá o caso deitado não acontece | Adotar as telas largas já aprovadas. | Sem conteúdo coberto. | `layout.md › Adaptability` |
| **B5** | Widget | Rótulos com 9, 9,5 e 10 pontos. | `ios/Compartilhado/VistasCotacao.swift:22`, `77`, `121`. | Comprovada no código | Mínimo de 11 e menos rótulos no pequeno. | Nenhum texto abaixo de 11 no widget. | `typography.md › Ensuring legibility` |
| **B6** | Widget médio | "Hoje, ao vivo" aparece sempre que o mercado está aberto, mas o widget não se atualiza o tempo todo. | `VistasCotacao.swift`, `Mercado.aberto()`. Figura 10. | Comprovada no código | "Hoje, até 11h13". | O widget nunca diz "ao vivo". | `widgets.md › Updating widget content` |
| **B7** | T | Cinco letras carregadas (Manrope, Inter e três Plex). | `painel.css:3-10`, `1063-1064`. | Comprovada | Manrope no app; serifa só nas peças de compartilhar. | O CSS da fase nova carrega uma família. | `typography.md › Conveying hierarchy` |
| **B8** | N | Falta resposta para "aumentar contraste" e "reduzir transparência". | Busca no protótipo: nenhuma regra. A versão de teste tem só contraste (`painel.css:4419`). | Comprovada | Duas regras curtas nos tokens. | Bordas visíveis e barra sólida nesses modos. | `color.md › Best practices`; Emil, seção 14 |

**Ponto a discutir, não erro:** "acima do esperado" em vermelho segue uma decisão do Diego de 16/12. O custo é que um dado bom fica vermelho: a confiança do consumidor europeu, melhor que o esperado, aparece como notícia ruim. Sugestão: deixar a cor só para a direção do dólar e usar texto com seta para a surpresa.

## E. Paleta de cores

![Paletas](revisao-ux-ui-apple/00-paletas.png)

**As cores que mudaram são estas.** O desenho novo, aprovado em 25/12, saiu do preto com verde e folhas creme para um **azul-marinho com azul de ação e amarelo de alerta**. A loja e a versão de teste revisada ainda têm as antigas.

### Desenho novo (N), tokens em `prova-v30.src.html:753`; alta e queda em `732-733`

Contraste sobre fundo `#0B1322`, quadro `#0F1A2C` e controle `#1A2840`, nessa ordem.

| Função | Token | Valor | Onde | Contraste | Avaliação |
|---|---|---|---|---|---|
| Fundo | `--b0`, `--b1` | `#0B1322` a `#060A13` | Todas as telas | | Manter |
| Superfície | `--s1` | `#0F1A2C` | Cartões, quadro | 1,07 contra o fundo | Manter; ver nota 1 |
| Superfície 2 | `--s2` | `#1A2840` | Controles, seleção | 1,18 contra o quadro | Manter |
| Texto principal | `--t` | `#F3F6FB` | Títulos, valores | 17,2 · 16,1 · 13,6 | Manter |
| Texto secundário | `--c` | `#A3AFC0` | Apoio | 8,4 · 7,9 · 6,7 | Manter |
| Texto auxiliar | `--c3` | `#7E8CA1` | Eixos, horas | 5,4 · 5,1 · **4,33** | Clarear |
| Ação | `--bt` | `#2F6BA8` | Botão, confirmação | Texto branco: 5,5 | Manter |
| Seleção | `--br` | `#6FA8DC` | Contorno do escolhido | 7,4 · 6,9 · 5,9 | Manter; usar também em links |
| Atenção | `--al` | `#EFC55E` | Linha e preço do alerta | 11,3 · 10,6 · 9,0; texto escuro em cima: 11,0 | Manter só para alerta |
| Alta | `--up` | `#EE7C7C` | ▲ e linha do gráfico | 6,9 · 6,5 · 5,5 | Manter |
| Queda | `--dn` | `#79D9A0` | ▼ e linha do gráfico | 10,8 · 10,2 · 8,6 | Manter |
| Bordas | `--ln` | `rgba(200,220,250,.1)` | Divisórias | Decorativa | Manter |
| Erro e desabilitado | não existem | | | | Criar |

### Versão de teste (T)

| Função | Valor | Onde | Contraste |
|---|---|---|---|
| Fundo | `#0E0F11` | `painel.css:3679` | |
| Cartão da Agora | `#101D2F` (`--ag4-azul`) | `4362` | |
| Barra das abas | `rgba(30,32,36,.55)` com desfoque | `3730` | Varia com o que passa atrás |
| Folhas claras | `#FBFAF7`, `#F1EEE8`, `#E9E6DF` | medidos na tela | |
| Texto na folha | `#7A766E` | `1725`, `1868` | **4,33** a **3,63** |
| Nota na folha | `#8C877E` | `1868` | **3,42** |
| Texto fraco no escuro | `#6F6F6C` (`--text-soft`) | `1072` | **3,80** no fundo; **3,36** no cartão |
| Botão | `#2FA866` com branco | `2676`, `3101` | **3,04** |
| WhatsApp | `#1FAF55` com branco | `1910` | **2,87** |
| Estado certo no menu | `#16884A` | `2864` | **4,32** |
| Estado pendente no menu | `#9A6A00` sobre `#FBF1D6` | menu, medido | **4,21** |
| Alta | `#FF6B6B`, `#FF5C5C`, `#FF8A8E`, `#F16C70` | `2496`, `3811`, `1268`, `390` | 5,1 ou mais |
| Queda | `#5EE0A0`, `#3DDC84`, `#3DDC97`, `#33C47C` | `3774`, `3731`, `3890`, `390` | 8,1 ou mais |
| Alerta | `#DDB23C`, `#F2C94C`, `#F5C542` | `4282`, `3886` | Passa |
| Ponto e gráfico do mês | `#4F86C6` | `1073` | Passa como traço; com número branco dentro, **3,78** |

A tabela de contraste da Apple pede 4,5:1 para texto até 17 pontos e 3:1 para texto a partir de 18 ou em negrito. Por ela, o botão verde passa raspando quando o texto é negrito, e o do WhatsApp não passa em nenhum caso. O CSS tem 390 cores diferentes escritas à mão. Por isso há quatro vermelhos e quatro verdes para a mesma ideia.

### Loja (L) e widget

- **Loja:** topo `#13223B`, fundo `#121212`, gráfico `#4F86C6`, alerta `#F5C542`, alta `#F16C70`, queda `#33C47C`. O problema é o cinza `#6F6F6C`, com 3,16:1 no topo azul.
- **Widget** (`VistasCotacao.swift:6-12`): fundo `#090B0D`, texto `#F2F2F0`, apagado `#A0A6AC` (8,0), ponto `#2F6BFF`, alta `#FF5C5C` (6,5), queda `#3DDC84` (11,1). Tudo passa, mas é a paleta antiga.
- **Tema claro:** não existe. Os três são sempre escuros. É uma escolha válida, e não precisa mudar agora.

### A paleta nova funciona?

**Sim, e é melhor que a anterior.** O azul-marinho dá seriedade sem ficar preto puro. Cada cor viva tem um trabalho: azul age, amarelo é alerta, vermelho e verde são direção do dólar. As quatro separam bem do fundo. O risco não é a paleta, é a **convivência**: Mesa, Agenda, folhas e Stories ainda têm as cores antigas. Se a Agora subir sozinha, o app vai parecer dois.

Nota 1: quadro e fundo quase se igualam (1,07). Funciona porque o espaço e a letra separam os blocos. Com "aumentar contraste", a borda precisa aparecer.

### Mudanças propostas

| O quê | De | Para | Componentes | Ganho |
|---|---|---|---|---|
| Texto auxiliar (N) | `#7E8CA1` | `#93A1B5` | Eixos, horas, datas | 4,33 para 5,63 no pior fundo |
| Botão "Me avise" da entrada (N) | `#EFC55E` | `#2F6BA8`, texto branco | Entrada, passo 3 | Uma cor por ação |
| Links (N) | sem token | `#6FA8DC` | "Ver a sequência" e afins | 6,9 no quadro |
| Erro (N, novo) | não existe | `#FFB4A2` com ícone e texto | Campo inválido, falha | Não confunde com alta |
| Desabilitado (N, novo) | não existe | texto `#7E8CA1` sobre `#1A2840`, sem sombra | Botões inativos | Papel definido |
| Texto da folha (T) | `#7A766E` | `#625E57` | Folhas claras | 3,63 para 5,17 no pior caso |
| Nota da folha (T) | `#8C877E` | `#6B675F` | Notas | 3,42 para 5,39 |
| Botão verde (T) | `#2FA866` | `#1F8049` | Botões das folhas | 3,04 para 4,95 |
| WhatsApp (T) | texto branco | texto `#06210F` | Falar com a Mesa | 2,87 para 5,94 |
| Certo no menu (T) | `#16884A` | `#137A42` | Menu | 4,32 para 5,17 |

As mudanças de T só valem se essas folhas continuarem no ar. Se as folhas forem refeitas em azul-marinho, pular direto para os tokens novos. O tom de erro é sugestão e precisa ser visto na prévia.

**Preservar:** o azul-marinho, o amarelo do alerta, os tons suaves de alta e queda, ▲ e ▼ junto da cor e a regra do Plano em que a cor segue o bolso da pessoa.

## F. Recomendações por tela

- **Agora.** Ordem certa na fase nova: preço, minha conta, por que mexeu, acompanhamento. Pôr "R$" no preço e acertar "custariam" e "renderiam". Quando o dólar sobe hoje mas a pessoa ainda ganha desde a data anotada, o topo fica vermelho e o cartão verde. O texto já explica com "que em 17/12"; manter essa data sempre visível.
- **Gráfico.** Seletor de período visível, três casas em todo lugar, alerta fora da escala só como etiqueta com a distância.
- **Mesa.** Dar título à tela e fechar o vão no alto. À tarde, o destaque ainda é "8h25 Boletim Focus"; ele devia passar para o fato mais recente ou mais forte do dia. Tirar o preço dos itens anteriores às 9h. Observações do Diego e notícias de terceiros merecem marcas diferentes na lista, porque hoje têm quase o mesmo peso.
- **Agenda.** É a tela mais clara das atuais. Trocar "Agenda · Vem aí" por "Agenda". Os resumos cortados com "…" escondem o número; mostrar resultado e esperado primeiro.
- **Objetivo e Plano.** Juntar valor, alerta e checklist como já está. "Menor preço" e "maior preço" precisam dizer desde quando.
- **Alerta.** Avisos ligados ou não, visível antes de salvar. Mostrar a distância até o preço em reais e em porcentagem.
- **Áudio.** Na fase nova, a tela cheia tem um vazio grande embaixo e o texto "Ler enquanto ouve" quase some. Subir o texto e dar contraste. O tempo total, "2:37", mede 3,58:1.
- **Stories.** Fechar e Enviar estão bem. Faltam os botões com nome e o movimento seguindo o dedo.
- **Entrada.** Três passos com nome e progresso funcionam bem, e todas as etapas têm saída. Só unificar a cor do botão.
- **Menu.** O menu único da fase nova, com o estado de cada item, é o caminho. Tirar os itens "Só nesta prova" ao montar.
- **$pot.** Boa assinatura do app. Fica mais forte falando quando há novidade e parado no resto do tempo.
- **Widget.** Hora sempre, "ao vivo" nunca. Levar a paleta nova junto com a próxima versão nativa.

## G. Plano de implementação

Esforço relativo: **P** pequeno e isolado, **M** mexe em várias telas, **G** muda a base.

| Ordem | O que entra | Achados | Esforço | Tipo | Depende de | Risco de quebrar |
|---|---|---|---|---|---|---|
| **1. O que o app afirma** | Privacidade, conta, "ao vivo", preço antes das 9h, textos colados | C1, C2, A1, A2, M1 | P, exceto C2 (M) | Local | OK do Diego nos textos; C1 e C2 também na loja | C2 é o maior: testar conta cheia, vazia e troca de celular |
| **2. Alerta confiável** | Posição, distância, "Ligar avisos" | A3, A4 | M | Local | Nada; fazer na base que ficar | Gráficos têm testes de colisão de etiqueta; rodar todos |
| **3. Antes de a Agora nova subir** | "R$", verbos, "Meu preço", cor do botão, tom auxiliar, quadro puxado | M18 a M22, parte de B8 | P | Local | Falar com quem está montando a Agora | Baixo, a tela ainda está em construção |
| **4. Base comum** | Tokens novos, casca de carregamento, folhas, foco, toque, transparência | A5, A7, M4, M6, M8, M11 a M13, B1, B7 | G | Estrutural | Etapa 3 aprovada | Alto: `painel.css` tem 398 KB e 176 `!important`. Migrar tela por tela |
| **5. Mesa e Agenda no visual novo** | Desenho no iPhone, nomes, $pot, menu único | M2, M3, M5, M7, M15 | G | Estrutural | Prévia aprovada em 390 px | Médio: Stories e imagens de compartilhar usam as mesmas peças |
| **6. Letra ampliada** | 135%, depois 200% | A6 | G | Estrutural | Etapas 4 e 5, para não refazer | Alto na Agora, que cabe numa tela só. Aceitar rolagem com letra grande |
| **7. Gestos, Stories, widget** | Movimento, botões, desempenho | M9, M10, B2 a B6 | M | Local; widget exige versão nova na loja | Teste em iPhone | Médio |

M14 e M17 entram na etapa em que a tela for tocada. Se a loja demorar a receber a fase nova, M17 vale um ajuste próprio.

Cada correção entra com teste em `ferramentas/qualidade.json`, como manda o `docs/QUALIDADE.md`. A mudança visual só sobe depois da prévia aprovada.

**Recomendação:** começar por C1, C2, A1 e A2. São de texto e de lógica, não esperam o visual novo, e C1 e C2 já afetam o público.

## H. Verificações e limites

| Verificação | Resultado |
|---|---|
| Instalação das duas skills | Concluída; lista em escopo de projeto; carregadas em sessão nova e nesta |
| App rodando no Chrome, tamanho de iPhone | L, T e N abertos; nenhum erro de página nas telas percorridas |
| Contraste | Medido no pixel de fundo real, incluindo transparências; valores da parte E calculados pela fórmula WCAG |
| Vazamento lateral | Nenhum nas telas medidas |
| Área de toque | Medida testando o toque ponto a ponto |
| Movimento reduzido | Agora: resta 1 animação contínua. Protótipo: nenhuma |
| Teclado | Foco visível na Agora; falha nas folhas (M8) |
| Queda de rede | "ao vivo" aos 5 e 15 min; "sem conexão" aos 23 |
| Segunda abertura sem internet, no navegador | Abriu com os dados guardados |
| Suíte `ferramentas/qualidade.py` | **Não rodada.** Nenhum arquivo do app mudou |

**Condições do teste.** As telas de T e L usam dados gravados de 21/12/2026, com o relógio em 16h05 e uma conta fictícia de US$ 100 mil. As telas são do app real, mas os valores não são do dia. A foto "Sem cotação" mostra "Fechou às 17h" às 16h05 por causa desse arquivo de teste, e isso não é achado. O protótipo tem dados de exemplo.

**Falta validar**

- iPhone real: VoiceOver, desfoque da barra, fluidez dos gestos, vibração, teclado sobre os campos e safe areas.
- A letra de 150% foi simulada no navegador, multiplicando os textos.
- Abas que faltam da loja e o segundo nível dos menus.
- Mesa e Agenda no visual novo, que ainda não existem no iPhone.
- A Agora nova depois de montada com dados reais.

## Capturas

Versões L e T: capturas do app rodando. N: capturas do protótipo aprovado.

1. ![Estados de dados](revisao-ux-ui-apple/01-estados-de-dados.jpg)
2. ![Alerta fora da escala](revisao-ux-ui-apple/02-alerta-fora-da-escala.jpg)
3. ![Três menus](revisao-ux-ui-apple/03-tres-menus.jpg)
4. ![Mesa, Agenda e Stories](revisao-ux-ui-apple/04-mesa-agenda-stories.jpg)
5. ![Letra ampliada](revisao-ux-ui-apple/05-letra-ampliada.jpg)
6. ![Loja](revisao-ux-ui-apple/06-loja.jpg)
7. ![Agora nova](revisao-ux-ui-apple/07-agora-nova.jpg)
8. ![Entrada, menu e áudio novos](revisao-ux-ui-apple/08-entrada-e-menu-novos.jpg)
9. ![Telas maiores](revisao-ux-ui-apple/09-telas-maiores.jpg)
10. ![Widget, imagens antigas](revisao-ux-ui-apple/10-widget-imagens-antigas.jpg)

## Referências

- Skill dickwu, com as Human Interface Guidelines da Apple: https://github.com/dickwu/apple-design-skill. Páginas consultadas, todas em `references/hig/`: `accessibility`, `buttons`, `charts`, `charting-data`, `color`, `dark-mode`, `feedback`, `gestures`, `layout`, `loading`, `motion`, `sheets`, `tab-bars`, `toolbars`, `typography`, `widgets` e `writing`. Os princípios de `design-principles` foram lidos no resumo da própria skill.
- Skill do Emil Kowalski: https://github.com/emilkowalski/skills e https://aiforui.dev/skills/apple-design
- Regras do projeto: `CLAUDE.md` e `docs/QUALIDADE.md`
