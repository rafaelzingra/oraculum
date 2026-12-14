# Solutions: Feature 026 - Estimated Pantry

**Feature Branch**: `feat/026-estimated-pantry`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q7).

## Objetivo

Substituir o módulo `pantry` da 015 por um que estima o status por produto a partir das compras, com ajuste manual. Backend (leitura agregada e uma tabela de ajustes) e frontend (nova `PantryPage`).

## Contrato de API

Todos exigem autenticação e família (como as demais rotas `/families/me/**`; o `SecurityConfig` já cobre `/families/me/pantry/**`). Erros: `{ "error": string, "code": string }` no padrão da 015. Sem autenticação: 403 (padrão do `SecurityConfig`, como nas demais rotas); sem família: 409.

### `GET /families/me/pantry`

Sem parâmetros (parâmetro de consulta: 400). 200:

```json
[{ "productId": "uuid", "name": "Rice", "category": "pantry_staples", "unit": "quilograma",
   "status": "in_stock | running_low | out_of_stock",
   "adjusted": false, "lastPurchaseDate": "2026-12-01" }]
```

Só produtos da família com pelo menos um item de compra, ordenados por `name` e `productId`. `adjusted` é `true` quando o status vem de um ajuste vigente. Não expõe intervalo nem razão.

### `PUT /families/me/pantry/products/{productId}/adjustment`

Corpo exato `{ "action": "ran_out" | "still_have" }` (campo extra, ausente ou inválido: 400). Cria ou substitui o ajuste do produto, com data de hoje (America/Sao_Paulo). Responde 200 com o item na forma do GET. `productId` inválido: 400; produto de outra família, inexistente ou sem compra: 404 (sem expor dados de outra família).

## Decisões Técnicas

### Dados

`pantry_entry` e seu índice saem: `DROP TABLE IF EXISTS pantry_entry` na migration `backend/src/main/resources/db/migration/V3__estimated_pantry.sql` (Grill Q5; Flyway, Feature 022: o `schema.sql` deixou de existir). Nos testes de schema, `TestMigrations.reinitialize` passou a reaplicar todas as migrations, e não só a V1, que recriaria `pantry_entry` (ver Solutions da 022). Nova tabela, na mesma migration:

```sql
CREATE TABLE IF NOT EXISTS pantry_adjustment (
    family_id UUID NOT NULL, product_id UUID NOT NULL,
    action VARCHAR(16) NOT NULL, adjusted_on DATE NOT NULL,
    CONSTRAINT pk_pantry_adjustment PRIMARY KEY (family_id, product_id),
    CONSTRAINT ck_pantry_adjustment_action CHECK (action IN ('ran_out', 'still_have')),
    CONSTRAINT fk_pantry_adjustment_product FOREIGN KEY (family_id, product_id)
        REFERENCES product(family_id, id) ON DELETE CASCADE
);
```

A tabela de entradas deixa de ser consultada pelo `ProductRepository` na mesma entrega.

### Estimativa

Consulta única: `SELECT DISTINCT product_id, purchase_date` dos itens de compra da família, com `product` e o ajuste (`LEFT JOIN`). Em Java, `PantryEstimator` (classe pura, sem Spring, `LocalDate today` por parâmetro) recebe as datas ordenadas de um produto e o ajuste, e devolve `status` e `adjusted`:

1. `last` = maior data de compra. Intervalos = diferenças em dias entre datas consecutivas, últimos 5. `interval` = mediana (par: média dos dois centrais, arredondada para cima), no mínimo 1; sem intervalos, 30.
2. Ajuste vigente: existe e `adjusted_on > last`. Compra com data igual ou maior que `adjusted_on` o invalida (Grill Q3: comprar no mesmo dia do "Ran out" volta à estimativa).
3. Vigente `ran_out`: `out_of_stock`, `adjusted=true`. Vigente `still_have`: referência = `adjusted_on`, status calculado e calculado normalmente a partir dessa referência (começa em `in_stock`) com `adjusted=true`. Sem ajuste vigente: referência = `last`, `adjusted=false`.
4. `razão = max(0, today - referência) / interval`: `< 0,75` `in_stock`; `< 1,25` `running_low`; senão `out_of_stock`. Comparar em inteiros (`dias*4 < interval*3`, `dias*4 < interval*5`) para não depender de ponto flutuante.

`PantryService` mantém `Clock` (zona America/Sao_Paulo) para os testes fixarem a data.

### Remoções (Grill Q5, FR-007)

Backend: `PantryController` (rotas de entradas), `PantryDtos`, `PantryRepository`, `PantryService` e testes da 015 (`PantryIntegrationTest`, `PantrySchemaIntegrationTest`, `PantryServiceTest`) são reescritos para o novo módulo. `ProductRepository`/`ProductService`: remover `hasPantryEntries`, o uso `pantry` em `usage` e o bloqueio de troca de unidade; ajustar `CatalogDelete/Edit` testes e `CatalogIntegrationSupport`. Frontend: `services/pantry.ts`, `types/pantry.ts`, `PantryPage.tsx` reescritos; remover `pantry-create`, `pantry-history` e `pantry-summary` specs e a mensagem de unidade em `services/catalog.ts`; ajustar os testes que mockam `/families/me/pantry` (valor `[]` continua válido) e os que verificam "the pantry" no uso do produto.

### Frontend

`PantryPage`: carrega `GET /pantry`, mostra o aviso de estimativa, os contadores (Products, Running low, Out of stock), os filtros ("All", "Running low", "Out of stock") e os cartões (nome, categoria, unidade, status em texto e cor, "Last purchase <data>", selo "Adjusted manually"). Cada cartão tem "Ran out" e "Still have". O ajuste usa o PUT, atualiza só o item devolvido, e em erro mantém o estado e mostra a mensagem. Estados de carregamento, vazio e erro distintos. Segue `ui-guidelines.md` e os componentes de `Visual.tsx`; cartões em coluna única a 360 px, alvos de 44 px.

## Validação

- **Backend unitário** (`PantryEstimatorTest`, sem Spring): cenários da US1 (0,9, 1,3, produto com uma compra aos 22, 23, 37 e 38 dias), mediana par e ímpar, mesmo dia, data futura, ajuste vigente e invalidado por compra posterior ou do mesmo dia do ajuste, "ainda tenho" reiniciando a contagem.
- **Backend integração** (Testcontainers como nas demais): GET com compras reais; isolamento entre famílias; edição e exclusão de compra refletidas; PUT feliz, substituição, 400, 404 e 403 sem sessão; produto excluído sem erro de chave; `pantry_entry` inexistente no schema; consulta agregada (SC-003): com 500 produtos com compras, o GET conta as instruções SQL executadas (Hibernate `Statistics` ou `DataSource` com contador) e confirma que o número é constante, igual ao de 1 produto, e não cresce com os produtos.
- **Playwright com mocks** (360 px, `pantry-estimated.spec.ts`): lista, contadores, filtros e "Showing M of N products", vazio, falha, "Ran out" e "Still have", falha do ajuste, sem rolagem horizontal, alvos de 44 px.
- **Playwright com backend real** (`pantry-estimated-integration.spec.ts`): criar produto e duas compras por API, conferir o status e ajustar.

## Alternativas

- **Guardar o estoque estimado em tabela:** precisaria de recálculo a cada edição de compra (020). Descartada (Grill Q6).
- **Calcular no navegador:** baixa o histórico inteiro e a 027 repetiria a regra. Descartada (Grill Q6).

## Riscos Técnicos

- **Estimativa errada com poucas compras:** aceita e avisada na tela.
- **Remoção da 015:** quebra testes que citam a despensa; ajustados na T002 (catálogo) e na T003 (módulo da despensa). O `DROP TABLE` apaga entradas manuais antigas, decisão do Grill Q5.
- **Dia do servidor:** fixado em America/Sao_Paulo e testado com `Clock`.
