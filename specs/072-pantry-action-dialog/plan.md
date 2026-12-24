# Implementation Plan: Pantry Action Dialog

**Branch**: `spec/072-pantry-action-dialog` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

As ações do produto da Despensa saem do quadro no fim da lista e passam para uma janela pequena, reaproveitando a janela do dia (057). Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript, React e CSS (frontend). Sem backend.

**Primary Dependencies**: nenhuma nova.

**Storage**: nenhum; sem migration.

**Testing**: Playwright (janela, ações, erro, foco, rolagem), `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem custo nem serviço novo; 360 px; dois temas e idiomas; alvo de toque de 44 px.

**Scale/Scope**: `CalendarDayDialog.tsx`, `PantryPage.tsx`, `App.css`, `i18n/{pt,en}/pantry.ts` e os specs que abrem o quadro da Despensa.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita a janela existente, sem componente novo.
- **Segurança — PASS**: sem dado novo nem rota.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Janela compacta (US1)
`compact` no `CalendarDayDialog` e CSS.

### Etapa 2 — Despensa (US1)
`PantryPage` usa a janela, fecha no sucesso, limpeza de textos sem uso.

### Etapa 3 — Fechamento
Testes, prints e gates.
