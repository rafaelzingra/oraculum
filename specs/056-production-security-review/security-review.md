# Security Review: 056 Production Security Review

- **Data**: 2026-12-18
- **Commit revisado**: `ff03794` (código e testes da feature, base `b43e173` da `develop`); a correção do F-03 está no commit seguinte
- **Método**: [solutions.md](solutions.md). Produção só recebeu sondagem sem login e sem criar conta; o resto foi verificado no código, no Terraform e no ambiente local (Postgres descartável, duas famílias).
- **Severidade** (Grill Q3): crítico = dado de outra família, entrar sem login ou sem estar na lista, segredo real exposto; alto = abuso que muda ou apaga dado, vazamento de dado pessoal, Function URL aberta sem o segredo; médio e baixo = endurecimento.

**Resultado**: 1 achado crítico (F-03), mitigado neste PR com risco residual aceito pelo Rafael; nenhum alto. 6 médios e 6 baixos ficam abertos (só documentados, conforme a Q3). Nenhum segredo real foi encontrado.

## Resumo por item

| # | Item | Veredito | Evidência |
|---|------|----------|-----------|
| 1 | Isolamento entre famílias | Sem achado | `FamilyIsolationIntegrationTest`: 25 casos com a sessão da família A contra ids e corpos da B; nenhuma linha das duas famílias mudou |
| 2 | Endpoints públicos | Aberto (F-04, F-08) | `SessionSecurityIntegrationTest`, `PublicEndpointsIntegrationTest`, leitura de `SecurityConfig`; sondagem em produção |
| 3 | `ALLOWED_EMAILS` | Corrigido (F-03); aberto (F-04) | `AccessListIntegrationTest`, `AllowedEmailsTest`, `FederatedIdentityServiceTest`; produção recusou cadastro fora da lista (403) |
| 4 | Cookie, JWT e logout | Aberto (F-01, F-09) | `SessionSecurityIntegrationTest` (alg `none`, payload adulterado, outro segredo, expirado, sem `sub`, state como sessão) |
| 5 | Limite de tentativas | Aberto (F-10, baixo) | `LoginAttemptKeyIntegrationTest`, `LoginRateLimitIntegrationTest`; produção: 5 respostas 401 e depois 429 |
| 6 | Headers e CORS | Aberto (F-02) | `curl -I` em produção, `infra/cdn.tf`, `CorsIntegrationTest` |
| 7 | Function URL | Sem achado | `curl` direto, sem segredo e com segredo errado: 403 nas 3 tentativas; `OriginSecretFilterTest`; o smoke do deploy repete a checagem |
| 8 | Segredos | Aberto (F-06, F-07) | gitleaks (413 commits): nenhum vazamento; bundle sem segredo; `.env` fora do git |
| 9 | Dados pessoais em logs | Sem achado | leitura de todos os `log.`/`LOG.` do backend; ver abaixo |
| 10 | Terraform | Aberto (F-12) | leitura de `infra/*.tf` e `infra/bootstrap/github-oidc.sh` |
| 11 | CVE | Aberto (F-05) | OSV-Scanner (backend) e `npm audit` (frontend: 0) |

## Achados

### Crítico (corrigido) e médios (abertos)

**F-01 · Médio · Cookie de sessão sem `Secure`**
- Local: `AuthController.login` e `expireCookie`, `FederatedIdentityController.callback` (`ResponseCookie` sem `.secure(true)`).
- Reproduzir: `SessionSecurityIntegrationTest.loginCookieIsHttpOnlyStrictAndExpires` mostra `HttpOnly`, `SameSite=Strict`, `Path=/` e `Max-Age=14400`, sem `Secure`.
- Impacto: o navegador aceitaria mandar o cookie por HTTP. Mitigado por CloudFront com `redirect-to-https` e HSTS de 1 ano (sondado em produção).
- Sugestão: `.secure(true)` quando o app roda atrás de HTTPS (propriedade ou perfil), mantendo HTTP no desenvolvimento local.
- Estado: aberto.

**F-02 · Médio · Sem Content-Security-Policy**
- Local: `infra/cdn.tf` usa `Managed-SecurityHeadersPolicy`, que não tem CSP (omissão deliberada da 024). Sondagem: a página e a API trazem HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy` e `X-XSS-Protection`; nenhum `Access-Control-*`.
- Impacto: sem CSP, um XSS futuro teria menos contenção. Não foi feita varredura de XSS.
- Sugestão: política de cabeçalhos própria com CSP (`default-src 'self'`).
- Estado: aberto.

**F-03 · Crítico (mitigado; risco residual aceito pelo Rafael em 2026-12-18) · Cadastro por senha sem verificação de e-mail permitia tomar a conta do dono**
- Local: `AuthService.register` e `FederatedIdentityService.resolve`.
- Reproduzir (antes): quem soubesse um e-mail da lista sem conta o cadastrava com a própria senha; o login Google do dono, com o mesmo e-mail verificado, se vinculava a essa conta e o atacante seguia com a senha dentro dela.
- Correção: ao vincular um Google verificado a uma conta que tem senha, a senha é removida (`UserRepository.clearPassword`); o dono assume a conta e a senha de quem a criou deixa de valer. Sem mudança de contrato nem de esquema.
- Teste: `FederatedIdentityServiceTest.linkingVerifiedOwnerRemovesPasswordSetByUnverifiedRegistration` (antes da correção não compilava, pois o método não existia) e, com Postgres real, `GoogleLinkTakeoverIntegrationTest` (cadastro por senha, vínculo do Google verificado, a senha antiga passa a dar 401 e o Google segue entrando na mesma conta).
- Resíduo (baixo, aceito): o atacante mantém a sessão já emitida por até 4 h (F-09), e o cadastro segue sem confirmação de e-mail; enquanto o dono não entrar com Google, a conta é de quem cadastrou. Quem se cadastrou por senha e depois entra com Google passa a usar só o Google.
- Decisão do Rafael (2026-12-18): aceita a correção e o risco residual, sem confirmação de e-mail no cadastro e sem desligar o cadastro por senha. Mitigação operacional: cada e-mail da `ALLOWED_EMAILS` cria a conta logo depois de entrar na lista; e-mail que já tem conta não pode ser cadastrado de novo, então o ataque deixa de existir para ele.
- Estado: corrigido.

**F-05 · Médio · Dependências do backend com CVE (Spring Boot 3.5.9)**
- Local: `backend/pom.xml` (parent `spring-boot-starter-parent` 3.5.9: Spring Framework 6.2.15, Spring Security 6.5.7, Tomcat 10.1.50, Jackson 2.19.4, pgjdbc 42.7.8, Micrometer 1.15.7).
- Evidência: OSV-Scanner, 73 avisos, 38 deles alto ou crítico. Frontend: `npm audit` com 0.
- Caminho de exploração (Q3, item 11): não achei nenhum que vire alto. Os críticos são de recursos que o app não usa (autenticação DIGEST e FORM do Tomcat, restrições de segurança do Tomcat, `XsltView`, SSE, `JavaScriptUtils`, devtools remoto, WebSocket) ou de um conector Tomcat que não existe na Lambda (HTTP/2 e request smuggling: a entrada é o `SpringBootLambdaContainerHandler`). O aviso de autenticação nos grupos de saúde do Actuator não se aplica: só `/actuator/health` é exposto e `/actuator/health/**` é negado (`SessionSecurityIntegrationTest.onlyHealthIsExposedAndWithoutDetails`). O Jackson polimórfico não é usado (sem `activateDefaultTyping` nem `@JsonTypeInfo`). Os de negação de serviço do Jackson são alcançáveis por JSON público, e a cota de 10 execuções simultâneas da Lambda limita o custo.
- Sugestão: subir o parent do Spring Boot para a última 3.5.x (a Spring Security crítica GHSA-mf92-479x-3373 sai na 6.5.9; Tomcat, na 10.1.56), com a suíte completa.
- Estado: aberto.

**F-06 · Médio · Log público do deploy expõe a Function URL e nomes com o id da conta AWS**
- Local: `.github/workflows/deploy.yml` (linha do `smoke.sh` com `function_url`; resumo do passo com `backup_role_arn` e `backup_bucket`). O repositório é público, e o log de uma execução de deploy tem a Function URL, o domínio do CloudFront e o bucket e a role de backup (com o id da conta).
- Impacto: a Function URL sozinha não dá acesso (item 7: 403 sem o segredo de origem), mas deixa de ser desconhecida. O id da conta facilita engenharia social e enumeração.
- Sugestão: `::add-mask::` para a Function URL e o id da conta, e tirar o ARN e o bucket do resumo do passo.
- Estado: aberto.

**F-07 · Médio · Padrões que falham aberto quando a variável falta**
- Local: `application.properties` (`app.jwt.secret` com valor padrão conhecido no repositório; `app.origin-secret` vazio desliga o `OriginSecretFilter`).
- Impacto: em produção o Terraform define os dois (`JWT_SECRET`, `ORIGIN_SECRET`), então hoje não há exposição. Se uma variável sumir num deploy futuro, a Lambda subiria com JWT forjável ou sem a proteção da Function URL, sem erro.
- Sugestão: no perfil `lambda`, falhar a inicialização se `JWT_SECRET` for o padrão ou `ORIGIN_SECRET` estiver vazio.
- Estado: aberto.

**F-12 · Médio · Role de deploy do GitHub com permissões amplas em `oraculum-*`**
- Local: `infra/bootstrap/github-oidc.sh` (política `Roles`: `iam:AttachRolePolicy` e `iam:PutRolePolicy` em `role/oraculum-*` sem condição de política; também `s3:*`, `lambda:*`, `cloudfront:*`, `ssm:*` nos recursos `oraculum-*`).
- Impacto: quem controlar a `main` (única origem aceita pelo trust) consegue anexar uma política administrativa à role da Lambda. A role já controla a infraestrutura pelo Terraform e há `DenySelf` para a própria role; por isso médio.
- Sugestão: condição `iam:PolicyARN` limitando as políticas anexáveis, ou permission boundary.
- Estado: aberto.

### Baixos (abertos)

- **F-04 · Baixo · Cadastro revela se o e-mail está na lista.** `POST /auth/register` responde 403 (`auth.access_not_allowed`) fora da lista e 400 (`auth.invalid_registration`) dentro dela quando a conta já existe; o login, ao contrário, responde igual. Sondado em produção só com um e-mail inexistente (403).
- **F-08 · Baixo · `GET /auth/federated/{provider}/start` com provedor desconhecido responde 500.** `FederatedIdentityController.start` lança `IllegalArgumentException` sem tratador. Sem dado exposto; fora do teste `PublicEndpointsIntegrationTest` de propósito (comentário na classe). Sugestão: 404 ou redirect de falha.
- **F-09 · Baixo · JWT sem revogação.** (Logout resolvido pela Feature 051: "Sair" revoga a sessão no servidor. Sair da lista de e-mails continua sem revogar a sessão aberta.) A sessão dura 4 h e não é revogável (stateless, como planejado na 024). Sair da lista de e-mails ou fazer logout (`/auth/expire-cookie`) só limpa o cookie no navegador; um token já copiado vale até expirar, e o filtro não confere a lista de acesso a cada requisição. O algoritmo é HMAC com a chave do segredo (alg `none`, outro segredo e payload adulterado são recusados nos testes).
- **F-10 · Baixo · Bloqueio de login por e-mail permite travar a conta de outra pessoa por 15 minutos.** 5 falhas por e-mail normalizado (`trim` + minúsculas) na tabela `login_attempt`, sem IP. Maiúsculas e espaços caem na mesma chave (testado). `+alias` é outra chave, mas também é outra conta (a busca é pelo e-mail exato), então não há contorno para adivinhar a senha de uma conta existente.
- **F-11 · Baixo · Dados pessoais em stack trace de falha federada.** `FederatedIdentityController` registra `log.warn("Google OIDC callback failed", exception)` com a pilha completa. As mensagens das exceções do código não têm e-mail nem token, mas uma exceção de biblioteca poderia ter. Sugestão: registrar só o nome da classe, como o `CalendarService` já faz.
- **F-13 · Baixo · Infraestrutura.** (a) A Lambda recebe segredos como variáveis de ambiente em texto puro (decisão do ADR-002; a cópia canônica no SSM é `SecureString`). (b) O certificado padrão do CloudFront aceita TLS mínimo antigo (limite do certificado padrão). (c) O bucket de backup não tem versionamento (expira em 30 dias, sem acesso público e criptografado).

### O que foi verificado e está bem

- Isolamento: todo endpoint autenticado com id de recurso recusa a família errada (404, ou 400/409 no padrão do endpoint) e nada muda; `FamilyIsolationIntegrationTest` falha se um endpoint novo não entrar na lista de casos ou na de exclusão.
- Lista de acesso: cadastro por senha, login e login federado recusam e-mail fora da lista, inclusive `+alias`, outro domínio e maiúsculas. Convite não contorna: o aceite exige sessão, e a sessão só nasce de login ou federado.
- JWT: alg `none`, payload adulterado, outro segredo, token expirado, token sem `sub` e `state` de calendário usado como sessão são recusados; usuário inexistente recebe 401.
- Actuator: só `/actuator/health`, sem detalhes (`{"status":"UP"}`); o resto responde 403 ou 404. Em produção `/actuator` (sem barra) cai no fallback do SPA (HTML), não no backend.
- CORS: o backend não configura CORS; origem de terceiros e preflight não recebem `Access-Control-*` (local e produção).
- Function URL: 403 direto, sem segredo e com segredo errado; `OriginSecretFilter` compara em tempo constante.
- Callback do calendário com `state` inválido redireciona para `calendarError=1`; convite inválido responde 404.
- Segredos: gitleaks sem vazamento (413 commits); busca por `AIza`, `GOCSPX`, `AKIA`, `client_secret`, JWT, chave privada e nomes de variável secreta no `dist` sem resultado; `.env` e `*.tfvars` no `.gitignore`; só `.env.example` versionado (sem valor real).
- ZAP baseline passivo (imagem estável, um passe) contra o backend local: 67 regras sem alerta e 1 aviso informativo (conteúdo não armazenável no 403 raiz). Não foi executado contra produção nem contra o frontend.
- Terraform: buckets sem acesso público e com criptografia, `SecureString` no SSM, variáveis sensíveis marcadas, nenhum segredo em `outputs`, role da Lambda só com execução básica, trust do OIDC limitado à `main`.
- Dados pessoais em logs: nenhum `log.`/`LOG.` do backend escreve e-mail, token ou corpo de requisição (só classe de exceção, status e host da SEFAZ); sem configuração de nível de log além do padrão do Spring.

## Isolamento: casos e exclusões

Casos (sessão A contra dado da B; resposta esperada em parênteses): `PUT` e `DELETE` de produtos, lojas, compras, contas a pagar (404); `PUT` de compra com loja ou produto da B (400); `POST` de compra com loja ou produto da B (400); ajuste, remoção e desfazer remoção da despensa e dispensa de sugestão por produto da B (404); item da lista de compras da B no status, fixo e remoção (409) e `POST` de item com produto da B (409); membros da B no responsável, nome, nascimento, exclusão e principal (400).

Lista de exclusão (constante `EXCLUDED` do teste; o teste de cobertura falha para endpoint que não está nos casos nem aqui):
- Sem id de recurso, operam só sobre o usuário ou a família da sessão: listagens (`GET` de produtos, lojas, compras, despensa, lista de compras, sugestões, receitas, contas a pagar, membros, família, usuários, convite ativo), criações (`POST` de produto, loja, conta, membro, importação de nota, família, convite, `finish`), `PATCH`/`DELETE` da família e do responsável principal, convite ativo, `/auth/me`, idioma, leituras de aviso e `connect`, `events`, `special-dates`, `POST` de evento e `DELETE` do calendário.
- `DELETE /families/me/calendar/events/{eventId}`: o id é do Google e o calendário vem da família da sessão.
- `POST /families/invitations/accept`: o id é o código do convite do próprio usuário (`FamilyInvitationIntegrationTest`).
- Públicos por desenho: `/auth/register`, `/auth/login`, `/auth/logout` (até a 051, `/auth/expire-cookie`), `/auth/federated/{provider}/start` e `/callback`, `/families/invitations/lookup`, `/families/me/calendar/callback`.

## Sondagem em produção

Dentro dos limites da Solutions (sem login, sem criar dado, no máximo 20 requisições por endpoint): cabeçalhos da página e da API, preflight com origem de terceiros, `/actuator/*`, Function URL direta (3 requisições), callback do calendário com `state` inválido, convite inválido, `GET` em endpoint só de `POST`, uma rajada de 7 logins com e-mail inexistente (5 × 401, depois 2 × 429) e um cadastro com e-mail fora da lista (403, nenhuma conta criada). A rajada gravou uma linha efêmera em `login_attempt` (some em 15 minutos, FR-002). A URL de produção e a Function URL vieram do log público do deploy (F-06); não constam neste relatório. Não sondados em produção: login federado (precisa de conta Google fora da lista) e atributos reais do cookie (precisa de conta válida); ambos verificados no código e nos testes locais.

## Correções (US2)

F-03 (crítico): corrigido em `FederatedIdentityService` e `UserRepository` (a senha é removida ao vincular o Google verificado), com teste. Nenhum achado alto. A entrega de código é a regressão permanente de segurança (testes em `backend/src/test/java/com/oraculum/backend/security/`).

## Precisa do Rafael

1. **Decidir os médios e baixos** acima. Sugestão de ordem: F-05 (subir o Spring Boot, mudança de versão com suíte completa), F-01 (`Secure`), F-06 (mascarar a Function URL e o id da conta no deploy), F-07 (falhar fechado), F-02 (CSP).
2. **F-03**: corrigido no código; resta o resíduo baixo (sessão já emitida dura até 4 h) e o aceite de que o cadastro por senha segue sem confirmação de e-mail. Opcional: cadastrar cada e-mail novo da lista logo após incluí-lo.
3. **Rotação**: nenhuma é necessária (nenhum segredo real exposto). Se quiser tratar a Function URL como vazada pelo log (F-06), rotacionar `ORIGIN_SECRET` é opcional, já que o segredo em si não aparece.
4. Linha efêmera em `login_attempt` criada pela sondagem de produção: nenhuma ação (expira sozinha); nenhuma conta foi criada em produção.
