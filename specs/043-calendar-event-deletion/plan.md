# Implementation Plan: Calendar Event Deletion

**Branch**: `spec/043-calendar-event-deletion` | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Endpoint `DELETE` de evento no módulo `calendar` da 028 (chamando `events.delete`) e ação "Delete" com confirmação inline no painel do dia, que remove o evento da tela sem reler o mês. Contrato e decisões no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java e Spring Boot (backend); TypeScript e React (frontend).

**Primary Dependencies**: só as existentes (`RestTemplate` já usado pelo `GoogleCalendarRestClient`).

**Storage**: nenhum; sem migration.

**Testing**: integração do backend com o fake do Google, teste do client REST, Playwright com mocks.

**Constraints**: só o calendário da família da sessão; sempre com confirmação; sem edição, lixeira, desfazer ou lote; 360 px sem rolagem horizontal.

**Scale/Scope**: uma chamada ao Google por exclusão.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita `access`, o client e o padrão de confirmação das contas.
- **Segurança — PASS**: calendário sempre o da família do JWT; `eventId` validado; sem corpo de erro do Google.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo; uma chamada Google por exclusão.
- **Governança — PASS**: validação real é aceite do Rafael; sem insumo novo.

## Estratégia de Execução

### Etapa 1 — Backend (US1, US2)
Client, service, controller e fake de teste.

### Etapa 2 — Tela (US1, US2)
Serviço do frontend, "Delete" com confirmação e remoção local.

### Etapa 3 — Fechamento
Playwright, celular de 360 px, gates e aceite real.

## Riscos

[Grill](grill.md) K1 e K2 e [Solutions, Riscos Técnicos](solutions.md#riscos-técnicos).
