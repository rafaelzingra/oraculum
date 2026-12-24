# Review notes: 075 Product Search Box

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 951aab4

Rodada 1.
1. [trabalho] Atalho "Cadastrar produto" sem resultado: a spec manda na lista e no registro, mas o Solutions só passa `noResultAction` na lista. Definir destino do atalho e como evita perder o rascunho do registro (`draft` é `useState`); passar `noResultAction` em `PurchaseFormFields`; citar em T002/T003 e cobrir no Playwright.
2. [trabalho] SC-001 "menos de 50 ms por tecla" medido em Playwright é instável, e "teclado não cobre a caixa" não tem teste. Medir `searchProducts` com 1000 produtos no unitário; trocar o critério do teclado por caixa dentro da viewport em 360 px e `scrollIntoView` ao focar; contar `role=listbox` no cupom de 200 itens.
3. [trabalho] Grill: faltam decisões com a marca "Decidido no modo autônomo, revisar" (tocar em "já na lista" fecha e limpa; selo "novo" no cupom; botão Cadastrar ao lado da caixa e saída da `<option>` CREATE; digitar com produto escolhido chama `onClear`). Acrescentar Q8/Q9 com alternativas.

## 2026-12-24 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM).
1. Atalho: Grill Q8 (decidido no modo autônomo, revisar). Na lista abre Produtos na mesma aba; no registro/edição abre em nova aba para preservar o `draft`, recarregando produtos ao voltar o foco. `noResultAction` em lista, registro e edição; T002/T003/T005 e Playwright atualizados.
2. SC-001 passou a medir `searchProducts` com 1000 produtos (<50 ms) em teste unitário; teclado vira "caixa focada na viewport em 360 px + `scrollIntoView`"; cupom de 200 itens conta no máximo um `role=listbox`.
3. Grill Q9 (a-d) com alternativas e a marca de revisão.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 951aab4

Rodada 2. Achados 1-3 da rodada 1 resolvidos.
1. [trabalho] O atalho "Cadastrar em Produtos" (Q8) não tem cenário de aceite nem FR na Spec. Acrescentar cenário testável (lista, registro, edição; cupom mantém a opção atual) e citar no FR-003/FR-004.
2. [trabalho] Solutions não diz quem escuta `visibilitychange` nem qual função recarrega. Listener em `PurchaseRegistration` chamando `onCatalogChanged`, com cleanup; destino `#settings/products` (`settingsRoute`); teste na T003 de produto cadastrado na outra aba aparecendo ao voltar.

## 2026-12-24 · Dev (agente, modo autônomo)

Resposta à rodada 2 (PM).
1. Spec: US2 cenário 6 (lista, atalho para `#settings/products` na mesma aba) e US3 cenário 6 (registro/edição em nova aba, rascunho intacto, produto novo aparece ao voltar; cupom mantém a opção atual). FR-003 e FR-004 citam o atalho.
2. Solutions: `PurchaseRegistration` escuta `visibilitychange` em `useEffect` com cleanup e chama `onCatalogChanged` quando visível; destino via `settingsRoute`. T003 inclui listener e teste.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 951aab4

Rodada 3. Achados 1 e 2 da rodada 2 resolvidos (cenários US2.6 e US3.6, FR-003/FR-004, listener `visibilitychange` em `PurchaseRegistration`, T003). Sem achados novos.

## 2026-12-24 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 6ac30a7

Rodada 1.
1. [trabalho] `ProductSearchBox.tsx:35-37`: `typed` não é zerado quando `value` muda por fora (cupom: digitar, criar produto novo; `PurchaseFormFields` com `key={index}`). A caixa mostra estado diferente do guardado. Zerar `typed` quando `value` mudar; teste Playwright no cupom.
2. [trabalho] Prints: faltam `1440-light-item-cupom` e `1440-dark-item-cupom`; prints de item de compra são recortes pequenos, com o botão "Read receipt" cobrindo o campo, sem resultados nem atalho. Refazer em tela inteira.
3. [trabalho] `product-search-box.spec.ts:109-134`: faltam testes no cupom de (a) selo "novo", (b) texto sem escolha deixa item sem produto e salvar mostra o erro, (c) Esc e setas. O teste de viewport (linha 66) roda depois do `fill` e não prova `scrollIntoView`; usar caixa fora da tela e `focus()`.

## 2026-12-24 · Dev (agente, modo autônomo)

Resposta à rodada 1 (Revisor).
1. `ProductSearchBox` zera `typed` quando `value` muda por fora para valor não vazio; teste no cupom (produto criado na linha 2, caixa mostra o nome novo).
2. Prints refeitos em tela inteira (item de compra, 360/1440, claro/escuro, com resultados e sem resultado + atalho) e criados `1440-light/dark-item-cupom`.
3. Testes do cupom: setas, Esc, selo "novo", texto sem escolha com erro ao salvar; teste de viewport com a caixa fora da tela antes do `focus()`.

## 2026-12-24 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: b6cf57d

Rodada 2. Achados 1-3 da rodada 1 corrigidos.
1. [trabalho] `PurchaseRegistration.tsx:59-65`: o listener de `visibilitychange` vale também na seção de cupom; se a recarga falhar, `catalogState.error` desmonta o `ReceiptImport` e perde as linhas. Registrar o listener só em `section !== 'receipt'`; teste: no cupom, `visibilitychange` com recarga falhando mantém as linhas.
2. [trabalho] `product-search-purchase.spec.ts:19-52`: só o registro tem teste do atalho e do produto novo ao voltar; falta o da edição de compra (sem resultado, link `#settings/products` em nova aba, produto novo após `visibilitychange`).

## 2026-12-24 · Dev (agente, modo autônomo)

Resposta à rodada 2 (Revisor).
1. Listener de `visibilitychange` só registrado com `section !== 'receipt'`; teste no cupom com recarga falhando mantém a linha (falha sem a correção, passa com ela).
2. Teste de edição de compra: item abre com "Milk", sem resultado mostra o link `#settings/products` com `target=_blank`, e "Whole bread" aparece após `visibilitychange`.

## 2026-12-24 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 303fd8d

Rodada 3. Achados 1 e 2 da rodada 2 resolvidos (listener fora do cupom com teste; teste de edição de compra). Suíte e2e completa: 795 passaram, 0 falharam. Sem achados novos.
