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