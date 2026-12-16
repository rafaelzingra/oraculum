# Implementation Plan: Notification Dates

**Branch**: `spec/049-notification-dates` | **Date**: 2026-12-16 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Os avisos do sino mostram a data do fato, a lista ordena por proximidade de hoje e o sino relê a cada 5 minutos. Só frontend. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React.

**Primary Dependencies**: só as existentes.

**Storage**: nenhum.

**Testing**: testes de unidade do montador; Playwright com mocks e `page.clock` para a releitura (sem teste de unidade de hook).

**Constraints**: 360 px sem rolagem horizontal; textos nos dois idiomas; sem push nem tempo real; chaves de aviso inalteradas.

**Scale/Scope**: `services/notifications.ts`, `useNotifications.ts`, `NotificationBell.tsx`, dicionários `shell` e testes.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita o montador e o hook da 047; sem endpoint nem biblioteca.
- **Segurança — PASS**: sem rota nem dado novo.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: uma releitura a cada 5 minutos com a aba visível, sem serviço novo.
- **Governança — PASS**: sem insumo externo; decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Datas e ordem (US1, US2)
Montador com dia de referência, rótulos, textos e ordem.

### Etapa 2 — Releitura (US3)
Intervalo de 5 minutos no hook.

### Etapa 3 — Fechamento
Testes, celular e gates.
