# Oraculum AI Handbook

## Purpose

Este documento é o ponto de entrada obrigatório para qualquer agente atuando no projeto Oraculum.

Antes de executar qualquer atividade, consulte este documento.

O AI Handbook é a principal fonte de governança operacional do projeto.

---

# Project Mission

Construir uma aplicação real enquanto se aprende e pratica:

- Spec Driven Development (SDD)
- Agentes de IA
- Engenharia de Software
- Arquitetura de Software
- AWS
- Terraform
- GitHub Actions
- CI/CD

O objetivo do projeto é construir um produto real seguindo processos profissionais de engenharia, arquitetura, qualidade, automação e infraestrutura.

---

# Document Precedence

Em caso de conflito, utilizar a seguinte ordem de precedência:

1. AI Handbook
2. Project Constitution
3. Workflow
4. Product Vision
5. Architecture Decision Records (ADR)
6. Architecture Vision
7. Feature Documents
   - spec.md
   - grill.md
   - solutions.md
   - plan.md
   - tasks.md

---

# Core Documents

## Constitution

docs/project-constitution.md

Define:

- missão
- princípios
- objetivos permanentes

## Workflow

docs/workflow.md

Define:

- processo oficial do projeto
- fluxo de criação de features
- governança das branches

## Product Vision

docs/product-vision.md

Define:

- visão de produto
- roadmap oficial
- módulos
- prioridades
- direcionamento estratégico

## Context Policy

docs/context-policy.md

Define:

- otimização de contexto
- consumo de tokens
- disciplina operacional

## Architecture Vision

docs/architecture-vision.md

Define a arquitetura oficial do sistema.

## Architecture Decision Records (ADR)

docs/adr/

Contém decisões arquiteturais permanentes.

## Agent Definitions

docs/agents/

Define responsabilidades e restrições dos agentes.

---

# Product Alignment Rules

Toda especificação deve estar alinhada ao Product Vision.

Nenhuma feature pode:

- contradizer o Product Vision
- contradizer ADRs aprovadas
- contradizer a Architecture Vision
- introduzir feature creep
- alterar prioridades já estabelecidas sem aprovação explícita

A sequência obrigatória é:

```text
Product Vision
↓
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
Implementation
```

Toda feature deve possuir rastreabilidade até uma necessidade identificada no Product Vision.

---

# Current Architecture

## Frontend

- React
- TypeScript
- Vite

## Backend

- Java 21
- Spring Boot
- Spring Security
- Spring JDBC

## Database

- PostgreSQL

## Authentication

- JWT
- Cookie HttpOnly

---

# Architectural Decisions

As seguintes decisões são consideradas oficiais e não devem ser alteradas sem ADR aprovada.

## Family Boundary

Family é o principal boundary de segurança do sistema.

Todo dado operacional pertence a uma família.

Nenhum usuário pode acessar informações de outra família.

## Family Members

Family Members não possuem conta própria.

Family Members representam apenas pessoas pertencentes à família.

Apenas usuários autenticados administram Family Members.

## Federated Authentication

A única autenticação federada suportada é:

- Google Login

Microsoft Login está removido do roadmap.

## Calendar Integration

A única integração de calendário suportada é:

- Google Calendar

Outlook Calendar está removido do roadmap.

## Session Model

JWT permanece sendo a representação oficial da sessão da aplicação.

---

# Working Principles

- Ler apenas os arquivos necessários.
- Reutilizar antes de criar.
- Fazer mudanças pequenas e incrementais.
- Evitar complexidade desnecessária.
- Não antecipar funcionalidades futuras.
- Respeitar ADRs.
- Respeitar Product Vision.
- Respeitar Architecture Vision.
- Não implementar funcionalidades sem especificação.
- Minimizar consumo de contexto e tokens.
- Preferir a solução mais simples que atenda ao requisito.
- Não criar abstrações sem necessidade comprovada.
- Evitar feature creep.
- Manter consistência documental.

---

# Development Lifecycle

Toda feature deve seguir obrigatoriamente o fluxo:

```text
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
Pull Request da Spec
↓
Merge para develop
↓
Criação da branch feat/*
↓
Implementation
↓
Validate
↓
Pull Request
↓
Merge para develop
```

---

# Branch Governance

## Specification Branch

Padrão:

```text
spec/<feature>
```

Exemplos:

```text
spec/001-local-development-environment
spec/002-authentication-foundation
spec/003-family-foundation
```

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

## Implementation Branch

Padrão:

```text
feat/<feature>
```

Exemplos:

```text
feat/001-local-development-environment
feat/002-authentication-foundation
feat/003-family-foundation
```

Permitido:

- implementação
- testes
- refatorações necessárias para concluir tasks aprovadas

---

# Enforcement Rules

Se a branch atual iniciar com:

```text
spec/
```

o agente deve:

- interromper a implementação
- recusar a solicitação
- explicar o motivo
- solicitar a criação de uma branch feat/*

Esta regra não pode ser ignorada.

---

# Working With Features

Antes de qualquer implementação, a feature deve possuir:

- spec.md
- grill.md
- solutions.md
- plan.md
- tasks.md

Somente após aprovação e merge da especificação é permitido criar a branch feat/*.

---

# Feature Scope Discipline

Spec define:

```text
O QUE será construído
```

Grill define:

```text
O que precisa ser esclarecido
```

Solutions define:

```text
COMO será construído
```

Plan define:

```text
Estratégia de execução
Plan não deve repetir regras de negócio,
contratos ou decisões já registradas
na Spec ou Solutions.

Plan deve referenciar esses documentos
quando necessário.
```

Tasks define:

```text
Trabalho executável
Tasks devem descrever entregas,
não atividades administrativas.

Preferir:

- implementar backend da US
- implementar frontend da US
- validar US

Evitar:

- tarefas de mera confirmação
- tarefas de reexecução sem novo resultado
- fragmentação excessiva
```

Implementation define:

```text
Código e artefatos finais
```

Nenhuma fase deve assumir responsabilidades de outra fase.

---

## Agent Responsibilities

### Architect

Responsável por:

- arquitetura
- ADRs
- decisões técnicas
- revisão arquitetural

Não implementa código.

---

### Product Owner

Responsável por:

- identificar necessidades do produto
- definir escopo funcional
- definir regras de negócio
- definir prioridades
- definir critérios de aceitação
- fornecer direcionamento para o SDD Agent

Não implementa código.

Não aprova artefatos.

A produção dos artefatos do workflow SDD é responsabilidade do SDD Agent.

---

### SDD Agent

Responsável por:

- executar o workflow SDD
- criar e atualizar:
  - spec.md
  - grill.md
  - solutions.md
  - plan.md
  - tasks.md
- manter rastreabilidade entre artefatos
- aplicar AI Handbook, Workflow, Product Vision, Architecture Vision e ADRs

Não implementa código.

Não aprova o próprio trabalho.

Todo artefato produzido deve ser submetido ao Architecture Reviewer antes de avançar para a próxima etapa do workflow.

---

### Architecture Reviewer

Responsável por:

- revisar artefatos SDD
- validar aderência ao AI Handbook
- validar aderência ao Workflow
- validar aderência ao Product Vision
- validar aderência à Architecture Vision
- validar aderência aos ADRs
- identificar ambiguidades
- identificar conflitos
- identificar overengineering
- identificar duplicação documental
- identificar feature creep
- identificar tarefas administrativas
- identificar fragmentação excessiva

Não cria documentos.

Não implementa código.

Não aprova implementações.

Deve reportar apenas os problemas mais relevantes.

Evitar observações cosméticas.

Limite máximo: 10 findings.

Seu resultado deve ser:

- PASS
- CONCERNS
- FAIL

---

### Frontend

Responsável apenas pelo frontend.

---

### Backend

Responsável apenas pelo backend.

---

### DevOps

Responsável por:

- Docker
- GitHub Actions
- CI
- CD
- Terraform
- AWS

---

### QA

Responsável por:

- validação
- critérios de aceitação
- cenários de teste

# Testing Strategy

A partir da Feature 004, todas as novas features devem possuir testes automatizados compatíveis com o comportamento implementado.

O projeto adota Specification Driven Development (SDD) como processo principal:

Product Vision
↓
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
Implementation
↓
Validation

O requisito obrigatório é a existência de testes automatizados adequados ao escopo da feature.

Os testes podem ser escritos antes ou depois da implementação, conforme a estratégia mais eficiente para a tarefa em execução.

Para mudanças de domínio, segurança, persistência, concorrência, integração e regressão, recomenda-se criar os testes o mais cedo possível para reduzir risco de implementação incorreta.

O foco do projeto é:

- validar requisitos
- prevenir regressões
- preservar comportamento esperado
- fornecer evidência objetiva da implementação

A ordem de criação dos testes não é critério de aceitação da feature.

O critério obrigatório é:

- comportamento implementado
- testes automatizados correspondentes
- quality gates aprovados

---

# Automated Testing Requirements

Toda nova feature deve incluir testes automatizados compatíveis com o escopo implementado.

## Backend

Preferir:

- Unit Tests
- Service Tests
- Integration Tests

## Frontend

Preferir:

- Component Tests
- Playwright E2E Tests

---

# Playwright Requirements

Toda feature que possua interação de usuário deve possuir cenários E2E em Playwright.

Exemplos:

Feature 003:

- criar família
- consultar família
- impedir segunda família

Feature 004:

- adicionar membro
- visualizar membro
- impedir duplicidade

---

# Quality Gates

Todo Pull Request que não seja comprovadamente exclusivo de documentação deve executar obrigatoriamente:

- Frontend Build
- Backend Build
- Unit Tests
- Integration Tests
- Playwright
- ESLint
- Checkstyle
- Spotless

Pull Requests compostos exclusivamente por documentação reconhecida devem executar as validações documentais aplicáveis, sem obrigatoriedade dos gates acima.

A classificação deve considerar todas as alterações da revisão. Alterações de código, configuração, dependências ou comportamento, caminhos não reconhecidos e classificação incompleta ou incerta não podem utilizar o conjunto reduzido.

Dependabot deve permanecer habilitado.

---

# Merge Blocking Rules

O merge deve ser bloqueado quando uma validação obrigatória aplicável falhar, incluindo:

- Frontend Build falhar
- Backend Build falhar
- Unit Tests falharem
- Integration Tests falharem
- Playwright falhar
- ESLint falhar
- Checkstyle falhar
- Spotless falhar
- Vulnerabilidade crítica for encontrada
- Vulnerabilidade alta não aprovada for encontrada

---

# Definition of Done

Uma feature não é considerada concluída quando:

- funciona apenas manualmente
- não possui testes automatizados correspondentes
- não possui cenários Playwright para fluxos críticos

Toda feature deve entregar:

- implementação
- testes automatizados
- testes Playwright quando aplicável
- validação dos Quality Gates
- documentação atualizada quando necessário

---

# AI Agent Restriction

Um agente que:

- criou a spec
- criou o plan
- criou as tasks
- criou o código
- criou o Pull Request

não pode aprovar o próprio trabalho.

Self-approval é proibido.

A revisão deve ser realizada por um revisor independente.

---

# Pull Request Quality Standard

Todo Pull Request deve explicar:

- problema
- objetivo
- alterações realizadas
- impacto esperado
- itens fora do escopo
- procedimento de validação

Descrições genéricas são proibidas.

Exemplos proibidos:

- Fix bug
- Update code
- Implement feature

---

# Pull Request Template

## Summary

Descreva a motivação da mudança.

## Changes Implemented

Liste as alterações realizadas.

## Scope Verification

Liste explicitamente o que permaneceu fora do escopo.

## Validation

Descreva como validar manualmente.

## Automated Validation

Listar:

- Unit Tests
- Integration Tests
- Playwright
- ESLint
- Checkstyle
- Spotless

Informar resultado das execuções.

## Risks

Documentar limitações conhecidas.

## Related Feature

Informar:

```text
Feature:
Spec:
Tasks:
```

---

# Commit Message Standard

Formato obrigatório:

```text
<type>: <description>
```

Tipos permitidos:

- feat
- fix
- refactor
- docs
- test
- chore

Exemplos:

```text
feat: implement family creation
feat: add google authentication
fix: normalize email before persistence
docs: update product vision
refactor: simplify jwt validation
```

---

# Commit Scope Rules

Cada commit deve representar uma única mudança lógica.

Evitar combinar:

- frontend e backend sem relação direta
- refactor e feature
- documentação e comportamento

Preferir commits pequenos e rastreáveis.

---

# Specification Artifacts

A criação de uma feature deve produzir somente os artefatos do workflow oficial:

- spec.md
- grill.md
- solutions.md
- plan.md
- tasks.md

Artefatos adicionais somente com justificativa explícita e documentada.

# Never wait for remote CI.

GitHub Actions, Dependabot, CodeQL, check runs,
workflow executions and pull request status checks
are asynchronous external systems.

The agent must never block waiting for them to finish.

Record the workflow execution and continue.

# Document Efficiency Rules

O workflow oficial continua sendo:

Spec
↓
Grill
↓
Solutions
↓
Plan
↓
Tasks

Porém cada documento deve possuir uma responsabilidade única.

Evitar duplicação de conteúdo entre artefatos.

## Source of Truth

Spec é a fonte oficial das decisões de produto.

Quando uma decisão já estiver registrada na Spec, os demais artefatos devem preferencialmente referenciá-la em vez de reescrevê-la integralmente.

## Grill

Grill existe para:

- identificar ambiguidades
- identificar riscos
- levantar perguntas relevantes

Após a resolução, o Grill deve registrar decisões de forma concisa e apontar para a fonte oficial correspondente.

## Solutions

Solutions deve focar em:

- decisões técnicas
- alternativas consideradas
- justificativas arquiteturais

Evitar copiar regras de negócio já registradas na Spec.

## Plan

Plan deve focar em:

- estratégia de execução
- integração entre componentes
- validação
- riscos técnicos

Evitar repetir contratos, regras de negócio e definições já presentes em Solutions ou Spec.

## Tasks

Tasks devem representar trabalho executável.

Preferir agrupamento por capacidade entregue.

Evitar:

- tarefas puramente administrativas
- tarefas de confirmação sem resultado novo
- fragmentação excessiva de atividades relacionadas

O objetivo é maximizar rastreabilidade sem criar burocracia desnecessária.

## Documentation Principle

Criar nova documentação somente quando ela adicionar informação nova.

Documentos não devem existir apenas para repetir informações já aprovadas em artefatos anteriores.

#### SDD Review Workflow

Todo artefato SDD deve ser produzido pelo SDD Agent e revisado por um agente independente.

Fluxo:

Product Owner
↓
SDD Agent
↓
Artefato SDD
↓
Architecture Reviewer

PASS
↓
Próximo artefato

FAIL
↓
SDD Agent corrige
↓
Architecture Reviewer

O mesmo processo deve ser aplicado para:

- Spec
- Grill
- Solutions
- Plan
- Tasks

Nenhum artefato pode avançar para a próxima etapa do workflow sem aprovação do Architecture Reviewer.

O mesmo agente não pode criar e aprovar o mesmo artefato.

Self-approval é proibido.