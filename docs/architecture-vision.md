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

Decisão detalhada, custos e riscos em `docs/adr/ADR-002-serverless-low-cost-hosting.md`. Teto de custo da produção: R$ 5 por mês.

Região AWS: `us-east-1` (Norte da Virgínia), sem VPC própria (ADR-002, revista em 2026-12-15).

### Frontend

Hospedagem:

- S3 privado

Distribuição:

- CloudFront, na mesma distribuição que a API

Objetivo:

- Hospedar aplicação SPA estática
- Servir frontend e API na mesma origem (sem CORS, cookie `SameSite=Strict`)

### Backend

Hospedagem:

- AWS Lambda, runtime Java 21, com SnapStart
- Adaptador `aws-serverless-java-container`
- Exposto por Lambda Function URL, acessada só pelo CloudFront

Objetivo:

- Executar a aplicação Spring Boot sem servidor ligado o tempo todo
- Custo dentro do grátis da Lambda

### Database

Hospedagem:

- PostgreSQL gerenciado no Neon (plano Free, região `aws-us-east-1`, a mesma da Lambda)
- Aplicação usa o endpoint com pool; migrations e backup usam o endpoint direto

Objetivo:

- PostgreSQL sem custo, sem mudar o código JDBC

## CI/CD

Ferramenta:

- GitHub Actions

Pipelines previstos:

### Frontend

- Build
- Deploy para S3
- Invalidation CloudFront

### Backend

- Build do pacote da Lambda
- Migrations do banco
- Publicação de nova versão da Lambda e troca do alias

### Database

- Backup agendado (`pg_dump`) para o S3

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

Único ambiente: AWS (frontend e backend) e Neon (banco), dentro do teto de R$ 5 por mês.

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

9. Não colocar a Lambda em VPC (exigiria NAT Gateway).

10. Não utilizar API Gateway nesta fase (a Function URL atende).