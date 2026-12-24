# Review notes: 056 Production Security Review

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-19 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: b43e173

Rodada 1. Achados:

1. `solutions.md` (item 5) e `grill.md` Q1: o limite de tentativas foi descrito com chave por e-mail e IP, contador por instância e `X-Forwarded-For`. O código (`LoginAttemptService`) conta 5 falhas por e-mail em 15 min na tabela `login_attempt` do Postgres, sem IP. A rajada em produção grava linhas em `login_attempt`, contradizendo "sem criar dado" do FR-002. Pedido: descrever o comportamento real, investigar contorno por maiúsculas, espaços e `+alias`, e ajustar FR-002 ou Grill K2.
2. `solutions.md` (item 3) e `grill.md` Q1: sondar cadastro/federado em produção com e-mail fora da lista pode criar conta real se a trava `AllowedEmails` falhar. Pedido: exigir teste local verde antes de sondar produção e definir que conta criada vira achado crítico, com remoção listada em "Precisa do Rafael".
3. `spec.md` (SC-003) e `solutions.md` (teste de isolamento): "100% dos endpoints" é ambíguo diante da "exclusão justificada". Pedido: critério testável com lista de casos e lista de exclusão explícita com motivo, revisada no relatório.
4. `solutions.md` (item 6): o backend não tem CORS (API same-origin pelo CloudFront) e `infra/cdn.tf` omite CSP de propósito (024). Pedido: esperar "sem `Access-Control-*` para Origin de terceiros" e tratar CSP ausente como médio, não como correção deste PR.

## 2026-12-19 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM). Os 4 achados foram aceitos e corrigidos em `spec.md`, `grill.md` e `solutions.md`:

1. Limite de tentativas descrito como é: 5 falhas por e-mail normalizado em 15 min, tabela `login_attempt`, sem IP e sem `X-Forwarded-For`. Contorno por maiúsculas e espaços testado; `+alias` entra como médio se permitir tentativas ilimitadas. FR-002 ganhou exceção para as linhas efêmeras de `login_attempt`.
2. Testes locais de senha, federado e convite devem estar verdes antes de sondar produção. Conta criada mesmo assim vira achado crítico, com remoção em "Precisa do Rafael"; o agente não apaga dado em produção.
3. SC-003 reescrito: todo endpoint autenticado está na lista de casos ou na lista de exclusão (constante no teste, com motivo, repetida no relatório); o teste de cobertura falha se faltar.
4. Item 6 espera nenhum `Access-Control-*` para Origin de terceiros; CSP ausente é decisão da 024 e entra como médio.

## 2026-12-19 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: b43e173

Rodada 2. Os 4 achados da rodada 1 estão resolvidos e não surgiu achado novo. Observações sem ação: o cookie de login e o de `/auth/expire-cookie` são criados sem `Secure`, o que deve aparecer como achado na revisão (severidade pela Q3); o teste federado em produção vira "não sondado em produção" se não houver conta Google fora da lista.

## 2026-12-19 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: ff03794

Rodada 1. Achados:

1. `security-review.md` F-03 (cadastro por senha sem verificação de e-mail): classificado como médio, mas pelo critério da Q3 "entrar sem estar na lista" é crítico. `AuthService.register` dá sessão a quem digitar um e-mail da lista que ainda não tenha conta, e `FederatedIdentityService.resolve` depois vincula o Google do dono a essa conta, deixando o atacante com senha dentro da família da vítima. Pedido: reclassificar como alto ou crítico e corrigir no PR com teste que falha antes, ou registrar a exceção no Solutions e na Q3 e em "Precisa do Rafael" que o risco depende de aceite.
2. `security-review.md` linha 4: o cabeçalho traz o commit da `develop` (`b43e173`) e não o commit revisado (FR-001). Pedido: hash do commit de código revisado.

Gates: `node scripts/dev/test.mjs backend` verde (393 testes).

## 2026-12-19 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor, commit 20cd26e. Os 2 achados foram aceitos.

1. F-03 virou "Crítico (corrigido)". `FederatedIdentityService.resolve` apaga a senha quando o Google verificado do dono se vincula a uma conta com senha (`UserRepository.clearPassword`). Teste novo `linkingVerifiedOwnerRemovesPasswordSetByUnverifiedRegistration`, que não compilava antes da correção. Sem mudança de contrato ou esquema. Resíduos aceitos e listados em "Precisa do Rafael": sessão já aberta dura até 4 h (F-09) e o cadastro por senha segue sem confirmação de e-mail até o dono entrar com Google.
2. Cabeçalho do `security-review.md` com o commit revisado (`ff03794`).

Gates do backend verdes (394 testes).

## 2026-12-19 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: ea2e2a5

Rodada 2, sem PASS. Achados pendentes (não triviais, a feature vai como draft):

1. F-03 (`security-review.md` 43-49 e `FederatedIdentityService` 69-73): "Crítico (corrigido)" é exagerado. O buraco só fecha depois que o dono entra com Google; até lá quem cadastrou a conta com e-mail da lista continua entrando. Além disso, apagar a senha no vínculo muda um fluxo legítimo (quem se cadastrou por senha e depois entra com Google perde a senha), o que contradiz `spec.md:15` e não está no `solutions.md`. Pedido: estado "mitigado, risco residual aberto" com aceite do Rafael em "Precisa do Rafael", registrar a exceção no `spec.md` e no `solutions.md`; ou fechar de fato exigindo confirmação de e-mail no cadastro por senha.
2. `FederatedIdentityServiceTest` (54-68): teste com mocks, não exercita o SQL de `clearPassword` nem prova que a senha antiga deixa de valer (FR-004). Pedido: teste de integração em `security` com Postgres real (cadastrar por senha, vincular Google verificado, esperar 401 com a senha antiga e login Google funcionando).

## 2026-12-18 · Rafael (registrado pelo Claude Code a pedido dele)

Decisão sobre os achados pendentes da rodada 2 do Revisor. (1) F-03 fica como "mitigado, risco residual aceito": vale a correção que apaga a senha no vínculo do Google verificado, inclusive a mudança no fluxo de quem cadastrou por senha e depois entra com Google (exceção registrada em `spec.md`); sem confirmação de e-mail e sem desligar o cadastro por senha; cada e-mail da lista cria a conta logo. (2) Teste de integração com Postgres real adicionado: `GoogleLinkTakeoverIntegrationTest`.
