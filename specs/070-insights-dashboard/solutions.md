# Solutions: Feature 070 - Insights Dashboard

**Feature Branch**: `spec/070-insights-dashboard`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend: serviço de cálculo, marcação e CSS. Sem endpoint, banco, dependência ou serviço novo; contrato de API inalterado (continua `GET /families/me/purchases`, via `listPurchases`).

## Regras dos números

Em `services/insights.ts`, que o Painel já usa. Datas são `YYYY-MM-DD` de `purchase.date`; valores em centavos (`purchaseCents`).

- **Janela de comparação** (Q5): se `month === currentMonth()`, o corte é `min(dia de hoje, dias do mês anterior)` e a comparação soma, nos dois meses, só as compras com dia menor ou igual ao corte; caso contrário, os meses inteiros. A janela é devolvida com `partial: boolean` e `cutoffDay`, para o texto ("comparado a 1 a 24 de novembro" ou "comparado a novembro inteiro").
- **`cutoffDay` em mês fechado**: dias do mês anterior (a janela é o mês anterior inteiro, e `partial` é `false`).
- **Total do cartão de gasto**: o mês inteiro; a variação, a contagem de compras e o delta das categorias usam a janela (só diferem nos dias depois do corte, como 31 de dezembro ou compra com data futura). "Por compra" usa o mês inteiro.
- **"Igual"**: com variação ou diferença zero, o texto cita a janela: "Igual a 1 a {day} de {month}." no mês em andamento (`insights.same_window`) e "Igual ao mês anterior." em mês fechado.
- **Nota da "Média por mês"**: texto fixo ("dos meses fechados anteriores"), sem listar os meses usados; sem histórico, "Ainda sem histórico.".
- **Legenda do gráfico**: "Linha tracejada: média por mês, R$ ... Toque num mês para abrir." (sem a linha, só "Toque num mês para abrir.").
- **Variação**: `null` quando o mês anterior não tem compras na janela (ou soma 0); senão `round((total - anterior) * 100 / anterior)`, como hoje.
- **Compras**: contagem de compras do mês (na janela, no mês em andamento); diferença para a mesma janela anterior; `null` sem compras na janela anterior (Q9).
- **Por compra**: `round(total / compras)`; `null` sem compras.
- **Média por mês** (Q4): média, arredondada em centavos, dos totais mensais dos até três meses mais recentes antes de `month`, estritamente anteriores ao mês atual quando `month` é o atual e que têm compras (meses fechados); sem nenhum, `null`.
- **Seis meses** (Q3): `shiftMonth(month, -5..0)` com o total de cada um (0 sem compras); o último é o mês aberto (parcial se for o atual). Só devolvido se ao menos dois dos seis têm compras.
- **Categorias** (Q6): `shares` atual, com `deltaCents` contra a mesma janela anterior (`null` sem compras na janela anterior); as cinco primeiras e o resto atrás de "Ver as outras". O emoji vem do que já existe para categoria (050/062).
- **Mercados** (Q7): gasto, percentual, número de compras e média por compra (`round(cents / compras)`).
- **Produtos** (Q8): por produto do mês, `purchases` (compras em que aparece) e `cents` (soma dos itens); duas listas de cinco, ordenadas por contagem ou gasto, empate por nome e id.
- **Acima do costume**: `buildAboveUsual` sem mudança.
- **Painel** (Q10): `summarizeSpent(..., now = new Date())` (`services/dashboard.ts`) passa a chamar a mesma função de comparação. `SpentSummary` ganha `partial: boolean` e `cutoffDay: number`, e o texto `dashboard.vs_previous` é trocado em pt e en por duas chaves (a T004 adiciona as novas, migra o `variationNote` de `DashboardPage.tsx` para elas e mantém a antiga só porque o `InsightsPage.tsx` ainda a usa; a T005 remove a antiga no mesmo commit em que reescreve o cartão de gasto, para o `tsc` não quebrar): "{percent}% em relação a 1 a {day} de {month}" (mês em andamento) e "{percent}% em relação ao mês anterior" (mês fechado), mais o equivalente em inglês.
- **Data de referência**: a função de comparação, `buildInsights` e `summarizeSpent` recebem `now: Date` (padrão `new Date()`), no padrão de `currentMonth`; `currentMonth` e o "dia de hoje" saem dele. Nos testes de serviço passa-se a data; no Playwright, `page.clock.setFixedTime` (24 de dezembro, e 31 de dezembro nos casos de borda) antes de abrir a tela.
- O tipo `Insights` perde `topProduct` e `topMarket` e ganha os campos acima; remover os usos antigos (Grep) e as chaves `insights.top_*` de pt e en.

## Tela

`InsightsPage.tsx`, em blocos pequenos no mesmo arquivo ou em `components/` se passar de cerca de 150 linhas:

- **Troca de mês**: `.month-selector` em `display: flex`, sem quebra; botões de seta só com símbolo e `aria-label` ("Mês anterior", "Próximo mês", chaves já existentes); nome do mês central com `min-width: 0`, `white-space: nowrap` e `text-overflow: ellipsis`; alvos de 44 px. Cabe em 360 px nos dois idiomas. Medida (SC-001): em 360 × 740, a altura da troca de mês mais a grade 2 por 2 é no máximo 296 px (40% de 740), conferida em Playwright com `boundingBox`.
- **Resumo**: `.insight-cards` em grade 2 por 2 até 1023 px e uma linha de quatro acima disso (com o menu lateral, 768 px não comporta quatro cartões; mesmo corte do Painel); cartão baixo (rótulo, valor, uma nota curta), como os cartões do Painel (065).
- **Gráfico**: `<ol>` com seis `<li>`, cada um um `<button>` com `aria-label` com mês por extenso e valor, `aria-current="true"` no mês aberto; barras com altura em porcentagem do maior valor; mês aberto com cor mais forte e valor visível em texto (os outros mostram só a abreviação do mês, K2); linha tracejada da média posicionada na mesma escala, com legenda em texto ("Média por mês R$ ..."). Barra com valor 0 tem altura mínima visível e o texto "R$ 0,00" no rótulo.
- **Listas**: categorias, mercados e produtos como linhas com barra de proporção (`.insight-bar` atual), sem cartão por linha; "Ver as outras" é um botão com `aria-expanded`. "Mais comprados" e "Maior gasto" são dois botões com `aria-pressed` (borda e peso, não só cor).
- Textos novos em `i18n/{pt,en}/insights.ts` com paridade; nenhum literal no código (`no-literal-text`).

## Testes

- Unitários/Playwright de serviço: janela parcial em 24 de dezembro (compara 1 a 24 de novembro), mês fechado inteiro, 31 de dezembro contra novembro de 30 dias, mês anterior sem compras, média com 0, 1 e 3 meses (e com meses vazios no meio), gráfico com 1 e 2 meses, empates de produtos.
- Playwright em 360 × 740, 768 e 1440 px, nos dois temas e idiomas: troca de mês em uma linha (altura única), grade 2 por 2, sem rolagem horizontal, toque numa barra troca o mês, "Ver as outras", alternância dos produtos, teclado e `aria-label` das setas e das barras.
- Painel e Análises mostram a mesma variação com as mesmas compras.
- Ajustar, sem enfraquecer, `insights.spec.ts`, `spending-insights*.spec.ts`, `dashboard*.spec.ts`, `dark-theme.spec.ts`, `interface-review.spec.ts` e demais que usem os cartões antigos (Grep por `insights.top_`, `.insight-card`, `Gasto neste mês`).
- Paridade pt/en, `no-literal-text`, `tsc` e lint.
