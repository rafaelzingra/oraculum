# Implementation Plan: Remove Product Photos

**Branch**: `spec/050-remove-product-photos` | **Date**: 2026-12-16 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Remoção completa da 041: o frontend mostra só o ícone da categoria; o backend perde busca, rotas, campos e tabelas; configuração e docs perdem as variáveis. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java e Spring no backend; TypeScript e React no frontend.

**Primary Dependencies**: nenhuma nova; sai o cliente HTTP do Open Food Facts.

**Storage**: PostgreSQL; migration V18 remove `product_photo`, `photo_search_cache` e `photo_search_attempt`.

**Testing**: JUnit e testes de integração; Playwright com mocks; busca do SC-001.

**Constraints**: 360 px sem rolagem horizontal; textos nos dois idiomas; grade da 042 sem regressão.

**Scale/Scope**: pacote `productphoto`, `product`, `pantry`, `shoppinglist`, `receipt`, `SecurityConfig`, componentes de produto, páginas, dicionários, `App.css`, configuração e docs.

## Constitution Check

- **Simplicidade e reutilização — PASS**: só remove; reaproveita o ícone existente.
- **Segurança — PASS**: menos rotas autenticadas e sem chamada externa.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: reduz tráfego e armazenamento.
- **Governança — PASS**: sem insumo externo; decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Frontend (US1)
Ícone em todas as telas, sem foto, diálogo, sync nem crédito.

### Etapa 2 — Backend e banco (US2)
Remover insert, joins, campos, rotas e pacote; V18.

### Etapa 3 — Configuração, docs e fechamento
Variáveis, documentação, testes, busca final, celular e gates.
