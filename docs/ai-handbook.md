# Oraculum AI Handbook

## Purpose

Este documento é o ponto de entrada para agentes de IA que atuam no projeto Oraculum.

Antes de executar qualquer atividade, consulte este documento.

---

## Project Mission

Aprender:

- Spec Driven Development
- Agentes de IA
- AWS
- Terraform
- GitHub Actions
- CI/CD

---

## Core Documents

### Constitution

docs/project-constitution.md

Define missão, princípios e objetivos do projeto.

---

### Context Policy

docs/context-policy.md

Define regras para otimização de contexto e consumo de tokens.

---

### Architecture Vision

docs/architecture-vision.md

Define arquitetura oficial do sistema.

---

### Architecture Decision Records (ADR)

docs/adr/

Contém decisões arquiteturais permanentes.

---

### Agent Definitions

docs/agents/

Contém responsabilidades e restrições de cada agente.

---

## Working Principles

1. Ler apenas os arquivos necessários.

2. Reutilizar antes de criar.

3. Fazer mudanças pequenas.

4. Evitar complexidade desnecessária.

5. Respeitar ADRs e Architecture Vision.

6. Não tomar decisões arquiteturais fora do Architect Agent.

7. Não implementar funcionalidades sem uma spec.

---

## Development Flow

Spec
↓
Plan
↓
Tasks
↓
Implementation
↓
Validation
↓
Merge

---

## Current Architecture

Frontend:
React + Vite + TypeScript

Backend:
Spring Boot

Database:
PostgreSQL

Cloud:
AWS

Hosting:
- Frontend → S3 + CloudFront
- Backend → EC2
- Database → PostgreSQL Docker

Infrastructure:
Terraform

CI/CD:
GitHub Actions