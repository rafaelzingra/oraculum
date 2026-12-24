# Implementation Plan: Notification Read and Event Details

**Branch**: `spec/060-notification-read-and-event-details` | **Date**: 2026-12-19 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Reproduzir e corrigir o aviso que não fica lido, esperar a gravação antes de navegar, mostrar a data no aviso e abrir a janela do dia da 057 pelo aviso. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React (frontend); Java e Spring Boot só se a causa estiver no backend.

**Primary Dependencies**: nenhuma nova.

**Storage**: `notification_read` existente (047); sem migration.

**Testing**: Playwright de integração sem simular leituras, Playwright com simulação, unitário; `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem custo nem serviço novo; 360 px; dois temas e idiomas; `docs/ui-guidelines.md`.

**Scale/Scope**: `NotificationBell`, `useNotifications`, `services/notifications.ts`, `i18n/format.ts`, `Layouts.tsx` (`viewFromHash`), `CalendarPage`, `FamilyCalendar`, `CalendarDayDialog`/`CalendarEventItem` (foco), dicionários, `App.css`.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita a janela da 057 e o contrato da 047.
- **Segurança — PASS**: o parâmetro `day` e `event` é validado e usado só como texto; sem rota nova.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: decisões do Grill para revisão do Rafael; aceite real fica com ele.

## Estratégia de Execução

### Etapa 1 — Reproduzir (US1)
Teste de integração que falha; registrar a causa.

### Etapa 2 — Corrigir o lido (US1)
Esperar a gravação, erro visível, correção da causa confirmada.

### Etapa 3 — Data e destino (US2, US3)
Data no aviso, destino com dia e compromisso, foco na janela.

### Etapa 4 — Fechamento
Testes, prints e gates.
