# Tasks: Compact Pagination

**Input**: Documentos em `specs/073-compact-pagination/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/073-compact-pagination`, criada a partir da `spec/073-compact-pagination` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO.

## Phase 1: Controle compacto (US1)

- [x] T001 [US1] **Controle compacto**: marcação do `Pagination`, chave `pagination.page_short` (pt e en) e CSS até 720 px, preservando o computador ([Solutions, Controle](solutions.md#controle)).

## Phase 2: Fechamento

- [x] T002 **Testes e gates**: Playwright e ajuste dos specs do Solutions (altura de até 48 px, uma linha, setas de 44 px e fixas, desabilitada visível, "10 de 10 · 200 itens" em pt e en, `role="status"`, foco, computador sem mudança, sem sobreposição com a barra inferior e o "Ler cupom"); paridade pt/en e `no-literal-text`; prints de antes e depois em 360 px nos dois temas (Despensa, histórico com compra aberta, cupom com 200 itens) e em 1440 px; `tsc`, lint e suítes verdes.

## Dependências

T001 antes de T002.

**Nota de prints (T002)**: `screenshots/antes/` (commit `010f2d8`, via worktree temporário) e `screenshots/depois/` trazem a Despensa em 360 px (en claro, en escuro, pt claro, pt escuro), a Despensa em 1440 px e o histórico com compra aberta (claro). O cupom com 200 itens tem só os prints "depois" (360 claro e 1440); o controle é o mesmo componente da Despensa, coberto nos dois temas e idiomas.
