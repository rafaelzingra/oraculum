# Grill: Feature 023 - AWS Infrastructure

**Feature Branch**: `spec/023-aws-infrastructure`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 023, Guardrails), ADR-002, `architecture-vision.md`, `application.properties`, `backend/pom.xml`, `.github/workflows/ci.yml`, `scripts/ci/classify-changes.mjs`, Feature 022 (comando de migrations).

## Perguntas obrigatórias

- **Dependências reais**: 022 (concluída: migrations com endpoint direto por `FLYWAY_*`). A 024 depende desta. Não há Terraform, handler de Lambda nem recurso AWS no repositório hoje.
- **Insumos externos**: só o Rafael pode dar (1) credenciais AWS (perfil `oraculum` da AWS CLI) e a execução do `terraform apply` (vetado ao modo autônomo); (2) conta e projeto no Neon (Free, `aws-us-east-1`) com as duas connection strings; (3) credenciais OAuth do Google e o redirect URI final. O alerta de orçamento já existe (budget `oraculum-mensal`, criado à mão). Os arquivos Terraform, o handler e a documentação são escritos e validados (`fmt`, `validate`) sem isso. **BLOQUEIO** para o aceite final: aplicar e verificar em produção.

## Limites Já Documentados

- **D1 - Critical**: Arquitetura, região `us-east-1` (ADR-002 revista em 2026-12-15), sem VPC, Lambda Java 21 + SnapStart + Function URL, CloudFront com S3 e API na mesma origem, Neon Free, SSM, Budgets e backup no S3 (ADR-002, Product Vision).
- **D2 - Critical**: Teto de R$ 5 por mês, com a conta de custo só nas cotas grátis sem prazo (conta nova, de dezembro de 2026, produção no plano Paid); domínio próprio opcional. Nenhum recurso AWS é criado nem o plano da conta trocado sem aprovação do Rafael, com o custo estimado (Product Vision).
- **D3 - Critical**: Fora de escopo: dev na AWS, HA, VPC, NAT, API Gateway, RDS, ECS, Kubernetes, observabilidade além de logs básicos. Deploy automatizado, migrations em produção, `state` do login e headers de segurança são da 024.

## Questões Resolvidas

- **Q1 - Handler da Lambda**: Decidido no modo autônomo (2026-12-13), revisar: opção A, esta feature inclui o ponto de entrada da Lambda (adaptador `aws-serverless-java-container` 2.x, pacote zip por profile Maven `lambda`); sem ele a infraestrutura não teria o que rodar nem como verificar SnapStart. O deploy contínuo fica na 024. Alternativas: B) Lambda com código placeholder e handler na 024 (infra sem verificação real); C) adiar o handler para a 024 e provisionar só o resto.
- **Q2 - Estado do Terraform**: Decidido no modo autônomo (2026-12-13), revisar: opção A, bucket S3 de estado (versionado, criptografado, privado, lock nativo `use_lockfile`) criado uma vez à mão por comando documentado; o Terraform gerencia o resto. Alternativas: B) estado local (perde estado, sem lock); C) módulo de bootstrap com estado local (mais peças para uma conta pessoal).
- **Q3 - Neon**: Decidido no modo autônomo (2026-12-13), revisar: opção A, projeto criado à mão no console (Free, `aws-us-east-1`, compute 0,25 CU); o Terraform recebe as connection strings como variáveis sensíveis e as grava no SSM. Alternativas: B) provider Neon não oficial no Terraform (dependência da comunidade para um recurso que se cria uma vez).
- **Q4 - Domínio e URL pública**: Decidido no modo autônomo (2026-12-13), revisar: opção A, sem domínio próprio; usa `*.cloudfront.net` (HTTPS incluso). A URL pública entra no `FRONTEND_URL` e no redirect do Google por variável `public_base_url`, em dois passos (o domínio só existe depois do primeiro apply). Alternativas: B) domínio próprio com Route 53 e ACM (custo e passos a mais, opcional pelo Rafael depois).
- **Q5 - Distribuição CloudFront**: Decidido no modo autônomo (2026-12-13), revisar: opção A, distribuição padrão (pay-as-you-go, `PriceClass_100`), que também cobre 1 TB e 10 milhões de requisições grátis (ADR-002); o plano flat-rate não é exigido. Alternativas: B) plano flat-rate Free (suporte no provider Terraform e na conta incertos).
- **Q6 - Proteção da Function URL**: Decidido no modo autônomo (2026-12-13), revisar: opção A, como na ADR-002: Function URL com `authorization_type=NONE` e header secreto (`X-Origin-Secret`, gerado pelo Terraform) que o CloudFront adiciona; a conferência na aplicação é da 024. Até a 024 a URL direta responde a quem a conhecer (URL longa e sem divulgação, backend sem dados em produção). Alternativas: B) `AWS_IAM` com OAC (exige assinar o corpo das requisições POST do cliente, atrito alto).
- **Q7 - Backup**: Decidido no modo autônomo (2026-12-13), revisar: opção A, workflow agendado do GitHub Actions (semanal; era diário, Rafael mudou em 2026-12-16 para gerar menos dumps no S3) com `pg_dump` 17 pelo endpoint direto, enviado a bucket S3 privado, retenção de 30 dias por lifecycle; acesso à AWS por OIDC (role só com `PutObject` no prefixo). Alternativas: B) chaves de acesso IAM no GitHub (credencial de longa duração); C) Lambda agendada (precisaria do `pg_dump` empacotado).
- **Q8 - Orçamento**: Decidido pelo Rafael (2026-12-15): o budget `oraculum-mensal` (US$ 1 por mês, alertas por e-mail) já existe, criado à mão, e fica fora do Terraform, que não o cria nem o altera. Substitui a decisão de 2026-12-13 (Budgets no Terraform com `budget_email`).
- **Q9 - Logs**: Decidido no modo autônomo (2026-12-13), revisar: opção A, CloudWatch Logs da Lambda com retenção de 14 dias; sem métricas customizadas nem dashboards. Alternativas: B) retenção infinita (custo cresce).
- **Q10 - Validação no CI**: Decidido no modo autônomo (2026-12-13), revisar: opção A, job `terraform fmt -check` e `validate` (backend local, sem credencial) nas mudanças em `infra/`, que o classificador já trata como `full`. `plan` e `apply` são locais. Alternativas: B) `plan` no CI (exigiria credenciais AWS no GitHub nesta feature).

## Riscos

- **K1 - Important**: Sem `apply` no modo autônomo, o aceite depende do Rafael. Mitigação: `validate` verde, roteiro de apply e verificação em `docs/aws-infrastructure.md`.
- **K2 - Important**: Segredos entram no estado do Terraform. Mitigação: bucket de estado privado, criptografado e versionado; nada de valor em arquivo versionado (`*.tfvars` no `.gitignore`).
- **K3 - Important**: Function URL sem conferência do header até a 024. Mitigação: Q6.
- **K4 - Minor**: Dependência circular entre CloudFront e a URL pública na Lambda. Mitigação: Q4, dois passos.
- **K5 - Minor**: Custo fora do previsto. Mitigação: budget existente (Q8), cota da conta de 10 execuções simultâneas na Lambda (sem reserva: a AWS exige 100 livres) e conta de custo da ADR-002 (menos de US$ 0,10 por mês).

## Itens para Solutions

- Estrutura do Terraform e recursos; variáveis e saídas.
- Handler e pacote da Lambda; variáveis de ambiente.
- Workflow de backup e role OIDC.
- Roteiro de apply, verificação e documentação.

## Recommendation

**Ready for Solutions**

Decisões Q1 a Q10 tomadas no modo autônomo, para revisão do Rafael. **BLOQUEIO** só para aplicar e verificar na AWS (credenciais, Neon, Google).
