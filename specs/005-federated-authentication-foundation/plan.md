# Implementation Plan: Federated Authentication Foundation

**Branch**: `spec/005-federated-authentication-foundation` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: `spec.md`, `grill.md`, `solutions.md` e Decisions 001-014 registradas no Grill.

## Summary

Implementar autenticação federada com Microsoft e Google usando Authorization Code Flow com OIDC. O backend validará `state`, `nonce`, assinatura, issuer, audience e expiração; resolverá ou criará a conta Oraculum; persistirá uma identidade federada mínima; e emitirá o JWT/cookie HttpOnly existente da Feature 002. O frontend adicionará botões mínimos Microsoft e Google sem substituir o login local.

## Technical Context

**Language/Version**: Java 21 no backend; React, Vite e TypeScript no frontend; PostgreSQL 17.

**Primary Dependencies**: Spring Boot, Spring Security, Spring JDBC, biblioteca JWT existente, biblioteca ou cliente HTTP OIDC compatível, React e Vite.

**Storage**: PostgreSQL existente. Nova tabela `federated_identity` com `provider`, `provider_subject`, `account_id` e `created_at`, restrição única composta em `(provider, provider_subject)` e referência a `app_user.id`.

**Testing**: A partir da Feature 004, testes automatizados são obrigatórios. Unit tests validarão resolução de conta e identidade; integration tests validarão callbacks, validação de tokens, criação/associação transacional e cookie JWT; Playwright validará iniciar login Microsoft/Google, sucesso, cancelamento e falha pública.

**Target Platform**: Ambiente local Windows 11 com Docker Compose; futura configuração de ambientes externos deverá registrar redirect URIs reais.

**Project Type**: Aplicação web com frontend React, API REST Spring Boot, banco PostgreSQL e integração OIDC com provedores externos.

**Performance Goals**: Não há metas de throughput ou latência. O objetivo é um fluxo federado pequeno, seguro e verificável.

**Constraints**: Somente Microsoft e Google; Authorization Code Flow com OIDC; identidade por `(provider, provider_subject)`; conta nova automaticamente sem conta elegível; associação automática por email confirmado elegível; conta pode possuir vários provedores; nenhum token externo persistido; nenhum MFA, recovery, perfil social ou revogação server-side.

**Scale/Scope**: Endpoints start/callback por provedor, tabela mínima de identidade, resolução/associação transacional de conta, emissão de JWT/cookie existente e interface mínima.

## Constitution Check

*Gate avaliado contra `docs/ai-handbook.md`, `docs/context-policy.md`, `docs/project-constitution.md`, `docs/architecture-vision.md`, `docs/adr/ADR-001-initial-architecture.md` e a governança atual.*

- **Simplicidade**: PASS. O fluxo mantém apenas dois provedores, dois callbacks e uma tabela mínima.
- **Evitar funcionalidade futura**: PASS. MFA, recovery, outros provedores, desvinculação completa, refresh externo e revogação server-side permanecem fora.
- **Reutilização**: PASS. Reutiliza app_user, JwtService, cookie HttpOnly, Spring, React, Vite e PostgreSQL.
- **Segurança mínima**: PASS. State/nonce, validação OIDC, secrets no backend e ausência de conta por email não confirmado são requisitos explícitos.
- **Associacão segura**: PASS. Identidade usa `(provider, provider_subject)` e email somente apoia associação elegível.
- **Integridade**: PASS. Conta e vínculo federado serão persistidos em transação e protegidos por unicidade composta.
- **Fonte de verdade**: PASS. O plano deriva de spec, grill e solutions sem alterar arquitetura existente.
- **Governança de branch**: PASS. Este artefato permanece na branch `spec/005-federated-authentication-foundation`.
- **Testes obrigatórios**: PASS. Unit, integration e Playwright são incorporados ao plano conforme o AI Handbook.
- **Custo e infraestrutura**: PASS. Não cria novos containers; secrets são configuração de ambiente.

## Research Summary (Phase 0)

As decisões necessárias já estão resolvidas nos artefatos da feature.

- **Identidade**: par `(provider, provider_subject)` é a chave da identidade federada.
- **Associação**: primeiro login elegível cria conta; email confirmado liga provedor à conta local elegível; uma conta pode acumular provedores.
- **OIDC**: Authorization Code Flow para Microsoft e Google com state e nonce gerados pelo backend.
- **Validação**: assinatura, issuer, audience, expiration e nonce devem ser validados antes de conta/vínculo/sessão.
- **Persistência**: tabela mínima `federated_identity`; identidade não persistirá tokens ou perfil social.
- **Sessão**: somente após persistência consistente será emitido JWT/cookie HttpOnly existente.
- **Alternativa considerada**: autenticação Implicit Flow foi rejeitada por ampliar exposição de tokens no frontend.
- **Alternativa considerada**: chave por email foi rejeitada porque identidade externa deve ser estável e não depender de email mutável.
- **Alternativa considerada**: criar conta sem validar email elegível foi rejeitada por risco de associação automática incorreta.

## Phase 1 Design

### Data Model

- `federated_identity`:
  - `provider`: `microsoft` ou `google`.
  - `provider_subject`: identificador externo validado da claim `sub`.
  - `account_id`: referência a `app_user.id`.
  - `created_at`: data de criação do vínculo.
- Restrição única composta em `(provider, provider_subject)`.
- `account_id` não é único, pois uma conta pode possuir Microsoft e Google.
- Nenhum campo de access token, refresh token, foto ou perfil social será criado.

### Interface Contract

- `GET /auth/federated/{provider}/start`: inicia o redirect OIDC.
- `GET /auth/federated/{provider}/callback`: recebe `code` e `state`, valida o fluxo e autentica ou associa.
- Apenas `microsoft` e `google` serão aceitos.
- O backend não aceitará `provider_subject`, `email` ou `accountId` enviados pelo frontend para alterar vínculo.
- Sucesso emitirá cookie JWT HttpOnly existente.
- Falhas públicas serão genéricas para callback, token, estado, dados insuficientes ou conflito.

### Quickstart Validation

1. Configurar app Microsoft e Google com redirect URIs locais.
2. Registrar uma conta local existente com email confirmado pelo provedor no teste.
3. Iniciar login federado Microsoft e concluir consentimento válido.
4. Confirmar criação automática ou associação à conta elegível conforme o cenário.
5. Confirmar emissão do cookie JWT local e acesso a `/auth/me`.
6. Repetir login pelo mesmo `(provider, provider_subject)` e confirmar mesma conta sem duplicidade.
7. Iniciar login Google com outra identidade elegível para a mesma conta e confirmar 1 conta/n provedores.
8. Tentar associar identidade já usada por outra conta e confirmar rejeição sem alteração.
9. Repetir callback com `state` inválido ou token inválido e confirmar rejeição sem conta/vínculo/cookie.
10. Cancelar consentimento e confirmar ausência de alteração.
11. Reiniciar backend/banco preservando volume e confirmar vínculo persistido.
12. Executar Playwright nos fluxos críticos.

## Project Structure

A feature seguirá a organização já existente:

```text
backend/
├── pom.xml
└── src/main/java/com/oraculum/backend/
    ├── auth/
    │   ├── JwtService.java
    │   ├── JwtAuthenticationFilter.java
    │   └── SecurityConfig.java
    └── federated/
        ├── FederatedIdentity.java
        ├── FederatedIdentityController.java
        ├── FederatedIdentityDtos.java
        ├── FederatedIdentityRepository.java
        └── FederatedIdentityService.java

backend/src/main/resources/
├── application.properties
└── schema.sql

frontend/src/
├── App.tsx
├── App.css
└── services/
    └── auth.ts

frontend/tests/
└── federated-auth.spec.ts

specs/005-federated-authentication-foundation/
├── spec.md
├── grill.md
├── solutions.md
└── plan.md
```

**Structure Decision**: Repositório web único com módulo mínimo `federated` no backend, UI mínima no frontend, tabela adicional no PostgreSQL existente e configuração OIDC por ambiente. Não serão criados novos containers obrigatórios.

## Constitution Re-check (Post-Design)

- **Simplicidade**: PASS. O design contém somente dois provedores, dois callbacks e uma tabela mínima.
- **Arquitetura existente**: PASS. Reutiliza Spring, PostgreSQL, JWT/cookie, React e Vite.
- **Escopo incremental**: PASS. Outros provedores, MFA, recovery, desvinculação completa e refresh externo permanecem fora.
- **Segurança**: PASS. State/nonce, validação OIDC, secrets no backend e vínculo por identidade única são requisitos.
- **Privacidade**: PASS. Nenhum token externo, perfil social ou dado desnecessário é persistido.
- **Testes**: PASS. Unit, integration e Playwright estão incorporados ao plano.
- **Governança**: PASS. Nenhum código de implementação é criado por este artefato de planejamento.

## Complexity Tracking

Não há violações da constituição que exijam justificativa. A tabela `federated_identity`, a transação de conta/vínculo e a validação OIDC são necessárias para implementar Microsoft/Google com unicidade e segurança mínima.
