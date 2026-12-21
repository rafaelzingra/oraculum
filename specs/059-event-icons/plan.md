# Implementation Plan: Event Icons

**Branch**: `spec/059-event-icons` | **Date**: 2026-12-19 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Emoji opcional por compromisso, guardado no evento do Google, com grade no formulário da janela do dia, e emoji próprio por feriado. Detalhes e contrato no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java e Spring Boot (backend); TypeScript e React (frontend).

**Primary Dependencies**: nenhuma nova.

**Storage**: nenhum no app; emoji em `extendedProperties.shared` do evento no Google.

**Testing**: JUnit e integração com o fake do Google; unitário e Playwright; `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem serviço novo nem custo; 360 px; dois temas e idiomas; `docs/ui-guidelines.md`.

**Scale/Scope**: módulo `calendar` do backend (`GoogleCalendarClient`, `GoogleCalendarRestClient`, `CalendarService`, `CalendarDtos`, `BrazilianHolidays`, `SpecialDatesService`); `eventEmoji.ts`, `AgendaItem`, `FamilyCalendar`, `CalendarEventItem`, `CalendarEventForm`, `agenda.ts`, `dashboard.ts`, `services/calendar.ts`, `types/calendar.ts`, `App.css`, dicionários.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita o mecanismo do "feito" da 057 e o formulário existente.
- **Segurança — PASS**: servidor só aceita emoji de lista fixa; sem texto livre no evento.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo nem chamada extra ao Google.
- **Governança — PASS**: decisões do Grill para revisão do Rafael; aceite real fica com ele.

## Estratégia de Execução

### Etapa 1 — Backend (US1, US3)
Emoji no compromisso (leitura, criar, editar) e nos feriados, com testes.

### Etapa 2 — Frontend (US1, US2)
Grade no formulário, emoji nos lugares onde o item aparece e escolha do emoji do dia.

### Etapa 3 — Fechamento
Playwright, ajuste dos specs, prints e gates.
