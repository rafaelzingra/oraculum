# Tasks: Full Interface Review

**Input**: Documentos em `specs/062-full-interface-review/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/062-full-interface-review`, criada a partir da `spec/062-full-interface-review` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO para escrever e implementar.

## Phase 1: Levantamento (US1)

- [ ] T001 [US1] **Teste de levantamento**: transformar a medição já feita (tabela da Spec) em `tests/interface-review.spec.ts`, repetir com dados cheios (inclusive cartões do Dashboard a 768 px, D1), juntar capturas de antes e conferir tema escuro, hierarquia e colunas vazias; acrescentar à tabela o que achar ([Solutions, Levantamento](solutions.md#levantamento)).

## Phase 2: Correções (US2, US3)

- [ ] T002 [US2] **Correções compartilhadas**: botões esticados no computador, cartões do Dashboard em 768 px, folga inferior no celular e largura do conteúdo  (seletores da tabela da Spec, sem tocar na regra global `.form-actions > *`; classe `store-form` nos dois formulários de Mercados) ([Solutions, Correções compartilhadas](solutions.md#correções-compartilhadas)).
- [x] T003 [US3] **"⋯" na lista de compras**: ícone `more` no `IconButton`, botão dentro de `.shopping-row-main` com o guarda `followsSwipe()`, menu existente, rótulo pt e en ([Solutions, Lista de compras](solutions.md#lista-de-compras-q1-q4)).
- [ ] T004 [US2] **Achados por tela**: corrigir cada linha da tabela que as T002 e T003 não resolveram, até todas ficarem "ok".

## Phase 3: Fechamento

- [ ] T005 **Testes e gates**: rolagem nas três larguras em todas as telas, asserções de botão, palavra e último item, ajuste dos specs existentes, paridade pt/en e `no-literal-text`, contraste, `tsc`, lint, tabela final e prints de antes e depois no PR ([Solutions, Testes](solutions.md#testes)).

## Dependências

T001 antes das demais (confirma a tabela, que é a lista de trabalho); T002 e T003 antes de T004; T005 por último.
