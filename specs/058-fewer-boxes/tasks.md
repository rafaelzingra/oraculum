# Tasks: Fewer Boxes

**Input**: Documentos em `specs/058-fewer-boxes/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/058-fewer-boxes`, criada a partir da `spec/058-fewer-boxes` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem insumo externo pendente.

## Phase 1: Avisos (US2)

- [x] T001 [US2] **Avisos em linha**: antes de mudar o código, capturar os prints de "antes" da lista, de "Registrar compra" e do Dashboard; depois o CSS de `.message`, com testes ([Solutions, Avisos](solutions.md#avisos)).

## Phase 2: Lista de compras (US1)

- [x] T002 [US1] **Lista em linhas**: linha com check, menu por nome e deslizar, sugestões, opções só com o nome, com testes e ajuste dos specs da lista ([Solutions, Lista de compras](solutions.md#lista-de-compras)).

## Phase 3: Dashboard (US3, US4)

- [x] T003 [US3] **Grade 2 por 2**: cartões compactos no celular, com teste de SC-002 ([Solutions, Grade do resumo](solutions.md#grade-do-resumo)).
- [ ] T004 [US4] **Hoje e próximos eventos**: `buildAgenda`, `loadAgenda`, seções, chips, textos pt e en, com testes unitários e de tela ([Solutions, Hoje e próximos eventos](solutions.md#hoje-e-próximos-eventos)).

## Phase 4: Fechamento

- [ ] T005 **Gates e prints**: regressão do [Plan, Validação](plan.md#validação) nos dois temas e idiomas e os prints do PR (Spec, Interface) em `screenshots/`.

## Dependências

T001 primeiro (prints de "antes"); T002, T003 e T004 depois, em qualquer ordem; T005 por último.
