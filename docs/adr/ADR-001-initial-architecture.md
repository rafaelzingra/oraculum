# ADR-001 - Initial Architecture

## Status

Accepted. Parcialmente substituída pela [ADR-002](ADR-002-serverless-low-cost-hosting.md): a hospedagem do backend (EC2) e do banco (PostgreSQL em Docker na EC2) deixou de valer. Stack, frontend em S3 + CloudFront, Terraform e GitHub Actions continuam valendo.

## Context

O projeto Oraculum é um projeto de aprendizado focado em:

- Spec Driven Development
- Agentes de IA
- AWS
- Terraform
- CI/CD

O objetivo não é construir uma plataforma altamente escalável, mas maximizar aprendizado com baixo custo operacional.

## Decision

A arquitetura inicial será:

Frontend:
- React
- Vite
- TypeScript

Hospedagem Frontend:
- S3
- CloudFront

Backend:
- Java
- Spring Boot

Hospedagem Backend:
- EC2

Banco:
- PostgreSQL executando em container Docker na EC2

Infraestrutura:
- Terraform

CI/CD:
- GitHub Actions

## Rationale

A solução escolhida:

- reduz custos
- permanece próxima do AWS Free Tier
- simplifica operações
- permite aprendizado progressivo

## Consequences

Positivas:

- menor custo
- menor complexidade
- deploy simples
- fácil entendimento

Negativas:

- banco e aplicação compartilham a mesma instância
- menor resiliência
- escalabilidade limitada

Estas limitações são aceitáveis nesta fase do projeto.