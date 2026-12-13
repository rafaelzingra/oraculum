# Implementation Plan: Shopping List Cycle

**Branch**: `feat/025-shopping-list-cycle` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md) (contrato de API).

## Summary

Item fixo na lista e ciclo ao criar compra ou pelo botão "Finish shopping": sai o que não é fixo, fica o fixo como necessário.

## Technical Context

**Language/Version**: Java 21 (Spring Boot, JDBC) e TypeScript/React.

**Primary Dependencies**: só as existentes.

**Storage**: PostgreSQL, uma coluna nova em `shopping_list_item` (migration Flyway `V2__shopping_list_item_fixed.sql`, Feature 022).

**Testing**: JUnit de integração no backend; Playwright com mocks e com backend real.

**Constraints**: contrato de compra inalterado; lista única; sem quantidades.

**Scale/Scope**: listas de dezenas de itens.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita padrões da 012 (mutações, estados de resultado) e a transação de `PurchaseService.create`; dois endpoints e uma coluna.
- **Segurança — PASS**: isolamento por família em toda consulta; sem dado sensível novo.
- **Produto e escopo — PASS**: segue a Spec e o Grill; nada de várias listas, quantidades ou sugestões.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: modo autônomo, uma branch `feat/025-shopping-list-cycle` com docs e código em PR único.

## Estratégia de Execução

### Etapa 1 — Backend (US1, US2)

Coluna e marcação, depois o ciclo em `create` e no endpoint de finalização ([Solutions](solutions.md#decisões-técnicas)), com testes de integração.

### Etapa 2 — Frontend (US1, US3)

Tipo, serviço e UI de fixo; botão "Finish shopping" com confirmação; atualização dos mocks.

### Etapa 3 — Validação e entrega

Backend real, celular de 360 px, gates e PR para a `develop`.

## Ordem de Integração

Backend antes do frontend: o contrato (`fixed`) precisa existir para os validadores do frontend.

## Riscos

Os de [Grill, Riscos](grill.md#riscos) e [Solutions, Riscos Técnicos](solutions.md#riscos-técnicos).
