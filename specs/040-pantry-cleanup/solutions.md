# Solutions: Feature 040 - Pantry Cleanup

**Feature Branch**: `spec/040-pantry-cleanup`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q7).

## Objetivo

Esconder produtos da despensa por remoção da pessoa ou pela regra dos 3 intervalos, e aplicar a mesma visibilidade às sugestões (027) e às receitas (033). Uma migration, duas rotas e um aviso na tela.

## Contrato de API

Autenticação e erros como na 026 (403 sem sessão, 409 sem família).

### `PUT /families/me/pantry/products/{productId}/removal`

Sem corpo (corpo ou parâmetro de consulta: 400). Cria ou substitui a remoção do produto com o instante atual, tomado do banco: o upsert do `PantryRepository` grava `removed_at = CURRENT_TIMESTAMP`, a mesma fonte do `purchase.created_at` (DEFAULT), e não do `Clock` Java, para a comparação `purchasedAt > removedAt` não misturar relógios. Limite aceito: `CURRENT_TIMESTAMP` é o início da transação, então uma compra cuja transação começou antes da remoção e terminou depois fica com `created_at` anterior e não traz o produto de volta; a janela é de milissegundos e a próxima compra resolve. 204. `productId` inválido: 400; produto de outra família, inexistente ou sem compra: 404. Idempotente.

### `DELETE /families/me/pantry/products/{productId}/removal`

Desfaz: apaga a remoção. 204 (também se não existia). Mesmos 400 e 404.

### Rotas existentes

- `GET /families/me/pantry`: mesma forma, sem os produtos escondidos (remoção vigente ou regra automática). O desfazer faz um novo GET para recarregar a lista.
- `PUT .../adjustment`: produto escondido responde 404 como "sem compra".
- `GET /families/me/shopping-list/suggestions` (027) e `GET /families/me/recipes/suggestions` (033, via `PantryService.list`): sem os produtos escondidos.

## Decisões Técnicas

### Dados

`backend/src/main/resources/db/migration/V9__pantry_removal.sql`:

```sql
CREATE TABLE IF NOT EXISTS pantry_removal (
    family_id UUID NOT NULL, product_id UUID NOT NULL, removed_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT pk_pantry_removal PRIMARY KEY (family_id, product_id),
    CONSTRAINT fk_pantry_removal_product FOREIGN KEY (family_id, product_id)
        REFERENCES product(family_id, id) ON DELETE CASCADE
);

ALTER TABLE purchase ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP;
```

A tabela `purchase` não tem `created_at` (V1). A coluna nova é preenchida pelo `DEFAULT`: o `INSERT` de `PurchaseRepository` lista as colunas e não precisa mudar (compra manual e cupom usam o mesmo). Compras existentes recebem o instante da migration, o que é seguro porque ainda não há remoções. O `UPDATE` da compra (020) só altera `purchase_date` e `store_id`, então não muda `created_at` (K2 do Grill).

### Visibilidade (Q2, Q3, Q6)

- `PantryRepository.Row` ganha `removedAt` e `purchasedAt` (`LEFT JOIN pantry_removal`; no subselect de datas, `MAX(pu.created_at)` por produto e data), na consulta base e na de `ShoppingSuggestionRepository`, mesmo número de consultas.
- `PantryEstimator` ganha `isHidden(dates, adjustment, removedAt, lastRegisteredAt, today)` e `PantryGroups.Group.hidden(today)`, a única regra de visibilidade:
  1. `removedAt != null` e nenhuma compra do produto com `purchasedAt > removedAt` (usa o maior `purchasedAt` do grupo): escondido, mesmo que a última compra seja de hoje ou de data futura.
  2. Senão, estimativa da 026 igual a `out_of_stock` e `dias > 3 * interval`, com `dias` a partir da referência da 026 (com `ran_out` vigente, da última compra). Comparação em inteiros.
- `PantryService.items`, `ShoppingSuggestionService.list` e (via `PantryService.list`) `RecipeService` pulam os grupos escondidos. A 027 pula antes de qualquer outra regra; `adjust` e a remoção usam `findRows` e `hidden` para o 404 só no ajuste (a remoção aceita produto já escondido).
- `PantryRepository.saveRemoval` (upsert) e `deleteRemoval`; `PantryController` ganha as duas rotas.

### Frontend

`services/pantry.ts`: `removeFromPantry(productId)` e `undoPantryRemoval(productId)` (204 = ok; 404: "This product is no longer in the pantry."). `PantryPage`: botão "More" por cartão (padrão do `ShoppingList`, `aria-label="More actions for <nome>"`, Escape fecha) com "Remove" (`aria-label="Remove <nome> from pantry"`); ao remover, tira o item da lista e mostra `role="status"` "Removed <nome>" com "Undo" por 8 s ou até a próxima ação; "Undo" chama o `DELETE` e recarrega a lista. Falha em qualquer chamada mantém o estado e mostra a mensagem. Mesmos componentes de `Visual.tsx`.

## Interface

Textos em inglês: "More", "Remove", "Removed <nome>", "Undo". Sem gesto de deslizar (Grill Q1). Contadores e "Showing M of N" só contam os visíveis.

## Validação

- **Unitários Java** (`PantryEstimatorTest`): limites 90 e 91 dias (uma compra), intervalo de 10 dias (30 e 31), "Still have" reiniciando a contagem, "Ran out" contando da última compra, remoção com última compra hoje e com última compra futura (continua escondido), compra registrada depois da remoção (volta, inclusive com data antiga), status diferente de "sem estoque" nunca escondido.
- **Integração Java** (os casos "registrada antes/depois da remoção" ajustam `purchase.created_at` ou `pantry_removal.removed_at` por `jdbc.update`, nunca por espera): compra criada (manual e por cupom) preenche `created_at` e a edição (020) não o altera; remover e desfazer (204, idempotência, 400, 404 de outra família e sem compra, 403 sem sessão); produto some do GET, das sugestões e das receitas e volta com compra registrada depois (de hoje ou de data antiga); compra registrada antes da remoção não traz; remover produto comprado hoje e com compra futura; catálogo e compras intactos; produto escondido pela regra some; a contagem de consultas SQL do GET segue constante (SC-002); `ON DELETE CASCADE` ao excluir o produto.
- **Playwright com mocks** (360 px, `pantry-cleanup.spec.ts`): menu, remover, aviso e "Undo", falha de remover e de desfazer, aviso some em 8 s, contadores, sem rolagem horizontal, alvos de 44 px.
- **Playwright com backend real** (`pantry-cleanup-integration.spec.ts`): produto com compras, remover, sumir da despensa e das sugestões, desfazer.

## Alternativas

- **Reaproveitar `pantry_adjustment`** ou **coluna em `product`:** descartadas (Grill Q4).
- **Guardar a visibilidade já calculada:** exigiria recalcular a cada compra e edição (Grill 026 Q6).

## Riscos Técnicos

- **Mudança no `Row`:** usado pelas duas consultas; testes de 026 e 027 só ganham o campo novo.
- **Regra duplicada:** evitada com `hidden` única em `PantryGroups` (Q6).
