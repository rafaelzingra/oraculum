# Implementation Plan: Family Members Foundation

**Branch**: `spec/004-family-members-foundation` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: `spec.md`, `grill.md`, `solutions.md` e Decisions 001-008 registradas no Grill.

## Summary

Implementar a fundação mínima de membros da família no Oraculum reutilizando a autenticação JWT da Feature 002 e a família persistida pela Feature 003. O backend persistirá membros associados à família atual, permitirá listar, marcar responsabilidade, desmarcar responsabilidade e remover membros. O frontend fornecerá uma interface mínima integrada à família autenticada.

## Technical Context

**Language/Version**: Java 21 no backend; React, Vite e TypeScript no frontend; PostgreSQL 17.

**Primary Dependencies**: Spring Boot, Spring Security, Spring JDBC, React e Vite.

**Storage**: PostgreSQL existente. Nova tabela mínima `family_member` vinculada a `family.id`, com identificador, nome, responsável booleano e data de criação.

**Testing**: A partir da Feature 004, testes automatizados serão obrigatórios conforme o AI Handbook. Testes unitários e de serviço validarão nome, isolamento por família, responsabilidade e remoção. Testes de integração validarão os endpoints protegidos. Playwright será usado no fluxo principal de criar família, adicionar membro, listar, alterar responsável e remover membro.

**Target Platform**: Ambiente local Windows 11 com Docker Compose contendo frontend, backend e PostgreSQL.

**Project Type**: Aplicação web com frontend React, API REST Spring Boot e banco PostgreSQL.

**Performance Goals**: Não há metas de throughput ou latência. O objetivo é um fluxo funcional pequeno e verificável.

**Constraints**: Nome normalizado por `trim()` com 2 a 50 caracteres; nomes podem se repetir; mais de um membro pode ser responsável; identificação da família somente pelo usuário JWT; remoção direta; sem contas de membro, convites, roles, permissões ou múltiplas famílias.

**Scale/Scope**: Uma entidade FamilyMember, uma tabela, quatro endpoints mínimos e uma interface mínima integrada à família atual.

## Constitution Check

*Gate avaliado contra `docs/ai-handbook.md`, `docs/context-policy.md`, `docs/project-constitution.md`, `docs/architecture-vision.md`, `docs/adr/ADR-001-initial-architecture.md` e a governança atual.*

- **Simplicidade**: PASS. A feature contém somente membro, responsabilidade, consulta e remoção mínimos.
- **Evitar funcionalidade futura**: PASS. Contas de membro, convites, roles, permissões, perfis completos e múltiplas famílias permanecem fora.
- **Reutilização**: PASS. Reutiliza JWT, família, Spring, React, Vite, PostgreSQL e Compose já existentes.
- **Segurança mínima**: PASS. JWT fornece identidade e toda operação resolve a família pelo usuário autenticado.
- **Isolamento**: PASS. Identificadores de família ou usuário não são aceitos do cliente e o membro é validado contra a família atual.
- **Integridade da persistência**: PASS. Falhas de insert, update ou delete não confirmam alteração inexistente.
- **Fonte de verdade**: PASS. O plano deriva da spec, grill e solutions sem alterar arquitetura existente.
- **Governança de branch**: PASS. Este artefato permanece na branch `spec/004-family-members-foundation`.
- **Testes obrigatórios**: PASS. Unit tests, integration tests e Playwright estão incorporados ao plano conforme o AI Handbook atualizado.
- **Custo e infraestrutura**: PASS. Não cria containers, serviços remotos ou integrações externas.

## Research Summary (Phase 0)

As decisões necessárias já estão resolvidas em `spec.md`, `grill.md` e `solutions.md`.

- **Identidade**: o identificador do usuário será obtido do `Authentication` criado pelo filtro JWT da Feature 002.
- **Família atual**: será localizada pela associação `user_family` criada pela Feature 003.
- **Modelagem**: `FamilyMember` terá UUID, família, nome, responsável booleano e data de criação.
- **Nome**: `trim()` externo, limites 2 a 50 caracteres, nomes internos preservados e repetição permitida.
- **Responsabilidade**: booleano `responsible`, com múltiplos responsáveis permitidos e sem autorização derivada.
- **Persistência**: PostgreSQL referenciará família por chave estrangeira e operações validarão a família atual.
- **API**: POST, GET, PATCH e DELETE sobre `/families/me/members`.
- **Testes**: obrigatórios por feature a partir da Feature 004, incluindo Playwright para o fluxo crítico.
- **Alternativa considerada**: aceitar `familyId` no payload foi rejeitada por permitir operação sobre família não pertencente ao usuário.
- **Alternativa considerada**: criar `app_user` para cada membro foi rejeitada por antecipar conta e autenticação de membro.
- **Alternativa considerada**: modelar responsável como role ou permissões foi rejeitada por ampliar o domínio além da fundação.

## Phase 1 Design

### Data Model

- `FamilyMember`: UUID técnico, `family_id`, nome normalizado, responsável booleano e data de criação.
- `family_id` referencia `family.id`.
- Nome não é único.
- Responsável não é único; mais de um membro pode ter `responsible = true`.
- Nenhum campo de conta, convite, role, permissões ou perfil completo será incluído.

### Interface Contract

- `POST /families/me/members`: entrada `{ "name": "..." }`; cria membro na família atual.
- `GET /families/me/members`: lista membros da família atual ou retorna lista vazia.
- `PATCH /families/me/members/{memberId}`: entrada `{ "responsible": true }`; altera responsabilidade.
- `DELETE /families/me/members/{memberId}`: remove diretamente o membro da família atual.
- O backend nunca aceita família ou usuário enviado pelo cliente.
- Nome inválido, família inexistente, membro de outra família e ausência de JWT são rejeitados sem confirmar alteração inexistente.

### Quickstart Validation

1. Iniciar frontend, backend e PostgreSQL pelo Compose existente.
2. Registrar e autenticar uma conta.
3. Criar uma família pela Feature 003.
4. Consultar membros e confirmar lista vazia.
5. Adicionar membro com nome válido e confirmar persistência.
6. Adicionar membro com nome igual e confirmar que ambos têm identificador técnico distinto.
7. Marcar dois membros como responsáveis e confirmar persistência de ambos.
8. Desmarcar um responsável e confirmar que o outro permanece responsável.
9. Tentar operar membro de outra família e confirmar rejeição.
10. Remover membro e confirmar que ele desaparece da família atual.
11. Reiniciar backend e PostgreSQL que preservem o volume e confirmar persistência.
12. Confirmar que usuário sem família ou sem JWT não gerencia membros.
13. Executar Playwright no fluxo principal de criação, consulta, responsabilidade e remoção.

## Project Structure

A feature seguirá a organização já existente:

```text
backend/
├── pom.xml
└── src/main/java/com/oraculum/backend/
    ├── auth/
    │   └── SecurityConfig.java
    ├── family/
    │   └── implementação da Feature 003
    └── member/
        ├── FamilyMember.java
        ├── FamilyMemberController.java
        ├── FamilyMemberDtos.java
        ├── FamilyMemberRepository.java
        └── FamilyMemberService.java

backend/src/main/resources/
├── application.properties
└── schema.sql

frontend/src/
├── App.tsx
├── App.css
├── services/
│   └── member.ts
└── types/
    └── member.ts

frontend/ ou tests/
└── cenários Playwright da feature

specs/004-family-members-foundation/
├── spec.md
├── grill.md
├── solutions.md
└── plan.md
```

**Structure Decision**: Repositório web único com módulo mínimo `member` no backend, serviço mínimo no frontend e tabela adicional no PostgreSQL existente. Não serão criados novos containers ou integrações externas.

## Constitution Re-check (Post-Design)

- **Simplicidade**: PASS. O design usa uma entidade, uma tabela e quatro endpoints mínimos.
- **Decisões arquiteturais existentes**: PASS. React, Vite, Spring Boot e PostgreSQL permanecem alinhados à arquitetura inicial.
- **Escopo incremental**: PASS. Contas de membro, convites, roles e múltiplas famílias continuam fora.
- **Isolamento**: PASS. Família vem do usuário JWT e não do payload do cliente.
- **Segurança**: PASS. Todos os endpoints dependem do mecanismo JWT existente.
- **Testes**: PASS. Unit, integration e Playwright serão registrados nas tasks futuras e executados na implementação.
- **Governança**: PASS. Nenhum código de implementação é criado por este artefato de planejamento.

## Complexity Tracking

Não há violações da constituição que exijam justificativa. A tabela `family_member` e os quatro endpoints são necessários para persistir e operar a fundação mínima de membros. O booleano responsável evita criar role, autorização ou abstrações de permissão.
