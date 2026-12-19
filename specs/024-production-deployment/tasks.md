# Tasks: Production Deployment

**Input**: Documentos em `specs/024-production-deployment/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras e decisões ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: nenhum recurso AWS novo sem aprovação do Rafael. As tasks são feitas na `feat/024-production-deployment`, criada a partir da `spec/024-production-deployment` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`). Um commit por task citando o ID. Agentes não rodam `terraform apply` nem comandos `aws`: quem aplica é o workflow, na `main`. T006 é do Rafael, depois do merge.

## Phase 1: User Stories 2 e 3 - Proteções (Priority: P1)

- [x] T001 [US2] **Login Google sem estado** (FR-007): `generateLoginState`/`parseLoginState` no `JwtService`, `start` e `callback` sem o mapa `pending`, com os testes do [Solutions, Testes](solutions.md#testes-e-validação) (incluindo duas instâncias do controller).
- [x] T002 [US3] **Header de origem** (FR-008): `OriginSecretFilter` e propriedade `app.origin-secret`, com testes ([Solutions](solutions.md#header-de-origem)).
- [x] T003 [US3] **Limite de login** (FR-009): migration V19, lógica em `AuthService`, 429 no `AuthController`, mensagem de i18n nos dois idiomas e tratamento no frontend, limpeza das linhas expiradas no mesmo upsert, com testes de backend (incluindo integração contra o Postgres: persistência das falhas com a exceção do login e 429 sem verificar a senha) e de frontend/Playwright onde o fluxo de login já é coberto ([Solutions](solutions.md#limite-de-tentativas-de-login) e [Testes](solutions.md#testes-e-validação)).
- [x] T004 [US3] **Headers de segurança** (FR-010): política gerenciada em `infra/cdn.tf`; `terraform fmt` e `validate` verdes ([Solutions](solutions.md#headers-de-segurança)).

## Phase 2: User Story 1 - Workflow de deploy (Priority: P1)

- [x] T005 [US1] **Scripts e workflow** (FR-001 a FR-006): `scripts/deploy/` (`check-config.sh`, `ensure-state-bucket.sh`, `apply.sh`, `publish-lambda.sh`, `smoke.sh`) com testes em `scripts/deploy/tests`, e `.github/workflows/deploy.yml`, mais o output `function_url` em `infra/outputs.tf` ([Solutions, Workflow](solutions.md#workflow)); `actionlint` e `shellcheck` verdes.

## Phase 3: Fechamento

- [x] T007 **CI e documentação** (FR-011): `shellcheck`, `actionlint` e os testes dos scripts no gate do CI (`results`, `fullJobs` e relatório em `scripts/ci/check-results.mjs`, com testes); `docs/aws-infrastructure.md` com "Deploy automático" e a operação manual como emergência ([Solutions](solutions.md#documentação-e-ci)).

## Aceite pós-merge (fora do PR)

- [x] T006 **Primeiro deploy (Rafael, BLOQUEIO)**: cadastrar secrets e variáveis ([Grill, insumos](grill.md#perguntas-obrigatórias)), disparar o workflow na `main`, cadastrar os redirects no Google, conferir login Google e por senha, segundo disparo sem mudanças, 429 após 5 falhas e backup manual (SC-002, SC-003; é o T009 da 023). Registrar o resultado em PR ou issue; não bloqueia o merge. **Resultado (2026-12-18, aceito pelo Rafael)**: deploy 50411620288 verde na `main` com as 7 checagens do smoke; Google (login e agenda) com os redirects cadastrados, família criada pelo Rafael em produção; segundo disparo sem mudanças no Terraform (`0 added, 0 changed, 0 destroyed`); 5 falhas de login dão 401 e a 6ª dá 429; backup manual 50395624292 enviado ao S3. Login por senha não foi exercitado em produção (coberto pelos testes de integração). Correções que o primeiro deploy pediu: #181 (sub do OIDC com IDs), #183 (`mvnw` executável), #186 (health sem checagem de disco na Lambda), #188 e #190 (`POST /families` pelo CloudFront e checagem no smoke). Ajuste fora do repositório: SCP de região da organização liberando S3, Lambda e SSM em us-east-1.

## Dependências

T001 a T004 são independentes. T005 depois de T001 a T004 (o primeiro deploy já sobe protegido). T007 depois de T005. T006 é pós-merge.
