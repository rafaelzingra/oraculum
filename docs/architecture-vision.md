# Oraculum Architecture Vision

## Purpose

Este documento define as decisões arquiteturais fundamentais do projeto.

Estas decisões devem ser consideradas a fonte oficial para escolhas tecnológicas e estruturais.

## Application Architecture

Arquitetura inicial baseada em:

- Frontend Web
- Backend API REST
- Banco de Dados Relacional

## Frontend

Tecnologia:

- React
- Vite
- TypeScript

Objetivo:

- Interface web responsiva
- Consumo da API REST
- Autenticação do usuário

## Backend

Tecnologia:

- Java
- Spring Boot

Objetivo:

- Exposição de APIs REST
- Autenticação
- Regras de negócio
- Persistência de dados

## Database

Tecnologia:

- PostgreSQL

Objetivo:

- Persistência principal da aplicação

## Infrastructure

Cloud Provider:

- AWS

Infraestrutura como código:

- Terraform

## Hosting Strategy

### Frontend

Hospedagem:

- S3

Distribuição:

- CloudFront

Objetivo:

- Hospedar aplicação SPA estática
- Reduzir custos
- Permanecer dentro do Free Tier sempre que possível

### Backend

Hospedagem:

- EC2

Objetivo:

- Executar aplicação Spring Boot
- Simplificar operação
- Reduzir custos

### Database

Hospedagem:

- PostgreSQL em container Docker na EC2

Objetivo:

- Reduzir custo operacional durante a fase inicial do projeto

## CI/CD

Ferramenta:

- GitHub Actions

Pipelines previstos:

### Frontend

- Build
- Deploy para S3
- Invalidation CloudFront

### Backend

- Build
- Build Docker
- Deploy para EC2

### Infrastructure

- Terraform Plan
- Terraform Apply

## Environments

### Development

Ambiente local (Feature 001), sem infraestrutura na AWS.

Objetivo:

- Desenvolvimento e validação técnica
- Integração contínua no GitHub Actions

### Production

Único ambiente na AWS, dentro do free tier.

Objetivo:

- Ambiente estável
- Publicação oficial

## Design Principles

1. Simplicidade acima da escalabilidade.

2. Evitar serviços gerenciados caros sem necessidade.

3. Priorizar aprendizado.

4. Evoluir arquitetura apenas quando existir necessidade real.

5. Não utilizar microserviços nesta fase.

6. Não utilizar Kubernetes nesta fase.

7. Não utilizar ECS/Fargate nesta fase.

8. Não utilizar RDS nesta fase.