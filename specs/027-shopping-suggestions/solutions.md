# Solutions: Feature 027 - Shopping Suggestions

**Feature Branch**: `feat/027-shopping-suggestions`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q7).

## Objetivo

Listar sugestões derivadas da despensa (026) e permitir dispensá-las. Backend (leitura, dispensa e migration `V4`) e frontend (seção "Suggested" em `ShoppingList.tsx`). Sem dependência nova.

## Contrato de API

Autenticado e com família, como `/families/me/**`; erros `{ "error": string, "code": string }`; sem autenticação 403; sem família 409.

### `GET /families/me/shopping-list/suggestions`

Sem parâmetros (parâmetro de consulta: 400). 200:

```json
[{ "productId": "uuid", "name": "Rice", "category": "pantry_staples", "unit": "quilograma",
   "reason": "running_low | out_of_stock" }]
```

Ordenado por `out_of_stock` antes de `running_low`, depois `name` e `productId`.

### `PUT /families/me/shopping-list/suggestions/{productId}/dismissal`

Sem corpo e sem query string (com qualquer um: 400). Cria ou substitui a dispensa do produto com a data de hoje. 204. Idempotente. `productId` inválido: 400; produto de outra família ou inexistente: 404 (sem expor outra família).

"Keep" usa `POST /families/me/shopping-list/items` da 012, sem mudança.

## Decisões Técnicas

### Dados

Migration `backend/src/main/resources/db/migration/V4__shopping_suggestion_dismissal.sql`:

```sql
CREATE TABLE IF NOT EXISTS shopping_suggestion_dismissal (
    family_id UUID NOT NULL, product_id UUID NOT NULL, dismissed_on DATE NOT NULL,
    CONSTRAINT pk_shopping_suggestion_dismissal PRIMARY KEY (family_id, product_id),
    CONSTRAINT fk_shopping_suggestion_dismissal_product FOREIGN KEY (family_id, product_id)
        REFERENCES product(family_id, id) ON DELETE CASCADE
);
```

### Regra

Novo `ShoppingSuggestionService` (pacote `shoppinglist`), com `Clock` America/Sao_Paulo, que reutiliza as linhas e o `PantryEstimator` da 026 (extrair de `PantryService` o agrupamento por produto, para os dois usarem o mesmo código; sem copiar a regra). Uma consulta agregada por família traz, por produto, as datas de compra distintas, o ajuste da despensa, a dispensa e a presença na lista (`LEFT JOIN`). Em Java, por produto:

1. Descarta se está na lista (qualquer status).
2. `estimate` da 026; descarta se `in_stock`.
3. Descarta se tem uma só data de compra e o ajuste vigente não é `ran_out`.
4. Descarta se existe dispensa com `dismissed_on > última data de compra` (compra de data igual ou posterior invalida a dispensa, Grill Q3). Dispensa com `dismissed_on <= última data` é ignorada.
5. `reason` = `estimate.status`.

O `PUT` valida o produto na família e faz upsert da dispensa.

### Frontend

`services/shoppingList.ts`: `fetchSuggestions()` e `dismissSuggestion(productId)`; `types/shoppingList.ts`: tipo e validador (rejeita `reason` desconhecido). `ShoppingList.tsx`: seção "Suggested" acima dos itens, com realce, nota "Suggested from your pantry. It can be wrong.", motivo em texto e cor, "Keep" (usa a adição existente, depois reconsulta lista e sugestões) e "Remove" (PUT, remove da tela só em sucesso). Falha de carga só afeta a seção. Recarregar sugestões também após o ciclo da 025 (`listVersion`). Alvos de 44 px, coluna única a 360 px.

## Validação

- **Backend unitário** (`ShoppingSuggestionServiceTest`, sem Spring, `Clock` fixo): cenários da US1 (acabando, sem estoque, em estoque, uma só data com e sem `ran_out`, na lista), dispensa vigente e invalidada por compra do mesmo dia ou posterior, "still_have" tirando a sugestão.
- **Backend integração** (Testcontainers): GET com compras reais; isolamento entre famílias; PUT feliz, repetido (204), 400, 404 e 403 sem sessão; `Keep` pela rota da 012 remove a sugestão; ciclo da 025 faz o produto voltar; produto excluído sem erro de chave; SC-003: com 500 produtos o GET executa número constante de instruções SQL (contador de `DataSource`), igual ao de 1 produto.
- **Playwright com mocks** (`shopping-suggestions.spec.ts`, 360 px): seção e motivos, ocultação sem sugestões, "Keep" e "Remove" (sucesso, falha, desconhecido), falha da seção sem esconder a lista, sem rolagem horizontal, alvos de 44 px. Atualizar os mocks da página da lista com a nova rota (`[]`).
- **Playwright com backend real** (`shopping-suggestions-integration.spec.ts`): criar produto e duas compras antigas por API, ver a sugestão, "Keep" e "Remove".

## Alternativas

- **Gravar sugestão como item da lista** (Grill Q2 B): descartada, escrita em leitura e regra nova no ciclo.
- **Campo `suggestions` no GET da lista** (Grill Q6 B): descartada, muda o contrato da 012.

## Riscos Técnicos

- **Sugestão errada por estimativa ruim**: aceita e avisada na tela; "Remove" corrige.
- **Refatoração de `PantryService`**: coberta pelos testes da 026, que devem continuar verdes.
- **Item removido da lista volta como sugestão**: comportamento decidido (Grill Q5).
