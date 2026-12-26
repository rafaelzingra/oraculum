# ADR-002 - Hospedagem serverless de baixo custo

## Status

Accepted (2026-12-12). Revista em 2026-12-15: conta AWS nova, região `us-east-1` e conta de custo só com as cotas grátis sem prazo. Revista em 2026-12-21: uma Lambda auxiliar em `sa-east-1` para a consulta à SEFAZ-SP. Substitui a hospedagem de backend e banco da ADR-001.

## Context

A ADR-001 previa backend Spring Boot e PostgreSQL em Docker na mesma EC2. Uma EC2 ligada 24 horas, com disco e IPv4 público, passa do orçamento.

A conta AWS do projeto é nova, criada em dezembro de 2026. A conta de custo considera só as cotas grátis sem prazo ("always free"), que valem em qualquer plano da conta. Créditos de entrada não entram na conta, porque acabam: o plano Free fecha a conta em 6 meses ou quando os créditos acabam, então a produção só fica de pé com a conta no plano Paid. Na leitura de 2026-12-15 (`aws freetier get-account-plan-state`), a conta já estava no plano Paid, sem créditos.

O uso real é de uma família (dois adultos), com picos curtos e longos períodos sem acesso. O teto de custo definido pelo Rafael é de R$ 5 por mês para a produção.

As metas de aprendizado continuam: AWS, Terraform e CI/CD.

## Decision

Produção na AWS, região `us-east-1` (Norte da Virgínia), sem VPC própria. Decisão do Rafael (2026-12-15): é a região em que o CloudFront exige o certificado do ACM, caso entre um domínio próprio, e tem todos os serviços com o menor preço. A latência maior a partir do Brasil é aceita.

Frontend:
- S3 privado com a SPA, servido por CloudFront (Origin Access Control).

Backend:
- Spring Boot em AWS Lambda, runtime gerenciado Java 21, pacote zip.
- SnapStart ligado, invocado por alias que aponta para a versão publicada.
- Adaptador `aws-serverless-java-container` (linha 3.x, para Spring Boot 4).
- Exposto por Lambda Function URL, que só recebe tráfego vindo do CloudFront.

Exceção de região (aprovada pelo Rafael em 2026-12-21):
- A SEFAZ-SP recusa conexões de fora do Brasil. A Lambda `oraculum-sefaz-fetch` (Node.js, 128 MB, sem URL pública) roda em `sa-east-1` e só faz o GET da página do cupom; o backend em `us-east-1` a invoca. Custo estimado: R$ 0, dentro da mesma cota grátis da Lambda. Nada mais vai para essa região.

Roteamento:
- Uma única distribuição CloudFront, com origem S3 como padrão e a Function URL como origem para os caminhos da API (hoje `/auth/*`, `/families*`, `/users/*`, `/actuator/*`).
- Frontend e API ficam na mesma origem: o `fetch` relativo e o cookie `jwt` `SameSite=Strict` continuam funcionando sem CORS.

Banco:
- PostgreSQL gerenciado no Neon, plano Free, região `aws-us-east-1`, a mesma da Lambda.
- A aplicação usa o endpoint com pool (`-pooler`); migrations e `pg_dump` usam o endpoint direto.

Infraestrutura e entrega:
- Terraform para todos os recursos AWS. O estado fica em S3 com lock nativo, sem DynamoDB.
- Segredos (JWT, Google OIDC, URL do banco) ficam no SSM Parameter Store (SecureString padrão) e chegam à Lambda como variáveis de ambiente pelo Terraform. Nada de segredo no repositório.
- GitHub Actions publica o frontend no S3 com invalidation e o backend como nova versão da Lambda com troca do alias.
- AWS Budgets com alerta em US$ 1 por mês (cerca de R$ 5): é o budget `oraculum-mensal`, criado à mão pelo Rafael e fora do Terraform, que não o altera.
- Nenhum recurso AWS é criado nem o plano da conta é trocado sem aprovação do Rafael, com o custo estimado.

Desenvolvimento continua local (Feature 001), com Postgres em Docker. O handler da Lambda é um ponto de entrada a mais, e a aplicação continua rodando localmente como hoje.

## Rationale

Custo estimado para o uso da família, só com cotas grátis sem prazo, conferido nas páginas oficiais em 2026-12-15:

| Serviço | Grátis | Uso previsto |
| --- | --- | --- |
| Lambda | 1 milhão de requisições e 400 mil GB-s por mês, sem prazo | Milhares de requisições, poucos milhares de GB-s |
| SnapStart | Sem custo extra nos runtimes Java gerenciados | Incluído |
| Function URL | Sem cobrança própria, só a da Lambda | Incluído |
| CloudFront | Pay-as-you-go: 1 TB de saída, 10 milhões de requisições e 2 milhões de invocações de CloudFront Functions por mês, sem prazo | Muito abaixo |
| S3 | Sem cota sem prazo: US$ 0,023 por GB-mês e frações de centavo por mil requisições | Dezenas de MB (SPA, estado do Terraform, 30 dias de backups): centavos |
| CloudWatch Logs | 5 GB de ingestão e armazenamento por mês, sem prazo | Logs de 14 dias da Lambda, muito abaixo |
| Saída de dados | 100 GB por mês para a internet, sem prazo | Respostas da Lambda ao CloudFront e ao Neon, muito abaixo |
| Neon Free | 100 CU-hora por mês, 1 GB de storage por projeto, 5 GB de egress | Algumas dezenas de CU-hora |
| SSM Parameter Store padrão (SecureString com a chave `aws/ssm`), Budgets | Grátis; KMS com 20 mil requisições por mês sem prazo | Incluído; o budget já existe |

O plano flat-rate Free do CloudFront (1 milhão de requisições e 100 GB, com crédito de S3) é opcional e não vale para contas no plano Free; a conta não depende dele, porque a cota sem prazo do pay-as-you-go já cobre o uso.

Total esperado: menos de US$ 0,10 por mês, abaixo do teto de R$ 5 e do budget de US$ 1. O que gera centavos é o S3, que não tem cota sem prazo, e logs acima de 5 GB. Um domínio próprio é opcional e cabe no teto (o domínio `*.cloudfront.net` já tem HTTPS).

O Neon fica fora da AWS, mas continua sendo PostgreSQL: o código JDBC, as migrations Flyway (`backend/src/main/resources/db/migration/`) e os testes com Postgres não mudam.

## Consequences

Positivas:

- Custo mensal dentro do teto, sem servidor ligado o tempo todo.
- Nada para atualizar no sistema operacional, nem disco ou IP para administrar.
- Continua exercitando AWS (Lambda, CloudFront, S3, IAM, SSM) e Terraform.
- Backup do banco deixa de depender de script na própria máquina do app.

Negativas e riscos aceitos:

| Risco | Efeito | Mitigação |
| --- | --- | --- |
| Cold start da Lambda | Primeira chamada depois de um tempo parado leva cerca de 1 a 3 segundos | SnapStart; inicialização pesada fora do handler; aceitar a espera no primeiro acesso |
| Snapshot fica inativo | Versão sem invocação por 14 dias perde o snapshot e a próxima chamada demora mais | Aceito; o uso da família é diário |
| Pausa do Neon | O banco suspende após 5 minutos sem uso (não dá para desligar no Free) e leva algumas centenas de ms para acordar | `connectTimeout` de 10 s no JDBC; aceitar a soma com o cold start |
| Cota de CU-hora do Neon | Se acabar, o banco fica suspenso até o mês seguinte | Compute fixo em 0,25 CU; nada de ping que mantenha o banco acordado (a releitura da lista de compras, Feature 076, só roda com a tela visível e em uso); `/actuator/health` sem checagem do banco em produção |
| Conexões a partir da Lambda | Cada instância abre seu próprio pool; conexões criadas antes do snapshot morrem no restore | Endpoint `-pooler`; Hikari com no máximo 2 conexões e `minimumIdle=0`; nenhuma consulta durante a inicialização; concorrência reservada baixa na Lambda |
| Schema na inicialização | Rodaria no momento do snapshot e a cada instância | Resolvido na Feature 022: o backend não aplica schema ao subir (`spring.sql.init.mode=never`); as migrations Flyway rodam por comando separado (`./mvnw flyway:migrate`), no pipeline antes do deploy |
| Estado em memória | O login Google guarda o `state` em memória (`FederatedIdentityController`); o callback pode cair em outra instância e falhar | Guardar o `state` em cookie assinado ou no banco antes de ir para produção (Feature 024) |
| Uniqueness no snapshot | Valores aleatórios gerados na inicialização seriam iguais em todas as instâncias | Gerar IDs, nonces e segredos só durante a requisição |
| Function URL pública | Chamadas diretas pulariam o CloudFront e o WAF | Header secreto colocado pelo CloudFront e conferido pela aplicação |
| Latência a partir do Brasil | Cada chamada da API vai até `us-east-1` | Aceita; a SPA vem do cache do CloudFront perto do usuário |
| Conta no plano Free | Fecha em 6 meses ou ao fim dos créditos e derruba a produção | Produção só com a conta no plano Paid; trocar de plano só com aprovação do Rafael |
| Lambda em VPC | Exigiria NAT Gateway (cerca de US$ 30 por mês) para falar com o Neon | Não colocar a Lambda em VPC |
| Limite de comportamentos do CloudFront Free | No máximo 5 cache behaviors; hoje a API usa 4 prefixos | Se precisar de mais, agrupar a API sob um prefixo único |
| Backup | O Free do Neon só restaura as últimas 6 horas | `pg_dump` agendado pelo GitHub Actions para o S3, pelo endpoint direto |
| Dependência do Neon | Fornecedor externo, sem SLA no Free | Aceito para esta fase; sair dele é trocar a URL para outro PostgreSQL |

Continua fora desta fase: RDS, ECS/Fargate, Kubernetes, API Gateway, alta disponibilidade e ambiente de desenvolvimento na AWS.

## Referências

- AWS Free Tier: https://aws.amazon.com/free/
- Lambda pricing: https://aws.amazon.com/lambda/pricing/
- CloudFront pricing: https://aws.amazon.com/cloudfront/pricing/
- S3 pricing: https://aws.amazon.com/s3/pricing/
- SnapStart: https://docs.aws.amazon.com/lambda/latest/dg/snapstart.html
- CloudFront flat-rate plans: https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html
- Neon Free plan: https://neon.com/docs/introduction/free-plan
- Neon connection latency: https://neon.com/docs/connect/connection-latency
- Neon connection pooling: https://neon.com/docs/guides/serverless-connection-pooling
- aws-serverless-java-container: https://github.com/aws/serverless-java-container
