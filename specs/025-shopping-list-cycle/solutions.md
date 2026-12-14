# Solutions: Feature 025 - Shopping List Cycle

**Feature Branch**: `feat/025-shopping-list-cycle`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q5).

## Objetivo

Item fixo e ciclo da lista ao criar compra ou pelo botão "Finish shopping". Backend (`shoppinglist`, `purchase`, migration `V2`) e frontend (`ShoppingList.tsx`, tipos e serviço). Sem dependência nova.

## Contrato de API

Base `/families/me/shopping-list`, autenticado, com família. Erros no formato da 012 (`{error, code}`).

- **`GET /families/me/shopping-list`** e **`POST /items`**, **`PATCH /items/{id}/status`** (012): a resposta do item ganha `fixed` (boolean).
  ```json
  { "id": "uuid", "productId": "uuid", "name": "Rice", "category": "pantry_staples",
    "unit": "unit", "status": "necessary", "fixed": false }
  ```
- **`PATCH /items/{itemId}/fixed`** (novo). Corpo `{"fixed": true}`: objeto com exatamente esse campo booleano, sem query string. Respostas: `200` com o item atualizado (idempotente: repetir o mesmo valor também dá 200); `400` corpo ou id inválido (`MUTATION_REJECTED`); `403` sem autenticação (padrão da 012: o filtro de segurança nega sem cookie); `409` item inexistente ou de outra família ("Item da lista não encontrado."), como nas outras mutações da 012.
- **`POST /families/me/shopping-list/finish`** (novo, Grill Q1 revisto). Sem corpo e sem query string. Executa o ciclo abaixo sem criar compra. Respostas: `200` com a lista resultante (array de itens, todos fixos e necessários; idempotente: repetir dá 200 com a mesma lista); `400` com corpo ou query string (`MUTATION_REJECTED`); `403` sem autenticação; `409` usuário sem família.
- **`POST /families/me/purchases`** (014/017): contrato inalterado. Efeito colateral dentro da transação: o ciclo abaixo. `PUT` e `DELETE` de compra não mudam a lista.

## Decisões Técnicas

### Dados

Migration `backend/src/main/resources/db/migration/V2__shopping_list_item_fixed.sql` (Feature 022; o `schema.sql` deixou de existir): `ALTER TABLE shopping_list_item ADD COLUMN IF NOT EXISTS fixed BOOLEAN NOT NULL DEFAULT FALSE;`. Linhas existentes ficam não fixas. O `SELECT_ITEM` do `ShoppingListRepository` e o record `ShoppingListItem` passam a trazer `fixed`; `ItemResponse` ganha o campo.

### Marcação

`ShoppingListRepository.updateFixed(familyId, itemId, fixed)` e `ShoppingListService.updateFixed(userId, itemId, fixed)`, no molde de `updateStatus`; o controller valida o corpo como `statusFrom`. `insertIfMissing` não muda (nasce `fixed = false`; item existente fica como está).

### Ciclo (Q1, Q2)

`ShoppingListRepository.finishCycle(familyId)`, executada na ordem, na mesma transação da compra ou da finalização:

1. `DELETE FROM shopping_list_item WHERE family_id = ? AND fixed = FALSE`
2. `UPDATE shopping_list_item SET status = 'necessary' WHERE family_id = ? AND fixed = TRUE AND status <> 'necessary'`

`PurchaseService.create` chama `finishCycle(family)` depois de gravar compra, itens e associações, como último passo, injetando o `ShoppingListRepository` (o `@Transactional` existente garante que qualquer falha desfaz tudo, FR-004). `update` e `delete` não chamam. `ShoppingListService.finish(userId)` (`@Transactional`) chama `finishCycle` e devolve `findByFamilyId`, para o `POST /finish`. Sem mudança na resposta da compra (Q4). A exclusão de produto da 019 continua usando `shopping_list_item` como uso; um produto que saiu da lista no ciclo deixa de bloqueá-la.

### Frontend

- `types/shoppingList.ts`: `fixed: boolean` e `isShoppingListItem` validando-o.
- `services/shoppingList.ts`: `updateShoppingListItemFixed(id, fixed)`, mesmo tratamento de sucesso, rejeição e desconhecido de `updateShoppingListItemStatus`.
- `ShoppingList.tsx`: em cada item, selo "Fixed" quando `fixed`; botão "Mark as fixed" / "Remove fixed mark" (`aria-pressed`, `aria-label` com o nome do item) com `runMutation` e `recoverList` como as demais. No celular, vive ao lado do status ou no menu "More" da 021; alvos de 44 px; `App.css` só se faltar estilo.
- **Finish shopping**: `services/shoppingList.ts` ganha `finishShopping()` (`mutate`, valida array de itens fixos e necessários). Em `ShoppingList.tsx`, botão "Finish shopping" abaixo dos itens, só com a lista carregada e não vazia; ao clicar, abre confirmação na própria lista (padrão `delete-confirmation` da 020) com "Finish" e "Keep shopping". Sucesso substitui a lista pela resposta; desconhecido reconsulta sem repetir; rejeição mostra a mensagem. Alvos de 44 px (`.item-actions`).
- **Recarga após compra**: criar compra encerra o ciclo no servidor, então a lista em tela fica velha. `PurchaseRegistration.tsx` ganha `onListChanged`, chamado após criar compra manual com sucesso, após resultado desconhecido (depois da reconsulta das compras) e após importação de cupom (`ReceiptImport`). `ShoppingPage.tsx` mantém `listVersion` e usa-o na `key` de `ShoppingList`, que remonta e recarrega a lista do servidor.

## Validação

- **Backend (integração)** `ShoppingListCycleIntegrationTest`: `fixed` padrão falso e persistência; PATCH fixed (200, idempotente, 400, 401, 409 de outra família); compra por POST remove não fixos (necessários e concluídos) e mantém fixos como necessários; compra rejeitada (validação) não altera a lista; lista vazia sem erro; compra com cupom (`accessKey` e `newProducts`) aciona o ciclo; `PUT` e `DELETE` de compra não alteram; isolamento entre famílias; `POST /finish` remove não fixos e mantém fixos como necessários sem criar compra, devolve a lista, repete com o mesmo resultado, lista vazia dá `[]`, 400 com corpo ou query, 403 sem autenticação, 409 sem família, outra família intocada. `MigrationIntegrationTest` compara o histórico com os arquivos de `db/migration` (não fixa só a V1) e a migration de teste é `V9999`, para não colidir com migrations reais. Ajustar os testes existentes de `ShoppingList*` e de contrato que comparam o JSON do item.
- **Playwright com mocks** `frontend/tests/shopping-list-cycle.spec.ts` (360 px): selo e alternância de fixo, resultado desconhecido com reconsulta sem repetir, rejeição, recarga da lista após registrar compra pela UI (sucesso e resultado desconhecido), sem rolagem horizontal, alvos de 44 px; "Finish shopping" (confirmar, "Keep shopping" sem chamada, desconhecido com reconsulta, rejeição, botão ausente com lista vazia). Atualizar os mocks de lista (`helpers.ts` e specs que montam itens) para incluir `fixed`.
- **Backend real** (Playwright de integração, padrão `purchase-management-integration.spec.ts`): adicionar itens, fixar um, registrar compra pela API, abrir a lista e ver só o fixo; fixar, acionar "Finish shopping" pela UI e ver só o fixo, sem compra criada.

## Alternativas

- **Fixo no produto** (Grill Q3 B): descartada, acopla catálogo e lista.
- **Contagem no retorno da compra** (Grill Q4 B): descartada, mudaria o contrato da 014/017.

## Riscos Técnicos

- **Transação**: o ciclo precisa rodar dentro de `create`; coberto pelo teste de compra rejeitada, que valida a reversão.
- **Contrato do item**: validadores do frontend recusam item sem `fixed`; todos os mocks são atualizados na mesma task.
