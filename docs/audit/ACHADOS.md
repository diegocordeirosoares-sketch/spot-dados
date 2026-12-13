# Achados da auditoria · 13/12/2026

Classificação: **P0** dado errado na tela ou ação errada para o cliente · **P1** alto (trava, segurança, exigência da Apple, regra de tom) · **P2** médio · **P3** baixo.
"Confirmado" = reproduzido com teste no main 59115a7. "Risco" = encontrado lendo o código, sem reprodução prática.
Arquivos de teste citados ficam em `ferramentas/`. Provas: `docs/audit/evidencias/`.

## P0

### P0-01 · Segunda de manhã: variação sobre o dia errado, às vezes com sinal trocado (confirmado)
- **Onde:** `app/web.js` (buscar, base da variação) e `app/painel.js` (refDia, linhaAtualizado).
- **Como reproduzir:** segunda antes de a rotina publicar a edição do dia; `hoje.json` ainda é a edição de sexta, com `fechamentoAnterior` de quinta.
- **Prova (antes):** "alta de 0,20% sobre quinta" com AwesomeAPI; só com o servidor: "queda de 0,35% sobre quinta" quando o certo era "alta de 0,20% sobre sexta".
- **Causa:** o app usava o fechamento anterior da edição sem conferir se a edição era de hoje.
- **Impacto:** cliente via direção do dólar invertida no início da semana.
- **Correção:** quando a edição não é de hoje, a base passa a ser o fechamento da própria edição (sexta) e o rótulo acompanha; o $pot não fala do fechamento de quinta antes da abertura.
- **Teste:** `teste-auditoria.js` casos "segunda com AwesomeAPI", "segunda só com o servidor", "segunda: o $pot não fala do fechamento de quinta". **Resultado:** falhava no main, passa no branch.

### P0-02 · Alerta de preço disparado ou apagado com cotação velha (confirmado)
- **Onde:** `app/painel.js` (conferirAlertas).
- **Reproduzir:** fontes ao vivo caem às 14h01; última taxa recebida foi 5,747 às 9h04; cliente tem alerta "abaixo de 5,76".
- **Prova (antes):** o alerta disparava (e era removido) com o valor das 9h04.
- **Causa:** a checagem usava a última cotação guardada, sem olhar a idade.
- **Impacto:** cliente recebe aviso falso e perde o alerta que tinha criado.
- **Correção:** só confere alerta com cotação ao vivo de menos de 15 minutos, usando a hora real da cotação.
- **Teste:** `teste-auditoria.js` "fontes caem às 14h01: o alerta continua". **Resultado:** falhava, passa.

## P1

| ID | Onde | O que acontecia (prova) | Causa | Impacto | Correção | Teste | Resultado |
|---|---|---|---|---|---|---|---|
| P1-01 | app/web.js | Com a fonte presa, o preço nunca aparecia (teste mediu 6,1 s e seguia esperando) | pedidos sem prazo; tela esperava todos | app parece quebrado em rede ruim | prazo em cada pedido (buscarJSON), cache em 2,5 s, aviso "Não consegui carregar… Vou tentar de novo sozinho" + botão, nova tentativa a cada 15 s | teste-auditoria "AwesomeAPI presa", "hoje.json sem cotacao" | corrigido, passa |
| P1-02 | app/web.js, lib/dados.js | Primeira abertura sem internet mostrava "Foto de 02/12, demonstração" como dado do dia | dado de exemplo usado como reserva | informação velha apresentada como atual | reserva só com dado guardado do próprio dia; senão, aviso claro | teste-auditoria "primeira abertura sem hoje.json" | corrigido, passa |
| P1-03 | app/lib/spot-roda.js | Boas-vindas só funcionava com toque; leitor de tela e teclado não avançavam | $pot e roda sem papel de botão | acessibilidade (VoiceOver) | role=button, tabindex, rótulo "Começar", Enter/Espaço na roda | revisão de código (sem teste automático de teclado) | corrigido, não testado com VoiceOver |
| P1-04 | app/lib/avisos.js, ios/Spot/Navegador.swift | No iPhone, quem negou avisos uma vez ficava "bloqueado" para sempre, mesmo liberando depois | marca local nunca limpa | cliente não recebe avisos | o app pergunta ao iPhone o estado real; botão "Abrir Ajustes" | revisão de código + prévia 4 (sem iPhone real) | corrigido, não testado em aparelho |
| P1-05 | worker/src/conta.js | 5 de 8 ataques ao login funcionavam (ex.: muitos códigos em paralelo) | contador só no armazenamento lento (KV) | código de 6 dígitos adivinhável | contador em memória por e-mail, 10 erros/hora, zera com código novo; freio Cloudflare opcional | teste-conta-ataques.mjs | corrigido (freio Cloudflare pendente, ver P2-15) |
| P1-06 | ios/ | App e widget sem PrivacyInfo.xcprivacy | arquivo não existia | Apple pode recusar próximo envio | manifestos criados; CI confere que estão no app compilado | CI "App do iPhone" sucesso | corrigido |
| P1-07 | ferramentas/juros.py | Robô olhava a taxa do Fed no dia da decisão; ela sai no dia útil seguinte | janela curta | Fed desatualizado no topo | olha até 5 dias depois de cada decisão; calendário 2027 conferido no site do Fed e do BC | teste manual da função | corrigido |
| P1-08 | app/painel.js, spot-roda.js | Textos com NDF, "D+", "tarifa", "proteger" e "fechar câmbio" | textos antigos | quebra a regra de tom (risco de denúncia) | textos trocados por "Fale com a Mesa para assessorar você na sua operação" | busca no código + teste-falas | corrigido |
| P1-09 | worker/src/index.js | Avisos (push) com emoji no título | título montado com emoji | fora do padrão aprovado | emoji retirado no servidor | teste-apns | corrigido |
| P1-10 | ferramentas/publicar_hoje.py, enviar_gerencial.py | Texto da rotina com previsão ("vai subir"), produto ou tarifa ia ao ar direto (autoPublicar) | sem trava de conteúdo | texto proibido publicado | trava `conferir_texto.py`: barra e manda para a caixa com o motivo | teste-conferir-texto.py | corrigido, 0 falso alarme em 84 textos reais |
| P1-11 | mesma trava | Texto dizia "dólar em queda" com o dólar subindo | sem conferência com o número real | texto contradiz a tela | trava compara direção e % com a cotação do dia (tolerância 0,06 ponto) | teste-conferir-texto.py | corrigido |
| P1-12 | app/web.js, painel.js | Achado da 2ª auditoria: no fim de semana o app perdia o fechamento real de sexta | regra "só dado de hoje" | fim de semana sem preço certo | aceita o último dia útil e mostra "Fechou às 17h, de sexta" | teste-auditoria "sábado" + prévia 3 | corrigido, passa |

## P2

| ID | Onde | Problema | Correção | Teste | Situação |
|---|---|---|---|---|---|
| P2-01 | lib/spot-logica.js | 0,30% e 0,70% caíam na faixa errada por ruído de conta (26 erros) e números como 0,304% apareciam "0,30%" | arredonda antes de classificar; mostra 3 casas só quando precisa | teste-auditoria "faixas" | corrigido |
| P2-02 | painel.js | Sábado: Mesa chamava sexta de "hoje" e "Dólar agora" | exige data de hoje | teste-auditoria "sábado" | corrigido |
| P2-03 | web.js | hoje.json sem cotação deixava a Agora em branco | validação da edição | teste-auditoria "hoje.json sem cotacao" | corrigido |
| P2-04 | web.js | Cotação "abc" virava "Dado indisponível" na tela | rejeita valor inválido e fica com a edição | teste-auditoria | corrigido |
| P2-05 | web.js | Cotação de 2 dias atrás aparecia como "Atualizado às" | só aceita hoje ou o último dia útil | teste-auditoria | corrigido |
| P2-06 | painel.js | Conexão caída no pregão mostrava "Atualizado às" | "Última taxa às HHhMM · sem conexão" | teste-auditoria + prévia 2 | corrigido |
| P2-07 | ios/Compartilhado | Widget mostrava só a hora, mesmo com cotação de outro dia | mostra a data quando não é hoje | só compilação | corrigido, não visto em aparelho |
| P2-08 | ios/Compartilhado/Cotacao.swift | Regra dos 3% podia congelar o widget com valor antigo; aceitava valor absurdo | regra só com dado de até 3 dias; recusa acima de 20 | só compilação | corrigido |
| P2-09 | worker/src/index.js | /diag mostrava detalhes internos a qualquer um | só com cabeçalho e segredo DIAG_TOKEN | revisão | corrigido (segredo pendente, ver LANCAMENTO) |
| P2-10 | worker/src/index.js | Corpo do pedido sem limite de tamanho | limite | revisão | corrigido |
| P2-11 | ios/Spot/Navegador.swift | Ponte aceitava quadros internos e abria qualquer esquema de link | só quadro principal do domínio; lista de esquemas | só compilação | corrigido |
| P2-12 | worker/src/conta.js | "Passe" continuava valendo depois de apagar a conta | passe guarda a data de criação da conta | teste-conta-ataques, teste-conta-servidor | corrigido |
| P2-13 | painel.js | Selo do resultado (ex.: "acima") contradizia a frase | selo segue a frase | revisão de código | corrigido |
| P2-14 | gerencial/ | Gerencial no mesmo endereço do app guarda a chave do GitHub | mover para subdomínio próprio | – | **pendente, decisão sua** |
| P2-15 | worker/wrangler.toml | Limite de login entre servidores diferentes depende do freio da Cloudflare | código pronto (LIMITE_ENTRAR) | – | **pendente, configuração** |
| P2-16 | painel.js | Abertura de Nova York fixa, sem horário de verão | calcula 11h30 ou 10h30 de Brasília | revisão de código | corrigido |
| P2-17 | publicar_hoje.py | Fechamento anterior diferente da edição anterior passava sem aviso | aviso acima de 0,1% | teste manual | corrigido |
| P2-18 | web.js, painel.js | Selic/Fed sumiam sem internet; erro se faltasse um dos dois | guarda juros.json; confere campos | revisão de código | corrigido |

## P3

| ID | Problema | Correção | Situação |
|---|---|---|---|
| P3-01 | Inspetor de página ligado na versão da loja (iOS) | só em compilação de teste | corrigido |
| P3-02 | Política de privacidade sem citar o app do iPhone | atualizada em 13/12 | corrigido |
| P3-03 | Português: "Reúne-se", "chegar a", "chegou ao seu alerta", "antes de ele sair" | corrigido | corrigido |
| P3-04 | Explicações imprecisas (Selic "fortalece", swap, "o real tende a se fortalecer") | reescritas | corrigido |
| P3-05 | Composição do CMN errada | corrigida | corrigido |
| P3-06 | Push de alerta pouco claro | "Passou do seu alerta de R$ X" / "Ficou abaixo do seu alerta de R$ X" | corrigido |
| P3-07 | Travessão e emoji nos títulos publicados | limpeza automática ao publicar | corrigido |
| P3-08 | Fim de semana dizia "sem a de hoje" | retirado no sábado e domingo | corrigido |
| P3-09 | Roda de opções sem teclado | tabindex e teclas | corrigido |
| P3-10 | Hedge aparece na lista de "leis" com frase de produto | proposta de texto | **pendente, decisão sua** |
| P3-11 | "Spot" e "$pot" misturados nos textos de WhatsApp e e-mail | padronizar | **pendente, decisão sua** |
| P3-12 | Selo do resultado usa verde = melhor, enquanto o app usa vermelho = dólar subindo | escolher a regra | **pendente, decisão sua** |
| P3-13 | 6 testes antigos desatualizados falham igual no main (valor-e-fotos, semana, ponto-noticia, alerta, eeu, texto-imagem) | atualizar ou aposentar | **pendente** |
| P3-14 | painel.js com 448 KB num arquivo só, 6 relógios internos | dividir aos poucos (arquitetura) | **pendente, recomendação** |
