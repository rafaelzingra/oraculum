# 🔮 Oraculum

> Organizando a vida da família, uma decisão por vez.

**Oraculum** é uma plataforma de organização familiar focada em planejamento, controle doméstico, histórico de consumo e inteligência baseada nos hábitos da família.

Além de um produto real, o projeto também funciona como um laboratório prático de:

- Specification Driven Development (SDD)
- Agentes de IA
- Arquitetura de Software
- Engenharia de Software
- DevOps
- Cloud
- Automação
- Qualidade de Software

O objetivo é construir um produto utilizável seguindo processos profissionais de engenharia, arquitetura, validação e governança.

---

# 🎯 Visão

O objetivo do Oraculum é centralizar as informações mais importantes do cotidiano familiar em um único lugar.

A plataforma evolui gradualmente para apoiar:

- 📅 Calendário da família no Google Calendar, com aniversários, feriados e lembretes de contas
- 🛒 Lista de compras que se monta a partir do histórico
- 🧾 Registro de compras pela leitura do QR Code do cupom (NFC-e)
- 🏠 Despensa estimada a partir das compras
- 📈 Dashboard e insights de gastos
- 🍳 Sugestão de receitas com a despensa

---

# 🧠 Diferenciais do Projeto

O desenvolvimento não acontece diretamente no código.

O projeto segue uma abordagem de **Specification Driven Development (SDD)** apoiada por agentes especializados.

Cada funcionalidade percorre obrigatoriamente o fluxo:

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
↓
Validation
```

Esse processo reduz ambiguidades, melhora a rastreabilidade das decisões e ajuda a preservar a qualidade arquitetural conforme o sistema cresce.

---

# 🚧 Status Atual

O projeto encontra-se em desenvolvimento ativo.

O status de cada feature é mantido somente no [Product Vision](docs/product-vision.md#product-roadmap).

---

# 🏗️ Arquitetura

## Frontend

- React
- TypeScript
- Vite

## Backend

- Java 21
- Spring Boot
- Spring Security
- Spring JDBC

## Banco de Dados

- PostgreSQL

## Autenticação

- JWT
- Cookie HttpOnly
- Google Login

## Infraestrutura

- AWS
- Terraform

## CI/CD

- GitHub Actions

---

# 🤖 Agentes de IA

O projeto usa agentes de IA no fluxo SDD: um que escreve os documentos e implementa e outros que revisam, com o merge do Rafael como aprovação final. Há também um modo autônomo opcional, em que PM, Arquiteto, Dev e Revisor levam uma feature do roadmap até o PR sozinhos.

Papéis e quando cada um entra: [`docs/agents/README.md`](docs/agents/README.md).

Nenhum agente aprova o próprio trabalho.

---

# 📚 Governança

O projeto possui documentação formal para manter consistência entre produto, arquitetura e implementação.

Principais documentos:

```text
docs/product-vision.md
docs/project-constitution.md
docs/workflow.md
docs/architecture-vision.md
docs/adr/
docs/context-policy.md
docs/agents/
```

As regras operacionais são definidas pelo:

```text
docs/ai-handbook.md
```

---

# 🗺️ Roadmap

O roadmap oficial, com prioridades e status das features, está no [Product Vision](docs/product-vision.md#product-roadmap).

---

# ✅ Qualidade

Toda feature deve entregar:

- implementação funcional
- testes automatizados
- cenários Playwright quando aplicável
- validação dos Quality Gates
- documentação atualizada quando necessário

O projeto prioriza:

- simplicidade
- rastreabilidade
- validação automatizada
- evolução incremental

---

# 📚 Objetivos de Aprendizado

Este projeto existe para aprender na prática:

- Specification Driven Development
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

# ⚠️ Princípio Fundamental

> Fazer apenas o necessário agora, mantendo espaço para evoluir depois.

O projeto evita abstrações prematuras, feature creep e complexidade sem justificativa.

Soluções simples são preferidas a soluções sofisticadas.

Toda complexidade deve ser sustentada por um requisito real.

---

# 🚀 Desenvolvimento Local

Consulte:

```text
docs/local-development.md
```

para preparar o ambiente Windows, iniciar os serviços com Docker Compose e validar a instalação.
