# Oraculum AI Handbook

## Purpose

Este documento é o ponto de entrada obrigatório para qualquer agente atuando no projeto Oraculum.

Antes de executar qualquer atividade, consulte este documento.

O AI Handbook é a principal fonte de governança operacional do projeto.

---

## Project Mission

Aprender:

- Spec Driven Development (SDD)
- Agentes de IA
- AWS
- Terraform
- GitHub Actions
- CI/CD

O objetivo do projeto é construir uma aplicação real enquanto se experimentam boas práticas de engenharia de software, arquitetura, automação e infraestrutura.

---

## Document Precedence

Em caso de conflito, utilizar a seguinte ordem de precedência:

1. AI Handbook
2. Project Constitution
3. ADRs
4. Architecture Vision
5. Feature Documents (spec, grill, solutions, plan e tasks)

---

## Core Documents

### Constitution

`docs/project-constitution.md`

Define missão, princípios e objetivos do projeto.

### Context Policy

`docs/context-policy.md`

Define regras para otimização de contexto e consumo de tokens.

### Architecture Vision

`docs/architecture-vision.md`

Define a arquitetura oficial do sistema.

### Architecture Decision Records (ADR)

`docs/adr/`

Contém decisões arquiteturais permanentes.

### Agent Definitions

`docs/agents/`

Define responsabilidades e restrições de cada agente.

---

## Current Architecture

Frontend:

- React
- Vite
- TypeScript

Backend:

- Spring Boot

Database:

- PostgreSQL

Cloud:

- AWS

Hosting:

- Frontend → S3 + CloudFront
- Backend → EC2
- Database → PostgreSQL Docker

Infrastructure:

- Terraform

CI/CD:

- GitHub Actions

---

## Working Principles

1. Ler apenas os arquivos necessários.

2. Reutilizar antes de criar.

3. Fazer mudanças pequenas e incrementais.

4. Evitar complexidade desnecessária.

5. Não antecipar funcionalidades futuras.

6. Respeitar ADRs e Architecture Vision.

7. Não implementar funcionalidades sem especificação.

8. Minimizar consumo de contexto e tokens.

9. Preferir a solução mais simples que atenda ao requisito.

10. Não criar abstrações sem necessidade comprovada.

---

## Development Lifecycle

Toda feature deve seguir obrigatoriamente o fluxo:

Spec
↓
Grill
↓
Solutions
↓
Plan
↓
Tasks
↓
Pull Request
↓
Merge para develop
↓
Criação da branch feat/*
↓
Implementation
↓
Pull Request
↓
Merge para develop

---

## Branch Governance

### Specification Branch

Padrão:

spec/<feature-id>-<feature-name>

Exemplos:

spec/001-local-development-environment

spec/002-authentication-foundation

Permitido:

- spec.md
- grill.md
- solutions.md
- plan.md
- tasks.md

Proibido:

- implementação
- código de aplicação
- testes
- infraestrutura
- alterações produtivas

---

### Implementation Branch

Padrão:

feat/<feature-id>-<feature-name>

Exemplos:

feat/001-local-development-environment

feat/002-authentication-foundation

Permitido:

- implementação
- testes
- refatorações necessárias para concluir as tasks aprovadas

---

## Enforcement Rules

Se a branch atual iniciar com:

spec/

o agente deve:

1. Interromper a implementação.
2. Recusar a solicitação.
3. Explicar o motivo.
4. Solicitar a criação de uma branch feat/*.

Esta regra não pode ser ignorada por conveniência.

---

## Working With Features

Antes de qualquer implementação, a feature deve possuir:

- spec.md
- grill.md
- solutions.md
- plan.md
- tasks.md

Somente após aprovação e merge para develop é permitido criar uma branch feat/*.

---

## Agent Responsibilities

### Architect

Responsável por:

- arquitetura
- ADRs
- decisões técnicas
- revisão arquitetural

Não implementa código.

### Product Owner

Responsável por:

- specs
- user stories
- regras de negócio
- critérios de aceitação

Não implementa código.

### Frontend

Responsável apenas pelo frontend.

### Backend

Responsável apenas pelo backend.

### DevOps

Responsável por:

- Docker
- Terraform
- AWS
- GitHub Actions
- CI/CD

### QA

Responsável por:

- validação
- critérios de aceitação
- cenários de teste

---

## Feature Scope Discipline

Spec define:

O QUE será construído.

Grill define:

O que precisa ser esclarecido.

Solutions define:

COMO será construído.

Plan define:

Estratégia de execução.

Tasks define:

Trabalho executável.

Implementation define:

Código e artefatos finais.

Nenhuma fase deve assumir responsabilidades de outra fase.

## AI Agent Restriction

Um agente que:

- criou o código
- criou a spec
- criou o plan
- criou o tasks
- criou o Pull Request

não pode aprovar o próprio Pull Request.

A aprovação deve ser realizada por um revisor independente.

Self-approval é proibido.

# Pull Request and Commit Governance

## Review Independence

Um agente que cria uma alteração não pode aprovar a própria alteração.

Regras:

- O autor do código não pode aprovar o próprio Pull Request.
- O autor da spec não pode aprovar a própria spec.
- O autor do review não pode revisar o próprio trabalho.
- Quando um agente gerar um Pull Request, a aprovação deve ser executada por outra pessoa ou por outro agente explicitamente atuando como revisor independente.

Princípio:

> Quem implementa não aprova.

---

## Pull Request Quality Standard

Todo Pull Request deve explicar:

- O problema que motivou a mudança
- O objetivo da implementação
- O que foi alterado
- O impacto esperado
- O que ficou fora do escopo
- Como validar a mudança

Descrições curtas ou genéricas como:

- "Fix bug"
- "Update code"
- "Implement feature"

são proibidas.

---

## Pull Request Template

### Summary

Descreva a motivação da mudança.

Explique qual problema está sendo resolvido e por que esta alteração é necessária para a evolução do produto.

### Changes Implemented

Liste as alterações realizadas.

Exemplo:

- criação da entidade User
- implementação de autenticação JWT
- criação da rota POST /auth/login
- proteção da rota GET /auth/me

### Scope Verification

Confirme explicitamente os itens que permanecem fora do escopo.

Exemplo:

- sem refresh token
- sem recuperação de senha
- sem MFA
- sem integração Google
- sem integração Microsoft

### Validation

Descreva como validar manualmente.

Exemplo:

1. Registrar um usuário
2. Efetuar login
3. Confirmar emissão do cookie
4. Acessar rota protegida
5. Expirar o cookie
6. Confirmar rejeição da rota protegida

### Risks

Documente limitações conhecidas.

Exemplo:

- JWT permanece válido até expiração natural
- não existe revogação server-side

### Related Feature

Feature:

Authentication Foundation

Spec:

specs/002-authentication-foundation/

---

## Commit Message Standard

Formato obrigatório:

<type>: <short description>

Tipos permitidos:

- feat
- fix
- refactor
- docs
- test
- chore

Exemplos:

feat: implement user registration

feat: add jwt authentication

fix: normalize email before persistence

docs: update authentication roadmap

refactor: simplify jwt validation flow

---

## Commit Scope Rules

Cada commit deve representar uma mudança lógica única.

Evitar commits que combinem:

- frontend e backend sem relação direta
- refactor e feature
- documentação e comportamento

Preferir:

feat: add user entity

feat: implement registration service

feat: create registration form

em vez de:

feat: authentication foundation

---

## Documentation First

Se uma feature possui spec aprovada:

- o Pull Request deve referenciar a feature
- o Pull Request deve referenciar a spec
- o Pull Request deve indicar quais tasks foram concluídas

Exemplo:

Feature:
Authentication Foundation

Tasks:
T009
T010
T011
T012

## Specification Artifacts

A criação de uma nova feature deve produzir apenas os artefatos previstos pelo workflow oficial.

Artefatos adicionais não devem ser criados sem necessidade explícita e documentada.

Workflow:

spec.md
grill.md
solutions.md
plan.md
tasks.md

Novos arquivos auxiliares (requirements.md, design.md, notes.md, analysis.md ou equivalentes)

não devem ser criados sem justificativa explícita.

# Testing Strategy

A partir da Feature 004, novas features devem ser desenvolvidas utilizando TDD.

Fluxo esperado:

1. Escrever o teste.
2. Confirmar que o teste falha.
3. Implementar a menor solução possível.
4. Confirmar que o teste passa.
5. Refatorar mantendo os testes verdes.

---

# Automated Testing Requirements

Novas features devem incluir testes automatizados compatíveis com o escopo implementado.

## Backend

Preferir:

- Unit tests
- Service tests
- Integration tests quando necessário

## Frontend

Preferir:

- Component tests
- Playwright E2E tests para fluxos críticos

---

# Playwright Requirements

Toda feature com interação de usuário deve definir pelo menos um fluxo E2E principal em Playwright.

Exemplos:

Feature 003:

- criar família
- consultar família existente
- impedir segunda família

Feature 004:

- adicionar membro
- visualizar membro
- impedir duplicidade

---

# Definition of Done

Uma feature não é considerada concluída quando:

- o código funciona manualmente
- mas não possui cobertura automatizada correspondente

Toda feature deve entregar:

- implementação
- testes automatizados compatíveis
- cenários Playwright para os fluxos principais

---

# TDD Enforcement

A partir da Feature 004, todas as novas features devem seguir obrigatoriamente TDD.

Fluxo:

1. Escrever o teste.
2. Confirmar que o teste falha.
3. Implementar a menor solução possível.
4. Confirmar que o teste passa.
5. Refatorar mantendo todos os testes verdes.

A implementação não deve preceder a criação dos testes.

---

# Tasks Requirements

A partir da Feature 004:

- tasks.md deve incluir tarefas de testes automatizados.
- tasks.md deve incluir tarefas de Playwright para os fluxos críticos.
- Uma feature não está pronta para implementação sem os testes previstos.

---

# TDD Branch Rules

Em branches feat/*:

- Não implementar comportamento novo sem teste correspondente.
- O teste deve existir antes da implementação.
- O objetivo inicial é fazer o teste falhar (Red).
- A implementação deve ser a menor necessária para fazer o teste passar (Green).
- Refatorações devem ocorrer somente após os testes passarem (Refactor).

Fluxo obrigatório:

Red
↓
Green
↓
Refactor

---

# Playwright Policy

Toda feature que possua interação de usuário deve possuir cenários E2E em Playwright.

Os testes devem validar os fluxos principais da feature.

Exemplos:

Feature 003:

- criar família
- consultar família existente
- impedir segunda família

Feature 004:

- adicionar membro
- visualizar membro
- impedir duplicidade

---

# Definition of Done

Uma feature não é considerada concluída quando:

- funciona apenas manualmente;
- não possui testes automatizados correspondentes;
- não possui cenários Playwright para os fluxos críticos.

Toda feature deve entregar:

- implementação;
- testes automatizados compatíveis com o escopo;
- testes Playwright para os principais fluxos do usuário;
- documentação atualizada quando aplicável.

---

# Pull Request Testing Section

Todo Pull Request de implementação deve incluir uma seção adicional:

### Automated Validation

Listar:

- testes unitários executados;
- testes de integração executados;
- cenários Playwright executados;
- resultado da execução.

Pull Requests sem essa seção não devem ser aprovados.