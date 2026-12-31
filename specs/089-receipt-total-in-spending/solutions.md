# Solutions: Feature 089 - Receipt Total in Spending

**Feature Branch**: `spec/089-receipt-total-in-spending`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Uma coluna anulável `purchase.receipt_total` guarda o valor pago da nota. O backend passa a derivar o `total` da compra de `receipt_total` (se houver) ou dos itens, e expõe a diferença. O front usa o `total` do backend no lugar de somar itens, e Análises ganha a linha final de diferença. O rascunho da nota traz o total já resolvido (lido ou soma dos itens, Grill Q5). Reaproveita a leitura da 017, o `PurchaseResponse` da 020 e o `buildInsights` da 070. Descartado: ratear o desconto nas categorias (Grill Q2).

## Contrato de API

Cabeçalhos e erros como nas features 017 e 020. Valores monetários são texto com 2 casas.

- **`POST /families/me/receipt-imports`** (rascunho): a resposta ganha `receiptTotal` (texto, sempre presente), `totalSource` (`"receipt"` se lido da página, `"items"` se soma de todos os itens) e `completable` (`true` só se existe ao menos uma compra da família com a chave e sem `receipt_total`, mesma regra do endpoint).
- **`POST /families/me/purchases`**: campo opcional `receiptTotal` (texto decimal de 0.00 a 99999999.99, até 2 casas). Exige `accessKey` junto; sem ele, ou com formato inválido, `400 purchase.invalid`. Sem o campo, nada muda.
- **`PUT /families/me/purchases/{id}`**: corpo inalterado (campo novo é recusado como hoje); preserva `receipt_total`.
- **`PUT /families/me/purchases/by-access-key/{accessKey}/receipt-total`**: corpo `{ "receiptTotal": "100.00" }`. `200` com a `PurchaseResponse`; `400 purchase.invalid` (chave ou valor inválidos, campos extras); `404 purchase.not_found` (nenhuma compra da família com a chave); `409 purchase.receipt_total_set` (todas as compras com a chave já têm total). Chave repetida (Grill Q8): completa a compra mais antiga sem total (`ORDER BY purchase_date, id`). Autenticação e família como as demais rotas de compra.
- **`PurchaseResponse`** (criação, edição, listagem): ganha `receiptTotal` (texto ou `null`) e `undetailed` (texto com sinal, `"0.00"` sem `receiptTotal`). `total` passa a ser `receiptTotal` ou a soma dos itens (R1); `undetailed = total - soma dos itens`. `itemCount` inalterado.
- Mensagens novas `purchase.receipt_total_set` em `messages_pt` e `messages_en`.

## Dados

Migração `V26__purchase_receipt_total.sql`: `ALTER TABLE purchase ADD COLUMN IF NOT EXISTS receipt_total NUMERIC(10,2)` com `CHECK (receipt_total IS NULL OR (receipt_total >= 0 AND receipt_total <= 99999999.99))`. Sem preenchimento das linhas antigas (Grill Q4). A exclusão da compra já remove a linha inteira.

## Segurança

Toda consulta e gravação usa `family_id` (como `existsAccessKey` e `lockPurchase`); a rota por chave de acesso busca `WHERE family_id = ? AND access_key = ?`, então nunca alcança compra de outra família. O endpoint completa com `FOR UPDATE` para não haver corrida entre dois cliques. O valor é validado em formato e faixa; nada sensível novo é guardado nem registrado em log.

## Componentes

- **`SefazSpReceiptParser`**: `Receipt` ganha `paidTotal` (texto ou nulo). Procura o rótulo "Valor a pagar" (texto, acentos e `R$` tolerados) no bloco de totais e lê o número com a mesma regra de `number()`; qualquer falha vira nulo e nunca lança (R5).
- **`ReceiptImportService.draft`**: `receiptTotal` = `paidTotal` ou a soma de todos os itens lidos (arredondamento por item, igual ao total da 020); `totalSource`; `completable` via novo `PurchaseRepository.receiptTotalMissing(family, accessKey)`. Item removido na revisão não afeta o rascunho (a soma é de todos os itens).
- **`PurchaseRepository` / `PurchaseService` / `PurchaseController`**: `insertPurchase` grava `receipt_total`; `list` o devolve; método novo `findByAccessKey(family, accessKey)` devolve as compras da chave sem total, mais antiga primeiro (hoje só existem `existsAccessKey` e `lockPurchase`); novo `completeReceiptTotal(user, accessKey, total)` transacional que bloqueia (`FOR UPDATE`) a compra escolhida pela regra do Q8; `update` não toca na coluna. `PurchaseResponse` calcula `total` e `undetailed` num só lugar.
- **Front, tipos e serviços** (`types/purchase.ts`, `types/receipt.ts`, `services/purchase.ts`, `services/receipt.ts`): campos novos validados (`receiptTotal`, `totalSource`, `completable`, `undetailed`); `ImportedPurchaseInput.receiptTotal`; função `completeReceiptTotal(accessKey, total)`.
- **`services/insights.ts`**: `purchaseCents` lê `purchase.total` (centavos exatos); `itemCents` segue para categorias, produtos e "acima do habitual". Novo `undetailedCents` no `Insights` = soma de `undetailed` do mês. Total do mês, comparação, média, seis meses, valor por compra e mercado passam a usar o total da compra via `purchaseCents`. Painel (`dashboard.ts`) herda o resultado.
- **`InsightsBlocks.tsx`**: a lista de categorias recebe a linha final "Não detalhado" (`undetailedCents > 0`) ou "Desconto da nota" (`< 0`), sem variação; mesmo estilo das demais linhas, valor negativo com sinal. Textos em `i18n/{pt,en}` (`insights.undetailed`, `insights.receipt_discount`).
- **`ReceiptImport.tsx`**: abaixo do resumo (080), linha "Total da nota: R$ X" (ou "Total (soma dos itens da nota)") e "Sem detalhe: R$ Y" / "Desconto da nota: R$ Y", calculada ao vivo com os itens atuais da revisão (mesmo cálculo de centavos do resumo). Na confirmação envia `receiptTotal` do rascunho. Com `completable`, mostra o botão "Guardar total da nota" ao lado do aviso de nota já importada; erro mostra mensagem e permite tentar de novo; sucesso confirma e não cria compra.
- **Edição da compra** (`PurchaseFormFields`/`PurchaseList`): quando `receiptTotal` existe, mostra "Total da nota: R$ X" informativo; o total exibido nas listas é o `total` do backend.

## Testes

- **Parser (unidade):** valor a pagar presente, ausente, com milhar e vírgula, e malformado (nulo, sem lançar); o fixture do `SefazStub` ganha o campo.
- **Backend (integração):** criar com e sem `receiptTotal` (valores, `total`, `undetailed`); `receiptTotal` sem `accessKey`, negativo, acima da faixa, com 3 casas: `400`; listar; editar preserva o total; endpoint por chave: `200`, `404` (chave inexistente e de outra família), `409` (todas já têm), `400`; duas compras com a mesma chave (completa a mais antiga sem total, a segunda chamada completa a outra, a terceira dá `409`, e `completable` acompanha); nenhuma compra criada ao completar; rascunho com fallback e `completable`; compra sem `receiptTotal` com `total` idêntico ao de antes. Migração `V26` e Checkstyle.
- **Insights (unidade, Vitest):** mês com nota de total maior que os itens, com desconto, com compra manual e mista; total do mês = categorias + linha final; comparação, média, seis meses, valor por compra e mercado usam o total; sem diferença não há linha.
- **Tela (Playwright):** revisão com item removido (total fixo, "Sem detalhe" sobe), nota sem total lido (rótulo de soma), nota já importada completável (botão, sem compra nova) e já completa (sem botão); Análises e Painel com e sem item removido; sem rolagem lateral a 360 e 1440 px; prints no PR. Paridade pt/en, `no-literal-text`, `tsc` e lint.
- Ajustar, sem enfraquecer, os specs que montam `Purchase` ou o rascunho (`receipt-*`, `insights-*`, `dashboard-*`, `purchase-management-*`) para os campos novos.
