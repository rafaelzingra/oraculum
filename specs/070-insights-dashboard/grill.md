# Grill: Feature 070 - Insights Dashboard

**Feature Branch**: `spec/070-insights-dashboard`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 070, Guardrails), `specs/032-*`, `InsightsPage.tsx`, `services/insights.ts`, `services/dashboard.ts` (`summarizeSpent`), `DashboardPage.tsx`, `App.css` (`.month-selector`, `.insight-*`), `i18n/{pt,en}/insights.ts`, mocks `analises-celular.png` e `analises-computador.png`, testes `insights.spec.ts`, `spending-insights*.spec.ts`, `dashboard*.spec.ts`.

## Perguntas obrigatórias

- **Dependências reais**: 031, 032, 053, 062, 063 e 065 estão concluídas e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos**: nenhum. Sem API, banco, AWS ou Google; tudo sai de `GET /families/me/purchases`.

## Limites Já Documentados

- **D1 - Critical**: sem mudança de banco ou API; sem biblioteca de gráficos; sem tabelas de agregação.
- **D2 - Critical**: regra do "acima do usual" (032, Q6) não muda; sem tendência de preço, metas, previsão ou exportação.
- **D3 - Critical**: gráfico com uma cor, mês aberto mais forte, valor de cada mês também em texto; dois temas (046), dois idiomas (044), 360 px sem rolagem horizontal, `docs/ui-guidelines.md`.

## Questões Resolvidas

- **Q1 - Tocar numa categoria**: Decidido no modo autônomo (2026-12-24), revisar: opção A, não faz nada; a linha não é interativa. Alternativas: B) abrir os produtos da categoria (nova tela de detalhe, fica para depois).
- **Q2 - Biblioteca de gráficos**: Decidido no modo autônomo (2026-12-24), revisar: opção A, nenhuma; barras em HTML e CSS. Alternativas: B) biblioteca (peso no bundle e acessibilidade pior para uma barra simples).
- **Q3 - Janela dos 6 meses**: Decidido no modo autônomo (2026-12-24), revisar: opção A, termina no mês aberto (o mês aberto é sempre a última barra, em destaque); tocar numa barra abre o mês e a janela acompanha. Alternativas: B) janela fixa até o mês atual (mês antigo aberto não apareceria destacado).
- **Q4 - Quais meses entram na média por mês**: Decidido no modo autônomo (2026-12-24), revisar: opção A, os três meses mais recentes antes do mês aberto que têm compras, mesmo com meses vazios no meio; a mesma média vale para o cartão e para a linha do gráfico. Alternativas: B) só os três meses de calendário anteriores (um mês sem compras puxaria a média para baixo).
- **Q5 - Dia limite no mês em andamento**: Decidido no modo autônomo (2026-12-24), revisar: opção A, "mês em andamento" é o mês atual do aparelho; o limite é o dia de hoje, limitado ao tamanho do mês anterior (em 31 de dezembro compara com 1 a 30 de novembro). Mês aberto futuro não existe (a seta "Próximo mês" já para no último mês com compra ou no atual). Alternativas: B) comparar sempre o mês inteiro (mantém o problema do pedido).
- **Q6 - Diferença por categoria**: Decidido no modo autônomo (2026-12-24), revisar: opção A, em reais contra a mesma janela do mês anterior; categoria sem gasto na janela anterior mostra o valor inteiro como aumento; se o mês anterior não tem compras na janela, nenhuma categoria mostra diferença. Alternativas: B) em porcentagem (explode com valores pequenos).
- **Q7 - Quantos mercados**: Decidido no modo autônomo (2026-12-24), revisar: opção A, todos, ordenados por gasto (famílias têm poucos mercados). Alternativas: B) cinco e "Ver os outros" (mais um controle sem necessidade).
- **Q8 - "Produtos do mês" e empates**: Decidido no modo autônomo (2026-12-24), revisar: opção A, empate desfeito por nome e depois id, como já faz `mostFrequent`; o botão escolhido começa em "Mais comprados". Alternativas: B) lembrar a escolha entre meses (estado extra sem pedido).
- **Q9 - Compras quando mês anterior não tem compras**: Decidido no modo autônomo (2026-12-24), revisar: opção A, o cartão mostra a quantidade e o texto "sem compras no mês anterior", sem diferença. Alternativas: B) diferença contra zero (engana).
- **Q10 - Nome do cartão do Painel**: Decidido no modo autônomo (2026-12-24), revisar: opção A, o cartão "Gasto neste mês" do Painel chama a mesma função de comparação da Análises e o número da variação passa a ser o da comparação pelos mesmos dias; por isso o texto da variação também muda (em pt e en), para dizer a janela ("em relação a 1 a 24 de novembro" no mês em andamento, "em relação ao mês anterior" no resto). Alternativas: B) copiar a conta (as duas telas voltariam a discordar).

## Riscos

- **K1 - Minor**: testes de 032 (`insights.spec.ts`, `spending-insights*.spec.ts`) e do Painel (`dashboard*.spec.ts`) esperam os quatro cartões antigos e a variação do mês inteiro; devem ser ajustados sem enfraquecer o que verificam.
- **K2 - Minor**: seis barras com rótulo de mês em 360 px; usar a abreviação do mês (três letras, sem ano) e valor só no mês aberto e em texto para leitor de tela.
