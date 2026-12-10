# Implementation Plan: Local Development Environment

**Branch**: `spec/001-local-development-environment` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: `spec.md`, `grill.md`, `solutions.md` e Decisions 001-004 registradas no Grill.

## Summary

Preparar um ambiente local reproduzível no Windows 11 de 64 bits, iniciado por um comando após a instalação dos pré-requisitos. Docker Compose orquestrará frontend React/Vite, backend Spring Boot e PostgreSQL. O health check refletirá somente disponibilidade do backend, disponibilidade do banco e conectividade entre ambos; o frontend apresentará o estado recebido. O onboarding e a validação ficarão documentados no repositório.

## Technical Context

**Language/Version**: TypeScript com Node.js 24 LTS; Java 21; PostgreSQL 17.

**Primary Dependencies**: React, Vite, Spring Boot, Spring Boot Actuator, Maven Wrapper, Docker Desktop e Docker Compose V2.

**Storage**: PostgreSQL 17 em volume nomeado local; sem dados de domínio nesta feature.

**Testing**: Validação ponta a ponta descrita neste plano: startup do Compose, estado do endpoint, consumo pelo frontend, falhas de dependência e repetição por uma segunda pessoa desenvolvedora.

**Target Platform**: Windows 11 de 64 bits com WSL 2 e Docker Desktop. Linux e macOS estão fora do escopo.

**Project Type**: Aplicação web local com frontend, API backend e banco relacional.

**Performance Goals**: Não há metas de desempenho de produto. A meta funcional é iniciar os serviços locais com um comando após o setup inicial.

**Constraints**: O setup inicial instala os pré-requisitos separadamente. A feature não inclui autenticação, regras de negócio, AWS, Terraform, deploy remoto ou CI/CD. O frontend não participa da condição de saúde do backend.

**Scale/Scope**: Um ambiente local para desenvolvimento, composto por três serviços e sem persistência de dados de produto.

## Constitution Check

*Gate avaliado contra `docs/project-constitution.md`, `docs/architecture-vision.md`, `docs/adr/ADR-001-initial-architecture.md` e a governança atual.*

- **Simplicidade e evitar overengineering**: PASS. A solução limita-se aos três serviços necessários e não adiciona ferramentas auxiliares.
- **Reutilizar tecnologias já aprovadas**: PASS. React/Vite, Spring Boot, PostgreSQL e Docker seguem a visão de arquitetura e as decisões do Grill.
- **Evoluir incrementalmente e não antecipar funcionalidades**: PASS. Não há autenticação, dados de domínio, cloud, Terraform, CI/CD ou deploy.
- **Fonte de verdade arquitetural**: PASS. A solução implementa as Decisions 001-004 do Grill sem alterá-las.
- **Governança de branch**: PASS. O artefato é documentação de planejamento na branch `spec/*`; nenhum código, teste de implementação ou infraestrutura será criado nesta fase.
- **Uso de serviços e custos**: PASS. O ambiente é local e não requer serviços remotos ou custos de nuvem.

## Research Summary (Phase 0)

As decisões técnicas necessárias já foram estabelecidas em `solutions.md` com base na arquitetura oficial e nas respostas do Grill. Não há pontos Critical pendentes.

- Plataforma: Windows 11 de 64 bits; Linux e macOS fora do escopo.
- Pré-requisitos: Git for Windows, Docker Desktop com WSL 2 e Docker Compose V2; runtimes de aplicação fornecidos nos containers.
- Serviços: frontend, backend e PostgreSQL em containers separados, orquestrados por Docker Compose.
- Desenvolvimento: Vite HMR para frontend; mudanças no backend disparam recompilação e reinício automático do contexto Spring Boot DevTools, sem reiniciar o container nem executar Compose novamente.
- Persistência: volume nomeado do PostgreSQL; parada normal preserva dados e remoção do volume é um reset explícito.
- Alternativa considerada: frontend executando no host. Não foi escolhida porque a Decision 003 determina que Compose orquestre os três serviços e o objetivo é evitar dependências de runtime no host.
- Pendências Important/Optional do Grill que não alteram essas decisões serão tratadas durante implementação conforme a solução aprovada; não bloqueiam este plano.

## Phase 1 Design

### Data Model

Não há entidades ou dados de domínio. O PostgreSQL existe nesta feature somente para confirmar disponibilidade e conectividade do backend. Sua única persistência necessária ao ambiente de desenvolvimento é o estado local mantido pelo volume nomeado.

### Interface Contract

- **Endpoint**: `GET /actuator/health`.
- **Healthy**: backend disponível, PostgreSQL disponível e conexão do backend com o PostgreSQL ativa; o endpoint retorna estado `UP`.
- **Unhealthy**: se a conexão ou o banco estiver indisponível, o endpoint retorna estado não saudável. Se o processo backend não estiver acessível, o consumidor não consegue consultar o endpoint e deve tratar isso como indisponibilidade.
- **Information exposure**: a resposta não expõe detalhes de conexão nem credenciais.
- **Frontend**: consome o endpoint através do proxy local do Vite e apresenta o estado recebido. O frontend não calcula nem participa da saúde reportada pelo backend.

### Quickstart Validation

1. Preparar Windows 11 de 64 bits com os pré-requisitos e versões documentados no runbook.
2. Obter um checkout limpo e iniciar Docker Desktop.
3. Na raiz do repositório, executar `docker compose up --build` uma vez e aguardar os três serviços ficarem disponíveis.
4. Abrir o frontend em `http://localhost:5173` e verificar que apresenta o estado de `http://localhost:8080/actuator/health`.
5. Confirmar que o estado do backend não é saudável quando o PostgreSQL está indisponível e que o frontend não apresenta sucesso quando não consegue alcançar a API.
6. Salvar uma alteração de frontend e de backend; confirmar, respectivamente, HMR no navegador e reinício automático da aplicação backend sem executar Compose novamente.
7. Executar `docker compose down`, iniciar novamente e confirmar a preservação dos dados locais; validar o reset somente como ação explícita documentada.
8. Repetir o fluxo com uma segunda pessoa desenvolvedora que siga apenas o runbook do repositório.

## Project Structure

Os seguintes caminhos são o layout planejado para esta feature; o plano não cria arquivos de implementação.

```text
compose.yaml
frontend/
├── Dockerfile
├── package.json
├── vite.config.ts
└── src/
backend/
├── Dockerfile
├── .mvn/wrapper/
├── mvnw
├── mvnw.cmd
├── pom.xml
└── src/
    ├── main/
    └── test/
docs/
└── local-development.md
```

**Structure Decision**: Repositório web único com separação explícita entre `frontend/` e `backend/`, orquestração local na raiz e runbook em `docs/`. O diretório `infra/` e qualquer estrutura de deploy ficam fora desta feature.

## Constitution Re-check (Post-Design)

- **Simplicidade**: PASS. A topologia permanece limitada a frontend, backend e PostgreSQL, sem ferramentas auxiliares ou serviços remotos.
- **Decisões arquiteturais existentes**: PASS. A solução respeita a arquitetura registrada e as quatro decisões do Grill; nenhuma ADR nova é necessária para este plano.
- **Escopo incremental**: PASS. Persistência de dados de produto, autenticação, AWS, Terraform, CI/CD e deploy continuam fora do escopo.
- **Governança**: PASS. Este artefato é `plan.md` na branch `spec/*`; não contém implementação, código ou tasks.

## Complexity Tracking

Não há violações da constituição que exijam justificativa; não se adicionam serviços ou abstrações além do necessário para o ambiente local.
