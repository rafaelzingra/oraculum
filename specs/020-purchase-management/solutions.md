# Solutions: Feature 020 - Purchase Management

**Feature Branch**: `spec/020-purchase-management`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q8 decididas no modo autônomo).

## Objetivo

Acrescentar total e quantidade de itens à lista de compras e permitir editar e excluir compras. Reaproveita o pacote `purchase`, o padrão de PUT e DELETE da 019 (`catalogMutation`, `404 NOT_FOUND`) e o componente `PurchaseList`. Sem tabela, coluna ou dependência nova.

## Decisões Técnicas

### Total e contagem: derivados na resposta

- `PurchaseDtos.PurchaseResponse` ganha `itemCount` (inteiro) e `total` (texto, sempre com duas casas, ex.: `"152.40"`). Os dois são calculados a partir de `items` num só lugar (construtor de fábrica do record), usado por `create`, `update` e `list`. Nada é gravado (Product Vision, Decisões tomadas).
- `total` = soma de `quantity × unitPrice` de cada item, com `setScale(2, RoundingMode.HALF_UP)` por item antes da soma (Grill Q1). `BigDecimal`, sem `double`.
- A lista passa a sair ordenada por `p.purchase_date DESC, p.id`, `i.item_order` (Grill Q5). O frontend aplica a mesma ordem (data desc, depois id) ao inserir ou alterar uma compra no estado local, com um helper `sortPurchases` em `services/purchase.ts`.
- `isPurchase` (frontend) passa a exigir `itemCount === items.length` e `total` no formato `^[0-9]+\.[0-9]{2}$`. A tela mostra `R$ 152,40` (ponto vira vírgula, como os valores da 014) e "N items" ("1 item" no singular).

### Edição: `PUT /families/me/purchases/{id}`

`PurchaseService.update(user, id, request)`, `@Transactional`, na ordem (Grill Q8):

1. Família da sessão; `SELECT ... FROM purchase WHERE family_id = ? AND id = ? FOR UPDATE` (ausente, de outra família ou `{id}` inválido: `NOT_FOUND`).
2. Valida tudo antes de gravar, com as mesmas funções da criação (`date`, `quantity`, `unitPrice`, mercado e produtos da família, ao menos um item). Referência indisponível: `400 MUTATION_REJECTED` com "Referências indisponíveis.", igual à 014.
3. `DELETE FROM purchase_item WHERE family_id = ? AND purchase_id = ?`; insere os itens novos com `item_order` 0..n-1 e `unit` = unidade atual do produto (Grill Q4); `UPDATE purchase SET purchase_date = ?, store_id = ?`.
4. Responde com a compra montada dos dados gravados (como `create`).

Não toca em `access_key` nem em `receipt_description_mapping` (Spec, Compra importada). Se uma FK falhar por mercado ou produto excluído entre a validação e a gravação, a `DataIntegrityViolationException` vira a mesma rejeição de referência indisponível e a transação desfaz tudo (K3).

A criação de mercado e de produto fica de fora: o corpo do PUT não aceita `newStore`, `newProducts`, `accessKey` nem `receiptDescription`.

### Exclusão: `DELETE /families/me/purchases/{id}`

`PurchaseService.delete`, `@Transactional`: bloqueia a compra com `SELECT ... FROM purchase WHERE family_id = ? AND id = ? FOR UPDATE`, como o `update` (ausente: `NOT_FOUND`), apaga `purchase_item` e depois `purchase`. O bloqueio serializa o DELETE com um PUT concorrente: o resultado é a compra excluída por inteiro ou editada por inteiro, sem violação da `fk_purchase_item_purchase_family` nem `500`. Se o DELETE esperar o PUT, apaga a compra já editada; se o PUT esperar o DELETE, encontra a compra ausente e responde `NOT_FOUND`. Nada mais referencia `purchase`, então não há `IN_USE`. A chave de acesso some com a linha, liberando a reimportação (FR-011). Produtos, mercados, despensa, lista e associações não são tocados.

### Roteamento e segurança

- Rotas sob `/families/me/purchases`, sem mudança no CloudFront (ADR-002).
- `SecurityConfig`: `PUT` e `DELETE` em `/families/me/purchases/*` entram nos matchers autenticados, no padrão da 019. Outros métodos nesse caminho continuam negados.
- `PurchaseController`: `PUT` valida o corpo exato `{date, storeId, items[{productId, quantity, unitPrice}]}`, sem query string, com a mesma validação estrutural do POST; `{id}` que não é UUID canônico responde `404`.

### Contrato da API

Erros no formato `{ "error", "code" }`; sem sessão `403`, como hoje.

| Método e caminho | Corpo | Sucesso | Erros |
|---|---|---|---|
| `GET /families/me/purchases` (existente) | sem | `200` lista de `PurchaseResponse`, ordenada por data desc | sem mudança |
| `PUT /families/me/purchases/{id}` | `{ "date", "storeId", "items": [{ "productId", "quantity", "unitPrice" }] }` | `200 PurchaseResponse` | `400 MUTATION_REJECTED` (validação, referência indisponível), `404 NOT_FOUND`, `409` família inexistente (como hoje) |
| `DELETE /families/me/purchases/{id}` | vazio | `204` | `404 NOT_FOUND` |
| `POST /families/me/purchases` (existente) | sem mudança | `201 PurchaseResponse` com os campos novos | sem mudança |

`PurchaseResponse`: `{ "id", "date", "store": {id, name}, "items": [{product: {id, name, category, unit}, quantity, unitPrice}], "itemCount", "total" }`. Um `DELETE` repetido responde `404`; o frontend trata como "já não existe".

### Frontend

- `services/purchase.ts`: `updatePurchase(id, input, products, stores)` e `deletePurchase(id)`, ambos sobre `catalogMutation` (`success`, `rejected`, `missing`, `unknown`). O sucesso do PUT exige `value.id === id` e `purchaseMatches(value, input)` mais produtos e mercado conferidos como em `createPurchase` (Resultado do Registro, 014). Reaproveita `normalizePurchaseDecimal` e `validPurchaseDate`.
- **Formulário compartilhado:** os campos de data, mercado e itens de `PurchaseRegistration` são extraídos para `PurchaseFormFields` e usados pelo registro e pela edição, sem mudar o comportamento nem os rótulos do registro. A edição usa rótulos com o prefixo "Edit", para os testes distinguirem os formulários.
- **Estado:** `PurchaseRegistration` guarda a trava de uma ação por vez (contra clique duplo, como `mutation.ts`), os avisos e as chamadas de PUT e DELETE. A lista e as ações ficam em `PurchaseList`, que recebe `onSave`, `onDelete` e os cadastros e guarda só o estado de tela: o rascunho da edição aberta e a compra aguardando confirmação de exclusão.
- **Abertura da edição:** os itens vêm da compra. Para o item cujo `product.id` existe no catálogo com unidade diferente da do item (`item.product.unit` da compra vs catálogo), quantidade e preço começam vazios e o item mostra "Unit changed to <unidade>. Enter quantity and price again." (Grill Q4). Item cujo produto não está mais no catálogo não ocorre: produto em uso não é excluído (019).
- **Resultado:** `success` atualiza a compra no estado e fecha o formulário; `rejected` mostra "Purchase was not changed. <motivo>" e mantém o formulário; `missing` mostra "This purchase no longer exists." e recarrega a lista; `unknown` mostra "Outcome unknown." e recarrega a lista, sem afirmar sucesso (se a recarga falhar, "Current state is unknown.", como na 014).
- **Exclusão:** "Delete" mostra no item "Delete this purchase?" com "Delete" e "Keep". O resultado segue a mesma tabela (sucesso remove do estado; `missing` e `unknown` recarregam).
- **Resumo no item:** linha com data, mercado, "N items" e total, acima da lista de itens com identificações da 014, que continua visível. Cartão em uma coluna a partir de 360 px, alvos de 44 px, sem rolagem horizontal.

## Validação

- **Unitários/integração (backend):**
  - total: arredondamento por item, itens repetidos, centavos (ex.: `0.333 × 1.01`), limite de valores; contagem;
  - ordem da lista por data desc;
  - PUT: troca de data, mercado, produto, quantidade e preço, remoção e acréscimo de item; validações da 014; atomicidade (referência inválida não altera nada); mantém `access_key` e associações; unidade do item = a do produto hoje;
  - DELETE: remove compra e itens, preserva produtos, mercado, despensa, lista e associações; libera `access_key` (nova importação do mesmo cupom aceita);
  - isolamento: `404` uniforme para inexistente, de outra família e `{id}` inválido; mercado ou produto de outra família recusados no PUT;
  - concorrência: duas edições ao mesmo tempo na mesma compra, sem mistura de itens; DELETE concorrente com PUT, com resultado "excluída por inteiro" ou "editada por inteiro", sem `500`;
  - segurança: sem sessão `403`; outros métodos negados.
  - Ajuste dos testes existentes que comparam o corpo da compra, para os campos novos e a nova ordem, sem mudar o que verificam.
- **Playwright (viewport 360 px, mocks):** resumo com total e "N items"; ordem; editar e salvar; cancelar; validação; item com unidade trocada pedindo quantidade e preço; excluir com confirmação e manter; `404`; resultado desconhecido.
- **Playwright com backend real:** registrar, editar (total corrigido na lista), excluir; importação de cupom simulado excluída e reimportada.

## Alternativas

- **Total persistido em `purchase`:** descartado pela decisão do Product Vision; ficaria desatualizado a cada edição.
- **Total calculado só no frontend:** descartado; a regra de arredondamento fica numa fonte única e testada no backend, e futuras análises reaproveitam.
- **Editar item a item (PATCH por item):** exigiria identificação de item e ordem estável; a substituição em bloco é mais simples e atômica.
- **Soft delete:** recusado na 019 e no Grill Q2.

## Riscos Técnicos

- **Testes existentes** que comparam o corpo da compra ou dependem da ordem de `p.id` quebram com os campos novos e a ordenação; o ajuste faz parte da task do backend.
- **Extração do formulário** pode mexer nos rótulos usados pelos testes do registro; a extração só é aceita se `purchase-*.spec.ts` seguirem verdes sem mudar o que verificam.
