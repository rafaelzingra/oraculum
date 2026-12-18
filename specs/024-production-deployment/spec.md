# Feature Specification: Production Deployment

**Feature Branch**: `feat/024-production-deployment` (docs em `spec/024-production-deployment`)

**Created**: 2026-12-18

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 024 do Product Vision: publicar a infraestrutura da 023 e o app por um workflow do GitHub Actions, sem passo manual.

## Contexto e Limites

A 023 deixou a infraestrutura como código (`infra/`) e um roteiro manual (`docs/aws-infrastructure.md`). Esta feature automatiza o roteiro inteiro em um workflow na `main` e fecha o que a ADR-002 deixou para cá: o login Google sem estado em memória, a conferência do header de origem, headers de segurança e limite de tentativas de login. O primeiro deploy é o aceite que a 023 deixou (T009 dela).

### Decisões de Escopo

- **Um workflow** `deploy.yml`: roda em push na `main` e em `workflow_dispatch` (só a partir da `main`). Assume na AWS a role `oraculum-github-deploy` por OIDC (Product Vision; criada por `infra/bootstrap/github-oidc.sh`). Agentes não rodam `terraform apply` nem `aws`.
- **Valores do `tfvars`** vêm de secrets e variáveis do repositório; nenhum valor versionado.
- **Sem recurso AWS novo**: os recursos são os da 023 (um output novo no Terraform não é recurso). Headers de segurança usam a política gerenciada do CloudFront (custo zero), sem recurso novo.
- Fora de escopo, como no Product Vision: promoção entre ambientes, deploy sem indisponibilidade, rollback automático. Também fora: CSP, WAF, domínio próprio, deploy condicional por área alterada.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Merge na main publica a versão (Priority: P1)

Como Rafael, quero que o merge em `main` publique backend, frontend e infra sozinho, para não repetir o roteiro manual.

**Independent Test**: disparo manual do workflow na `main` termina verde e as checagens passam pela URL do CloudFront.

**Acceptance Scenarios**:

1. **Given** a conta sem bucket de estado, **When** o workflow roda, **Then** o bucket é criado; se já existir, é reaproveitado sem erro.
2. **Given** uma conta sem a distribuição criada, **When** o workflow roda, **Then** o `apply` roda em dois passos sozinho e `FRONTEND_URL` e os redirects ficam com o domínio do CloudFront; numa segunda execução há um único `apply`, sem mudanças.
3. **Given** um merge com migration nova, **When** o workflow roda, **Then** a migration é aplicada no Neon pelo endpoint direto antes de a nova versão da Lambda receber tráfego.
4. **Given** o zip novo, **When** a Lambda é publicada, **Then** o alias `live` aponta para a nova versão e a SPA nova está no S3 com o CloudFront invalidado.
5. **Given** o deploy concluído, **When** as checagens rodam, **Then** a SPA e uma rota SPA retornam 200 com HTML, `/actuator/health` retorna `UP` e `GET /users/me/notification-reads` sem cookie retorna 401 sem HTML, e a Function URL e o bucket S3 acessados direto respondem 403; qualquer falha deixa o workflow vermelho.
6. **Given** duas publicações seguidas na `main`, **Then** os deploys rodam um de cada vez, sem cancelar o que está em andamento.
7. **Given** uma execução fora da `main`, **Then** o workflow não assume a role e falha cedo.

### User Story 2 - Login Google com várias instâncias da Lambda (Priority: P1)

Como usuário, quero concluir o login Google mesmo que o retorno do Google caia em outra instância da Lambda.

**Acceptance Scenarios**:

1. **Given** o início do login numa instância, **When** o callback chega a outra instância, **Then** o login conclui.
2. **Given** um `state` adulterado, expirado ou de outra finalidade, **When** o callback chega, **Then** o login falha com o mesmo redirecionamento de erro de hoje.

### User Story 3 - Proteções básicas ativas (Priority: P1)

Como Rafael, quero que a produção só seja alcançável pelo CloudFront e resista a tentativas repetidas de senha.

**Acceptance Scenarios**:

1. **Given** a Function URL chamada diretamente sem o header de origem, **Then** a resposta é 403; pelo CloudFront, funciona.
2. **Given** ORIGIN_SECRET vazio (modo local e testes), **Then** nenhuma conferência é feita.
3. **Given** 5 falhas de login do mesmo e-mail em 15 minutos, **When** chega nova tentativa, inclusive com a senha certa, **Then** a resposta é 429 até a janela expirar; um login correto antes do limite zera o contador.
4. **Given** qualquer resposta pelo CloudFront, **Then** ela traz os headers de segurança (HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy`).

## Edge Cases

- Falha no meio (por exemplo, migration ok e Lambda não publicada): o workflow para vermelho; nova execução retoma, pois cada passo é idempotente. Sem rollback automático.
- Migration incompatível com a versão anterior da Lambda: a janela de indisponibilidade parcial é aceita (sem deploy sem indisponibilidade).
- Cold start e Neon suspenso nas checagens: as checagens tentam por até 3 minutos antes de falhar.
- Secret ou variável ausente: o workflow falha no primeiro passo, listando os nomes que faltam, sem imprimir valores.
- Bucket de estado perdido ou `apply` interrompido com lock: o erro do Terraform aparece no log; a recuperação é manual (`docs/aws-infrastructure.md`).

## Interface

Sem tela. A interface é o workflow, o resumo do job (URL, saídas e próximos passos) e `docs/aws-infrastructure.md`.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O workflow `deploy.yml` roda em push na `main` e `workflow_dispatch`, com `concurrency` sem cancelamento e a role por OIDC, exigindo `ref` `main` ([Solutions](solutions.md#workflow)).
- **FR-002**: Garante o bucket de estado (cria se não existir) e roda `terraform init` com ele.
- **FR-003**: Roda `terraform apply` da `infra/`, resolvendo sozinho `public_base_url` (dois passos), com os valores vindos de secrets e variáveis ([Solutions](solutions.md#valores-do-tfvars)).
- **FR-004**: Gera o zip, aplica as migrations pelo endpoint direto, publica a versão da Lambda e move o alias `live`.
- **FR-005**: Constrói a SPA, envia ao S3 e invalida o CloudFront.
- **FR-006**: Termina com as checagens da 023 e as de acesso direto (Function URL e bucket S3 respondem 403) e falha se qualquer uma falhar.
- **FR-007**: O `state` do login Google é autoverificável (assinado e com validade), sem estado em memória ([Solutions](solutions.md#login-google-sem-estado)).
- **FR-008**: Com `ORIGIN_SECRET` preenchido, o backend rejeita com 403 requisição sem o header correto ([Solutions](solutions.md#header-de-origem)).
- **FR-009**: Limite de tentativas de login compartilhado entre instâncias ([Solutions](solutions.md#limite-de-tentativas-de-login)).
- **FR-010**: Headers de segurança em todas as respostas do CloudFront ([Solutions](solutions.md#headers-de-segurança)).
- **FR-011**: `docs/aws-infrastructure.md` passa a descrever o deploy automático e o cadastro dos secrets e variáveis.

### Key Entities

- **LoginAttempt**: contador de falhas de login por e-mail e janela (tabela `login_attempt`, [Solutions](solutions.md#limite-de-tentativas-de-login)).

## Success Criteria *(mandatory)*

- **SC-001**: Testes automatizados verdes (suítes do backend, Playwright, `terraform validate`, validação do workflow) e nenhum segredo versionado.
- **SC-002**: Primeiro deploy pelo workflow na `main` conclui verde, com as checagens da 023 e o segundo `plan` sem diferenças (aceite do Rafael pós-merge, T009 da 023; não bloqueia o PR).
- **SC-003**: Depois do primeiro deploy e do cadastro dos redirects no Google, login Google funciona pela URL do CloudFront.
- **SC-004**: Custo mensal inalterado em relação à 023 (US$ 0,10 ou menos): o GitHub Actions é gratuito para o repositório e nenhum recurso novo é criado.

## Assumptions

- Neon, credenciais do Google, a role de deploy e os secrets e variáveis do repositório são fornecidos pelo Rafael antes do primeiro deploy; o aceite depende disso.
- O deploy roda a cada push na `main` (hoje só merges vindos da `develop`, `main-source.yml`).
