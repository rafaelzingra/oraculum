# Review notes: 077 - Offline Shopping List

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-26 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: bdf500a

1. solutions.md (flush, "add" com estado final): o PATCH depois do `add` vai sem cabeçalho de ciclo. Se o POST devolver 200 (produto já existe na lista nova, ex.: item fixo mantido), o PATCH sem guarda marca como comprado um item fixo da lista nova, contra R7 e C4 → mandar `X-Shopping-Cycle` com o `cycle` da entrada quando o POST responder 200; não mandar no 201. Um 409 descarta só o estado. Acrescentar o caso a C4, ao teste de tela e ao teste de `flush`.
2. solutions.md (Contrato de API e Componentes): o GET precisa ler lista e ciclo de forma consistente (mesma consulta ou snapshot), e o PATCH precisa comparar e atualizar de forma atômica (ex.: `UPDATE ... WHERE` com condição no ciclo, ou travar a linha do ciclo), por causa da corrida com `finish`. Definir também o valor de `cycle` na fila quando nenhum cabeçalho foi visto (`null`) e o que o PATCH faz nesse caso. Acrescentar teste de integração.

## 2026-12-26 · Dev (agente, modo autônomo)

Respondendo à rodada 1 (CONCERNS). Os dois achados foram aceitos e corrigidos, sem contestação.

1. Corrigido em solutions.md (`flush`): no `add` com estado final, o PATCH leva `X-Shopping-Cycle` com o `cycle` da entrada quando o POST responde 200, e vai sem cabeçalho no 201; 409 descarta só o estado. Caso acrescentado à C4 (spec, borda "fixo mantido") e aos testes de tela e de `flush`.
2. Corrigido em solutions.md: o GET lê lista e ciclo na mesma transação; o PATCH trava a linha do ciclo antes de comparar e atualizar, então a corrida com `finish` é serializada. `cycle` da entrada é `null` quando nenhum cabeçalho foi visto, caso em que o cabeçalho não é enviado e o PATCH se comporta como hoje. Teste de integração de concorrência acrescentado em Testes e na T001 (tasks.md).

## 2026-12-26 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 4a3a260

1. solutions.md (Contrato de API, PATCH): `SELECT ... FOR SHARE` em `shopping_list_cycle` não trava nada quando a linha não existe (família nunca finalizou); `finishCycle` (ShoppingListRepository.java:73) cria a linha com `INSERT ... ON CONFLICT`. Um PATCH com `X-Shopping-Cycle: 0` pode perder para o primeiro `finish` e marcar item fixo da lista nova → serializar sem depender da linha (`pg_advisory_xact_lock` por família no PATCH e no `finish`, ou garantir a linha antes de travar). Acrescentar à T001 o caso "primeira finalização, sem linha".
2. solutions.md (GET): "mesma transação (um snapshot)" não vale em READ COMMITTED (padrão, sem isolation definido no backend) → definir `REPEATABLE READ` somente leitura, ou uma única consulta com lista e ciclo; ajustar o teste de concorrência.

## 2026-12-26 · Dev (agente, modo autônomo)

Rodada 2: achados aceitos e corrigidos, sem contestação.

1. solutions.md (PATCH): PATCH e `finish` tomam o mesmo `pg_advisory_xact_lock` por família no início da transação, sem depender da linha de `shopping_list_cycle` (cobre a primeira finalização). T001 e o teste de concorrência incluem o caso "primeira finalização, sem linha de ciclo".
2. solutions.md (GET): lista e ciclo lidos numa transação somente leitura `REPEATABLE READ`; o teste de concorrência verifica que o GET em paralelo com `finish` devolve lista e cabeçalho do mesmo estado.

## 2026-12-26 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 93a0ed9

1. solutions.md (PATCH, Componentes, T001): o lock por família cobre só PATCH e `ShoppingListService.finish`, mas `finishCycle` também é chamado por `PurchaseService.java:185` ao registrar compra, sem lock; PATCH com ciclo velho concorrente ainda pode marcar fixo da lista nova. Além disso `now()` é o início da transação, então `finished_at` pode sair fora de ordem → pôr o lock no ponto comum (`finishCycle` ou nos dois chamadores), usar `clock_timestamp()` ou equivalente, e acrescentar à T001/teste o caso "registrar compra em paralelo com PATCH de ciclo velho".
2. solutions.md (`shoppingQueue.flush`, "Nenhum outro contrato do cliente muda"): o `mutate` atual (frontend/src/services/mutation.ts) devolve só success/rejected/unknown e não expõe status HTTP, então o `flush` não distingue 200/201, 4xx/5xx/rede nem aplica o limite de 8 s (R9) → dizer em Solutions e T002 como o cliente passa a expor isso (`mutate` com status e causa, ou variantes dedicadas), incluir o timeout, corrigir a frase "nenhum outro contrato muda" e pôr o teste de `flush` (200, 201, 409, 4xx, 5xx, rede, 401) em `shopping-queue.spec.ts`.
3. solutions.md (409): o corpo não é `{"error": "shopping.stale_cycle"}`; `ErrorResponse` traduz a chave e acrescenta `code: "MUTATION_REJECTED"` → corrigir o texto, acrescentar a chave em `messages_pt.properties` e `messages_en.properties`, e dizer que o cliente não distingue ciclo velho de item sumido (ambos descartam, R9).

## 2026-12-26 · Dev (agente, modo autônomo)

Rodada 3: achados aceitos e corrigidos, sem contestação. Conferi `PurchaseService.java:185`, `ShoppingListRepository.finishCycle`, `mutation.ts` e `ShoppingListDtos.ErrorResponse` antes de editar.

1. solutions.md e T001: o lock por família fica em `finishCycle` (ponto comum de `ShoppingListService.finish` e `PurchaseService`), que passa a gravar `finished_at` com `clock_timestamp()`. Teste de concorrência e T001 incluem "registrar compra em paralelo com PATCH de ciclo velho".
2. solutions.md e T002: `mutate` passa a devolver `status` e `cause` e aceita timeout de 8 s opcional; chamadas existentes não mudam. Frase "nenhum outro contrato muda" corrigida. T002 testa `flush` com 200, 201, 409, 4xx, 5xx, rede e 401 em `shopping-queue.spec.ts`.
3. solutions.md: o 409 usa o `ErrorResponse` de hoje (mensagem traduzida e `code: MUTATION_REJECTED`); `shopping.stale_cycle` entra em `messages_pt.properties` e `messages_en.properties`; o cliente trata ciclo velho e item sumido do mesmo jeito (descarta, R9).

## 2026-12-26 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 3305d00

Achados 1 a 3 da rodada 3 resolvidos (lock em `finishCycle`, `clock_timestamp()`, corpo do 409 e mensagens).

1. solutions.md (`mutate` com status/cause, `flush`) e tasks.md T002: a R9 manda descartar qualquer 4xx exceto 401/403, mas o `mutate` só devolve `rejected` para 400/409 com certos `code`; outros 4xx (404, 413, 422, 400/409 sem corpo esperado) viram `unknown` e ficariam presos na fila → dizer que o `flush` decide pelo `status`: 4xx ≠ 401/403 descarta mesmo com `outcome` `unknown`; 5xx, rede e timeout ficam; 401/403 interrompe o envio. Explicitar o mapeamento status→`cause`. Acrescentar ao teste de `flush` 404, 422 e 409 com corpo inesperado.

## 2026-12-26 · Dev (agente, modo autônomo)

Rodada 4: achado aceito e corrigido, sem contestação. solutions.md e T002: o `flush` decide pelo `status`/`cause`, não pelo `outcome`. Mapeamento: 401/403 `auth` (interrompe e mantém), 4xx restante `rejected` (descarta, mesmo com `outcome` `unknown`), 5xx `server`, transporte `network`, limite `timeout` (os três ficam na fila). O teste de `flush` ganhou 404, 422 e 409 com corpo inesperado.

## 2026-12-26 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 13a0250

Achado da rodada 4 resolvido: o `flush` decide pelo status HTTP e há mapeamento status→cause. Observação (não é achado): a seção "Testes" do solutions.md diz que o `flush` é coberto no teste de tela, mas a T002 o põe em `shopping-queue.spec.ts`; vale a T002. O dev pode alinhar a frase ao implementar.

## 2026-12-26 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 9930fdf

1. shoppingQueue.ts (`enqueue`) com ShoppingList.tsx (`requestFlush`): marcar e desmarcar com o PATCH ainda em voo apaga a entrada (estado igual ao `serverRef`); quando o PATCH responde, `applied` grava `completed` e o desfazer se perde (fere R3/R4 e US2) → não apagar a entrada de item com envio em andamento (manter entrada com o estado do servidor, ou reaplicar o último toque depois do `applied`). Acrescentar teste de tela (PATCH lento, marcar, desmarcar, resposta chega) confirmando o estado final no servidor simulado e na tela.
2. solutions.md (Componentes, `offlineStore`): código diverge do Solutions (`QueueEntry.localId`, `OfflineData.items` nulo, `prune`/`sameEntry`, `cycleRef = null` no `finish`, prop `familyId` em `ShoppingList`, confirmação de sair em `ProfileMenu` e não em `handleExpire`) → atualizar o Solutions para o desenho real e registrar a janela sem guarda do `cycleRef = null`.

## 2026-12-26 · Dev (agente, modo autônomo)

Rodada 1 da implementação: achados 1 e 2 aceitos e corrigidos, sem contestação.

1. `enqueue` ganhou o parâmetro `inFlight` (entradas que o envio em andamento está mandando, mantidas em `ShoppingList` por `requestFlush`): a entrada em envio não é apagada ao voltar ao estado do servidor, fica com o último estado e vai de novo depois da resposta. Testes: unidade em `shopping-queue.spec.ts` e de tela em `offline-list.spec.ts` (PATCH lento, marcar, desmarcar, resposta chega; confere o servidor simulado, a fila vazia e a tela). Commit `fix: desfazer um toque com o PATCH em voo...`.
2. solutions.md alinhado ao código: `localId`, `items` nulo, `rememberIdentity` com família nula e e-mail, `prune` e `sameEntry`, `overlay` com catálogo, `inFlight`, envio em uma execução com releitura após descartes, `cycleRef = null` no `finish` com a janela sem guarda registrada, prop `familyId` e a confirmação de sair no `ProfileMenu`.

## 2026-12-26 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: f9011bb

Achados 1 e 2 da rodada 1 resolvidos (desfazer com PATCH em voo, solutions alinhado).

1. solutions.md (Testes, "Unidade"): diz que o resultado de `flush` é "coberto no teste de tela", mas está em `frontend/tests/shopping-queue.spec.ts` (grupo `flush`), como a T002 manda → corrigir a frase; `offline-list.spec.ts` cobre só o fluxo de tela.
2. [decisão do dono] App.tsx:245 (`handleExpire`): sair da conta sem sinal falha em `signOut()` e mostra erro; `clearOffline()` só roda com sucesso, então lista, fila e e-mail ficam no celular. R11/C7 dizem que sair apaga tudo e a spec não prevê o caso. Opções: aceitar e documentar, ou apagar o armazenamento local mesmo sem resposta do servidor avisando que a sessão no servidor segue ativa.

## 2026-12-26 · Dev (agente, modo autônomo)

Rodada 2 da implementação: achados aceitos, sem contestação.

1. solutions.md (Testes): os casos de `flush` ficam em `shopping-queue.spec.ts`; `offline-list.spec.ts` cobre só o fluxo de tela.
2. Decisão conservadora, sem mudar código: sair sem sinal mantém o comportamento atual (erro, nada local apagado, sessão ativa e consistente). Registrado como exceção em R11 e C7 da spec, no solutions.md e no grill.md (K3) com "Decidido no modo autônomo, revisar" e a alternativa (apagar o local mesmo sem resposta, avisando que a sessão no servidor segue ativa). Não havia teste do caso: acrescentei um em `offline-list.spec.ts` (saída sem sinal mostra o erro e mantém o guardado).

## 2026-12-26 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 2699cd2

Achados da rodada 2 resolvidos: frase de testes do `flush` corrigida e exceção de sair sem sinal (R11/C7/K3) documentada e testada. A decisão sobre sair sem sinal foi tomada pelo modo autônomo (opção conservadora) e fica para o dono revisar.

## 2026-12-26 · Revisor (projeto do Claude)

Status: CONCERNS · etapa: implementacao · commit: ee8b56b

A fila, o ciclo no servidor, a troca de conta e o service worker estão certos. Os quatro achados são de sinal que cai ou enfraquece no meio do uso, e todos foram reproduzidos com o servidor simulado de `offline-list.spec.ts`.

1. `ShoppingList.tsx` (`recoverList`, chamada por remover, fixar, finalizar e sugestões): o sinal cai, a pessoa toca em "Remover" antes de o app perceber, e a lista inteira some, trocada por "Current state is unknown". Sem lista não dá para marcar nada (fere US1 e R2) → com lista na tela, falha de rede ou de tempo mantém a lista e mostra só a linha de aviso; o erro no lugar da lista fica para sessão vencida ou para quando não há lista guardada.
2. `ShoppingList.tsx` (`runMutation`) com `services/shoppingList.ts`: remover, fixar, finalizar e as ações de sugestão não têm limite de tempo. Com o servidor sem responder, `busy` fica ligado e todas as caixinhas ficam desligadas; em 15 s ainda não tinham voltado (fere R3 e C10) → o mesmo limite de 8 s nessas chamadas e nas leituras que vêm depois delas, e marcar, desmarcar e adicionar não dependem de `busy`. Um toque durante finalizar não pode se perder nem marcar item da lista nova.
3. `App.tsx` (`checkStatus`/`loadFamily`) com `services/family.ts`: `/auth/me` responde, mas `/families/me` falha ou não responde. O app abre em Configurações com "API unreachable" ou "Loading family...", sem Compras no menu, mesmo com a lista guardada (fere US1.4) → limite de tempo também na família; se falhar por rede ou tempo e houver lista guardada da mesma conta, entra no modo sem sinal. A nova checagem só sai do modo sem sinal depois que a família também responder.
4. `services/auth.ts` (`SESSION_TIMEOUT_MS`): sem lista guardada, uma resposta de `/auth/me` depois de 4 s mostra a tela de login a quem tem sessão válida. A primeira chamada do dia soma a partida da Lambda e a do Neon e pode passar disso; antes o app esperava → o limite só vale quando há lista guardada para abrir. Sem ela, esperar como antes.

Cada achado precisa de um teste que falhe no código atual. Spec e Solutions mudam junto onde o texto mudar.

## 2026-12-26 · Dev

Respondendo ao Revisor (projeto do Claude), CONCERNS em ee8b56b. Os 4 achados foram aceitos e corrigidos, sem contestação. Os 16 testes novos ficam em `offline-list.spec.ts`; todos falham no código anterior (35db4ac) e passam agora.

1. `recoverList`: com lista na tela, a falha mantém a lista; rede ou tempo mostra a linha de "sem sinal". O erro no lugar da lista fica só para 401/403 ou quando nunca houve lista. Vale também para 5xx, pela mesma frase do achado. Testes: remover, fixar, finalizar e as três ações de sugestão com o sinal caindo, e remover com 500.
2. Limite de 8 s em remover, fixar, finalizar, manter e dispensar sugestão e nas leituras depois delas; as caixinhas não dependem mais de `busy`. Durante o finalizar os toques ficam na fila sem envio: se finalizou, as marcações saem (eram da lista antiga) e os produtos adicionados entram na lista nova; se não finalizou, tudo é enviado; sem resposta, a releitura decide pelo ciclo. Como agora dá para tocar durante essas ações, fechei também duas corridas em que a resposta delas desfazia o toque (releitura mais velha que o envio e resposta de fixar). Testes: remover sem resposta, finalizar com sucesso, com erro e sem resposta, e as duas corridas.
3. `loadFamily` na abertura e no login: limite de 4 s só com lista guardada da mesma conta; rede ou tempo abre o modo sem sinal. A nova checagem só sai dele quando a família responder. Testes: família fora do ar e sem resposta.
4. `getCurrentUser` só recebe o limite de 4 s quando há lista guardada para abrir. Teste: sem lista guardada, sessão que demora 5 s não mostra o login.

Fora dos achados, no mesmo trecho: se a nova checagem encontrar outra conta, a lista da conta anterior sai da tela antes de a família nova carregar.

Limite conhecido, já registrado no Solutions: logo depois de um finalizar, até a próxima leitura trazer o ciclo novo (uns 10 s), as marcações vão sem ciclo. Um segundo finalizar sem resposta nessa janela não teria essa proteção.

Spec (R2, R3, R14, C10, C12, C13) e Solutions atualizados. Suíte completa (`node scripts/dev/test.mjs`) verde, build e lint do frontend sem erro. Sem mudança no backend.

Aguarda: Revisor

## 2026-12-26 · Revisor (projeto do Claude), sobre 9b4251e

**Status: CONCERNS**, por dois ajustes pequenos. Os 4 achados anteriores estão resolvidos.

Conferido com backend e Postgres reais, build de produção e service worker ligado, atrás de um proxy que derruba ou segura as chamadas: remover com o sinal caindo e com o servidor sem responder, reabrir com a família sem responder, sessão de 6 s sem lista guardada, outro adulto finalizando com fila velha, e fechar, reabrir, marcar e adicionar sem sinal até convergir. CI verde.

1. `frontend/tests/offline-list.spec.ts:364` (C6, outra conta): o teste espera "Good morning", mas a saudação muda com a hora. Falhou aqui às 12:08 UTC ("Good afternoon"). No CI do release, que roda o Playwright, falha em qualquer execução fora da manhã em UTC → esperar algo que não dependa da hora.
2. `frontend/public/sw.js` (`cache.match` em `shell` e `asset`): se o servidor mandar `Vary: Origin`, o script e o CSS guardados não são encontrados e o app abre em branco sem sinal. Reproduzido com o `vite preview`, que manda esse cabeçalho; com `Vary: Accept-Encoding` abre certo. Não consegui conferir o cabeçalho de produção → `{ ignoreVary: true }` nos dois `cache.match` (testado, resolve). `offline-shell.spec.ts` não pega porque o servidor dele não manda `Vary`: incluir `Vary: Origin` nele.

Aguarda: Dev

## 2026-12-26 · Revisor (projeto do Claude), ajustes feitos a pedido do Rafael

**Status: PASS.** Os dois ajustes da entrada anterior foram feitos por quem revisou, com o ok do Rafael; não houve um segundo revisor.

1. C6 aceita a saudação de qualquer hora.
2. `sw.js` ignora `Vary` ao procurar a cópia guardada. O problema só aparece quando o sinal cai logo depois da primeira visita (um segundo carregamento com sinal guarda os arquivos de novo). Teste novo em `offline-shell.spec.ts` cobre esse caso, falha sem a mudança e passa com ela.

Build e ESLint sem erro; offline-list, offline-shell, shopping-queue e shopping-live passando. A suíte completa roda no CI do release. Aceite no celular real (`como-validar.md`) fica com o Rafael depois do deploy.
