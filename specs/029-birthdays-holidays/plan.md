# Implementation Plan: Birthdays & Holidays

**Branch**: `spec/029-birthdays-holidays` | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Data de nascimento opcional no membro e aniversários e feriados nacionais derivados na leitura e mostrados no calendário da 028, sem gravar nada além da data do membro. Detalhes e contrato no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21, Spring Boot (backend); TypeScript e React (frontend).

**Primary Dependencies**: nenhuma nova.

**Storage**: Postgres, uma coluna nova em `family_member` ([Solutions, Dados](solutions.md#dados-migration-v10__member_birth_datesql)). Aniversários e feriados não são gravados.

**Testing**: JUnit (feriados, aniversários, endpoints); Playwright com mocks.

**Constraints**: sem estado em memória (Lambda, ADR-002); filtro por família do JWT.

**Scale/Scope**: uma família por vez, poucos membros, até 42 dias por chamada.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita o módulo `calendar`, o `FamilyMemberController` e a tela da 028; sem dependência.
- **Segurança — PASS**: leitura restrita à família; data pessoal opcional e sem log.
- **Produto e escopo — PASS**: sem datas personalizadas; segue Spec e Grill.
- **Custo — PASS**: cálculo local, sem serviço novo.
- **Governança — PASS**: sem insumo externo nem BLOQUEIO.

## Estratégia de Execução

### Etapa 1 — Backend (US1, US2)
Migration, campo no membro, feriados, aniversários e `special-dates`.

### Etapa 2 — Frontend (US1, US2)
Campo na edição do membro, marcas e painel do dia.

### Etapa 3 — Fechamento
Celular de 360 px, gates e PR.

## Ordem de Integração

Backend antes do frontend; o frontend usa mocks até o fim.

## Riscos

[Grill](grill.md) K1 a K3 e [Solutions, Riscos Técnicos](solutions.md#riscos-técnicos).
