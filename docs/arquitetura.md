# Arquitetura

Fonte oficial das decisões de tecnologia, segurança, custo e verificação do Oraculum. Só mudam com ADR aprovada (`docs/adr/`, a partir de `metodo/modelos/adr.md`).

## Limite de dados

Family é o principal boundary de segurança do sistema. Todo dado operacional pertence a uma família. Nenhum usuário pode acessar informações de outra família.

## Decisões permanentes

- **Family Members** não têm conta própria: representam pessoas da família. Apenas usuários autenticados administram Family Members.
- **Login federado:** só o Google Login. Microsoft Login está fora do roadmap.
- **Lista de acesso:** o app é de uso pessoal. Só e-mails da lista `ALLOWED_EMAILS` (secret do GitHub Actions, levado à Lambda pelo Terraform) podem se cadastrar ou entrar, por login local ou Google. Os e-mails da lista nunca entram no repositório, que é público.
- **Calendário:** a única integração é o Google Calendar. Outlook Calendar está fora do roadmap.
- **Sessão:** JWT em cookie HttpOnly é a representação oficial da sessão.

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

- Java 21
- Spring Boot, Spring Security e Spring JDBC (sem JPA)

Objetivo:

- Exposição de APIs REST
- Autenticação
- Regras de negócio
- Persistência de dados

## Database

Tecnologia:

- PostgreSQL, com migrations versionadas (Feature 022)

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

## Testes e CI

As regras de teste e a definição de pronto estão em `metodo/testes.md`, e os comandos em `metodo.config.json`. Aqui fica só o que é deste projeto.

- Regra de negócio e cálculo ficam em teste de unidade do backend ou em teste de função pura do frontend (sem `page`, como `insights.spec.ts`), que não abre navegador.
- Os cenários de tela usam Playwright com o backend simulado por `page.route`. O cenário contra o servidor real é o `*-integration.spec.ts`.
- 44 px, rolagem horizontal e 360 px de cada tela já são cobertos por `mobile-experience.spec.ts`.
- `node scripts/dev/test.mjs` roda a suíte completa num banco descartável, na porta 5433. Depois de `mvn test` verde, não rode `-P unit-tests` e `-P integration-tests` de novo.

Verificações obrigatórias: Frontend Build, Backend Build, Unit Tests, Integration Tests, Playwright, ESLint, Checkstyle e Spotless. Cada pull request e cada atualização da `develop` executa só as das áreas alteradas:

| Alteração | O que roda |
|---|---|
| Só documentação (`*.md` fora de `frontend/src`, `backend/src` e `.github/workflows`) ou método (`metodo/` e `metodo.config.json`) | Validação documental |
| `frontend/**` | Frontend Build, ESLint, auditoria de dependências e Playwright (só no PR para a `main`) |
| `backend/**` | Backend Build, Checkstyle, Spotless, Unit Tests, Integration Tests e Playwright (só no PR para a `main`) |
| Frontend e backend juntos, CI (`.github/workflows`, `scripts/ci`), infraestrutura da raiz (`compose.yaml`) ou caminho não reconhecido | Tudo |

O Playwright não roda nos PRs para a `develop`, então a suíte completa local continua obrigatória antes do PR de feature. A regra está em `scripts/ci/classify-changes.mjs`, lido da revisão base; links simbólicos, submódulos e classificação incerta rodam tudo.

Vulnerabilidade crítica, ou alta não aprovada, também bloqueia o merge. O Dependabot permanece habilitado.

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
