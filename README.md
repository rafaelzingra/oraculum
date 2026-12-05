# 🔮 Oraculum

> Organizando a vida da família, uma decisão por vez.

Oraculum é uma plataforma de organização familiar que combina planejamento, controle doméstico, histórico de consumo e inteligência baseada nos hábitos da família.

Mais do que uma aplicação, este projeto é um laboratório real para aprendizado de arquitetura de software, desenvolvimento orientado por especificações (SDD), agentes de IA, DevOps e Cloud.

---

# 🎯 Visão

O objetivo do Oraculum é centralizar informações importantes do cotidiano familiar em um único lugar.

No futuro, a plataforma permitirá:

- 📅 Gerenciar compromissos da família
- 🎂 Controlar aniversários e datas importantes
- 🛒 Organizar listas de compras
- 🏠 Controlar a despensa de casa
- 📈 Acompanhar histórico de preços
- 🤖 Gerar insights sobre hábitos de consumo
- 🍳 Sugerir receitas com base nos ingredientes disponíveis
- 🔗 Integrar calendários externos (Google e Outlook)

---

# 🚧 Status Atual

O projeto encontra-se em desenvolvimento ativo.

## Concluído

✅ Feature 001 - Local Development Environment

## Em andamento

🚧 Feature 002 - Authentication Foundation

---

# 🏗️ Arquitetura

## Frontend

- React
- Vite
- TypeScript

## Backend

- Spring Boot
- Java 21

## Banco de Dados

- PostgreSQL

## Infraestrutura

- AWS
- Terraform

## CI/CD

- GitHub Actions

---

# 📐 Como o projeto é desenvolvido

Oraculum segue uma abordagem de **Spec Driven Development (SDD)**.

Nenhuma funcionalidade é implementada diretamente.

Toda feature percorre obrigatoriamente o seguinte fluxo:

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
Implementation
```

Essa abordagem permite reduzir ambiguidades, evitar retrabalho e preservar a qualidade arquitetural do projeto.

---

# 🤖 Agentes de IA

O projeto utiliza agentes especializados para auxiliar na tomada de decisão e desenvolvimento.

Exemplos:

- Architect
- Product Owner
- Backend
- Frontend
- DevOps
- QA

Cada agente possui responsabilidades específicas definidas na documentação do projeto.

---

# 🗺️ Roadmap de Produto

## Foundation

✅ Local Development Environment

🚧 Authentication Foundation

⬜ Family Foundation

---

## Shopping Module

⬜ Product Catalog

⬜ Shopping List

⬜ Purchase Registration

⬜ Pantry Management

⬜ Receipt Processing

⬜ Purchase Insights

---

## Calendar Module

⬜ Family Calendar

⬜ Calendar Integrations

---

## Intelligence Module

⬜ Family Insights

⬜ Smart Assistant

⬜ Recipe Assistant

---

# 📚 Objetivos de Aprendizado

Este projeto existe para aprender na prática:

- Spec Driven Development
- Arquitetura de Software
- Domain-Driven Design
- Agentes de IA
- AWS
- Terraform
- GitHub Actions
- Docker
- CI/CD
- DevOps

---

# ⚠️ Importante

Oraculum é desenvolvido seguindo um princípio simples:

> Fazer apenas o necessário agora, mantendo espaço para evoluir depois.

Soluções simples são preferidas a soluções sofisticadas.

Toda complexidade deve ser justificada.

Consulte o [runbook de desenvolvimento local](docs/local-development.md) para preparar o Windows, iniciar os três serviços com Docker Compose e validar o ambiente.
