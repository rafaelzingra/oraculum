# Grill: Feature 052 - Admin Panel

**Feature Branch**: `spec/052-admin-panel`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 052, Guardrails), `AuthController`, `AuthService`, `FederatedIdentityController`, `AllowedEmails`, `SecurityConfig`, `infra/lambda.tf`, `.github/workflows/deploy.yml`, `docs/aws-infrastructure.md`, specs 023 e 024.

## Perguntas obrigatórias

- **Dependências reais**: 023 e 024 concluídas (produção no ar, alias `live`, orçamento `oraculum-mensal` criado à mão). Sem BLOQUEIO.
- **Insumos externos**: nenhuma conta nem credencial nova. A Lambda lê CloudWatch, Budgets e a própria configuração com a role de execução, que hoje só tem `AWSLambdaBasicExecutionRole`; a feature acrescenta uma policy de leitura no Terraform (permissões não custam; nenhum recurso novo cobrado), aplicada pelo workflow Deploy da 024, não por agente. O Rafael precisa cadastrar o secret `ADMIN_EMAILS` no GitHub (array JSON com o e-mail dele) para o painel aparecer em produção; sem ele o app funciona e ninguém é admin. Isso é item de aceite, não bloqueia a spec.

## Limites Já Documentados

- **D1 - Critical**: só leitura; sem alertas, ações na infra, Neon, analytics de páginas, gestão de usuários ou serviço pago (Product Vision).
- **D2 - Critical**: custo via Budgets, não Cost Explorer; acessos contados no banco do app, no login (Product Vision).
- **D3 - Important**: cache nas métricas do CloudWatch para ficar abaixo de R$ 5 por mês no total (Product Vision).

## Questões Resolvidas

- **Q1 - Fonte do último deploy**: Decidido no modo autônomo (2026-12-19), revisar: opção A, da própria Lambda: versão apontada pelo alias `live` (`GetAlias`) e a data de publicação dessa versão (`GetFunction` com o qualifier, campo `LastModified`). Não precisa de token nem de rede externa e reflete o que está rodando. Alternativas: B) API do GitHub Actions (exige token com leitura do repositório, mostra o run e o commit, mas pode divergir do que está no ar); C) variável de build com o commit (não dá a data do deploy sem mudar o workflow).
- **Q2 - Cache**: Decidido no modo autônomo (2026-12-19), revisar: opção A, 10 minutos por bloco, em memória da instância da Lambda; a hora da leitura mostrada é a da busca na fonte. Sem botão "atualizar". Alternativas: B) 1 hora (mais barato, mas o deploy novo demora a aparecer); C) sem cache (custo imprevisível e tela lenta).
- **Q3 - Resposta para quem não é admin**: Decidido no modo autônomo (2026-12-19), revisar: opção A, 404 (não revela que a rota existe), e o `/auth/me` ganha o campo `admin` para o frontend decidir o menu. Alternativas: B) 403.
- **Q4 - Disponibilidade**: Decidido no modo autônomo (2026-12-19), revisar: opção A, `1 - Url5xxCount / UrlRequestCount` das métricas da Function URL (`AWS/Lambda`), 24 horas por hora e 30 dias por dia, somando no backend. Sem requisições no período, "sem dados". Mede o que o usuário recebeu (HTTP 5xx), incluindo erro do app e timeout, e não conta 4xx (login errado não é indisponibilidade). Alternativas: B) `Errors/Invocations` (só exceção não tratada, perde 5xx devolvido pelo app); C) sonda sintética a cada minuto (recurso novo e custo).
- **Q5 - Cold starts**: Decidido no modo autônomo (2026-12-19), revisar: opção A, o bloco mostra invocações, duração média e erros; cold start fica como "indisponível", porque com SnapStart a AWS não publica métrica e só os logs trazem isso (Logs Insights cobra por GB lido). O Product Vision diz "quando houver". Alternativas: B) Logs Insights (custo por consulta, fora do teto previsível).
- **Q6 - Registro de acessos**: Decidido no modo autônomo (2026-12-19), revisar: opção A, tabela `login_event(id, user_id, created_at)` gravada nos dois caminhos de login com sucesso (senha e Google), agregada por dia no fuso de São Paulo, últimos 14 dias e total desde o primeiro registro. Alternativas: B) coluna `last_login` no usuário (não dá série por dia nem total); C) ler os logs do CloudWatch (caro e frágil).
- **Q7 - Onde mora o código da AWS**: Decidido no modo autônomo (2026-12-19), revisar: opção A, AWS SDK v2 (módulos `cloudwatch`, `lambda`, `budgets`, cliente `url-connection-client`), credenciais da role de execução. Alternativas: B) chamadas REST assinadas à mão (mais código e risco de erro de assinatura).
- **Q8 - Lista de admins**: Decidido no modo autônomo (2026-12-19), revisar: opção A, `ADMIN_EMAILS` no mesmo formato e na mesma classe de leitura do `ALLOWED_EMAILS`, vinda de secret do GitHub pelo Terraform (`admin_emails`, padrão `[]`). Alternativas: B) coluna `admin` no banco (precisa de SQL à mão, e o Product Vision decidiu a variável).

## Riscos

- **K1 - Important**: a métrica `Url5xxCount` pode não existir na conta ou na região; mitigado: se vier vazia, o bloco mostra "sem dados" e a implementação confere os nomes no CloudWatch no primeiro deploy (aceite).
- **K2 - Important**: dependência nova (SDK) engorda o zip e o cold start; mitigado pelo cliente leve, carregamento preguiçoso dos clients (só no primeiro acesso de admin) e medição do tamanho do zip no PR.
- **K3 - Minor**: `AccountId` do Budgets; mitigado passando o id da conta por variável de ambiente vinda do Terraform (`aws_caller_identity`).
- **K4 - Minor**: cache por instância pode mostrar leituras diferentes entre instâncias; aceito, é leitura de painel.

## Itens para Solutions

- Contrato do endpoint, policy IAM mínima, tabela e agregação, estrutura de blocos independentes.

## Recommendation

**Ready for Solutions**

Q1 a Q8 decididas no modo autônomo para revisão do Rafael. Sem BLOQUEIO (o secret `ADMIN_EMAILS` é aceite em produção).
