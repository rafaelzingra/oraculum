# Grill: Feature 056 - Production Security Review

**Feature Branch**: `spec/056-production-security-review`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 056, Guardrails), `SecurityConfig`, `OriginSecretFilter`, `AllowedEmails`, `LoginAttemptService`, `JwtAuthenticationFilter`, `infra/*.tf`, `docs/aws-infrastructure.md`, `.github/workflows/`, specs 023 e 024.

## Perguntas obrigatórias

- **Dependências reais**: 024 (produção no ar) concluída. Sem BLOQUEIO.
- **Insumos externos**: nenhuma conta nem credencial nova. Ferramentas gratuitas e sem cadastro. O endereço público do app vem da 024. A URL da Function URL não é pública por desenho: se o agente não a tiver, o item 7 é verificado pelo Terraform e pelo teste do `OriginSecretFilter`, e o documento registra "não sondado em produção"; se o Rafael a informar, o teste direto roda (não bloqueia). Nenhum acesso à AWS é necessário: IAM, S3 e SSM são revisados lendo o Terraform.

## Limites Já Documentados

- **D1 - Critical**: nada de pentest ou ferramenta paga, WAF, Shield Advanced, teste de carga ou negação de serviço, bug bounty (Product Vision).
- **D2 - Critical**: contra produção, só contas e famílias do próprio Rafael, sem apagar nem alterar dado real; duas famílias só local (Product Vision).
- **D3 - Important**: críticos e altos corrigidos no PR, cada um com teste; médios e baixos só listados (Product Vision).

## Questões Resolvidas

- **Q1 - O que roda em produção**: Decidido no modo autônomo (2026-12-19), revisar: opção A, só sondagem sem login e não destrutiva (cabeçalhos, CORS, cookie, rotas protegidas devolvendo 401, cadastro e login de e-mail fora da lista sendo recusados, `ZAP baseline` passivo), mais uma rajada pequena de login com e-mail inexistente para ver o limite (5 falhas por e-mail em 15 min, no Postgres; no máximo o limite + 2 tentativas, nunca com o e-mail do Rafael, para não travar a conta dele; grava linhas efêmeras em `login_attempt`). A sondagem de cadastro e federado em produção só roda depois de os testes locais da lista `ALLOWED_EMAILS` estarem verdes; se criar conta mesmo assim, é achado crítico e a remoção vai para "Precisa do Rafael". Tudo que exige sessão ou duas famílias (isolamento, JWT, logout) roda local contra o mesmo código. Alternativas: B) também logar com a conta do Rafael em produção (exige credencial dele e arrisca dado real); C) só local (não vê CloudFront nem cabeçalhos reais).
- **Q2 - Ferramentas gratuitas**: Decidido no modo autônomo (2026-12-19), revisar: opção A, OWASP ZAP em modo baseline (passivo, sem ataque ativo) contra a URL pública; gitleaks no repositório e no histórico; `npm audit` no frontend; OSV-Scanner (Google, gratuito, sem chave) no `pom.xml` e nos `package-lock.json`; `curl` para cabeçalhos, CORS, cookie e Function URL; testes de integração Spring para isolamento. Rodam por Docker ou binário local, sem entrar no CI nem no repositório como dependência. Alternativas: B) OWASP Dependency-Check no Maven (lento sem chave da NVD); C) ZAP com varredura ativa (pode gerar carga e dados em produção, fora do guardrail).
- **Q3 - Quando corrigir**: Decidido no modo autônomo (2026-12-19), revisar: opção A, critério fixo: crítico = acesso a dado de outra família, entrar sem login ou sem estar na lista, segredo real exposto; alto = abuso que muda ou apaga dado, vazamento de dado pessoal, Function URL aberta sem o segredo; médio e baixo = endurecimento (cabeçalho faltando, mensagem verbosa, CVE sem caminho de exploração). Alternativas: B) corrigir também os médios fáceis (cresce o escopo e o risco de regressão, e o Rafael quer decidir).
- **Q4 - Segredo achado no histórico**: Decidido no modo autônomo (2026-12-19), revisar: opção A, não reescrever histórico (o repositório é público e o valor já vazou); registrar o local sem o valor e pedir ao Rafael a rotação, como item "Precisa de você". Alternativas: B) reescrever histórico com force-push (proibido no modo autônomo e não desfaz o vazamento).
- **Q5 - Testes de isolamento permanentes**: Decidido no modo autônomo (2026-12-19), revisar: opção A, um teste de integração parametrizado que percorre os endpoints autenticados com ids da família B usando a sessão da família A e espera 403/404 e nenhuma mudança, ficando no CI como regressão. Alternativas: B) só scripts manuais descartáveis (não protegem o futuro).
- **Q6 - Onde fica o relatório**: Decidido no modo autônomo (2026-12-19), revisar: opção A, `security-review.md` na pasta da spec, preenchido na implementação, sem segredos nem dados pessoais (repositório público). Alternativas: B) relatório privado fora do repositório (contraria o Product Vision).

## Riscos

- **K1 - Important**: o relatório público descreve fraqueza ainda aberta; mitigado por só deixar médios e baixos abertos e sem passo-a-passo explorável além do necessário para reproduzir.
- **K2 - Important**: sondar produção travar a conta de alguém por limite de tentativas; mitigado pela Q1 (e-mail inexistente; a chave é o e-mail, sem IP, então só o e-mail sondado é afetado).
- **K3 - Minor**: correção de isolamento quebrar fluxo legítimo; mitigado pelos testes existentes e pelo novo.

## Itens para Solutions

- Método por item da cobertura, limites das sondagens e formato do relatório.
- Teste de isolamento parametrizado.

## Recommendation

**Ready for Solutions**

Q1 a Q6 decididas no modo autônomo para revisão do Rafael. Sem BLOQUEIO.
