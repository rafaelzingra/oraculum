# Feature Specification: AWS Infrastructure

**Feature Branch**: `feat/023-aws-infrastructure` (docs em `spec/023-aws-infrastructure`)

**Created**: 2026-12-13

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 023 do Product Vision: infraestrutura de produção da ADR-002 provisionada por Terraform.

## Contexto e Limites

Não há ambiente de produção. A ADR-002 define a arquitetura; esta feature a descreve como código Terraform e entrega o que a Lambda precisa para rodar (ponto de entrada e pacote), a política de custo (Budgets) e o backup do banco. Publicação contínua, migrations em produção, `state` do login e proteções de aplicação são da Feature 024.

### Decisões de Escopo

- **Terraform** em `infra/`, região `us-east-1` (ADR-002 revista), estado em S3 com lock nativo (Grill Q2).
- **Rede e entrega**: S3 privado + CloudFront (OAC) com a API na mesma origem; HTTPS no domínio `*.cloudfront.net`, sem domínio próprio (Q4, Q5).
- **Backend**: Lambda Java 21 com SnapStart, alias e Function URL, com header secreto de origem (Q1, Q6).
- **Banco**: Neon Free criado à mão; o Terraform só guarda as connection strings no SSM (Q3).
- **Segredos** no SSM Parameter Store e variáveis de ambiente da Lambda via Terraform (ADR-002).
- **Custo e backup**: o budget `oraculum-mensal` já existe e fica fora do Terraform (Q8); `pg_dump` semanal para S3 pelo GitHub Actions com OIDC (Q7).
- Fora de escopo, como no Product Vision: ambiente de desenvolvimento na AWS, alta disponibilidade, VPC, NAT Gateway, API Gateway, RDS, ECS, Kubernetes, observabilidade além de logs básicos. Também fora: deploy automático, migrations em produção e conferência do header na aplicação (024).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Produção provisionada por código (Priority: P1)

Como Rafael, quero criar e recriar a infraestrutura de produção com Terraform, para não depender de cliques no console.

**Independent Test**: `terraform validate` verde no CI; com credenciais, `terraform plan` sem erro e `apply` cria os recursos.

**Acceptance Scenarios**:

1. **Given** o bucket de estado e as variáveis, **When** `terraform apply` roda, **Then** são criados S3 do frontend, CloudFront, Lambda (versão publicada, alias e Function URL), SSM, bucket e role de backup, e o budget existente não é tocado.
2. **Given** a infraestrutura criada, **When** `terraform plan` roda de novo, **Then** não há mudanças.
3. **Given** qualquer arquivo versionado, **Then** nenhum segredo aparece neles.

### User Story 2 - Frontend e API na mesma origem (Priority: P1)

Como usuário, quero abrir o endereço HTTPS e usar o app como no ambiente local.

**Independent Test**: Com a SPA enviada ao S3 e a Lambda no ar, a URL do CloudFront serve a SPA e `/actuator/health` responde pela Lambda.

**Acceptance Scenarios**:

1. **Given** a distribuição criada, **When** abro a URL `https://<id>.cloudfront.net/`, **Then** recebo a SPA e rotas do frontend (`/purchases`) caem no `index.html`.
2. **Given** a mesma origem, **When** chamo `/auth/*`, `/families`, `/families/*`, `/users/*` ou `/actuator/health`, **Then** a requisição chega à Lambda, com cookies e sem CORS, e HTTP vira HTTPS.
3. **Given** o bucket do frontend, **Then** ele não é acessível diretamente, só pela distribuição.
4. **Given** uma chamada ao `/actuator/health`, **Then** ela não consulta o banco (ADR-002).

### User Story 3 - Backend rodando na Lambda com o Neon (Priority: P1)

Como Rafael, quero a mesma aplicação rodando na Lambda contra o Neon, com SnapStart.

**Acceptance Scenarios**:

1. **Given** o pacote `lambda` construído, **When** a Lambda é criada, **Then** a função tem SnapStart nas versões publicadas e o alias aponta para a versão.
2. **Given** migrations aplicadas no endpoint direto, **When** chamo uma rota autenticada da API, **Then** ela usa o endpoint com pool e responde.
3. **Given** o projeto local, **Then** o backend continua rodando e testando como hoje (sem a Lambda).

### User Story 4 - Custo vigiado e backup (Priority: P2)

Como Rafael, quero ser avisado se o custo passar de US$ 1 e ter cópia do banco fora do Neon.

**Acceptance Scenarios**:

1. **Given** o budget `oraculum-mensal` criado à mão, **Then** o Terraform não o cria nem o altera, e o `plan` não o mostra.
2. **Given** o workflow de backup, **When** roda (agendado ou manual), **Then** um dump do endpoint direto aparece no bucket com data no nome, e dumps com mais de 30 dias expiram.
3. **Given** o bucket de backup, **Then** é privado e a role do GitHub só grava no prefixo `backups/`.

## Edge Cases

- Primeiro `apply`: o domínio do CloudFront ainda não existe; `public_base_url` fica vazio e é preenchido num segundo `apply` ([Solutions](solutions.md#variáveis-e-saídas)).
- Neon suspenso: o primeiro acesso demora; aceito pela ADR-002, com `connectTimeout` de 10 s.
- Falha do backup (Neon fora, credencial): o workflow falha e o GitHub avisa; nenhum arquivo parcial é mantido.
- Versão da Lambda sem uso por 14 dias perde o snapshot; aceito (ADR-002).

## Interface

Sem tela. A interface é o Terraform, o roteiro em `docs/aws-infrastructure.md` e o workflow de backup.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Todos os recursos AWS são criados por Terraform em `infra/`; só o bucket de estado é criado à mão, por comando documentado.
- **FR-002**: Nenhum segredo ou valor de conta no repositório; valores entram por variáveis sensíveis (`*.tfvars` ignorado) e vão ao SSM como `SecureString`.
- **FR-003**: Frontend em S3 privado servido pelo CloudFront com OAC, HTTPS obrigatório e fallback de SPA para `index.html` ([Solutions](solutions.md#recursos-terraform)).
- **FR-004**: A mesma distribuição encaminha `/auth/*`, `/families*` (inclui `POST /families`), `/users/*` e `/actuator/*` à Function URL, sem cache, repassando cookies, query string e o header `Authorization` e adicionando o header secreto de origem.
- **FR-005**: A Lambda usa Java 21, SnapStart em versões publicadas, alias, sem concorrência reservada (a cota da conta, 10, limita o custo), fora de VPC, e recebe as variáveis da aplicação ([Solutions](solutions.md#lambda)).
- **FR-006**: O backend tem ponto de entrada de Lambda e o profile Maven `lambda` gera o zip; o modo local e os testes não mudam.
- **FR-007**: O alerta de custo é o budget `oraculum-mensal` (US$ 1 por mês), existente e fora do Terraform; nenhum recurso de Budgets é declarado em `infra/`.
- **FR-008**: Backup semanal e sob demanda do banco pelo endpoint direto para S3 privado, com retenção de 30 dias e acesso por OIDC de menor privilégio.
- **FR-009**: Logs da Lambda no CloudWatch com retenção de 14 dias; nada além de logs básicos.
- **FR-010**: O CI valida `terraform fmt -check` e `validate` nas mudanças em `infra/`.
- **FR-011**: `docs/aws-infrastructure.md` documenta pré-requisitos, bootstrap do estado, variáveis, os dois passos do apply, verificação e restauração do backup.

### Key Entities

Nenhuma entidade de negócio. Recursos de infraestrutura conforme o Solutions.

## Success Criteria *(mandatory)*

- **SC-001**: `terraform validate` e `fmt -check` verdes no CI; `./mvnw -Plambda package` gera o zip e as suítes existentes continuam verdes.
- **SC-002**: Após o apply feito pelo Rafael, a URL do CloudFront serve a SPA e a API na mesma origem, e o segundo `plan` não tem diferenças e uma rota da API sem sessão (`GET /users/me/notification-reads` sem cookie) retorna 401 sem corpo HTML, provando que chega à Lambda e não cai no S3 (aceite manual pós-merge, fora do PR).
- **SC-003**: Um backup roda e o dump aparece no S3 (com o workflow já na `main`, pois o agendamento e a trust policy só valem nela).
- **SC-004**: Custo previsto abaixo de US$ 0,10 por mês só com cotas grátis sem prazo (ADR-002), abaixo do teto de R$ 5.

## Assumptions

- A conta AWS (perfil `oraculum`), o projeto Neon e as credenciais do Google são fornecidos pelo Rafael; o budget já existe. Nenhum recurso AWS é criado sem aprovação do Rafael, com o custo estimado.
- A SPA e o backend chegam à produção pelo roteiro manual desta feature até a 024 automatizar.
