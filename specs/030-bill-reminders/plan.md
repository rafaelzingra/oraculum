# Implementation Plan: Bill Reminders

**Branch**: `spec/030-bill-reminders` | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Cadastrar contas com nome e dia de vencimento e mostrá-las todo mês na grade e no painel do dia da 028, sem Google e sem guardar ocorrências. Detalhes e contrato no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21, Spring Boot (backend); TypeScript e React (frontend).

**Primary Dependencies**: só as existentes.

**Storage**: Postgres, uma tabela nova na migration `V7__bill_reminder.sql` ([Solutions, Dados](solutions.md#dados-migration-v7__bill_remindersql)).

**Testing**: JUnit com Postgres de teste; teste unitário de `calendarDates`; Playwright com mocks.

**Constraints**: sem estado em memória (ADR-002); isolamento por família; sem valor, pagamento ou histórico.

**Scale/Scope**: até 100 contas por família.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita a tela, a grade e `calendarDates` da 028; sem dependência.
- **Segurança — PASS**: família do JWT em toda rota, 404 para conta alheia.
- **Produto e escopo — PASS**: segue Spec e Grill; sem valor, pagamento, notificação ou escrita no Google.
- **Custo — PASS**: nenhum serviço novo.
- **Governança — PASS**: sem insumo externo; decisões do Grill marcadas para revisão.

## Estratégia de Execução

### Etapa 1 — Backend (US1, US3)
Migration, CRUD e testes.

### Etapa 2 — Frontend (US1 a US3)
Serviço, `billDay`, sobreposição na grade e no painel, formulário e seção "Bills".

### Etapa 3 — Fechamento
360 px, gates e PR.

## Ordem de Integração

Backend antes do frontend; o frontend usa mocks até o fim.

## Riscos

[Grill](grill.md) K1 a K3 e [Solutions, Riscos Técnicos](solutions.md#riscos-técnicos).
