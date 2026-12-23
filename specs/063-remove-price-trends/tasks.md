# Tasks: Remove Price Trends

**Input**: Documentos em `specs/063-remove-price-trends/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/063-remove-price-trends`, criada a partir da `spec/063-remove-price-trends` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO.

## Phase 1: Remover a tendência (US1)

- [ ] T001 [US1] **Código e textos**: apagar `Trend`, `trends`, `buildTrends` e `TREND_LIMIT` de `services/insights.ts`, o painel de `InsightsPage.tsx` e as seis chaves de pt e en, sem deixar importação ou auxiliar sem uso ([Solutions, Remoção](solutions.md#remoção)).
- [ ] T002 [US1] **Layout**: "Comprado acima do usual" em linha inteira, sem coluna vazia ([Solutions, Layout](solutions.md#layout)).

## Phase 2: Fechamento

- [ ] T003 **Testes e gates**: apagar os testes de tendência de `insights.spec.ts`, acrescentar os do [Solutions, Testes](solutions.md#testes); `tsc`, lint, paridade pt/en e `no-literal-text`; prints da tela Análises em 360 px e 1440 px.

## Dependências

T001 e T002 em sequência; T003 por último.
