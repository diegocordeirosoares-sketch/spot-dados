# Regras do projeto $pot (spot-dados)

Leia **docs/QUALIDADE.md** antes de mudar qualquer coisa. Resumo obrigatório:

- Nada entra no `main` com a verificação **Qualidade** vermelha. Rode `python3 ferramentas/qualidade.py` (ou veja o GitHub Actions do branch) e mostre a saída; nunca diga que passou sem ela.
- Todo erro corrigido ganha um teste em `ferramentas/qualidade.json`. Função nova entra com teste. Nenhum teste sai ou fica mais frouxo sem o OK do Diego.
- A trava de tom tem três cópias (`ferramentas/conferir_texto.py`, `app/lib/dados.js`, `worker/src/trava.js`); mudou uma, mude as três (`ferramentas/teste-trava-sincronia.mjs` confere).
- Tom: nunca "feche o câmbio", nunca citar produto (ACC, ACE, NDF), tarifa ou prazo (D+n), nunca previsão de preço. O certo é "Fale com a Mesa para assessorar você na sua operação".
- Dólar subindo vermelho, caindo verde (no Meu dólar a cor segue o bolso de quem anotou). Faixas do $pot: ±0,30% e ±0,70%.
- Imagens de compartilhar (Stories/feed): nada repete a capa, nenhuma tela só com título ou frase solta, menos telas possível, blocos inteiros por tela. Regra completa em docs/QUALIDADE.md ("Distribuição das telas"); `ferramentas/teste-distribuicao-telas.js` confere.
- Mudança visual só vai ao ar depois de o Diego aprovar a prévia (imagem do iPhone, 390 px).
- Nunca publicar (site, servidor, TestFlight, loja) sem o OK do Diego. Nunca colocar segredo, e-mail ou dado pessoal no repositório (ele é público).
