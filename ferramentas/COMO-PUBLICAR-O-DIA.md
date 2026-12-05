# Como a rotina da Agenda publica o dia no $pot

A extensão lê `hoje.json` deste repositório a cada minuto. Tudo que está nas abas Agora, O que mexeu, Vem aí e Consulta vem dele. Os textos e o áudio do Diego vêm de `diego.json`, pelo gerencial.

Ferramenta: `python3 publicar_hoje.py <comando>` (grava por git; precisa do repositório anexado com acesso de escrita).

## 6h27, junto com a Expectativa do dólar hoje
Monte a edição do dia num JSON no formato de `exemplo-hoje.json` e rode `publicar_hoje.py manha edicao.json`.
- `edicao.data`: hoje (AAAA-MM-DD). `edicao.status`: "live". `edicao.rotulo`: null.
- `cotacao`: fechamento de ontem em `fechamentoAnterior` e `valor` (até sair a primeira cotação do dia, use o fechamento de ontem e `observadoEm` do fechamento).
- `serie`: vazia de manhã (a cotação ao vivo do navegador do cliente desenha a linha). Pode pôr pontos com `ponto` ao longo do dia.
- `agenda`: TODOS os eventos do dia e dos próximos dias da semana que mexem com o dólar, com `id` curto (a1, a2...), `em` com fuso -03:00, `pais` (BR, US, CN, EU), `tipo` (payroll, inflacao, dados-eua, fed, copom, ptax, leilao, dado-br, outro), `titulo` curto, `descricao` com o efeito no câmbio em uma frase, `fonte`.
- `fechamento.itens`: dólar à vista (com mínima e máxima), PTAX dólar, PTAX euro, dólar futuro, Ibovespa, com fonte. `termometros.itens`: EWZ, EEM e DXY com `grupo: "agenda"`, depois os de fora. Item sem número: `valor: null` e `falta` com o motivo.
- `leitura.texto`: a leitura de mesa do dia em um parágrafo (sem números do modelo).
- `resumo`: uma frase do dia (aparece no News até sair o primeiro fato).
- `linhaDoTempo`: notícias da noite e da madrugada que mexem no câmbio, `tipo` "policy" ou "macro", com hora e fonte.
- `paraVoce` (opcional, em cada item da `agenda` e da `linhaDoTempo`): `{"paga": "...", "recebe": "..."}`, uma frase para quem paga em dólar (importador, remessa para fora) e uma para quem recebe (exportador). Aparece no botão "E eu com isso?" do app. Sem o campo, os itens da agenda usam um texto padrão do tipo de dado e as notícias ficam sem o botão. Sempre com "pode" e "tende a", sem previsão de preço.
- Regras do projeto: sem emojis, sem travessão, "pode", "tende a", nunca número de memória, fonte e horário em tudo.

## A cada resultado da agenda (junto com o texto de RESULTADO)
`publicar_hoje.py resultado --evento a3 --frase "−0,2% no mês, abaixo da projeção de +0,5%" --fonte IBGE`
- A frase é curta, sem o nome do dado (o título já aparece antes) e sem previsão. Vira o ponto no gráfico e o News daquele horário.
- Payroll pode levar também `--json '{"realizado": 180000, "consenso": 150000}'`; Fed e Copom `--json '{"taxa": "10,50%", "ajustePb": -25}'`; leilão `--json '{"etapa": "resultado", "modalidade": "linha", "aceito": 1500000000}'`.
- Em seguida, a cotação do momento: `publicar_hoje.py ponto --valor 5.612 --fonte InfoMoney`.

## Fato fora da agenda (leilão surpresa, decisão em Brasília)
`publicar_hoje.py fato --titulo "BC vende US$ 2 bilhões em leilão de linha" --tipo central_bank --fonte "Banco Central" --hora 10:30`
- Opcional: `--paga "Mais dólar no mercado tende a segurar a cotação, o que pode aliviar a sua conta."` e `--recebe "..."` para o "E eu com isso?" do app.

## 17h50, no fechamento
`publicar_hoje.py ponto --valor <fechamento> --fonte <fonte> --hora 17:00` e `publicar_hoje.py resumo --texto "<frase do filme do dia>"`.

## Foto da notícia (aba Mesa)

O cartão do dia na aba Mesa usa a foto guardada no fato. Só foto da Agência Brasil, com crédito "Fotógrafo/Agência Brasil"
(livre com crédito; parceiros e "direitos reservados" não). O script recusa outra origem e tenta guardar uma cópia em `fotos/`.

`publicar_hoje.py fato --titulo "..." --foto URL --credito "Fotógrafo/Agência Brasil" --foto-link URL_DA_MATERIA`
`publicar_hoje.py foto --id ID --url URL --credito "Fotógrafo/Agência Brasil" [--link URL_DA_MATERIA]`
