# Solutions: 077 - Offline Shopping List

## Decisão

Quase tudo no frontend: um service worker à mão abre o app sem sinal, um armazenamento local guarda lista, produtos e fila, e `ShoppingList` passa a aplicar cada toque na hora e enviar em segundo plano. No backend entra só um cabeçalho de "geração da lista" para descartar marcação velha (Grill Q1). Reaproveita `mergeItems` e `useLiveList` (076), `addShoppingListItem` e `updateShoppingListItemStatus`. Descartados: `vite-plugin-pwa`, IndexedDB e cache-first (Grill Q2, Q3).

## Contrato de API

Mudanças compatíveis; sem cabeçalho, tudo se comporta como hoje.

- `GET /families/me/shopping-list`: a resposta passa a trazer o cabeçalho `X-Shopping-Cycle`, com o `finished_at` de `shopping_list_cycle` da família em milissegundos desde 1970, ou `0` se a família nunca finalizou. O corpo não muda. Lista e ciclo são lidos de forma consistente, numa transação somente leitura `REPEATABLE READ` (`@Transactional(readOnly = true, isolation = REPEATABLE_READ)`), para o cabeçalho corresponder à lista devolvida mesmo com um `finish` concorrente.
- `PATCH /families/me/shopping-list/items/{itemId}/status`: aceita o cabeçalho opcional `X-Shopping-Cycle`. Se vier e for diferente do valor atual da família: `409` com o `ErrorResponse` de hoje (mensagem traduzida da chave nova `shopping.stale_cycle` e `code: "MUTATION_REJECTED"`; a chave entra em `messages_pt.properties` e `messages_en.properties`). O cliente não distingue ciclo velho de item sumido: ambos descartam (R9) e nada é alterado. A comparação e a alteração são atômicas: o PATCH e o `finishCycle` (ponto comum, chamado por `ShoppingListService.finish` e por `PurchaseService`, ao registrar compra) tomam o mesmo `pg_advisory_xact_lock` por família (chave derivada do `family_id`) no início da transação, sem depender de a linha de `shopping_list_cycle` existir (cobre a primeira finalização); com o lock, o PATCH lê o ciclo, compara e dá o `UPDATE`. Sem linha de ciclo vale `0`. Cabeçalho ausente ou igual: comportamento de hoje (`409 shopping.item_not_found` se o item sumiu).
- `POST /families/me/shopping-list/items` já é idempotente por produto (`201` novo, `200` existente): sem mudança.
- Nenhum outro endpoint muda. `CloudFront` já repassa os cabeçalhos de resposta da API e não guarda a API em cache.

## Dados

Sem migration: a tabela `shopping_list_cycle` já existe e `finishCycle` já grava `finished_at`. Só uma leitura nova no `ShoppingListRepository`.

## Segurança

- O cabeçalho só expõe um instante da própria família, atrás da sessão atual. Limite por família intacto.
- No navegador entra só o que a R10 permite: lista, `id`/nome/categoria/unidade dos produtos, fila, ciclo e os ids da conta e da família. Sem senha, sessão (continua em cookie HttpOnly), compras, gastos ou calendário. O cache do service worker guarda só arquivos estáticos públicos; a API nunca passa por ele.
- Mudanças só são enviadas com sessão válida da mesma conta e família guardadas (R12). Conta ou família diferente apaga tudo antes de qualquer envio.

## Componentes

**Backend:** `ShoppingListController` (cabeçalho no `GET`, cabeçalho opcional no `PATCH` de status), `ShoppingListService` e `ShoppingListRepository` (ler `finished_at`; `finishCycle` grava com `clock_timestamp()` em vez de `now()`, depois de tomar o lock), chave `shopping.stale_cycle` onde as demais chaves de erro ficam. Testes de unidade e integração (cabeçalho presente, `0` sem ciclo, muda após `finish`, 409 com valor velho, sem cabeçalho igual a hoje); teste de integração de concorrência: `finish`, registrar compra e PATCH com ciclo antigo em paralelo, inclusive na primeira finalização (sem linha de ciclo), nunca marcam o item fixo da lista nova; GET em paralelo com `finish` devolve sempre lista e cabeçalho do mesmo estado (ambos antes ou ambos depois).

**Service worker** (`frontend/public/sw.js`, registrado em `main.tsx` só em produção):
- `install`: guarda `index.html` e os arquivos de `/assets/` que ele referencia, em um cache `oraculum-shell-<versão>`; `activate`: apaga caches de outras versões e assume as páginas.
- `fetch` de `GET` do mesmo domínio: navegação (e `index.html`) é rede primeiro com limite de 4 s, e a cópia guardada se falhar, atualizando-a quando a rede responde; `/assets/*` (nomes com hash) é cache primeiro; a busca na cópia ignora o cabeçalho `Vary` (`ignoreVary`), senão `Vary: Origin` faria o app abrir em branco sem sinal; tudo o mais (API, `/auth`, `/families`, `/users`, `/admin`, `/actuator`, outros métodos) passa direto, sem cache.
- Sair da conta manda `postMessage` ao worker para limpar o cache (higiene, C7).

**`frontend/src/services/offlineStore.ts`** (módulo novo, único dono da chave `oraculum.offline.v1` no `localStorage`):
```ts
type OfflineData = {
  userId: string; email: string; familyId: string
  items: ShoppingListItem[] | null       // null: a lista ainda não foi guardada neste celular
  products: Product[]
  cycle: string | null                   // último X-Shopping-Cycle visto
  queue: QueueEntry[]
}
type QueueEntry = {
  productId: string
  add: boolean                          // ainda precisa ser criado no servidor
  itemId: string | null                 // id do servidor, se já existe
  localId: string | null                // id mostrado enquanto o item só existe no celular (add)
  status: ShoppingListStatus | null     // estado final desejado
  cycle: string | null                  // geração em que a mudança foi feita
}
```
Funções: `readOffline()`, `rememberIdentity(userId, familyId | null, email?)` (apaga tudo se a conta ou a família diferir do guardado; sem família, no login, só confere a conta), `saveList`, `saveProducts`, `saveQueue`, `clearOffline()`. JSON inválido, versão ou formato desconhecido valem como "nada guardado". Falha de gravação (cota) é ignorada: o app segue em memória.

**`frontend/src/services/shoppingQueue.ts`** (lógica pura e envio):
- `enqueue(queue, change, base, cycle, inFlight)` aplica R4 (`base` é a lista do servidor sem a fila; `inFlight` são as entradas que o envio em andamento está mandando): junta com a entrada do mesmo produto (último estado vence; adicionar e depois marcar vira `add` com o estado final; voltar ao estado original do item existente remove a entrada, exceto se essa entrada está em envio: então ela fica com o último estado, pois a resposta ainda vai mudar o servidor e o toque novo precisa ser reenviado).
- `prune(queue, items, cycle)` tira da fila, quando chega uma lista nova do servidor, a mudança de estado de item que sumiu ou de outra geração (R7, R9); entradas `add` ficam. `sameEntry` compara entradas: o envio só tira da fila a entrada que ainda é igual à enviada, para não apagar um toque novo no mesmo produto.
- `overlay(items, queue, products)` (o catálogo dá nome, categoria e unidade ao item local) devolve a lista do servidor com as entradas por cima (R8); produto com `add` que não está na lista vira item local (`id` UUID gerado, `addedByMe`).
- `flush(queue)` envia em ordem, uma por vez, cada chamada com limite de 8 s: `add` chama `addShoppingListItem` e, se o estado final difere do devolvido, `updateShoppingListItemStatus` no id novo (com `X-Shopping-Cycle` da entrada só se o POST respondeu `200`, pois o produto já estava na lista, p. ex. um fixo mantido; no `201` o item acabou de entrar e vai sem cabeçalho; `409` descarta só o estado e o produto adicionado fica); só `status` usa o `itemId` e `X-Shopping-Cycle` da entrada. `cycle` da entrada é `null` quando nenhum cabeçalho foi visto (servidor sem o cabeçalho ou lista nunca lida com ele); nesse caso o cabeçalho não é enviado e o PATCH se comporta como hoje. Resultado por entrada: sucesso ou 4xx (some da fila, R9), rede, 5xx ou 401/403 (fica; 401/403 também interrompe o envio e avisa a tela).
- `listShoppingList` passa a devolver também o cabeçalho de ciclo; `updateShoppingListItemStatus` ganha o parâmetro opcional de ciclo. Para o `flush` distinguir 200 de 201, 4xx de 5xx e rede, e aplicar o limite de 8 s, `mutate` ganha `status` e `cause` (`network`, `timeout`, `auth`, `rejected`, `server`) nos três resultados e um `AbortSignal.timeout` opcional. Mapeamento status para `cause`: 401/403 `auth`; 400 a 499 (exceto 401/403) `rejected`, mesmo quando o corpo não é o esperado e o resultado continua `unknown`; 500 a 599 `server`; falha de transporte `network`; estouro do limite `timeout`. O `flush` decide pelo `status`/`cause`, nunca pelo `outcome`: `rejected` descarta a entrada; `server`, `network` e `timeout` a mantêm na fila; `auth` interrompe o envio e a mantém; as chamadas existentes ignoram os campos novos e seguem iguais. Remover, fixar, finalizar, dispensar e manter sugestão, e a releitura das sugestões, também usam o limite de 8 s (a primeira leitura das sugestões e a do sino seguem sem limite). Nenhum outro contrato do cliente muda.

**`ShoppingList.tsx`** (recebe também a prop `familyId`, para só abrir do guardado se for a mesma família):
- Abertura: se há lista guardada da mesma conta e família, `items`/`loading` saem do armazenamento já na primeira renderização, e a leitura do servidor segue em segundo plano (nunca bloqueia). A resposta aceita é mesclada pelo `mergeItems` e passa por `overlay`.
- `changeStatus`, `pickProduct` e `addItem` deixam de usar `runMutation`: aplicam `overlay` na hora, gravam fila e lista e pedem `flush` sem esperar. Isso não bloqueia botão algum. `finish`, `removeItem`, `changeFixed` e as ações de sugestão continuam em `runMutation`, com `disabled` quando "sem sinal" ou com outra dessas ações em andamento; as caixinhas e a busca não dependem de `busy`.
- Falha dessas ações (`noteSignal`, `recoverList`): rede ou demora liga o "sem sinal", e a lista fica na tela, também em 5xx. O erro no lugar da lista só aparece com 401/403 ou se nunca houve lista (`hasList`). "Manter todas" para na primeira chamada sem resposta.
- Como agora dá para tocar durante essas ações, as respostas não desfazem o toque: `recoverList` lê de novo se um envio resolveu entradas no meio; a resposta de fixar muda só `fixed` e a do envio só `status`; e `patchServer` conta como mutação, para descartar leitura que começou antes.
- Envio em uma execução por vez (`requestFlush`); pedido durante o envio (toque, sinal de volta) manda rodar de novo no fim, mesmo depois de falha, exceto 401/403. Leitura que começou antes de um envio que resolveu entradas é descartada (`settledVersion`). Entrada descartada por 4xx dispara uma releitura da lista para a tela convergir.
- `finish` roda `flush` antes e só prossegue se a fila esvaziar; senão avisa com o texto de "sem sinal" e não finaliza. Do pedido até a resposta (e a releitura, se ela for desconhecida), `finishing` segura o envio: os toques ficam na fila. Se finalizou, as marcações saem da fila (eram da lista antiga) e os `add` são enviados para a lista nova; escolher na busca um produto que já estava na lista vira `add` nessa hora (`QueueChange.add`), para entrar na nova. Se a resposta não veio, a releitura traz o ciclo e o `prune` tira as marcações da lista antiga. Se não finalizou, a fila é enviada. Depois de finalizar, o ciclo local (`cycleRef`) fica `null` até a próxima leitura trazer o ciclo novo: nessa janela (no máximo uns 10 s) um toque vai sem `X-Shopping-Cycle` e o servidor não o confere (comportamento de hoje); a alternativa, usar o ciclo velho, descartaria o toque à toa.
- "Sem sinal" (R2) é um estado local de `ShoppingList`, alimentado pelas leituras da 076, pelo `flush` e pelos eventos `online` e `offline`. O envio é tentado: ao montar, ao voltar o sinal, ao ficar visível, a cada toque, e antes de cada leitura periódica da 076 (o `read` passado a `useLiveList` faz `flush` e depois lê). A fila não é consultada pelo contador de mutações da 076 além do que já existe.
- Aviso (R5, Grill Q7): uma linha de texto (`Message` informativo) acima da lista com a contagem; `aria-live="polite"`. Quando o texto for de "sem sinal", os botões desligados usam `disabled` e `aria-describedby` apontando para a linha.
- `onAuthExpired` e 401 no envio: mesmo texto de sessão vencida da 076; a fila e a lista ficam guardadas.
- O catálogo (`products` do `ShoppingPage`) é gravado em `saveProducts` quando carrega.

**`App.tsx`, `auth.ts`, `ShoppingPage.tsx`, `Layouts.tsx`:**
- `getCurrentUser` e `getCurrentFamily` aceitam um limite opcional e devolvem `unreachable: true` quando falham por rede ou demora (diferente de 401 ou 403). `App` só passa o limite (4 s, `SESSION_TIMEOUT_MS`) quando há lista guardada para abrir (`openableOffline`); sem ela, espera como antes, porque a primeira chamada do dia soma a partida da Lambda e a do Neon (R14).
- Abertura (Grill Q4): com `unreachable` e `readOffline()` com dados, `App` entra em modo sem sinal: `user` e `family` vêm dos ids guardados, `productCatalog` vem de `products`, a rota vai para a lista (`#shopping-list/list`). Sem dados guardados, o comportamento de hoje. Se a sessão responde e a família não (na abertura ou no login), `loadFamily({ openStored: true })` entra no mesmo modo, só com lista guardada da mesma conta.
- Em modo sem sinal: `/auth/me` volta a ser tentado (evento `online`, volta à aba, a cada 10 s visível). 200 da mesma conta consulta a família (também com 4 s) e só sai do modo quando ela responder, aproveitando essa resposta em `loadFamily`; 200 de outra conta sai na hora e tira a lista anterior da tela; 401/403 mostra o login com a fila intacta. `rememberIdentity` roda ao carregar a família e no login, apagando tudo se for outra conta ou família (R11, R12).
- Em modo sem sinal, qualquer tela que não seja a lista mostra um `EmptyState` com a chave i18n de "precisa de internet"; o `ShoppingPage` não chama `listProducts` (usa o guardado) e as seções de cupom, compra e produtos mostram o mesmo texto.
- Sair da conta sem sinal (decidido no modo autônomo, revisar): `signOut` falha, o erro de hoje aparece e nada local é apagado; a sessão segue ativa e consistente com os dados guardados. Alternativa descartada: apagar o local mesmo sem resposta do servidor, avisando que a sessão no servidor segue ativa. Testado em `offline-list.spec.ts`.
- Sair da conta: a confirmação em linha (Grill Q8) fica no `ProfileMenu` (`Layouts.tsx`), que lê a fila guardada na hora do toque (prop `pendingChanges`) e mostra "Sair mesmo assim" e "Cancelar"; `handleExpire` só roda depois, e com sucesso chama `clearOffline()` e manda o worker limpar o cache.

**i18n (pt e en, mesmas chaves):** aviso de sem sinal com contagem (singular e plural), aviso de envio pendente com sinal, motivo dos botões desligados, "precisa de internet", confirmação de sair com mudanças e os dois botões. O `no-literal-text.spec.ts` continua passando.

## Testes

- **Unidade (specs Playwright sem `page`, como a 076):** `shopping-queue.spec.ts` cobre `enqueue` (juntar, adicionar e marcar, voltar ao original), `overlay` (item do servidor, item local) e `offlineStore` (identidade diferente apaga, JSON inválido vale como vazio, falha de gravação). O resultado de `flush` com 200, 201, 409, 401, 5xx e rede, e, em `flush`, 404, 422 e 409 com corpo inesperado (descartam), e o `add` com estado final (200 manda o ciclo e o 409 descarta só o estado; 201 não manda cabeçalho), também fica em `shopping-queue.spec.ts` (grupo `flush`, com `fetch` simulado); `offline-list.spec.ts` cobre só o fluxo de tela.
- **Playwright (360 px, claro e escuro, servidor simulado por `page.route`, `context.setOffline`):** C1 a C10, C12 e C13 da spec, em particular abrir offline, tocar e ver o contador, fechar e reabrir, enviar na volta, descartar por ciclo velho (409), não duplicar, sessão vencida e conta diferente, confirmar a saída com fila e a limpeza do armazenamento. O teste do service worker precisa da build de produção (`vite preview`), pois o worker só é registrado nela: o `playwright.config.ts` ganha esse servidor para um spec dedicado (`offline-shell.spec.ts`: carrega online, vai offline, recarrega e abre; com a rede de volta, serve a versão nova).
- **Backend:** testes da seção Componentes; um teste de integração com Postgres real confirma que o cabeçalho muda após `finish` e que o 409 não altera o item.
- **Gates:** `tsc`, lint, Checkstyle, Spotless e as suítes completas.
