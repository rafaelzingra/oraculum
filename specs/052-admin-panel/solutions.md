# Solutions: Feature 052 - Admin Panel

**Feature Branch**: `spec/052-admin-panel`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Um endpoint de leitura no backend, `GET /admin/overview`, monta seis blocos independentes a partir de CloudWatch, Lambda, Budgets e do banco, com cache de 10 minutos por bloco. Uma página nova no frontend os mostra em cards. A role da Lambda ganha uma policy de leitura via Terraform. Sem recurso AWS cobrado novo.

## Contrato de API

`GET /admin/overview` (autenticado; 401 sem sessão, 404 se `ADMIN_EMAILS` está preenchido e o e-mail não está nele). Resposta 200, sempre, mesmo com falhas parciais:

```json
{
  "region":       { "status": "ok", "readAt": "2026-12-19T12:00:00Z", "value": "us-east-1" },
  "deploy":       { "status": "ok", "readAt": "...", "version": "42", "deployedAt": "2026-12-18T22:10:00Z" },
  "availability": { "status": "ok", "readAt": "...", "last24h": 99.97, "last30d": 99.9 },
  "lambda":       { "status": "ok", "readAt": "...", "invocations": 1200, "errors": 3, "avgDurationMs": 180.5, "coldStarts": null },
  "cost":         { "status": "ok", "readAt": "...", "spentUsd": 0.12, "limitUsd": 1.0 },
  "access":       { "status": "ok", "readAt": "...", "since": "2026-12-19", "totalLogins": 40, "totalPeople": 2,
                    "days": [ { "date": "2026-12-19", "logins": 5, "people": 2 } ] }
}
```

- Cada bloco tem `status` `ok`, `empty` (sem dados) ou `error` (com `message` curta, sem detalhe interno da AWS) e `readAt` (instante da busca na fonte).
- `availability.last24h` e `last30d` são `null` quando não há requisições; percentuais com 2 casas. `coldStarts` é sempre `null` (Q5).
- `access.days`: últimos 14 dias em ordem decrescente, dias sem login com zeros; `since` = data do primeiro `login_event` (ou `null`).
- Nenhum e-mail nem id de usuário na resposta.

`GET /auth/me` passa a incluir `"admin": true|false` em `AuthResponse` (as demais respostas de login e cadastro não mudam). O frontend usa o campo só para mostrar o menu; a autorização real é do backend.

## Backend

- `auth`: `AdminEmails` lê `auth.admin-emails` (`ADMIN_EMAILS`) como `AllowedEmails`: vazio libera todo usuário logado. Um `AdminGuard` (ou checagem no controller) resolve o e-mail do usuário da sessão e devolve 404 se não for admin. `SecurityConfig`: `/admin/**` fica `authenticated()`.
- `admin`: `AdminController`, `AdminOverviewService` (monta os blocos, cada um em `try/catch` próprio), `AdminCache` (valor + instante, TTL 10 min, em memória), fontes `AwsMetricsSource`, `AwsDeploySource`, `AwsBudgetSource`, `AccessStatsRepository`. As fontes AWS são interfaces para os testes as trocarem por falsas.
- Clientes AWS criados na primeira chamada de admin (preguiçosos), região e nome da função vindos do ambiente (`AWS_REGION`, `AWS_LAMBDA_FUNCTION_NAME`); o alias é `live`. Orçamento e conta: `ADMIN_BUDGET_NAME` (padrão `oraculum-mensal`) e `AWS_ACCOUNT_ID_ADMIN` (id da conta, do Terraform).
- Deploy: `GetAlias(live)` dá a versão; `GetFunction(qualifier=versão)` dá `LastModified`.
- CloudWatch (`GetMetricData`, namespace `AWS/Lambda`, dimensão `FunctionName`): `Url5xxCount` e `UrlRequestCount` (24 h em períodos de 1 h; 30 dias em períodos de 1 dia); `Invocations`, `Errors` e `Duration` (Sum) do mês até agora em períodos de 1 dia, somando no backend (`avgDurationMs = soma de Duration / Invocations`). Disponibilidade = `100 * (1 - 5xx / requisições)`.
- Custo: `DescribeBudget` → `CalculatedSpend.ActualSpend` e `BudgetLimit` (USD).
- Acessos: migration `V21__login_event.sql` cria `login_event(id uuid pk, user_id uuid not null references app_user (on delete cascade), created_at timestamptz not null default now())` com índice em `created_at`. `AuthService.login` e o ponto de sucesso do login Google (`FederatedIdentityController`) chamam `LoginEventRepository.record(userId)`; falha em gravar o evento não pode impedir o login (loga e segue). Agregação por dia com `date_trunc` em `America/Sao_Paulo`; pessoas = `count(distinct user_id)`.

## Infra (Terraform, aplicado pelo Deploy da 024)

- `variables.tf`: `admin_emails` (string JSON, padrão `"[]"`, validada como array JSON). `lambda.tf`: variáveis de ambiente `ADMIN_EMAILS`, `ADMIN_BUDGET_NAME`, `AWS_ACCOUNT_ID_ADMIN` (de `data.aws_caller_identity`).
- Policy inline na role `oraculum-backend-execution`, só leitura: `cloudwatch:GetMetricData` (recurso `*`, exigência da API), `lambda:GetAlias` e `lambda:GetFunction` no ARN da função (e das versões/alias), `budgets:ViewBudget` no ARN do orçamento `oraculum-mensal`.
- `infra/cdn.tf`: acrescentar `/admin/*` em `local.api_path_patterns`; sem isso o CloudFront entrega o HTML do SPA (200) para `/admin/overview`. A rota do SPA é `#administracao` (hash), que não colide com o prefixo da API; o proxy do Vite usa `/admin/`, para não casar com outros caminhos que comecem por `/admin`.
- `deploy.yml`: passa o secret `ADMIN_EMAILS` como `TF_VAR_admin_emails` (`'[]'` se vazio). Só essa linha; nada mais no workflow.
- `docs/aws-infrastructure.md`: documentar `ADMIN_EMAILS` e a policy (atualização de doc operacional, junto do código).

## Frontend

- `vite.config.ts`: acrescentar o prefixo `/admin` ao proxy de desenvolvimento.
- `services/admin.ts` (tipos e `GET /admin/overview`), `pages/AdminPage.tsx` com cards por bloco, rota `#administracao` (o app usa rotas por hash, sem roteador) e item de menu só quando `admin` do `/auth/me` for verdadeiro (rota protegida redireciona ao início para os demais). Textos em pt e en; cartões nos dois temas; estados carregando, vazio e erro por card; hora da leitura no rodapé de cada card.

## Testes

- Backend: não admin → 404, sem sessão → 401, `ADMIN_EMAILS` vazio → 200 para usuário logado; falha forçada em cada fonte (fontes falsas) deixa os outros blocos `ok` (SC-002); cálculo de disponibilidade e média (incluindo zero requisições → `empty`); cache não chama a fonte duas vezes na janela; `login_event` gravado nos dois logins e não em falha; falha ao gravar o evento não quebra o login; agregação por dia no fuso de SP; resposta sem e-mail nem id.
- Roteamento: teste/checagem de que `/admin/overview` está em `api_path_patterns` e no proxy do Vite; após o deploy, `GET /admin/overview` devolve JSON da API (401 sem sessão), nunca HTML.
- Frontend: menu e rota só para admin; blocos com erro não escondem os demais; Playwright com a API simulada, nos dois temas.
- Validação final: suíte do backend, `tsc`, lint e Playwright verdes; `terraform validate`/`fmt` da `infra/`; prints de celular e desktop no PR.
