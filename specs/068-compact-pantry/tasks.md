# Tasks: Compact Pantry

**Input**: Documentos em `specs/068-compact-pantry/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/068-compact-pantry`, criada a partir da `spec/068-compact-pantry` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO.

## Phase 1: Cartão e grade (US1, US2)

- [x] T001 [US1] **Antes**: prints de 360 × 740 e 1440 px, nos dois temas, da Despensa e de Produtos com 20 produtos e nomes longos, e a medição de cartões inteiros sem rolar (hoje 2).
- [x] T002 [US1] **Cartão em linha**: `ProductCard` com ícone pequeno, nome (até duas linhas) e status, e CSS de `.product-card` e `.product-grid` com duas colunas e colunas automáticas de 640 px para cima ([Solutions, Cartão](solutions.md#cartão)).
- [x] T003 [US2] **Produtos junto**: conferir a tela Produtos no mesmo formato, sem status, com as mesmas ações (Q1).

## Phase 2: Topo da Despensa (US1)

- [x] T004 [US1] **Contadores nos filtros**: números nos botões "Todos", "Acabando" e "Em falta"; remover `.pantry-counters`, `.pantry-counter` e as chaves `pantry.summary` e `pantry.products` em pt e en ([Solutions, Topo da Despensa](solutions.md#topo-da-despensa)).

## Phase 3: Fechamento

- [x] T005 **Testes e gates**: Playwright e ajustes dos specs do Solutions (8 cartões em 360 × 740, sem rolagem horizontal em 360, 768 e 1440 px nos dois temas (SC-002), teste da tela Produtos, ajuste de todos os specs listados no Solutions (`pantry-estimated`, `long-lists`, `product-grid`, `pantry-cleanup`), nome longo, teclado e foco, números dos filtros após acabou, remover e desfazer); paridade pt/en e `no-literal-text`; prints de depois nos mesmos cenários da T001; `tsc`, lint e suítes verdes.

## Dependências

T001 antes de T002; T003 e T004 depois de T002 (independentes entre si); T005 por último.
