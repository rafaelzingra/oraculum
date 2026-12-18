# Grill: Feature 024 - Production Deployment

**Feature Branch**: `spec/024-production-deployment`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 024, Guardrails), ADR-002, spec e solutions da 023, `infra/`, `infra/bootstrap/github-oidc.sh`, `db-backup.yml`, `FederatedIdentityController`, `AuthController`, `SecurityConfig`, `JwtService`.

## Perguntas obrigatórias

- **Dependências reais**: 007 (login e sessão) e 023 (concluída: `infra/`, handler, profile `lambda`, roteiro manual, backup). A role `oraculum-github-deploy` e o provider OIDC já existem (bootstrap). Nada pendente de feature anterior.
- **Insumos externos**: só o Rafael pode dar, antes do primeiro deploy: (1) secrets do repositório `NEON_USER`, `NEON_PASSWORD`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GEMINI_API_KEY` (o `NEON_DIRECT_URL` do backup já existe); (2) variáveis `AWS_DEPLOY_ROLE_ARN`, `AWS_REGION`, `NEON_POOLER_URL`, `NEON_DIRECT_JDBC_URL`; (3) depois do primeiro deploy, os redirects no Google Console e as variáveis do backup (`AWS_BACKUP_ROLE_ARN`, `BACKUP_BUCKET`). Os docs, o workflow e o código são escritos e testados sem isso. **BLOQUEIO** só para o aceite (primeiro deploy real), que não bloqueia o merge.

## Limites Já Documentados

- **D1 - Critical**: Só produção, `us-east-1`; riscos da ADR-002 (cold start, pausa do Neon, conexões, Function URL só via CloudFront). Nenhum recurso AWS novo nem troca de plano sem aprovação (Product Vision).
- **D2 - Critical**: Apply, build e deploy de frontend e backend ficam neste workflow, via OIDC só pela `main`; agentes não rodam `terraform apply` nem `aws`.
- **D3 - Critical**: Fora de escopo: promoção entre ambientes, deploy sem indisponibilidade, rollback automático.

## Questões Resolvidas

- **Q1 - Login Google entre instâncias**: Decidido no modo autônomo (2026-12-18), revisar: opção A, `state` vira JWT assinado (como o `state` do calendário na 028), com o `nonce` dentro, validade de 10 min; sem tabela. Alternativas: B) tabela no Neon (uma consulta a mais por login e limpeza); C) cookie de estado (SameSite=Strict não chega no retorno do Google, como a 028 já viu). Consequência aceita: o `state` não é de uso único dentro dos 10 minutos (o `code` do Google já é de uso único).
- **Q2 - Limite de tentativas de login**: Decidido no modo autônomo (2026-12-18), revisar: opção A, contador no Neon (tabela `login_attempt`), 5 falhas por e-mail em 15 minutos devolvem 429, compartilhado entre instâncias; sem recurso AWS novo. Alternativas: B) memória por instância (com até 10 instâncias o limite real não vale); C) AWS WAF (pago, recurso novo); D) por IP (o IP vem de `X-Forwarded-For`, forjável). Consequência aceita: quem digita o e-mail de outra pessoa 5 vezes bloqueia o login dela por 15 minutos.
- **Q3 - Headers de segurança**: Decidido no modo autônomo (2026-12-18), revisar: opção A, política gerenciada `Managed-SecurityHeadersPolicy` do CloudFront em todos os behaviors (HSTS, nosniff, X-Frame-Options, Referrer-Policy); sem CSP. Alternativas: B) política própria com CSP (risco de quebrar câmera, imagens e Google sem teste em produção); C) só no Spring (não cobre a SPA no S3).
- **Q4 - Header de origem**: Decidido no modo autônomo (2026-12-18), revisar: opção A, filtro no backend que exige `X-Origin-Secret` igual a `ORIGIN_SECRET` quando a variável existe; sem ela (local, testes) não confere. Entra aqui porque a ADR-002 lista "Function URL só via CloudFront" como mitigação e a 023 deixou o filtro para cá. Alternativas: B) `AWS_IAM` com OAC (descartado na 023, Q6).
- **Q5 - Quando o workflow roda**: Decidido no modo autônomo (2026-12-18), revisar: opção A, todo push na `main` mais disparo manual, sem filtro por pasta (o deploy é idempotente e `apply` sem mudança é rápido). Alternativas: B) filtrar por caminhos (risco de esquecer um caminho e publicar parcialmente).
- **Q6 - Nome do bucket de estado**: Decidido no modo autônomo (2026-12-18), revisar: opção A, `oraculum-tfstate-<id da conta>`, derivado de `sts get-caller-identity`; casa com `oraculum-*` da policy da role e dispensa variável. Alternativas: B) variável `TF_STATE_BUCKET` (mais um valor a cadastrar).
- **Q7 - Ordem e janela da migration**: Decidido no modo autônomo (2026-12-18), revisar: opção A, migration antes de publicar a Lambda; a janela com migration nova e Lambda antiga é aceita (sem deploy sem indisponibilidade; as migrations seguem a regra de compatibilidade da 022). Alternativas: B) migration depois (a Lambda nova quebraria no schema velho).
- **Q8 - Segredos no log**: Decidido no modo autônomo (2026-12-18), revisar: opção A, valores sensíveis só por `env` de secrets (mascarados pelo GitHub), `TF_VAR_*` em vez de `-var`, `terraform` com `-no-color`, e nunca `terraform output` de valor sensível no resumo. Alternativas: B) arquivo `tfvars` gerado em disco (vazamento em artefatos).
- **Q9 - Fonte da Function URL no smoke e crescimento de `login_attempt`**: Decidido no modo autônomo (2026-12-18), revisar: opção A, output `function_url` em `infra/outputs.tf` (sem recurso novo) e limpeza das linhas expiradas no mesmo upsert da falha. Alternativas: B) `get-function-url-config` no `smoke.sh` (chamada AWS a mais); C) registrar só e-mail existente (vaza existência de conta pelo comportamento do 429).

## Riscos

- **K1 - Important**: A role de deploy pode faltar permissão para algum recurso do Terraform (por exemplo `data` da política de headers). Mitigação: o primeiro deploy mostra o erro; ajustar o script de bootstrap e o Rafael o roda de novo (idempotente).
- **K2 - Important**: `apply` na `main` aplica qualquer mudança em `infra/` sem revisão do `plan`. Mitigação: o PR passa por `terraform validate`; o `plan` fica no log do deploy e a mudança em `infra/` já passa por revisão do Rafael.
- **K3 - Minor**: Falha parcial deixa produção em meio-termo. Mitigação: passos idempotentes e checagens finais; rollback é manual (`update-alias`, documentado).
- **K4 - Minor**: Hikari com 2 conexões por instância e até 10 instâncias contra o Neon Free. Mitigação já da ADR-002 (endpoint `-pooler`).
