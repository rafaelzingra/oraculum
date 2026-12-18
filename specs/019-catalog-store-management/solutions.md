# Solutions: Feature 019 - Catalog & Store Management

**Feature Branch**: `spec/019-catalog-store-management`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q4 decididas).

## Objetivo

Permitir editar e excluir produtos e mercados e trocar a categoria livre do produto por uma lista fixa. A solução reaproveita os pacotes `product` e `store`, o padrão de resultado de `mutation.ts` e o `schema.sql` idempotente. Não cria tela nova nem dependência nova.

## Decisões Técnicas

### Categoria: código estável e rótulo na tela

- **No banco e na API, a categoria é um código** fixo em minúsculas:
  - `produce`
  - `meat_seafood`
  - `dairy_eggs_deli`
  - `bakery`
  - `pantry_staples`
  - `beverages`
  - `frozen`
  - `snacks_sweets`
  - `cleaning`
  - `personal_care`
  - `baby`
  - `pet`
  - `other`

  A coluna `product.category` continua `VARCHAR(50)`. Uma restrição `ck_product_category` aceita só esses códigos.
- **O rótulo em inglês do Grill Q1 fica só no frontend**, numa constante em `types/product.ts` (código, rótulo, na ordem do Grill, com Other por último). Todas as telas que hoje mostram `product.category` passam a mostrar o rótulo:
  - catálogo;
  - lista de compras;
  - despensa;
  - registro de compra;
  - revisão do cupom.
- **Sem endpoint de categorias.** A lista é fixa e só muda por uma nova feature (Spec, Assumptions). O backend valida contra um `Set` em `ProductService` e o banco contra a restrição. Um endpoint só para listar 13 valores fixos seria abstração sem requisito (Context Policy, Rule 4).
- **Validação no backend** (`ProductService`): a categoria precisa ser exatamente um dos códigos, sem normalização. Qualquer outro valor é recusado com `400 MUTATION_REJECTED`. Isso vale para todos os caminhos de criação de produto:
  - `POST /families/me/products` (catálogo);
  - `newProducts` de `POST /families/me/purchases`, da revisão do cupom (017), que já passa por `ProductService.create`.

### Conversão das categorias que já existem (Grill Q2, K2)

No `schema.sql`, depois do `CREATE TABLE product`, em três comandos idempotentes:

1. `UPDATE product SET category = CASE ... END WHERE category NOT IN (<13 códigos>)`.
   - A comparação usa `translate(lower(btrim(category)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc')`. Não depende da extensão `unaccent`.
   - Cada código casa com três textos, já normalizados do mesmo jeito: o próprio código, o rótulo em inglês ("produce", "meat & seafood", ...) e o equivalente em português do Grill Q1 ("hortifruti", "acougue e peixaria", "laticinios, ovos e frios", "padaria", "mercearia", "bebidas", "congelados", "salgadinhos, biscoitos e doces", "limpeza", "higiene e beleza", "bebe", "pet", "outros").
   - O que não casa vira `other`.
2. `ALTER TABLE product DROP CONSTRAINT IF EXISTS ck_product_category`.
3. `ALTER TABLE product ADD CONSTRAINT ck_product_category CHECK (category IN (<13 códigos>))`.

Depois da primeira execução, o `UPDATE` não encontra linhas. A restrição é recriada a cada start; a tabela é pequena (por família, dezenas de produtos). A antiga `ck_product_category_length` continua valendo e não conflita.

### Edição

- **Produto:** `PUT /families/me/products/{id}` com o corpo exato `{ "name", "category", "unit" }`. Substitui os três campos editáveis, com a validação da criação (011): nome normalizado com 2 a 50 caracteres, unidade da lista, categoria da lista.
- **Mercado:** `PUT /families/me/stores/{id}` com o corpo exato `{ "name" }`, com a validação da 013.
- `PUT` porque a edição manda o recurso editável inteiro. Nomes repetidos continuam permitidos (Grill D4).
- **Troca de unidade com despensa (Grill Q4):** se a unidade enviada é diferente da atual e existe `pantry_entry` do produto, a edição é recusada com `409 UNIT_IN_USE`. Mesma unidade, ou produto sem despensa, segue normal. Compras e lista de compras não impedem.

### Exclusão (Grill Q3)

- `DELETE /families/me/products/{id}` e `DELETE /families/me/stores/{id}` respondem `204` quando excluem.
- **Produto em uso:** usado em `purchase_item`, `pantry_entry` ou `shopping_list_item`, responde `409 IN_USE` com `usage` (contrato abaixo). As linhas de `receipt_description_mapping` já caem pelo `ON DELETE CASCADE` atual, sem código novo.
- **Mercado em uso:** usado em `purchase`, responde `409 IN_USE` com `usage.purchases`.
- **A mensagem na tela é montada pelo frontend a partir de `usage`**, em inglês. Por exemplo: "Used in 3 purchases, the pantry and the shopping list. It cannot be deleted." Assim o texto acompanha o idioma das telas.

### Item inexistente e isolamento (FR-009)

Produto ou mercado inexistente, de outra família ou com `{id}` que não é UUID responde sempre `404 NOT_FOUND`, com o mesmo corpo. Todas as consultas filtram por `family_id` da família do usuário, como hoje.

### Endpoints e roteamento

- As rotas ficam sob `/families/me/...`, então não há mudança no CloudFront (ADR-002).
- No `SecurityConfig`, só `PUT` e `DELETE` em `/families/me/products/{id}` e `/families/me/stores/{id}` entram nos matchers autenticados, além dos caminhos exatos que já estão lá. Liberar `/**` faria métodos inexistentes (como `GET /families/me/stores/{id}`) passarem de `403` para `405`; os outros métodos continuam negados.

### Contrato da API

Mesmo padrão das features anteriores:
- corpo JSON exato, com campos extras, tipos errados ou query string resultando em `400`;
- sem sessão, `403` (como hoje no sistema);
- erros no formato `{ "error": "<mensagem>", "code": "<CODE>" }`.

| Método e caminho | Corpo | Sucesso | Erros |
|---|---|---|---|
| `PUT /families/me/products/{id}` | `{ "name", "category", "unit" }` | `200 { "id", "name", "category", "unit" }` | `400 MUTATION_REJECTED` (validação), `404 NOT_FOUND`, `409 UNIT_IN_USE`, `409` família inexistente (como hoje) |
| `DELETE /families/me/products/{id}` | vazio | `204` | `404 NOT_FOUND`, `409 IN_USE` com `"usage": { "purchases": <n>, "pantry": <bool>, "shoppingList": <bool> }` |
| `PUT /families/me/stores/{id}` | `{ "name" }` | `200 { "id", "name" }` | `400 MUTATION_REJECTED`, `404 NOT_FOUND` |
| `DELETE /families/me/stores/{id}` | vazio | `204` | `404 NOT_FOUND`, `409 IN_USE` com `"usage": { "purchases": <n> }` |
| `POST /families/me/products` (existente) | sem mudança no formato | sem mudança | categoria fora da lista passa a dar `400 MUTATION_REJECTED` |

- `usage.purchases` conta compras distintas, não itens.
- Um `DELETE` repetido depois de um sucesso responde `404`. O frontend trata isso como "já não existe" e recarrega a lista.

### Persistência

- **Sem tabela nova.** Só a conversão e a restrição de categoria (acima).
- O `ProductRepository` e o `StoreRepository` ganham:
  - `findForUpdate(familyId, id)`, só para produto;
  - `update`;
  - `delete`;
  - as contagens de uso, com `EXISTS` e `COUNT(DISTINCT purchase_id)`.

### Transações e concorrência (K3)

- **Exclusão** (`@Transactional`), sem lock extra (sugestão da revisão do Grill):
  1. busca o item pela família (ausente: `NOT_FOUND`);
  2. conta o uso; se houver, responde `IN_USE` com `usage`;
  3. executa o `DELETE`.

  A FK já recusa o `DELETE` de forma atômica. Se outro usuário (018) criar um uso entre a contagem e o `DELETE`, a `DataIntegrityViolationException` da FK vira a mesma recusa `IN_USE`, com o uso contado de novo. Nenhuma referência fica solta.
- **Edição de produto** (`@Transactional`), na ordem:
  1. `SELECT ... FROM product WHERE family_id = ? AND id = ? FOR UPDATE` (ausente: `NOT_FOUND`);
  2. a verificação de despensa (Q4), só quando a unidade muda;
  3. o `UPDATE`.

  Aqui nenhuma FK protege a regra, então o lock é necessário. O `FOR KEY SHARE` que a FK da despensa toma ao inserir conflita com o `FOR UPDATE`. Assim, uma entrada de despensa criada ao mesmo tempo espera a edição terminar e é gravada já com a unidade nova, e a verificação não deixa passar uma troca com despensa.
- **Edição de mercado:** `UPDATE ... WHERE family_id = ? AND id = ?`; nenhuma linha afetada responde `NOT_FOUND`.
- **Duas edições ao mesmo tempo:** vale a última, como na Feature 010 (Spec, Edge Cases).

### Interface

Textos em inglês. Rótulos: "Edit", "Save", "Cancel", "Delete" e, na confirmação, "Delete" e "Keep".

**Catálogo de produtos** (`ProductCatalog`, tela de compras):
- O campo "Product category" vira um `select` com as 13 categorias (opção vazia "Select a category").
- Cada produto tem "Edit" e "Delete".
- "Edit" troca o item por um formulário em uma coluna com nome, categoria e unidade, mais "Save" e "Cancel".
- "Delete" mostra no próprio item: "Delete <nome>?" com "Delete" e "Keep".
- Recusas mostram o motivo no item:
  - unidade com despensa: "The unit cannot change while the product has pantry entries.";
  - em uso: a mensagem montada de `usage`.
- Depois de salvar ou excluir, o catálogo atualiza a lista e chama `onProductsChange`, para os seletores da tela de compras usarem os valores novos.

**Mercados** (`StorePage`): mesmo padrão, só com o nome.

**Revisão do cupom** (`ReceiptImport`): "New product category" vira o mesmo `select`.

**Resultado:**
- **Ação:** no padrão de `mutation.ts`, com uma ação por vez por tela (trava contra clique duplo).
- **Resultado desconhecido** (rede, `5xx`, resposta inválida): mostra "Outcome unknown." e recarrega a lista, sem dizer que deu certo (FR-010).
- **`404`:** "This product no longer exists." (ou "store") e recarrega a lista.

**Celular:** a partir de 360 px, com alvos de 44 px. Edição e confirmação ficam no próprio item, sem modal.

## Validação

- **Integração (backend):**
  - **Edição:** edição de produto e mercado com validação; nomes repetidos; categoria fora da lista na criação, na edição e em `newProducts` da compra.
  - **Unidade:** troca recusada com despensa; permitida com compra ou lista, e a compra mantém a unidade do item.
  - **Exclusão:** sem uso, com associação do cupom removida; em uso por compra, despensa e lista, com `usage` correto; mercado em uso.
  - **Isolamento:** `404` uniforme para inexistente, de outra família e `{id}` inválido.
  - **Concorrência:** exclusão e entrada de despensa concorrentes, que não deixam referência solta.
  - **Conversão do `schema.sql`:** a partir de categorias antigas (inglês, português, maiúsculas, acentos, texto desconhecido), executada duas vezes.
  - **Ajuste dos testes existentes:** os que usam categorias livres ("Food" e afins) passam a usar códigos.
- **Playwright** (viewport de 360 px, mocks):
  - categoria pelo `select` no catálogo e na revisão do cupom, e rótulo nas telas que mostram a categoria;
  - editar e cancelar produto e mercado;
  - recusa de unidade;
  - excluir com confirmação e desistir;
  - recusa por uso com a mensagem;
  - item que sumiu (`404`);
  - resultado desconhecido.

  Os mocks existentes passam a usar códigos.
- **Playwright com backend real:**
  - editar um produto e um mercado, e ver os novos valores na lista de compras, na despensa, nas compras e no histórico de mercado;
  - excluir em uso, recusado;
  - excluir sem uso, que some das escolhas.

## Alternativas

- **Tabela de categorias com FK:** daria para mudar a lista sem deploy, mas a lista é fixa (Spec, Assumptions) e isso abriria caminho para categorias personalizadas, que estão fora de escopo. Descartada.
- **Guardar o rótulo em vez do código:** prende o banco ao texto da tela, e trocar um rótulo exigiria migração. Descartada.
- **Soft delete:** rejeitada no Grill (Q3, opção B).
- **`PATCH` parcial:** a edição sempre manda os campos editáveis inteiros, e o `PUT` deixa o contrato e a validação mais simples.

## Riscos Técnicos

- **Testes existentes com categoria livre:** a restrição nova quebra os testes de backend e os mocks Playwright que usam valores como "Food". Ajustá-los faz parte das tasks de categoria, sem mudar o que eles verificam.
- **Dados de dev e de testes locais:** a conversão leva categorias de teste ("Food", "Drinks") para Other. É esperado.
- **Conversão sem `unaccent`:** o `translate` cobre os acentos do português. Um texto com outro caractere raro só deixa de casar e vai para Other, que é o comportamento definido para o resto.
