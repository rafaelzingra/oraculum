# Implementation Plan: Calendar Day Window

**Branch**: `spec/057-calendar-day-window` | **Date**: 2026-12-19 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Janela do dia com lista, "feito", editar e formulários dentro dela, e página do calendário com menos cards. Detalhes e contrato no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java e Spring Boot (backend); TypeScript e React (frontend).

**Primary Dependencies**: nenhuma nova (sem biblioteca de modal ou gestos).

**Storage**: nenhum no app; "feito" em `extendedProperties.shared` do evento no Google.

**Testing**: JUnit e integração com o fake do Google; unitário e Playwright; `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem serviço novo nem custo; 360 px; dois temas e idiomas; `docs/ui-guidelines.md`.

**Scale/Scope**: módulo `calendar` do backend; `FamilyCalendar`, `CalendarEventItem`, `CalendarEventForm`, `BillReminderList`, `CalendarPage`, `agenda.ts`, `notifications.ts`, `services/calendar.ts`, `types/calendar.ts`, `App.css`, dicionários.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita formulários, confirmação da 043 e o cliente Google; sem dependência.
- **Segurança — PASS**: rotas autenticadas no calendário da família do JWT; descrição como texto.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo; duas chamadas ao Google só em ação do usuário.
- **Governança — PASS**: decisões do Grill para revisão do Rafael; aceite real fica com ele.

## Estratégia de Execução

### Etapa 1 — Backend (US2, US3)
Descrição e `done` na leitura, `patchEvent`, `setDone`, rotas e testes.

### Etapa 2 — Janela e lista (US1, US2)
`CalendarDayDialog`, lista do dia, caixinha, descrição, ações e deslizar.

### Etapa 3 — Formulários (US3)
Criar e editar dentro da janela, conta, atualização em memória.

### Etapa 4 — Página (US4) e fechamento
Próximos em linhas, contas recolhidas, nota de rodapé, feito fora de avisos e próximos, Playwright, prints e gates.
