# Implementation Plan: Notifications

**Branch**: `spec/047-notifications` | **Date**: 2026-12-16 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Sino com número e lista de avisos. Frontend monta os avisos com as leituras existentes; backend guarda o autor do item da lista e as leituras por pessoa. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java e Spring no backend; TypeScript e React no frontend.

**Primary Dependencies**: só as existentes.

**Storage**: PostgreSQL; migration V16 (colunas em `shopping_list_item`, tabela `notification_read`).

**Testing**: JUnit e testes de integração; testes de unidade do montador de avisos; Playwright com mocks.

**Constraints**: 360 px sem rolagem horizontal; textos nos dois idiomas; sem push nem tempo real.

**Scale/Scope**: `shoppinglist`, novo pacote `notification`, `services/notifications.ts`, `NotificationBell`, `Layouts.tsx`, `App.css`, dicionários.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita leituras, janela de 7 dias e padrão do menu do avatar; sem endpoint agregador.
- **Segurança — PASS**: rotas autenticadas, leituras isoladas por pessoa; e-mail do autor só para membros da mesma família.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo; sem polling.
- **Governança — PASS**: sem insumo externo; decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Backend (US3)
Migration, autor do item, leituras.

### Etapa 2 — Avisos (US2, US3)
Montador puro e testado.

### Etapa 3 — Sino (US1)
Componente, painel, textos.

### Etapa 4 — Fechamento
Testes, celular e gates.
