# Solutions: Feature 064 - Recurring Product Suggestions

**Feature Branch**: `spec/064-recurring-product-suggestions`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Estende a 027: o backend ganha a regra de "compra sempre" no `ShoppingSuggestionService` e uma migration; o frontend ganha o valor de razão `recurring`, "Manter todas" e o texto novo. Sem dependência nova.

## Contrato de API

`GET /families/me/shopping-list/suggestions` (027) mantém o formato; `reason` ganha o valor `recurring`:

```json
[{ "productId": "uuid", "name": "Rice", "category": "pantry_staples", "unit": "quilograma",
   "reason": "running_low | out_of_stock | recurring" }]
```

Ordem: `out_of_stock`, `running_low`, `recurring`; cada grupo por `name` e `productId` (Q6). `PUT .../suggestions/{productId}/dismissal` e "Keep" (`POST` da 012) não mudam de contrato.

## Decisões Técnicas

### Dados

Migration `V22__recurring_suggestions.sql`:

```sql
ALTER TABLE shopping_suggestion_dismissal ADD COLUMN IF NOT EXISTS dismissed_at TIMESTAMPTZ;
CREATE TABLE IF NOT EXISTS shopping_list_cycle (
    family_id UUID NOT NULL PRIMARY KEY REFERENCES family(id) ON DELETE CASCADE,
    finished_at TIMESTAMPTZ NOT NULL
);
```

- A FK de `shopping_list_cycle` é `ON DELETE CASCADE`, para a exclusão de família (e os testes que a limpam) não depender de limpar o marcador.
- `saveDismissal` grava também `dismissed_at = now()`.
- `ShoppingListRepository.finishCycle` faz upsert de `finished_at = now()` em `shopping_list_cycle`. `PurchaseService` já chama `finishCycle` ao registrar compra, então um só marcador cobre os dois casos (Q1, Q2).

### Regra

A consulta da 027 passa a trazer também `shopping_list_cycle.finished_at` (`LEFT JOIN`) e `shopping_suggestion_dismissal.dismissed_at`; continua uma consulta por família. Em Java, por produto, depois dos descartes já existentes "está na lista" e "oculto pela 040":

1. `recurring` = `dates.size() >= 3` e, nas três últimas datas distintas, cada intervalo entre uma e a próxima é de no máximo 45 dias.
2. **Produto recorrente**: estima a despensa. Descarta se há dispensa vigente: `dismissed_at` posterior a `finished_at` (ou sem finalização); dispensa sem `dismissed_at` segue a regra por data da 027 (Q7). Descarta se há `still_have` vigente: ajuste posterior à última compra e `adjusted_on` estritamente depois da data de `finished_at` em America/Sao_Paulo, ou sem finalização (Q3). `reason` = status da estimativa; se for `in_stock`, `reason` = `recurring`.
3. **Produto não recorrente**: passos 3 a 5 da 027, sem mudança. Os avisos de estoque dependem só deles.

`PantryEstimator` e a regra da despensa não mudam. A constante dos 45 dias e a verificação ficam em método estático testável do serviço.

### Frontend

- `types/shoppingList.ts`: validador aceita `recurring`.
- `services/notifications.ts`: `buildNotifications` ignora sugestão com `reason === 'recurring'` (FR-004).
- `ShoppingList.tsx`: botão "Manter todas" no cabeçalho de "Sugeridos" com duas ou mais sugestões; usa `addShoppingListItem` em sequência, desabilita a seção enquanto roda, ao final reconsulta lista e sugestões e mostra a mensagem de erro se alguma falhar (Q4). `shopping.suggested_hint` muda (Q8); novas chaves `shopping.keep_all` e `shopping.keep_all_aria` em pt e en.

## Validação

- **Backend unitário** (`ShoppingSuggestionServiceTest`, `Clock` fixo): três compras com intervalos 45/46 dias; duas compras; mesmo dia conta uma; produto em estoque vira `recurring`; acabando mantém a razão de estoque; na lista; oculto pela 040; dispensa vigente e expirada por finalização; dispensa sem `dismissed_at`; `still_have` vigente e expirado; ordem; produto não recorrente igual à 027.
- **Backend integração** (Testcontainers): GET com compras reais; PUT e finalização (`POST /finish`) fazendo a sugestão voltar; registro de compra fazendo voltar; isolamento entre famílias; SC-002: número constante de instruções SQL com 500 produtos; testes da 027 verdes.
- **Playwright com mocks** (360 px): seção com `recurring`, "Manter todas" (sucesso, falha parcial, ausente com uma sugestão), texto novo, sem aviso no sino para `recurring`, sem rolagem horizontal, alvo de 44 px. Atualizar os mocks da 027 e 047 afetados.
- **Playwright com backend real**: três compras por API, ver a sugestão, remover, finalizar a lista e ver voltar.

## Alternativas

- **Flag de produto recorrente no banco**: descartada, estado derivado que envelhece; o cálculo por leitura é barato (mesma consulta).
- **Endpoint de "Manter todas"**: descartada (Q4).

## Riscos Técnicos

- **Regressão na 027**: coberta pelos testes dela, que devem continuar verdes.
- **`finishCycle` sem família no marcador**: o upsert cria a linha na primeira finalização; sem linha, nada foi finalizado.
