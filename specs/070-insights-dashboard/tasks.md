# Tasks: Insights Dashboard

**Input**: Documentos em `specs/070-insights-dashboard/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/070-insights-dashboard`, criada a partir da `spec/070-insights-dashboard` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO.

## Phase 1: Cálculos (US1, US2, US3)

- [ ] T001 [US1] **Antes**: prints de Análises em 360, 768 e 1440 px, nos dois temas (mês em andamento, mês fechado, primeiro mês de uso e mês sem compras).
- [ ] T002 [US1] **Janela e resumo**: comparação pelos mesmos dias, compras, por compra e média por mês, com testes de borda ([Solutions, Regras dos números](solutions.md#regras-dos-números)).
- [ ] T003 [US2, US3] **Seis meses, categorias, mercados e produtos**: cálculos e testes (`topProduct` e `topMarket` seguem no tipo até a T005).
- [ ] T004 [US1] **Painel**: `summarizeSpent` usa a mesma comparação (SC-003), com `partial` e `cutoffDay`, e o texto da variação ajustado em pt e en: adiciona as chaves novas, migra o `variationNote` de `DashboardPage.tsx` (linha 75) para elas e mantém `dashboard.vs_previous` só porque o `InsightsPage.tsx` (linha 87) ainda a usa até a T005 (para o `tsc` não quebrar) ([Solutions, Painel](solutions.md#regras-dos-números)).

## Phase 2: Tela (US1, US2, US3)

- [ ] T005 [US1] **Troca de mês e cartões**: uma linha com setas de nome acessível e grade 2 por 2 ([Solutions, Tela](solutions.md#tela)); remover `topProduct` e `topMarket` de `Insights`, os usos em `InsightsPage.tsx` e as chaves `insights.top_*` de pt e en e, ao reescrever o cartão de gasto, a chave `dashboard.vs_previous` (mantida pela T004), tudo no mesmo commit, para o `tsc` não quebrar.
- [ ] T006 [US2] **Gráfico**: barras em HTML e CSS, média tracejada, toque e texto equivalente.
- [ ] T007 [US3] **Listas**: categorias com "Ver as outras", mercados, produtos com os dois botões e acima do costume; estados vazios; textos pt e en.

## Phase 3: Fechamento

- [ ] T008 **Testes e gates**: Playwright e ajuste dos specs do Solutions; paridade pt/en e `no-literal-text`; prints de depois nos cenários da T001; `tsc`, lint e suítes verdes.

## Dependências

T001 antes de T002; T002 antes de T003 e T004; T003 antes de T006 e T007; T005 depois de T003 e T004; T008 por último.
