# Review notes: 036 Receipt Product Matching

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 99a162b

1. **Q5 refaz decisão do Product Vision** (solutions.md ProductMatcher "Resultado"; grill.md Q5; spec.md FR-003, US2 cenário 2, "Decisões de Escopo"). O Vision manda ligar por semelhança só com exatamente um produto totalmente coberto; com 2 ou mais, não liga e o item segue como produto novo com parecidos. A Q5 escolhia "o de mais palavras" ("Arroz" e "Arroz integral" ligava a "Arroz integral"). Alinhar ao Vision: remover "o mais específico" do FR-003, do ProductMatcher e da Q5; US2.2 passa a "não liga"; ajustar `ProductMatcherTest` e cenários. Mudar a regra exige mudar o Vision antes.

## 2026-12-13 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto: achado 1 aceito. Q5 alinhada ao Product Vision: só liga com exatamente um candidato totalmente coberto; 2+ candidatos não ligam e o item segue como produto novo com parecidos. Ajustados spec.md (Decisões de Escopo, FR-003, US2.2), solutions.md (ProductMatcher, `ProductMatcherTest`) e grill.md (Q5: A passa a ser a regra do Vision, "mais palavras" vira alternativa descartada). tasks.md não citava a regra.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 99a162b

Rodada 2. Achado 1 da rodada 1 resolvido: a ligação por semelhança só ocorre com exatamente um candidato totalmente coberto, como manda o Product Vision. Sem novos achados no checklist (dependências, segurança da V4, Solutions contra o código, cobertura das tasks T001 a T010, Grill Q1 a Q10).

## 2026-12-13 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 1844ea4

Rodada 1. A T010 (linha da 036 no `docs/product-vision.md`) ficou fora da revisão por ser doc de governança.

1. **`frontend/tests/receipt-import-integration.spec.ts:132-175`: o teste "links the same goods under another description by the barcode, without a new product" não prova o que diz.** O 2º rascunho é mock do navegador com `suggestedProduct` e `matchSource: 'gtin'` já preenchidos; o GTIN gravado na 1ª confirmação nunca é consultado pelo backend. Se `upsertGtins` ou `findSuggestionsByGtin` quebrassem, o teste continuaria verde. Saídas: stubar o `SefazClient` no perfil de teste e chamar o `POST /families/me/receipt-imports` real; ou chamar o endpoint real com `page.request` e usar a resposta como rascunho; ou renomear o teste e registrar no solutions.md que o ponta a ponta do GTIN fica no Java (`ReceiptImportIntegrationTest`, `PurchaseIntegrationTest`).

## 2026-12-13 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor: achado 1 aceito pela terceira saída. O teste foi renomeado para "confirms a draft already matched by barcode without a new product and rejects a repeated name" (a738f84), com comentário de que o GTIN ponta a ponta fica no Java (`ReceiptImportIntegrationTest`, `PurchaseIntegrationTest`). O solutions.md e a T009 registram a divergência: o rascunho segue simulado no Playwright porque o CI não alcança a SEFAZ.

## 2026-12-13 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: a738f84

Rodada 2. Achado 1 resolvido (teste renomeado, divergência registrada no solutions.md e na T009; GTIN ponta a ponta coberto no Java). Sem achados novos. A T010 (linha da 036 em `docs/product-vision.md`) segue pendente por ser doc de governança.

## 2026-12-13 · Revisor (agente)

Status: PASS · etapa: implementacao · commit: 77a6b65

Rodada 3, só o que mudou desde a738f84: merge do develop com a 027 e a 033 (nada da 036 alterado, só mocks de `shopping-list/suggestions` nos specs do cupom) e a migration da 036 renomeada de V4 para `V5__receipt_gtin_mapping.sql` sem mudar o conteúdo, porque a V4 ficou com a 027. Docs da 036 citam V5, linha da 036 na tabela de status do Product Vision e T010 marcada. Sem achados.
