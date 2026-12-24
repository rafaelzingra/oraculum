# Implementation Plan: Compact Dashboard Cards and Event Links

**Branch**: `spec/065-compact-dashboard-cards-and-event-links` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Cartões de resumo com o emoji ao lado do título e mais baixos, grade 2 por 2 até 1024 px, e linhas de "Hoje" e "Próximos eventos" que abrem a janela do dia no calendário pelo destino da 060. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React (frontend); sem backend.

**Primary Dependencies**: nenhuma nova.

**Storage**: nenhum.

**Testing**: Playwright (layout e navegação), unitário, `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem custo nem serviço novo; 360, 768, 1024 e 1440 px; dois temas e idiomas; `docs/ui-guidelines.md`.

**Scale/Scope**: `StatCard`, `AgendaItem`, `DashboardPage`, `services/agenda.ts`, `App.css`.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita o destino da 060 e o `navigate` do Dashboard.
- **Segurança — PASS**: o id vai em `encodeURIComponent`; sem rota nova.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: decisões do Grill para revisão do Rafael; aceite real fica com ele.

## Estratégia de Execução

### Etapa 1 — Cartões (US1)
Medir a altura atual, depois layout emoji e título, altura abaixo do limite medido, grade até 1024 px.

### Etapa 2 — Linhas clicáveis (US2)
`calendarHash`, link na linha, "›", teclado.

### Etapa 3 — Fechamento
Testes, prints e gates.
