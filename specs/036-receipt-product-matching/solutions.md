# Solutions: Feature 036 - Receipt Product Matching

**Feature Branch**: `spec/036-receipt-product-matching`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q10).

## Objetivo

Ligar cada item do cupom a um produto existente antes da revisão abrir, guardar a ligação por descrição e por GTIN ao confirmar, e impedir nomes repetidos. O reconhecimento roda no backend ao montar o rascunho; o frontend mostra a origem, deixa trocar e resolve nomes iguais sem ação por item. Sem dependência nova nem extensão do PostgreSQL.

## Contrato de API

Todo o contrato desta feature fica aqui. Erros e autenticação seguem a 017 e a 014.

### `POST /families/me/receipt-imports` (rascunho)

Corpo e erros sem mudança. Cada elemento de `items` ganha dois campos, sempre presentes:

| Campo | Tipo | Regra |
|---|---|---|
| `gtin` | string ou `null` | GTIN válido do item em 14 dígitos (Q3); `null` sem código, código ilegível ou que não é GTIN |
| `matchSource` | `"description"`, `"gtin"`, `"similarity"` ou `null` | origem da ligação; `null` quando não há `suggestedProduct` |

`suggestedProduct` mantém a forma da 017 (`id`, `name`, `category`, `unit`) e agora também vem preenchido pelas origens `gtin` e `similarity`. Resposta com `matchSource` fora dos valores acima é tratada pelo frontend como rascunho inválido.

### `POST /families/me/purchases` (confirmação)

Cada item ganha o campo opcional `receiptGtin` (string de 8 a 14 dígitos). Regras:

- Valor que não é GTIN válido (Q3) ou campo não textual: `400` "Dados de compra inválidos.", como qualquer campo inválido da 017. O frontend só envia o `gtin` recebido do rascunho.
- Na mesma transação da compra, para cada item com `receiptGtin`, o GTIN (em 14 dígitos) é associado ao produto do item; GTIN repetido na compra vale a última linha; GTIN já associado a outro produto da família passa a apontar para o produto novo (Q8).
- **Nome único (Q6):** se algum `newProducts[].name` tiver, depois de remover acentos, passar para minúsculas e unir espaços repetidos, o mesmo valor que o nome de um produto da família ou de outro `newProducts` da mesma compra, a compra é recusada por inteiro, sem gravar nada, com a recusa de regra de negócio da 017 ("Já existe um produto com este nome."). Não afeta `POST /families/me/products` nem a edição do catálogo.

## Decisões Técnicas

### Banco (migration V4)

`V4__receipt_gtin_mapping.sql`, idempotente como as anteriores:

```sql
CREATE TABLE IF NOT EXISTS receipt_gtin_mapping (
    family_id UUID NOT NULL,
    gtin CHAR(14) NOT NULL,
    product_id UUID NOT NULL,
    CONSTRAINT pk_receipt_gtin_mapping PRIMARY KEY (family_id, gtin),
    CONSTRAINT ck_receipt_gtin_mapping_gtin CHECK (gtin ~ '^[0-9]{14}$'),
    CONSTRAINT fk_receipt_gtin_mapping_product_family FOREIGN KEY (family_id, product_id)
        REFERENCES product(family_id, id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_receipt_gtin_mapping_product ON receipt_gtin_mapping(family_id, product_id);
```

Excluir um produto leva as associações junto (como `receipt_description_mapping`). Sem unicidade de nome no banco (Grill Q6).

### GTIN

Classe `Gtin` em `receipt`: `static Optional<String> normalize(String raw)`. Tira espaços; exige só dígitos, comprimento 8, 12, 13 ou 14; dígito verificador GS1 (pesos 3 e 1 da direita para a esquerda sobre os dígitos antes do último); recusa tudo zero e 8 ou 13 dígitos começando em 2; devolve com zeros à esquerda até 14.

### Parser

`SefazSpReceiptParser.Item` ganha `code` (String, possivelmente vazio). Lê `span.RCod`, extrai os dígitos depois de "Código:"; qualquer falha vira vazio e nunca invalida a página (FR-007). O restante do "tudo ou nada" não muda.

### Reconhecimento no rascunho

`ReceiptImportService.draft`, por item, nesta ordem (Q1):

1. Descrição normalizada em `receipt_description_mapping` (já existe) → `matchSource = description`.
2. `Gtin.normalize(code)` em `receipt_gtin_mapping` (consulta única com todos os GTINs do cupom, método novo em `ReceiptMappingRepository`) → `gtin`.
3. `ProductMatcher.match(description, produtos da família)` → `similarity`. Os produtos vêm de `ProductRepository.findByFamilyId`, lidos uma vez por rascunho.

O `gtin` do item é sempre devolvido quando válido, mesmo ligado por descrição, para a confirmação associá-lo.

### ProductMatcher (Q4, Q5)

Classe pura em `receipt`:

- **Palavras que contam:** NFD, remove marcas combinantes, maiúsculas, quebra por `[^\p{L}\p{N}]+`, descarta palavras com dígito ou com menos de 3 caracteres, `Set`. Mesma regra de `significantWords` da 034.
- **Casamento:** palavra `n` do nome casa com `d` da descrição se `d == n`; ou `d.length >= 3` e `n.startsWith(d)`; ou `n.length >= 3`, `d.startsWith(n)` e `d.length - n.length <= 2`.
- **Candidato:** produto com pelo menos uma palavra que conta e todas casadas.
- **Resultado:** se houver exatamente um candidato, é o produto ligado; com dois ou mais, nenhum (o item segue como produto novo com parecidos).

### Nome único

- **Backend:** `PurchaseService.create` calcula a chave do nome (`NameKey.of`: NFD sem marcas, minúsculas, espaços unidos e aparados) dos produtos da família (`ProductService.list`) e dos `newProducts` e recusa repetição antes de qualquer gravação.
- **Frontend:** `nameKey` equivalente em `services/receiptSuggestions.ts` (função pura, testada com os mesmos casos do Java). Em `startReview`, depois de as ligações do servidor serem aplicadas, cada grupo ainda sem produto cujo nome sugerido tenha a chave de um produto existente é ligado a ele (como `applySimilar`, `suggested = true`, origem local `name`); se a chave for a de um grupo anterior, usa o produto novo desse grupo. Entre produtos existentes de mesma chave vale o primeiro por nome. Na confirmação, `validAuto` falha se o nome editado repetir a chave de um produto existente ou de outro produto novo usado, com o campo destacado e a mensagem "A product named this already exists.".

### Frontend

- `types/receipt.ts` e `services/receipt.ts`: `gtin` e `matchSource` no item, validados em `isSuggestedProduct`/leitura do rascunho; `ReceiptImportService` não devolve campos além dos listados.
- `ImportedPurchaseInput` e o corpo enviado: `receiptGtin` por item quando o item tem `gtin`.
- `Line` ganha `gtin` e `matchSource`. `startReview` passa a usar `suggestedProduct` de qualquer origem; o selo depende da origem: description "Product from a previous import" (texto atual), gtin "Matched by barcode", similarity "Matched by similar name", name "Same name as existing product". O selo some quando a pessoa troca o produto (`withProduct` já zera `suggested`).
- A troca usa o `select` de produto da 017, sem componente novo.

## Interface

Textos em inglês. O selo é o `receipt-badge` já usado. Mensagem de nome repetido no campo de nome do produto novo, com o `aria-invalid` da 034. A 360 px o selo quebra linha, sem rolagem horizontal.

## Validação

- **Unitários Java:** `GtinTest` (8, 12, 13, 14 dígitos válidos, dígito errado, prefixo 2, tudo zero, não numérico, normalização a 14); `ProductMatcherTest` (os cenários da US2, plural, abreviação por prefixo, dois candidatos (não liga), nome só de palavras curtas); `SefazSpReceiptParserTest` (código lido, ausente e ilegível); `NameKeyTest`.
- **Integração Java:** `ReceiptImportIntegrationTest` (ordem descrição, GTIN, semelhança; GTIN de outra família não liga; `gtin` devolvido); `PurchaseIntegrationTest` (associa descrição e GTIN na transação; GTIN reapontado; `receiptGtin` inválido recusado; nome repetido da família e entre `newProducts` recusa tudo sem gravar; criar produto pelo cadastro manual continua aceitando nome repetido); `ProductSchemaIntegrationTest` ou equivalente cobre V4 (chave, `CHECK`, cascata ao excluir produto).
- **Fixture:** `sefaz-sp-nfce.html` passa a ter GTINs válidos e um código de prefixo 2 (K3); testes da 017 ajustados sem mudar o que verificam.
- **Unitários frontend** (`receipt-suggestions.spec.ts`): `nameKey`.
- **Playwright com mocks** (360 px), `frontend/tests/receipt-product-matching.spec.ts`: selos das quatro origens; troca de produto e de ligação para "Create new product..."; `receiptGtin` no corpo; grupo com nome igual ao de produto existente ligado a ele; dois grupos de mesmo nome com um único `newProducts`; nome editado repetido destacado e envio bloqueado; cupom de 200 itens com ligações automáticas confirmado sem ação por item; sem rolagem horizontal.
- **Playwright com backend real** (`receipt-import-integration.spec.ts`): o rascunho continua simulado no navegador (sem stub do `SefazClient`); o teste confirma um rascunho já ligado por GTIN sem criar produto novo e o backend recusa nome repetido. O GTIN ponta a ponta (gravar na confirmação e consultar no rascunho) fica no Java: `ReceiptImportIntegrationTest` e `PurchaseIntegrationTest`.

## Alternativas

- **Semelhança no navegador:** descartada (Grill Q1).
- **Índice único de nome no banco:** descartada (Grill Q6).
- **Servidor guardar o rascunho:** descartada (Grill Q9).
- **Biblioteca de busca aproximada ou `pg_trgm`:** proibida pelo guardrail.

## Riscos Técnicos

- **Leitura do código (K1):** markup real pode diferir; o resultado é o GTIN ausente, sem erro.
- **Ligação errada (K2):** selo e troca na revisão.
- **Concorrência:** duas confirmações simultâneas com o mesmo nome novo podem passar pela checagem; aceito, sem índice (família de duas pessoas), e a próxima importação já liga por nome.
- **Testes da 017/034/035:** os que esperam produto novo para uma descrição que agora liga por semelhança ou nome mudam de expectativa, sem mudar o que verificam.
