# Implementation Plan: Family Foundation

**Branch**: `spec/003-family-foundation` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: `spec.md`, `grill.md`, `solutions.md` e Decisions 001-008 registradas no Grill.

## Summary

Implementar a fundação mínima de família no Oraculum usando a identidade JWT já fornecida pela Feature 002. O backend persistirá uma família e uma associação mínima entre usuário e família no PostgreSQL, criando ambos em uma única transação e garantindo uma única associação por usuário. O frontend consultará `GET /families/me` após autenticação e exibirá criação mínima, família existente, validação e falhas públicas da API.

## Technical Context

**Language/Version**: Java 21 no backend; React, Vite e TypeScript no frontend; PostgreSQL 17.

**Primary Dependencies**: Spring Boot, Spring Security, JDBC existente no ecossistema Spring, React e Vite.

**Storage**: PostgreSQL existente da Feature 002. Novas tabelas mínimas para `family` e associação `user_family`. Restrição única em `user_family.user_id` e sem unicidade em nome de família.

**Testing**: Testes unitários e de integração focados em validação do nome, criação autenticada, consulta autenticada, usuário sem família, usuário já associado, transação e criação concorrente.

**Target Platform**: Ambiente local Windows 11 com Docker Compose contendo frontend, backend e PostgreSQL.

**Project Type**: Aplicação web com frontend React, API REST Spring Boot e banco PostgreSQL.

**Performance Goals**: Não há metas de throughput ou latência. O objetivo é um fluxo funcional pequeno e verificável.

**Constraints**: Uma família por usuário nesta feature; nome normalizado por `trim()` com 2 a 50 caracteres; identidade obtida somente do JWT existente; sem membros, convites, papéis, múltiplas famílias, edição ou exclusão.

**Scale/Scope**: Uma entidade família, uma associação mínima, dois endpoints protegidos e uma interface mínima de criação e consulta.

## Constitution Check

*Gate avaliado contra `docs/project-constitution.md`, `docs/architecture-vision.md`, `docs/adr/ADR-001-initial-architecture.md` e a governança atual.*

- **Simplicidade**: PASS. A feature contém somente família, associação, criação, consulta e interface mínima.
- **Evitar funcionalidade futura**: PASS. Membros, convites, responsáveis, papéis, compartilhamento e múltiplas famílias permanecem fora do escopo.
- **Reutilização**: PASS. Reutiliza Spring Boot, Spring Security/JWT, React, Vite, PostgreSQL e Compose já existentes.
- **Segurança mínima**: PASS. Ambos os endpoints dependem do JWT e o proprietário é obtido da autenticação, nunca do payload.
- **Integridade da persistência**: PASS. A criação família-associação ocorre em transação e o banco impõe unicidade por usuário.
- **Fonte de verdade**: PASS. O plano deriva somente da spec, grill e solutions sem alterar arquitetura existente.
- **Governança de branch**: PASS. O trabalho deste plano permanece em documentação da branch `spec/003-family-foundation`.
- **Custo e infraestrutura**: PASS. Não cria containers, serviços remotos ou integrações externas.

## Research Summary (Phase 0)

As decisões necessárias já estão resolvidas nos artefatos de feature.

- **Identidade**: o identificador do usuário será obtido do `Authentication` criado pelo filtro JWT da Feature 002.
- **Modelagem**: `Family` terá identificador, nome e data de criação; `UserFamily` terá identificador opcional, usuário, família e data de associação.
- **Unicidade**: `UNIQUE(user_id)` em `user_family` é a garantia efetiva contra múltiplas famílias e concorrência.
- **Transação**: família e associação serão inseridas em uma única transação do serviço.
- **Nome**: `trim()` remove espaços externos; capitalização e espaços internos são preservados.
- **API**: `POST /families` cria e `GET /families/me` consulta.
- **Alternativa considerada**: guardar `family_id` diretamente em `app_user` foi rejeitada porque cria acoplamento desnecessário entre autenticação e família e não separa claramente as entidades.
- **Alternativa considerada**: verificar apenas existência em serviço foi rejeitada porque não protege criação concorrente.

## Phase 1 Design

### Data Model

- `Family`: identificador UUID, nome com 2 a 50 caracteres após trim e data de criação.
- `UserFamily`: associação entre UUID do usuário e UUID da família, com data de associação e unicidade por `user_id`.
- Nomes podem se repetir.
- Nenhum campo de membro, papel, convite ou responsável será persistido.

### Interface Contract

- `POST /families`: entrada `{ "name": "..." }`; cria a primeira família do usuário autenticado.
- `GET /families/me`: retorna `{ "id": "...", "name": "..." }`, inexistência explícita ou rejeição por autenticação.
- Nome inválido, usuário já associado e falha de banco não confirmam criação ou associação.
- O backend nunca aceita identificador de proprietário ou campos de membro no contrato.

### Quickstart Validation

1. Iniciar frontend, backend e PostgreSQL pelo Compose existente.
2. Registrar e autenticar uma conta sem família.
3. Consultar `GET /families/me` e confirmar a indicação de inexistência.
4. Criar uma família com nome válido e consultar novamente.
5. Reiniciar backend e banco que preservem o volume e confirmar a persistência.
6. Tentar criar segunda família e confirmar rejeição sem alteração da primeira.
7. Repetir criação concorrente pela mesma conta e confirmar somente uma família e um vínculo.
8. Validar nome vazio, espaços, limites inferiores/superiores e nome fora do limite.
9. Criar ou consultar sem JWT válido e confirmar acesso rejeitado.

## Project Structure

A feature seguirá a organização já existente:

```text
backend/
├── pom.xml
└── src/main/java/com/oraculum/backend/
    ├── auth/
    │   ├── JwtAuthenticationFilter.java
    │   └── SecurityConfig.java
    └── family/
        ├── Family.java
        ├── FamilyController.java
        ├── FamilyDtos.java
        ├── FamilyRepository.java
        ├── FamilyService.java
        └── UserFamily.java

backend/src/main/resources/
├── application.properties
└── schema.sql

frontend/src/
├── App.tsx
├── services/
│   └── family.ts
└── types/
    └── family.ts

specs/003-family-foundation/
├── spec.md
├── grill.md
├── solutions.md
└── plan.md
```

**Structure Decision**: Repositório web único com um módulo mínimo `family` no backend, serviço mínimo no frontend e alterações somente no PostgreSQL já existente. Não serão criados novos diretórios de infraestrutura ou serviços auxiliares.

## Constitution Re-check (Post-Design)

- **Simplicidade**: PASS. O design usa entidades mínimas, dois endpoints e uma transação.
- **Decisões arquiteturais existentes**: PASS. Reutiliza React, Vite, Spring Boot e PostgreSQL da arquitetura inicial.
- **Escopo incremental**: PASS. O plano não inclui membros, convites, papéis, múltiplas famílias ou recursos futuros.
- **Integridade**: PASS. Restrições únicas e transações cobrem concorrência e falhas parciais.
- **Segurança**: PASS. JWT existente fornece identidade e payload não determina proprietário.
- **Governança**: PASS. Nenhum código de implementação é criado por este artefato de planejamento.

## Complexity Tracking

Não há violações da constituição que exijam justificativa. A restrição única em `user_id` e a transação são necessárias para garantir uma única associação ativa e impedir criação parcial ou concorrente duplicada.
