# Implementation Plan: Full Interface Review

**Branch**: `spec/062-full-interface-review` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Abrir todas as telas em 360, 768 e 1440 px, registrar o que estiver fora do padrão numa tabela e corrigir, no componente ou CSS compartilhado quando possível. Só interface; detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React (frontend); CSS.

**Primary Dependencies**: nenhuma nova.

**Storage**: nenhum.

**Testing**: Playwright em três larguras, com dados fictícios cheios e vazios; `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem backend nem custo; sem mudar estilo da 053, cores ou textos; dois temas e idiomas; `docs/ui-guidelines.md`.

**Scale/Scope**: `App.css`, `ShoppingList.tsx`, componentes e páginas em que o levantamento achar problema, i18n (um rótulo), `tests/`.

## Constitution Check

- **Simplicidade e reutilização — PASS**: correção compartilhada antes de por tela.
- **Segurança — PASS**: nenhuma mudança de acesso.
- **Produto e escopo — PASS**: segue Spec e Grill; sem funcionalidade nova.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Levantamento (US1)
Tabela da Spec já levantada; teste de regressão, capturas e conferência visual.

### Etapa 2 — Correções (US2, US3)
CSS compartilhado, "⋯" na lista de compras, achados por tela.

### Etapa 3 — Fechamento
Rolagem nas três larguras, ajuste dos testes, prints de antes e depois e gates.
