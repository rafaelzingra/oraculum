# Implementation Plan: Compact Receipt Review

**Branch**: `spec/080-compact-receipt-review` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

A revisão do cupom vira uma lista de linhas compactas, pendências primeiro, com resumo no topo e lote recolhido; o item aberto mostra os controles de hoje. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript, React e CSS (frontend). Sem backend.

**Primary Dependencies**: nenhuma nova.

**Storage**: nenhum; sem migration.

**Testing**: Playwright (360, 768, 1440 px, dois temas e idiomas), teste unitário de `pendingReason`, `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem custo nem serviço novo; 360 px; alvo de toque de 44 px; teclado e foco; payload de confirmação idêntico.

**Scale/Scope**: `ReceiptImport.tsx`, `services/receipt.ts`, `App.css` (`.receipt-*`), `i18n/{pt,en}/receipt.ts` e os specs listados no Solutions.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita validações, paginação e busca de produto existentes.
- **Segurança — PASS**: sem dado novo nem rota.
- **Produto e escopo — PASS**: nada do fora de escopo; meta da 035 mantida.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Linha, pendência e resumo (US1)
`pendingReason`, ordem, linha compacta e resumo.

### Etapa 2 — Item aberto (US2)
Um item por vez, rótulos curtos, botão de criar sem duplicata, foco após erro.

### Etapa 3 — Lote e fechamento (US3)
Lote recolhido, ajuste dos specs, prints e gates.
