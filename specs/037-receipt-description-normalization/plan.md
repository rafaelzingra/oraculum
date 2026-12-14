# Implementation Plan: Receipt Description Normalization

**Branch**: `spec/037-receipt-description-normalization` | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Etapa de IA no rascunho do cupom: nome genérico e categoria para itens sem produto, ligação por nome a produto existente, selo na revisão, fallback total. Contrato e regras no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21 e Spring Boot (backend), TypeScript e React (frontend).

**Primary Dependencies**: só as existentes (`java.net.http`).

**Storage**: nenhum; sem migration.

**Testing**: JUnit com servidor HTTP local falso, Playwright sem navegador com mocks.

**Constraints**: testes nunca chamam o Google (chave vazia no ambiente de teste); IA gratuita, uma chamada por cupom, sem dados pessoais, chave fora do código e dos logs, sem bloquear a importação.

**Scale/Scope**: até 100 descrições e 500 produtos por chamada.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita `suggestedProduct`, `NameKey`, nomes únicos e a revisão da 034 a 036; sem SDK.
- **Segurança — PASS**: chave em variável de ambiente e cabeçalho, nada sensível no prompt, saída validada, sem log de conteúdo.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: free tier; sem chave a feature desliga.
- **Governança — PASS**: tasks na `feat/037-receipt-description-normalization`, criada a partir da `spec/037-receipt-description-normalization` (modo autônomo, `docs/workflow.md`).

## Estratégia de Execução

### Etapa 1 — Cliente de IA (US3)

Configuração, interface e `GeminiDescriptionNormalizer` com validação e fallback.

### Etapa 2 — Rascunho (US1, US2)

Integração no `ReceiptImportService` e contrato novo.

### Etapa 3 — Revisão (US1, US2)

Contrato no frontend, nome e categoria da IA, selo.

### Etapa 4 — Validação e entrega

Testes de ponta a ponta, 360 px, gates e PR único.

## Ordem de Integração

Backend antes do frontend: o campo novo é compatível com o frontend atual. A etapa 2 depende da 1; a 3 da 2.

## Riscos

[Solutions, Riscos Técnicos](solutions.md#riscos-técnicos) e K1 a K4 do [Grill](grill.md).
