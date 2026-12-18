# Implementation Plan: Family Calendar

**Branch**: `spec/028-family-calendar` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Conectar um calendário Google compartilhado da família, ver mês e dia e criar eventos, sem guardar eventos no app. Detalhes e contrato no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21, Spring Boot (backend); TypeScript e React (frontend).

**Primary Dependencies**: só as existentes; Google via `RestTemplate`.

**Storage**: Postgres, duas tabelas novas na migration `V6__family_calendar.sql` ([Solutions, Dados](solutions.md#dados-migration-v6__family_calendarsql)). Eventos só no Google.

**Testing**: JUnit com Google simulado; Playwright com mocks. Validação real depende dos insumos do Grill.

**Constraints**: sem estado em memória (Lambda, ADR-002); escopo OAuth `calendar.app.created`; token cifrado e nunca exposto.

**Scale/Scope**: uma família por vez, até 100 eventos por mês.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita o cliente OIDC da 005, `JwtService` e `RestTemplate`; sem dependência.
- **Segurança — PASS**: escopo mínimo, token cifrado, `state` assinado, isolamento por família.
- **Produto e escopo — PASS**: segue Spec e Grill; sem edição, recorrência ou convidados externos.
- **Custo — PASS**: Google Calendar API gratuita; sem serviço novo.
- **Governança — PASS**: insumos locais do Google feitos pelo Rafael; desenvolvimento e testes com Google simulado; validação real é aceite depois do merge (T010), produção com a 023.

## Estratégia de Execução

### Etapa 1 — Backend: conexão (US1)
Tabelas, cifra, cliente Google, conectar, callback, status, desconectar e compartilhamento.

### Etapa 2 — Backend: eventos (US2, US3)
Listar e criar, com os erros do contrato.

### Etapa 3 — Frontend (US1 a US3)
Rota, conexão, grade do mês, painel do dia e formulário.

### Etapa 4 — Fechamento
Celular de 360 px, gates, PR e pendência da validação real.

## Ordem de Integração

Backend antes do frontend; o frontend usa mocks até o fim. A validação real só depois que o Rafael fornecer os insumos.

## Riscos

[Grill](grill.md) K1 a K4 e [Solutions, Riscos Técnicos](solutions.md#riscos-técnicos).
