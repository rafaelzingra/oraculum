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

# Agent Responsibilities

## Architect

Responsável por:

- arquitetura
- ADRs
- decisões técnicas
- revisão arquitetural

Não implementa código.

## Product Owner

Responsável por:

- specs
- user stories
- regras de negócio
- critérios de aceitação

Não implementa código.

## Frontend

Responsável apenas pelo frontend.

## Backend

Responsável apenas pelo backend.

## DevOps

Responsável por:

- Docker
- GitHub Actions
- CI
- CD
- Terraform
- AWS

## QA

Responsável por:

- validação
- critérios de aceitação
- cenários de teste

---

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

Playwright é o teste mais caro do projeto: cobre só o caminho feliz de cada fluxo.

Toda feature com interação de usuário entrega no máximo:

- 1 ou 2 cenários de tela por fluxo principal (backend simulado com `page.route`)
- 1 cenário `*-integration.spec.ts` contra o backend real, quando a feature grava dados

Não escrever em Playwright, salvo pedido explícito na spec ou bug que já aconteceu:

- resposta perdida ou resultado desconhecido (sem repetir, recarrega o estado)
- falha de carga diferente de lista vazia, sessão expirada, 401/403
- clique duplo ou envio sobreposto enquanto salva
- validação de campo, normalização e limites (ficam no backend ou em função pura)
- 44 px, rolagem horizontal e 360 px de cada tela (já cobertos por `mobile-experience.spec.ts`)

Regra de negócio e cálculo ficam em teste de unidade do backend ou em teste de função pura do frontend (sem `page`, como `insights.spec.ts`), que não abre navegador.

Exemplos:

Feature 003:

- criar família

Feature 004:

- adicionar e visualizar membro

---

# Quality Gates

Os gates oficiais são:

- Frontend Build
- Backend Build
- Unit Tests
- Integration Tests
- Playwright
- ESLint
- Checkstyle
- Spotless

Cada Pull Request e cada atualização de `develop` executa somente os gates que fazem sentido para as áreas alteradas:

| Alteração | Gates executados |
|-----------|------------------|
| Somente documentação (`*.md` fora de `frontend/src`, `backend/src` e `.github/workflows`) | Validação documental |
| `frontend/**` (com ou sem documentação) | Frontend Build, ESLint, auditoria de dependências e Playwright (só no PR para a `main`) |
| `backend/**` (com ou sem documentação) | Backend Build, Checkstyle, Spotless, Unit Tests, Integration Tests e Playwright (só no PR para a `main`) |
| Frontend e backend juntos, CI (`.github/workflows`, `scripts/ci`), infraestrutura da raiz (`compose.yaml`) ou qualquer caminho não reconhecido | Todos os gates |

Documentação nunca dispara Playwright nem testes de integração.

Playwright roda só no PR para a `main` (vindo da `develop`), quando a alteração inclui frontend ou backend. Nos PRs para a `develop` e nos pushes na `develop` ele não roda; quem quiser validar antes roda `node scripts/dev/test.mjs e2e` local.

A classificação deve considerar todas as alterações da revisão. Caminhos não reconhecidos, links simbólicos, submódulos e classificação incompleta ou incerta executam todos os gates. A regra é aplicada por `scripts/ci/classify-changes.mjs`, lido da revisão base.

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

Enquanto o repositório for privado no plano gratuito, sem branch protection, o bloqueio é por processo: PR com gate obrigatório falhando não é mergeado. A Feature 008 (bloqueio automático) foi cancelada por esse motivo.

---

# Definition of Done

Uma feature não é considerada concluída quando:

- funciona apenas manualmente
- não possui testes automatizados correspondentes
- não possui cenário Playwright do caminho feliz dos fluxos principais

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

Os documentos da spec são entregues para revisão por commit e push na branch `spec/*`, conforme `docs/workflow.md` (Paradas para revisão).

Recados e correções do revisor ficam em `specs/<feature-id>-<feature-name>/review-notes.md`; o dev lê antes de cada etapa e responde lá. O merge só acontece com a última entrada respondida pelo revisor com `Status: PASS` (`docs/workflow.md`, Paradas para revisão).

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

## Screenshots

Obrigatório só em PR de feature nova ou com alteração de tela (PR de docs ou instruções não leva): prints das telas novas ou alteradas em viewport de celular (podem ser os screenshots do Playwright). Salvar em `specs/<feature-id>-<feature-name>/screenshots/` e mostrar cada print como imagem no corpo do PR, para revisão pelo GitHub no celular: `![<tela>](https://github.com/<dono>/<repo>/blob/<sha>/specs/<feature-id>-<feature-name>/screenshots/<arquivo>.png?raw=true)`, com o SHA do commit que contém o print (não o nome da branch, que some depois do merge). Caminho ou link de texto para o arquivo não conta.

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

Na implementação, fazer um commit ao concluir cada task, citando o ID da task (exemplo: `feat: implementar backend da US1 (T001)`). O push pode ficar para o fim.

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

Perguntas obrigatórias (todo Grill responde, mesmo que a resposta seja "nenhuma"):

1. **Dependências reais**: cada dependência citada no Product Vision já está entregue? Se não estiver, a feature precisa ser implementável sem ela, ou a dependência é real e a feature espera.
2. **Insumos externos** (dados reais, credenciais, contas, fixtures): quem fornece e até quando. Insumo sem dono e sem prazo não pode virar critério de conclusão de task.

## Solutions

Solutions deve focar em:

- decisões técnicas
- alternativas consideradas
- justificativas arquiteturais

Evitar copiar regras de negócio já registradas na Spec.

Solutions é o único lugar do contrato de API (endpoints, payloads, códigos de resposta). A Interface da Spec descreve só o comportamento visível; Plan e Tasks citam a seção de Solutions em vez de reescrever o contrato.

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