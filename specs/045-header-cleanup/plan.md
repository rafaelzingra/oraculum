# Implementation Plan: Header Cleanup

**Branch**: `spec/045-header-cleanup` | **Date**: 2026-12-15 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Mudança só de frontend: cabeçalho e menu sem busca e Settings, logo como link à home, avatar com iniciais e "Sair", histórico de compras recolhido. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React.

**Primary Dependencies**: só as existentes.

**Storage**: nenhum; sem migration.

**Testing**: Playwright com mocks.

**Constraints**: sem mudança de API; 360 px sem rolagem horizontal; textos nos dois idiomas.

**Scale/Scope**: `Layouts.tsx`, `App.tsx`, `services/auth.ts`, `PurchaseList.tsx`, `App.css`, dicionários.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita `details`, `expire-cookie` e as rotas por hash.
- **Segurança — PASS**: sem mudança de sessão ou contrato.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: sem insumo externo; decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Cabeçalho e menu (US1, US2)
Remoções, logo como link, avatar, "Sair".

### Etapa 2 — Compras (US3)
Compra recolhível.

### Etapa 3 — Fechamento
Testes, celular e gates.
