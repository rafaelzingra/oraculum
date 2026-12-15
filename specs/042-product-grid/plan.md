# Implementation Plan: Product Grid

**Branch**: `spec/042-product-grid` | **Date**: 2026-12-15 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Catálogo e despensa passam de linhas para grade de cartões quadrados com imagem e nome; o toque no cartão abre um painel com as ações existentes. Só frontend; detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React (frontend). Backend inalterado.

**Primary Dependencies**: só as existentes; grade em CSS.

**Storage**: nenhum.

**Testing**: Playwright com mocks; os testes de 038, 040 e 041 são atualizados para abrir o painel.

**Constraints**: 2 colunas a 360 px, sem rolagem horizontal, alvos de 44 px, nenhum ID na tela.

**Scale/Scope**: duas telas, três componentes, CSS e testes.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita `ProductThumb`, paginação e diálogo de foto; sem dependência.
- **Segurança — PASS**: sem rota, dado ou permissão novos.
- **Produto e escopo — PASS**: segue Spec e Grill; lista de compras, cupom e histórico ficam em linhas.
- **Custo — PASS**: nenhum.
- **Governança — PASS**: sem insumo externo.

## Estratégia de Execução

### Etapa 1 — Componentes e CSS (US1)
`ProductCard`, `ProductActions`, `ProductThumb` grande e `product-grid`.

### Etapa 2 — Telas (US1, US2)
Catálogo, depois despensa, com os testes existentes ajustados junto de cada tela.

### Etapa 3 — Fechamento
Teste novo da grade, celular de 360 px, prints, gates.

## Ordem de Integração

Componentes antes das telas; catálogo antes da despensa (a despensa remove o menu "More").

## Riscos

[Grill](grill.md) K1 a K3.
