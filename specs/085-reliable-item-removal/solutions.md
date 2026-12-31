# Solutions: 085 - Reliable Item Removal

## Decisão

Mudança só de front-end em `ShoppingList.tsx` e nos textos. A remoção deixa a trava `runMutation` e passa a ser um pedido independente, com o item escondido na hora (Grill Q1). Descartado manter a trava (Q1-B) e gravar dispensa no servidor (Q4-B).

## Contrato de API

Sem mudança. Usa `DELETE /families/me/shopping-list/items/{id}` e `PATCH .../{id}/fixed` como estão; ambos respondem 409 `MUTATION_REJECTED` (`shopping.item_not_found`) quando o item não existe.

## Dados

Sem mudança.

## Segurança

Sem dado, rota, permissão ou dependência novos.

## Componentes

- **`ShoppingList.tsx`:**
  - Estado `removing` (conjunto de ids escondidos) e um `removingRef` com a contagem; `items` exclui os ids em `removing`. A leitura automática usa `busy: () => pending.current || removingRef.current.size > 0`.
  - `removeItem(item)`: não chama `runMutation`. Esconde o item, `mutations.current += 1`, `removeShoppingListItem(item.id)`, `noteSignal`, e ao fim `mutations.current += 1` e tira o id de `removing`. Resultado:
    - `success` ou `rejected` com `status === 409`: `patchServer` tira o item; sem mensagem de erro (em `success`, `shopping.svc_removed`); guarda `productId` em `removedProducts` (ref/estado) e relê as sugestões em segundo plano, filtrando esses produtos.
    - `authExpired` (401/403): o item volta e `setNotice` usa `result.message` (entrar de novo), tom de erro; sem `shopping.remove_failed`.
    - qualquer outro (rede, tempo esgotado, 5xx, 4xx diferente de 409): o item volta, `recoverList()` relê a lista e, se o item ainda existir, `setNotice` com `shopping.remove_failed` (`{name}`), tom de erro.
  - `changeFixed`: continua em `runMutation`; resposta `rejected` com `status === 409` faz `patchServer` tirar o item e não mostra erro.
  - Botão "Remover": `disabled={offline || local}` (sem `busy`).
  - R7: `removingCount = removing.size` (estado, para renderizar). "Fixo" e "Finalizar compra" (e o "Finalizar" da confirmação) ganham `|| removingCount > 0`; `renderNotice` mostra `shopping.removing_wait` quando `removingCount > 0` (e `aria-describedby` desses botões aponta para a faixa), e `finish()` volta cedo se houver remoção.
  - Sugestões exibidas filtram `removedProducts`; `finish()` com sucesso limpa o conjunto.
- **i18n (`i18n/pt/shopping.ts`, `i18n/en/shopping.ts`):** `shopping.remove_failed`: "Não foi possível remover «{name}». Toque em Remover para tentar de novo." / "Could not remove "{name}". Tap Remove to try again."; `shopping.removing_wait`: "Aguarde as remoções terminarem." / "Wait for the removals to finish."
- **`services/shoppingList.ts`, `mutation.ts`, backend:** sem mudança.

## Testes

Playwright com rota simulada (padrão de `shopping-live.spec.ts` e `shopping-menu.spec.ts`):

- Quatro itens removidos em sequência com resposta normal, com atraso de 1 s por pedido (os quatro pedidos saem sem esperar) e com 409 em todos; lista vazia e sem mensagem de erro; botões de remover habilitados durante a espera.
- Falha 500 e sem resposta: item volta, mensagem com o nome; se a releitura não o traz, some sem erro.
- 401 e 403: item volta e a mensagem é a de entrar de novo, sem "Toque em Remover".
- Fixar com 409: item sai sem erro.
- Removido não reaparece em "Sugeridos" mesmo que o mock o devolva; volta após finalizar a compra.
- Leitura automática no meio das remoções não traz o item de volta.
- Com remoção sem resposta, "Finalizar compra" e "Fixo" desligados com o motivo visível e ligados de novo ao terminar (C6).
- Testes existentes seguem passando, exceto estes, reescritos (todos em `frontend/tests/offline-list.spec.ts`; conferido no arquivo; nenhum outro `shopping-*.spec.ts` tem asserção de "Remover" desligado):
  - linha 483, ação `remove` de `signalActions`, usada no laço das linhas 490-505 e nos testes de 512 e 523: a remoção sem sinal agora esconde o item e o devolve; o laço espera "No signal" e o item de volta antes de checar "Rice".
  - 508-516: remoção com 500 não espera mais "We don't know if it was saved" (`mutation.unknown`); passa a esperar `shopping.remove_failed` com o nome, ou, se a leitura mostra o item ausente, nenhum erro.
  - 518-535 (C10): "Finish shopping" desligado após remoção sem resposta segue valendo, agora pela R7 (assertiva do motivo visível); o resto (marcar e adicionar sem travar, "No signal" em até 20 s, item de volta, botão ligado de novo) segue.
  - O `offline-list.spec.ts:203-204` (desligados sem sinal) não muda.
