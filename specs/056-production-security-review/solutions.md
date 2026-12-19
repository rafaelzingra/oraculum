# Solutions: Feature 056 - Production Security Review

**Feature Branch**: `spec/056-production-security-review`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Revisão em duas frentes: sondagem leve e sem login contra produção, e verificação profunda no ambiente local (duas famílias, mesmo código). Correções só de crítico e alto, dentro do backend ou do Terraform existentes. Sem tela, sem rota nova, sem serviço pago.

## Contrato de API

Nenhuma rota nova. Correções não mudam contrato válido; só passam a recusar o que já deveria ser recusado (401, 403 ou 404, conforme o padrão atual do endpoint). Se uma correção precisar mudar contrato legítimo, vira achado "aberto" e volta ao Rafael.

## Método por item

| # | Item | Produção (sem login) | Local ou código |
|---|------|----------------------|-----------------|
| 1 | Isolamento | nenhuma | teste de integração parametrizado (Q5): para cada endpoint autenticado, sessão da família A com ids da B na URL e no corpo; espera 403/404 e dado da B intacto |
| 2 | Públicos | `curl` em `/auth/*`, `/families/invitations/lookup`, `/actuator/health`, callback do calendário (payload inválido, método errado, corpo grande); só respostas, sem criar dado | ler `SecurityConfig` e controllers; conferir que `/actuator/**` só expõe `health` e que callback valida `state` |
| 3 | `ALLOWED_EMAILS` | só depois de os testes locais de senha, federado e convite estarem verdes: cadastro e login com e-mail fora da lista, esperando recusa. Se algum retornar sucesso, a conta criada vira achado crítico e sua remoção entra em "Precisa do Rafael" (o agente não apaga dado em produção). Federado em produção só até a recusa, sem concluir o fluxo Google | testes para senha, federado e convite (o convite não pode contornar a lista), maiúsculas/espaços/`+alias` |
| 4 | Sessão | atributos do `Set-Cookie` (HttpOnly, Secure, SameSite, Path, expiração) | JWT: algoritmo fixo, expiração, assinatura adulterada, `alg=none`, token de outro segredo; logout (`/auth/expire-cookie`) invalida no cliente; documentar que JWT stateless não é revogável |
| 5 | Limite de tentativas | rajada de no máximo limite + 2 logins com e-mail inexistente | `LoginAttemptService` (real): 5 falhas por e-mail normalizado (`trim` + minúsculas) em 15 min, contador na tabela `login_attempt` do Postgres, sem IP e sem `X-Forwarded-For`. Testar contorno por maiúsculas e espaços (devem cair na mesma chave) e `+alias` (chave distinta: registrar como médio se permitir tentativas ilimitadas na mesma caixa; só vira alto se somado a outra falha). A rajada em produção grava linhas efêmeras de `login_attempt` (apagadas após 15 min), e isso é o único dado criado, aceito (FR-002) |
| 6 | Headers e CORS | `curl -I` na página e na API: HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, CSP, `Access-Control-*` com `Origin` de terceiros; esperado: nenhum `Access-Control-*` na resposta (API same-origin pelo CloudFront, sem CORS no backend) | `infra/cdn.tf` (política Managed-SecurityHeadersPolicy) e ausência de configuração CORS no backend. CSP ausente é omissão deliberada da 024: registrar como médio, sem correção neste PR |
| 7 | Function URL | `curl` direto, sem `X-Origin-Secret`, esperando 403 (só se a URL for conhecida, Grill) | `lambda.tf` e teste do `OriginSecretFilter` (sem segredo, segredo errado, certo) |
| 8 | Segredos | bundle em `dist` e URL pública: busca por chaves, tokens e `client_secret` | gitleaks no repositório e histórico (Q4); `.env`, `compose.yaml`, workflows, `application.properties` |
| 9 | Dados pessoais em logs | nenhuma | grep em `log.`/`System.out` por e-mail, token, corpo de requisição, nome de membro; nível de log do `application.properties` |
| 10 | Terraform | nenhuma | ler `infra/*.tf`: policies IAM com `*`, bucket público ou sem bloqueio, criptografia, `SecureString` no SSM, segredo em `variables`/`outputs`, `sensitive`, backups |
| 11 | CVE | nenhuma | `npm audit` e OSV-Scanner (Q2); só entra como achado alto se houver caminho de exploração no app |

## Limites das sondagens em produção

- ZAP baseline passivo, sem varredura ativa; um passe só; sem fuzz. Rajadas de `curl` no máximo 20 requisições por endpoint, em sequência, sem paralelismo.
- Nunca enviar corpo que crie dado válido; nunca usar o e-mail ou a sessão do Rafael; nenhum DELETE ou PUT autenticado.
- Qualquer resposta 5xx inesperada vira achado, com a requisição mínima que a causou.

## Teste de isolamento

Em `backend/src/test/java/com/oraculum/backend/security/`, um teste de integração com duas famílias semeadas e uma lista de casos (método, caminho com `{id}` da família B, corpo quando houver). Um segundo teste lê os mapeamentos do Spring e falha se existir endpoint autenticado que não esteja na lista nem na lista de exclusão, para que endpoint novo não passe sem cobertura (SC-003). A lista de exclusão é uma constante no teste, com motivo por item (ex.: endpoint que só opera sobre o usuário da sessão, sem id de recurso); o `security-review.md` repete a lista e o motivo, e o revisor a confere.

## Formato do relatório

`security-review.md`: cabeçalho (data, commit), tabela-resumo dos 11 itens (veredito: sem achado, corrigido, aberto) e, por achado, `ID`, severidade (critério da Q3), local, como reproduzir, impacto, estado e (se corrigido) o teste. Sem segredo, token, e-mail ou dado real. Seção final "Precisa do Rafael" (rotações, URL da Function URL, decisões sobre médios e baixos).

## Correções

Mínimas e localizadas no ponto do achado (filtro, serviço, validação, Terraform). Mudança de Terraform entra no PR, mas o `apply` é do fluxo de deploy da 024; se o achado só se resolve com ação manual na AWS, vira item "Precisa do Rafael".

## Validação

Suíte do backend (com o novo teste de isolamento), `tsc`, lint e Playwright verdes; cada correção com teste que falha antes e passa depois; relatório revisado quanto a segredos antes do commit.
