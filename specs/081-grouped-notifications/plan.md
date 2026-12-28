# Implementation Plan: Grouped Notifications

**Branch**: `spec/081-grouped-notifications` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Agrupar os avisos de lista por pessoa e dia em `buildNotifications`, mostrar nome curto, e fazer o sino gravar as leituras de todos os itens do grupo. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React; backend não muda.

**Primary Dependencies**: nenhuma nova.

**Storage**: `notification_read` existente; sem migration.

**Testing**: unitário, Playwright com simulação; `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem custo nem serviço novo; 360 px; dois temas e idiomas; `docs/ui-guidelines.md`.

**Scale/Scope**: `services/notifications.ts`, `useNotifications.ts`, `NotificationBell.tsx` (só as chaves), dicionários `shell`, specs de notificações.

## Constitution Check

- **Simplicidade e reutilização — PASS**: usa os dados da lista e as leituras da 047/060.
- **Segurança — PASS**: sem endpoint; o e-mail some da tela.
- **Produto e escopo — PASS**: segue o bloco da 081; sem push, tipos ou outros agrupamentos.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Modelo e agrupamento
`keys`, `shortName`, grupos e textos pt/en, com unitários.

### Etapa 2 — Leitura no sino
Hook e sino gravam as chaves do grupo; selo conta um.

### Etapa 3 — Fechamento
Playwright, ajuste dos specs antigos, prints e gates.
