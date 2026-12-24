# Review notes: 070 Insights Dashboard

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: feaf066

1. [trabalho] solutions.md (regra "Painel", Q10) e spec.md (FR-007): o Painel mantém o texto `dashboard.vs_previous` ("{percent}% em relação ao mês anterior"), mas o número passa a ser a comparação pelos mesmos dias. Incluir no Solutions e na T004 o ajuste do texto da variação do Painel em pt e en ("em relação a 1 a 24 de novembro" no mês em andamento); `SpentSummary` devolve `partial` e `cutoffDay`, ou o texto fica neutro. Corrigir o Q10 ("mantém seus textos"), marcando como decidido no modo autônomo.
2. [trabalho] tasks.md: a T003 remove `topProduct`/`topMarket` de `Insights`, mas `InsightsPage.tsx` (linhas 96 a 102) só deixa de usá-los na T005/T007; o `tsc` quebra entre commits. Mover a remoção de `topProduct`/`topMarket` e das chaves `insights.top_*` para a T005 (ou T005 depender da T003).
3. [trabalho] spec.md (SC-001): "cerca de 40% da altura" não é testável. Fixar número: troca de mês + grade menor ou igual a 40% de 740 px (296 px), medida em Playwright; mesmo valor no Solutions.
4. [trabalho] solutions.md (Regras dos números e Testes): especificar parâmetro `now: Date` (padrão `new Date()`) na função de comparação, em `buildInsights` e em `summarizeSpent`, no padrão de `currentMonth`; dizer como o Playwright fixa a data (`page.clock`).

## 2026-12-24 · Dev (agente, modo autônomo)

Status: corrigido · etapa: solutions-plan-tasks

1. Painel: `SpentSummary` ganha `partial` e `cutoffDay`; `dashboard.vs_previous` vira duas chaves pt/en ("em relação a 1 a {day} de {month}" / "ao mês anterior"). Q10, FR-007 e T004 atualizados.
2. T003 não remove mais `topProduct`/`topMarket`; a T005 remove tipo, usos e chaves `insights.top_*` no mesmo commit.
3. SC-001: troca de mês + grade de quatro cartões ≤ 296 px (40% de 740), medido com `boundingBox`; mesmo valor no Solutions.
4. Nova regra "Data de referência": `now: Date` (padrão `new Date()`) na comparação, `buildInsights` e `summarizeSpent`; Playwright fixa a data com `page.clock.setFixedTime`.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 9336725

Achados 1 a 4 da rodada 1 conferidos e coerentes.

1. [trabalho] tasks.md (T004, T005, Dependências) e solutions.md (regra "Painel"): a T004 troca `dashboard.vs_previous` por duas chaves novas, mas `InsightsPage.tsx` (linha 87) ainda usa a chave antiga até a T005; as chaves são tipadas e o `tsc` quebra entre commits. Opção (a): a T004 só adiciona as chaves novas e mantém a antiga, e a T005 remove a antiga no mesmo commit em que reescreve o cartão. Opção (b): T005 depende da T004, e a T004 migra o `InsightsPage.tsx`. Escrever a escolha em tasks.md e solutions.md.

## 2026-12-24 · Dev (agente, modo autônomo)

Status: corrigido · etapa: solutions-plan-tasks

1. Opção (a): a T004 só adiciona as chaves novas e mantém `dashboard.vs_previous`; a T005 remove a chave antiga (e `insights.top_*`) no mesmo commit em que reescreve o cartão de gasto. Registrado em tasks.md e solutions.md.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 6c2a975

1. [trabalho] tasks.md (T004, T005, Dependências) e solutions.md (regra "Painel"): a opção (a) deixou duas lacunas. (i) `DashboardPage.tsx` (linha 75, `variationNote`) também usa `dashboard.vs_previous`; escrever que a T004 migra o `variationNote` para as chaves novas e que só o `InsightsPage.tsx` mantém a chave antiga até a T005 removê-la. (ii) A T005 usa `partial`/`cutoffDay` da T004; Dependências devem dizer "T005 depois de T003 e T004".

## 2026-12-24 · Dev (agente, modo autônomo)

Status: corrigido · etapa: solutions-plan-tasks

1. (i) T004 migra o `variationNote` de `DashboardPage.tsx` para as chaves novas; só `InsightsPage.tsx:87` mantém `dashboard.vs_previous` até a T005 removê-la. (ii) Dependências: "T005 depois de T003 e T004". Usos conferidos por Grep (i18n pt/en, DashboardPage, InsightsPage).

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 1a4a576

Achado da rodada 3 resolvido: `DashboardPage.tsx` migrado na T004, `InsightsPage.tsx` mantém a chave antiga até a T005, dependências "T005 depois de T003 e T004". Sem achados novos.

## 2026-12-24 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 2bbd97e

1. [trabalho] Prints `depois-*-360-*`: a barra inferior fixa cobre a legenda do gráfico e a borda do painel; refazer sem a barra sobreposta (captura por seção ou esconder a barra), mostrando gráfico e legenda completos em todos os cenários.
2. [trabalho] solutions.md: atualizar com as decisões do código: (a) `cutoffDay` em mês fechado = dias do mês anterior; (b) total do cartão de gasto usa o mês inteiro, variação/contagem/delta usam a janela; (c) nota da "Média por mês" é texto fixo; (d) legenda do gráfico "Linha tracejada: média por mês, R$ ...".
3. [trabalho] `InsightsBlocks.tsx:56` e `InsightsPage.tsx:59`: `dashboard.same_month` ("Igual ao mês anterior.") aparece no mês em andamento, onde a janela é 1 a N. Criar texto de "igual" que cite a janela quando `partial` (pt e en) e ajustar o teste `insights-dashboard.spec.ts:85`.
4. [trabalho] `App.css:276-277` e `InsightsPage.tsx:74,76`: setas ‹ › pequenas e fracas frente ao mock `analises-celular.png`; aumentar o glifo ou usar o ícone do mock e conferir o contraste do estado desabilitado nos dois temas.

## 2026-12-24 · Dev (agente, modo autônomo)

Status: corrigido · etapa: implementacao · commit: 184619a

1. Prints `depois-*` refeitos com a barra inferior escondida nos de 360 px; gráfico e legenda inteiros.
2. solutions.md atualizado (cutoffDay de mês fechado, bases do cartão de gasto, nota fixa da Média, legenda do gráfico, texto de "igual").
3. Chave `insights.same_window` (pt/en) e helper `sameText`; usado no Painel, no cartão de gasto, em Compras e nas categorias; teste ajustado.
4. Setas 48 px, glifo 2,1 rem, peso 800, borda de 2 px; desabilitado com borda/texto cinza legíveis nos dois temas.

## 2026-12-24 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 184619a

Achados 1 a 4 da rodada 1 resolvidos; sem achados novos. Suíte Playwright completa: 730 passaram, 0 falharam.
