# Implementation Plan: Real Logout

**Branch**: `spec/051-real-logout` | **Date**: 2026-12-16 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

O token de sessão ganha um identificador; "Sair" grava o identificador numa lista de encerradas no PostgreSQL, que o filtro de autenticação consulta. O início do login Google pede a escolha de conta e o frontend descarta o estado ao sair. Detalhes e contrato no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java e Spring no backend; TypeScript e React no frontend.

**Primary Dependencies**: só as existentes.

**Storage**: PostgreSQL; migration V18 (tabela `revoked_session`).

**Testing**: JUnit e testes de integração; Playwright com mocks de rede (o backend real é coberto pelos testes de integração).

**Constraints**: válido em várias instâncias (Lambda), sem memória compartilhada; sem tela nova; textos já existem nos dois idiomas.

**Scale/Scope**: pacote `auth`, `FederatedIdentityController`, `SecurityConfig`, `services/auth.ts`, `App.tsx`.

## Constitution Check

- **Simplicidade e reutilização — PASS**: uma tabela, uma consulta por chave primária, um parâmetro na URL do Google.
- **Segurança — PASS**: recusa no filtro, falha fecha por segurança, sem token novo exposto.
- **Produto e escopo — PASS**: sem sair de todos os aparelhos, sessões, refresh nem logout do Google.
- **Custo — PASS**: sem serviço novo, sem job agendado.
- **Governança — PASS**: sem insumo externo; decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Backend (US1)
Migration, `jti`, repositório, filtro e `POST /auth/logout`.

### Etapa 2 — Google e frontend (US2, US3)
`prompt=select_account`, `signOut` e limpeza de memória.

### Etapa 3 — Fechamento
Testes, ajustes de helpers e gates.
