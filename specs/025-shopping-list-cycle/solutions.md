# Solutions: Feature 025 - Shopping List Cycle

**Feature Branch**: `feat/025-shopping-list-cycle`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q5).

## Objetivo

Item fixo e ciclo da lista ao criar compra. Backend (`shoppinglist`, `purchase`, `schema.sql`) e frontend (`ShoppingList.tsx`, tipos e serviço). Sem dependência nova.

## Contrato de API

Base `/families/me/shopping-list`, autenticado, com família. Erros no formato da 012 (`{error, code}`).

- **`GET /families/me/shopping-list`** e **`POST /items`**, **`PATCH /items/{id}/status`** (012): a resposta do item ganha `fixed` (boolean).
  ```json
  { "id": "uuid", "productId": "uuid", "name": "Rice", "category": "pantry_staples",
    "unit": "unit", "status": "necessary", "fixed": false }
  ```
- **`PATCH /items/{itemId}/fixed`** (novo). Corpo `{"fixed": true}`: objeto com exatamente esse campo booleano, sem query string. Respostas: `200` com o item atualizado (idempotente: repetir o mesmo valor também dá 200); `400` corpo ou id inválido (`MUTATION_REJECTED`); `403` sem autenticação (padrão da 012: o filtro de segurança nega sem cookie); `409` item inexistente ou de outra família ("Item da lista não encontrado."), como nas outras mutações da 012.
- **`POST /families/me/purchases`** (014/017): contrato inalterado. Efeito colateral dentro da transação: o ciclo abaixo. `PUT` e `DELETE` de compra não mudam a lista.

## Decisões Técnicas

### Dados

`schema.sql` (idempotente, padrão do arquivo): `ALTER TABLE shopping_list_item ADD COLUMN IF NOT EXISTS fixed BOOLEAN NOT NULL DEFAULT FALSE;`. Linhas existentes ficam não fixas. O `SELECT_ITEM` do `ShoppingListRepository` e o record `ShoppingListItem` passam a trazer `fixed`; `ItemResponse` ganha o campo.

### Marcação

`ShoppingListRepository.updateFixed(familyId, itemId, fixed)` e `ShoppingListService.updateFixed(userId, itemId, fixed)`, no molde de `updateStatus`; o controller valida o corpo como `statusFrom`. `insertIfMissing` não muda (nasce `fixed = false`; item existente fica como está).

### Ciclo (Q1, Q2)

`ShoppingListRepository.finishCycle(familyId)`, executada na ordem, na mesma transação da compra:

1. `DELETE FROM shopping_list_item WHERE family_id = ? AND fixed = FALSE`
2. `UPDATE shopping_list_item SET status = 'necessary' WHERE family_id = ? AND fixed = TRUE AND status <> 'necessary'`

`PurchaseService.create` chama `finishCycle(family)` depois de gravar compra, itens e associações, como último passo, injetando o `ShoppingListRepository` (o `@Transactional` existente garante que qualquer falha desfaz tudo, FR-004). `update` e `delete` não chamam. Sem mudança na resposta da compra (Q4). A exclusão de produto da 019 continua usando `shopping_list_item` como uso; um produto que saiu da lista no ciclo deixa de bloqueá-la.

### Frontend

- `types/shoppingList.ts`: `fixed: boolean` e `isShoppingListItem` validando-o.
- `services/shoppingList.ts`: `updateShoppingListItemFixed(id, fixed)`, mesmo tratamento de sucesso, rejeição e desconhecido de `updateShoppingListItemStatus`.
- `ShoppingList.tsx`: em cada item, selo "Fixed" quando `fixed`; botão "Mark as fixed" / "Remove fixed mark" (`aria-pressed`, `aria-label` com o nome do item) com `runMutation` e `recoverList` como as demais. No celular, vive ao lado do status ou no menu "More" da 021; alvos de 44 px; `App.css` só se faltar estilo.
- **Recarga após compra**: criar compra encerra o ciclo no servidor, então a lista em tela fica velha. `PurchaseRegistration.tsx` ganha `onListChanged`, chamado após criar compra manual com sucesso, após resultado desconhecido (depois da reconsulta das compras) e após importação de cupom (`ReceiptImport`). `ShoppingPage.tsx` mantém `listVersion` e usa-o na `key` de `ShoppingList`, que remonta e recarrega a lista do servidor.

## Validação

- **Backend (integração)** `ShoppingListCycleIntegrationTest`: `fixed` padrão falso e persistência; PATCH fixed (200, idempotente, 400, 401, 409 de outra família); compra por POST remove não fixos (necessários e concluídos) e mantém fixos como necessários; compra rejeitada (validação) não altera a lista; lista vazia sem erro; compra com cupom (`accessKey` e `newProducts`) aciona o ciclo; `PUT` e `DELETE` de compra não alteram; isolamento entre famílias. Ajustar os testes existentes de `ShoppingList*` e de contrato que comparam o JSON do item.
- **Playwright com mocks** `frontend/tests/shopping-list-cycle.spec.ts` (360 px): selo e alternância de fixo, resultado desconhecido com reconsulta sem repetir, rejeição, recarga da lista após registrar compra pela UI (sucesso e resultado desconhecido), sem rolagem horizontal, alvos de 44 px. Atualizar os mocks de lista (`helpers.ts` e specs que montam itens) para incluir `fixed`.
- **Backend real** (Playwright de integração, padrão `purchase-management-integration.spec.ts`): adicionar itens, fixar um, registrar compra pela API, abrir a lista e ver só o fixo.

## Alternativas

- **Botão "Finish shopping"** (Grill Q1 B): descartada, passo extra.
- **Fixo no produto** (Grill Q3 B): descartada, acopla catálogo e lista.
- **Contagem no retorno da compra** (Grill Q4 B): descartada, mudaria o contrato da 014/017.

## Riscos Técnicos

- **Transação**: o ciclo precisa rodar dentro de `create`; coberto pelo teste de compra rejeitada, que valida a reversão.
- **Contrato do item**: validadores do frontend recusam item sem `fixed`; todos os mocks são atualizados na mesma task.
