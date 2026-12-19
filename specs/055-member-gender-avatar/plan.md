# Implementation Plan: Member Gender Avatar

**Branch**: `spec/055-member-gender-avatar` | **Date**: 2026-12-19 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Campo opcional de gênero no membro (banco, API, formulário) e bonequinho derivado do id e do gênero. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java e Spring Boot (backend); TypeScript e React (frontend).

**Primary Dependencies**: nenhuma nova.

**Storage**: coluna `gender` em `family_member` (V20).

**Testing**: JUnit e testes de integração; unitário e Playwright; `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem serviço novo nem custo; existentes ficam `UNSPECIFIED`; 360 px; dois temas e idiomas.

**Scale/Scope**: pacote `member` do backend, `V20`, `avatars.ts`, `Avatar`, `DashboardPage`, `FamilyPage`, `App.tsx`, `services/member.ts`, `types/member.ts`, dicionários.

## Constitution Check

- **Simplicidade e reutilização — PASS**: um campo, uma rota no padrão do nascimento, hash existente.
- **Segurança — PASS**: rota autenticada e escopada à família, valor validado.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: sem insumo externo; decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Backend (US1)
Migration, enum, repositório, serviço, controller e testes.

### Etapa 2 — Frontend (US1, US2)
Tipos, serviço, formulário, `avatarFor` e `Avatar`.

### Etapa 3 — Fechamento
Playwright, prints e gates.
