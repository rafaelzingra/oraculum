# Solutions: Feature 063 - Remove Price Trends

**Feature Branch**: `spec/063-remove-price-trends`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Remoção pura no frontend. Sem endpoint, migration, dependência nem contrato novo; o contrato de compras e o de produtos ficam como estão.

## Remoção

- `services/insights.ts`: apagar o tipo `Trend`, o campo `trends` de `Insights`, `buildTrends`, `TREND_LIMIT` e a chamada em `buildInsights`. Se algum auxiliar usado só por ela (importação, constante, função) ficar sem referência, apagar também; os usados por `aboveUsual`, categorias e mercados ficam.
- `pages/InsightsPage.tsx`: apagar o `Panel` "Tendências de preço" (`insights.trends`, `no_trends`, `trend_*`). Remover importações que ficarem sem uso (por exemplo `formatCents`, se só ele usava).
- `i18n/pt/insights.ts` e `i18n/en/insights.ts`: apagar `insights.trends`, `insights.no_trends`, `insights.trend_increased`, `insights.trend_reduced`, `insights.trend_stable` e `insights.trend_range`.
- `tests/insights.spec.ts`: apagar os testes de tendência (limiar de 2%, comparação com a compra anterior, limite de cinco) e ajustar fixtures que só existiam para eles.

## Layout

O painel "Comprado acima do usual" fica sozinho na última seção. `.insight-sections` tem duas colunas a partir da largura de tablet e deixaria uma metade vazia: a seção ganha um modificador de uma coluna (por exemplo `insight-sections--single`, `grid-template-columns: minmax(0, 1fr)`) em `App.css`, ou o painel sai do contêiner de grade; vale o que não alterar o espaçamento entre as seções. O bloco de categorias e mercados, em duas colunas, não muda.

## Testes

- Unitário: `buildInsights` não expõe `trends`; os demais campos mantêm os valores (os testes existentes dos outros blocos seguem verdes).
- Playwright: Análises com o mesmo produto em dois meses a preços diferentes não mostra "Tendências de preço" nem "Price trends"; "Comprado acima do usual" ocupa a largura da seção em 1440 px (sem painel vizinho) e em 360 px não há rolagem horizontal.
- Estáticos: `tsc`, lint, paridade pt/en e `no-literal-text` verdes; busca por `trend` em `frontend/src` e `frontend/tests` sem resultado ligado a preço.
