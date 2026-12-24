# Tasks: Compact Recipes

**Input**: Documentos em `specs/071-compact-recipes/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/071-compact-recipes`, criada a partir da `spec/071-compact-recipes` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO.

## Phase 1: Cartão, grade e filtros (US1)

- [ ] T001 [US1] **Antes**: prints de Receitas em 360 e 1440 px, nos dois temas, com nomes longos e uma receita aberta.
- [x] T002 [US1] **Textos e emoji**: chaves novas e ajustadas em pt e en e `RecipeEmoji` com teste ([Solutions, Cartão e Textos](solutions.md#cartão)).
- [x] T003 [US1] **Cartão e grade**: botão inteiro com emoji, nome em até duas linhas, tempo e o que falta; 2, 3 e 4 colunas; aviso e contador menores ([Solutions, Cartão e Grade](solutions.md#grade)).
- [x] T004 [US1] **Filtros**: linha única com rolagem horizontal e selecionado visível ([Solutions, Filtros](solutions.md#filtros)).

## Phase 2: Janela (US2)

- [x] T005 [US2] **Receita na janela**: abrir pelo cartão, fechar por "✕", fora e Esc com foco de volta; remover "Mostrar detalhes" e as chaves `recipes.show*` e `recipes.hide*` ([Solutions, Janela](solutions.md#janela-da-receita)).

## Phase 3: Fechamento

- [x] T006 **Testes e gates**: Playwright e ajuste dos specs do Solutions; paridade pt/en e `no-literal-text`; prints de depois nos cenários da T001; `tsc`, lint e suítes verdes.

## Dependências

T001 antes de T003; T002 antes de T003; T003 antes de T004 e T005; T006 por último.
