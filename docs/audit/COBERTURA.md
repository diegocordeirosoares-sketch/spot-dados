# Matriz de cobertura · 13/12/2026

Legenda: ✅ testado com evidência · 🔍 revisado no código, sem teste prático · ❌ não testado (motivo ao lado).

## Telas e funções do app (web, 390 e 375 px)

| Área | Situação | Como |
|---|---|---|
| Agora (preço, variação, gráfico, $pot, Selic/Fed) | ✅ | teste-navegacao, teste-atualizado, teste-auditoria, teste-grafico-solta |
| Mesa (cartões, contraste, "hoje") | ✅ | teste-contraste (228 telas), teste-mesa, teste-auditoria |
| Checklist | ✅ | teste-navegacao, teste-falas |
| Vem aí (agenda) | ✅ | teste-navegacao |
| Alertas (criar, campo de taxa, disparo) | ✅ | teste-campo-taxa, teste-auditoria |
| Meu dólar | ✅ | teste-meu-dolar |
| Conta / topo / perfil | ✅ | teste-conta-topo, teste-perfil |
| Boas-vindas e tour | ✅ | teste-navegacao, teste-falas (teclado só revisado no código) |
| Falas do $pot | ✅ | teste-falas (390x844 e 375x667) |
| Imagens de compartilhar | 🔍 | teste antigo teste-texto-imagem quebra igual no main |
| Sem internet / internet lenta | ✅ | teste-auditoria (rotas simuladas) |
| Fim de semana e segunda cedo | ✅ | teste-auditoria (relógio simulado) |
| Fusos (São Paulo, Nova York, Tóquio) | ✅ | teste-auditoria |

## Regras de negócio

| Regra | Situação |
|---|---|
| Faixas ±0,30% / ±0,70% (inclusive) | ✅ teste-auditoria, inclusive os limites exatos |
| Dólar sobe = vermelho, cai = verde; Meu dólar pela posição do cliente | ✅ teste-meu-dolar (sem mudança) |
| Regra dos 3% contra cotação fora da curva | ✅ web; 🔍 iPhone |
| Trava do alerta ±20% | ✅ teste-campo-taxa |
| Regra de tom ("Fale com a Mesa…") | ✅ busca no código + trava automática dos textos |
| Sem previsão de preço | ✅ trava automática (teste-conferir-texto) |

## Servidor (Worker) e robôs

| Item | Situação |
|---|---|
| Login por código, ataques | ✅ teste-conta-ataques (8), teste-conta-servidor |
| Avisos web e APNs (montagem) | ✅ teste-apns (sem envio real) |
| /diag, limite de corpo | 🔍 |
| publicar_hoje.py, enviar_gerencial.py (trava) | ✅ teste-conferir-texto (27 casos, 84 textos reais sem falso alarme) |
| juros.py e calendário 2027 | ✅ conferido com os calendários oficiais do Fed e do BC |

## iPhone

| Item | Situação |
|---|---|
| Compila com as mudanças | ✅ GitHub Actions "App do iPhone", sucesso em 0571a06 e 7d3d3b8 |
| PrivacyInfo dentro do app compilado | ✅ conferido pelo CI |
| Ponte, links externos, inspetor | 🔍 |
| Tela no iPhone, widget, Siri | ❌ sem aparelho nem simulador interativo aqui |
| Avisos reais (APNs), "Abrir Ajustes" | ❌ precisa de iPhone físico |
| VoiceOver e letra grande (Dynamic Type) | ❌ precisa de iPhone |

## O que NÃO foi possível testar (e por quê)

1. **Site e servidor de produção:** a nuvem desta auditoria não alcança workers.dev nem foi autorizada a mexer em produção. Tudo foi testado em cópia local com respostas simuladas.
2. **Cloudflare KV real** (atrasos de gravação entre regiões): simulado em memória.
3. **iPhone real:** avisos, widget, Siri, VoiceOver, letra grande.
4. **App Store Connect:** etiquetas de privacidade da ficha (só você vê).
5. **Configurações do GitHub** (proteção de branch, ambiente "producao", segredos): sem acesso de administração.
6. **Roteiro da rotina diária:** fica fora do repositório.
7. **Gerencial:** revisado só na parte de segurança e na caixa de textos, não tela por tela.

## Testes que já falhavam antes (iguais no main e no branch)

teste-valor-e-fotos (6 falhas), teste-semana (1), teste-ponto-noticia (1); teste-alerta, teste-eeu e teste-texto-imagem param com erro nos dois. São testes antigos, escritos para telas que mudaram. teste-arraste e teste-fala oscilam (às vezes passam, às vezes não) nos dois.

## Como rodar antes de cada versão

Na raiz do repositório: `python3 -m http.server 8765` e depois
`node ferramentas/teste-navegacao.js`, `teste-falas.js`, `teste-contraste.js`, `teste-conta-topo.js`, `teste-atualizado.js`, `teste-campo-taxa.js`, `teste-grafico-solta.js`, `teste-meu-dolar.js`, **`teste-auditoria.js`**, mais **`node ferramentas/teste-conta-ataques.mjs`** e **`python3 ferramentas/teste-conferir-texto.py`**. Todos precisam dar 0 falhas.
