# Solutions: 088 - Quick Product by Name

## Decisão

Três endpoints novos em `/families/me/products`, sem mexer em lista de compras nem em compras. A tela cria (ou reaproveita) o produto, usa o endpoint existente `POST /families/me/shopping-list/items` para pôr na lista e, se a categoria ficou "Outros", pede a sugestão da IA em segundo plano. A nota confirmada chama um endpoint de completar para cada produto provisório. Reaproveita `ProductService`, `NameKey`, `DescriptionNormalizer` (037), `categoryWords`/`suggestCategory` (034), `ProductSearchBox` (`noResultAction`) e `addShoppingListItem`. Descartado: endpoint único que cria e põe na lista, por obrigar a duplicar a regra de "já na lista" da 077 e da fila.

## Contrato de API

`ProductResponse` ganha `provisional: boolean` (GET, POST, PUT de `/families/me/products`). Todas as respostas de erro seguem o formato atual (`error`, `code`).

- `POST /families/me/products/quick` com `{ "name": string, "category"?: string }`.
  - Cria com `unit = "unidade"` e `provisional = true`; sem `category`, vai "other". Se a chave do nome já existe na família, devolve o produto existente sem alterar. A família vem da sessão. A trava `FOR UPDATE` na linha da família vale só entre chamadas `quick`; `POST /products` e a criação na importação não a usam. Duas chamadas simultâneas com o mesmo nome: uma responde 201 e a outra 200, com o mesmo `id`.
  - 201 com `ProductResponse` quando criou; 200 quando reaproveitou. 400 `product.invalid` (corpo inválido), `name.invalid_length`, `product.invalid_category`; 401; 404 `family.not_found`.
- `POST /families/me/products/{id}/suggest-category` sem corpo.
  - A família vem da sessão (nunca do corpo). Se `provisional`, categoria "other" e `ai_tried = false`, marca `ai_tried = true` antes de consultar (uma tentativa por produto, com ou sem resposta, protegendo a cota gratuita da 037) e consulta o `DescriptionNormalizer` com o nome e só o nome (lista de produtos da família vazia) e grava a categoria devolvida, se válida e diferente de "other". Resposta 200 com `ProductResponse` (alterado ou não). Falha da IA ou nova chamada: 200 sem mudança. 404 `product.not_found`; 401.
- `POST /families/me/products/{id}/complete` com `{ "unit"?: string, "category"?: string }`.
  - Atalho do cliente da própria família (família da sessão, filtro por `family_id`), sem exigir ligação com compra: o servidor não verifica a nota, e o efeito é o mesmo de a pessoa editar o produto. Se `provisional`, grava os campos informados e válidos e desliga `provisional`; valores iguais aos atuais também desligam a marca, sem erro; se não é provisório, 200 sem mudança. 200 com `ProductResponse`. 400 `product.invalid_unit` ou `product.invalid_category`; 404; 401.

`PUT /families/me/products/{id}` passa a gravar `provisional = false`.

## Dados

Migration `V25__product_provisional.sql`: `ALTER TABLE product ADD COLUMN provisional BOOLEAN NOT NULL DEFAULT FALSE, ADD COLUMN ai_tried BOOLEAN NOT NULL DEFAULT FALSE;` (`ai_tried` não sai na API). Produtos existentes ficam `false`. Tipo `Product` e `ProductRepository` (consultas, `create` com flag, `update` zerando) mudam em conjunto.

## Segurança

Todos os endpoints resolvem a família pelo usuário autenticado (`requireFamily`) e filtram por `family_id`, como o resto do catálogo. Para a IA vai só o nome do produto, sem outros dados (como na 037). Sem segredo novo: usa a chave que a 037 já tem.

## Componentes

- **Back-end:** `ProductService.quick` (trava a linha da família com `FOR UPDATE`, compara `NameKey` com `findByFamilyId`, cria ou devolve), `suggestCategory`, `complete`; `ProductController` com as três rotas e `ProductResponse` com `provisional`; `ProductRepository` com `updateIfProvisional`. O `DescriptionNormalizer` entra por injeção.
- **Front-end `services/product.ts`:** `quickCreateProduct`, `suggestProductCategory`, `completeProduct`; tipo `Product` com `provisional`.
- **`utils/quickProduct.ts`** (puro): `canQuickAdd(typed, options)` (chave do nome, tamanho 2 a 50, sem produto igual) e `initialCategory(name)` (usa `suggestCategory` da 034, senão "other").
- **`ShoppingList.tsx`:** `noResultAction` vira botão "Adicionar «nome»" e a opção aparece também com resultados parciais (Q2): `ProductSearchBox` ganha a prop `createOption?: { onCreate(nome), disabled?, describedBy? }` (o nome vem do texto digitado, validado por `canQuickAdd`), exibida após os resultados e ligada ao teclado como um resultado; ao criar, adiciona pelo `addShoppingListItem`, atualiza catálogo e lista como `pickProduct`, e dispara `suggestProductCategory` sem esperar. Sem sinal, desligado com a razão da 077. A caixa fica ativa com catálogo vazio.
- **`PurchaseFormFields.tsx`:** mesma opção; `onCreate` chama `quickCreateProduct` e escolhe o item, sem lista.
- **`ReceiptImport.tsx`:** `unitOf` e `withProduct` tratam produto `provisional` escolhido numa linha como tendo a unidade da linha (`equivalentUnit`): a primeira linha ligada define a unidade e as demais seguem a regra de unidade diferente já existente. Depois de salvar a compra com sucesso, para cada produto provisório ligado, chama `completeProduct` com essa unidade e a categoria de `suggestCategory` (034) sobre a descrição do primeiro item ligado (omitida se o dicionário não reconhecer); falhas são ignoradas. Atualiza o catálogo em memória.
- **i18n:** textos novos em `pt` e `en` (`product_search.quick_add`, `quick_adding`, `quick_failed`).

## Testes

- **Unidade (back-end):** `ProductService.quick` (cria, reaproveita por acento e maiúscula, nome curto ou longo, categoria inválida, duas chamadas seguidas sem duplicar); `suggestCategory` (aplica, ignora "other", ignora não provisório, segunda chamada não consulta a IA, falha da IA); `complete` (aplica só em provisório, desliga a marca); `update` desliga a marca.
- **Integração (back-end, PostgreSQL):** migration, isolamento entre famílias, duas chamadas `quick` concorrentes com o mesmo nome (201 e 200, mesmo `id`, um produto só); `complete` com valores iguais.
- **Unidade (front-end):** `canQuickAdd` e `initialCategory`.
- **Tela (Playwright):** opção com e sem resultado parcial e com nome igual; um toque põe na lista e limpa a caixa; sem sinal fica desligada; IA muda a categoria depois; atalho no registro de compra; provisório escolhido na revisão em kg vem com quantidade e preço e sem aviso; dois itens com unidades diferentes para o mesmo provisório (aviso no segundo); nota confirmada corrige unidade e categoria e não mexe no editado. Prints em 360 px da busca sem resultado e do item na lista.
