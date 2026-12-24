# Implementation Plan: Calendar on Web and Mobile Menu

**Branch**: `spec/061-calendar-on-web-and-mobile-menu` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Calendário com o mês como elemento principal no computador, lápis e lixeira visíveis para quem usa mouse e barra inferior rolável no celular. Só interface; detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React (frontend); CSS.

**Primary Dependencies**: nenhuma nova.

**Storage**: nenhum.

**Testing**: unitário e Playwright (1440, 768 e 360 px; ponteiro fino e toque); `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem backend nem custo; dois temas e idiomas; alvos de 44 px; `docs/ui-guidelines.md`.

**Scale/Scope**: `FamilyCalendar.tsx`, `CalendarEventItem.tsx`, `Layouts.tsx`, novo `hooks/usePointerFine.ts`, função `dayItems` do calendário, `App.css`, testes Playwright.

## Constitution Check

- **Simplicidade e reutilização — PASS**: CSS e um hook pequeno; reaproveita componentes e textos da 057.
- **Segurança — PASS**: sem mudança de dados nem de permissões.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: decisões do Grill para revisão do Rafael; aceite real (SC-004) é dele.

## Estratégia de Execução

### Etapa 1 — Calendário e janela do dia (US1, US2)
Layout do mês e "Vem aí", itens no dia, botões visíveis com ponteiro fino.

### Etapa 2 — Barra inferior (US3)
Rolagem, sinal de continuação e destino atual à vista.

### Etapa 3 — Fechamento
Playwright, prints e gates.
