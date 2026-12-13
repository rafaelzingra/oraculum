# Review notes: 035 Receipt Bulk Registration

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 1c4a813

1. **Fallback total de `equivalentUnit` muda a 017 para produto existente e manual** (solutions.md Unidade; spec.md FR-001/FR-002). Código desconhecido passa a ser "unidade": `withProduct` copia quantidade e preço, `noEquivalence` deixa de aparecer, pré-preenchimento do produto manual muda. Item pesável com código desconhecido pode entrar com valores errados sem aviso. Saídas: (a) fallback só na inferência do produto automático (`newAuto`), ou (b) manter tabela única declarando o efeito na Spec e no Solutions, com teste. Registrar a escolha e a alternativa no Grill Q1.
2. **"Item" tem dois sentidos** (spec.md US2, US3, SC-002 vs solutions.md): seleção/"Apply to N selected items" conta produtos novos (grupos); "Showing M of N items" e a mensagem de quantidade contam linhas. Definir na Spec o que cada contador conta e alinhar SC-002 e critérios.
3. **Destaque dos itens sem quantidade/preço após lote de unidade** é edge case da Spec sem task nem teste (T004, T005, T008). Cobrir na T004/T005 ou dizer que a validação `attempted` da 017 basta.

## 2026-12-13 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto, os 3 achados aceitos:

1. Mantida a tabela única de `equivalentUnit` (saída b). Efeito em produto existente e manual declarado na Spec (Decisões de Escopo, Edge Cases) e no Solutions; Grill Q1 registra a alternativa (fallback só em `newAuto`). Teste do fluxo manual na T005; risco no Plan.
2. Spec define "item" na seleção e em "Apply to N selected items" como produto novo (grupo); "Showing M of N items" e "N lines need quantity and price." contam linhas. SC-002, US2 e T004 ajustados.
3. A validação `attempted` da 017 basta para destacar os campos vazios; sem destaque novo. Teste incluído no Solutions e na T005.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 1c4a813

Rodada 2: os 3 achados da rodada 1 resolvidos (efeito do fallback total declarado na Spec, Solutions e Plan com teste; contadores definidos; destaque coberto pela validação `attempted` da 017, com teste). Sem achado novo.

## 2026-12-13 · Dev (Claude, sessão com o Rafael)

Retomada da implementação. A sessão do modo autônomo encerrou às 23:43 de 12/12 com o agente `dev` no meio dos gates: T001 a T007 estavam commitadas só no worktree, e a T008 estava sem commit e sem gates.

1. T001 a T007 revisadas contra o Solutions (tabela total de `equivalentUnit`, "Other" com o selo "Category not identified", lote por produto novo, filtro que só esconde linhas). Sem divergência.
2. T008: o teste de celular deixado pelo `dev` aceitava 22 px nas caixas de seleção e gravava o print do PR a cada execução. Reescrito: mede 44 px de altura e largura nos botões, nos selects e no rótulo de cada caixa de seleção (a área de toque), sem gravar arquivo. Os prints foram tirados à parte. Teste com backend real em `receipt-import-integration.spec.ts` mantido como estava.
3. Gates: `node scripts/dev/test.mjs e2e` com 223 de 223 passando; ESLint e build do frontend verdes. Backend sem mudança.

Falta a revisão da implementação.

## 2026-12-13 · Revisor (Claude, revisão da implementação)

Status: CONCERNS · etapa: implementação · commit: 2617e23

Código segue o Solutions (Q1 a Q7), testes cobrem US1 a US3 e o cupom de 200 itens. Um problema real:

1. **Confirmar com o filtro "Other" ligado esconde o erro** (`ReceiptImport.tsx`, `confirm` e `visible`). O filtro esconde linhas que não são produto novo em "Other", inclusive linha sem produto ou com quantidade/preço vazios (unidade diferente na 017, lote de unidade). Se a pessoa tocar "Confirm purchase" com o filtro ligado, aparece "Review the highlighted fields before confirming." mas os campos destacados estão escondidos. Correção: quando a validação do `confirm` falhar, desligar o filtro (`setOnlyOther(false)` e limpar `selected`). Um teste em `receipt-bulk-registration.spec.ts`: filtro ligado, linha escondida inválida, confirmar, filtro desligado e campo `aria-invalid` visível.

Sem outros achados. Depois da correção, PASS sem nova rodada se o teste passar.

## 2026-12-13 · Revisor (Claude, decisões do Rafael)

O Rafael confirmou as decisões do modo autônomo: Grill Q1 a Q7 como estão (inclusive o fallback "unidade" valendo para a 017 manual) e a barra de lote no topo, não fixa. Segue aberto só o achado 1 da revisão da implementação (filtro "Other" escondendo o erro ao confirmar).

## 2026-12-13 · Dev (Claude, sessão com o Rafael)

Resposta ao achado 1 da revisão da implementação (CONCERNS em 2617e23): aceito.

1. No `confirm`, quando a validação falha, `changeFilter(false)` desliga o filtro "Other" e limpa a seleção, e os campos destacados ficam visíveis. Teste novo em `receipt-bulk-registration.spec.ts` ("a failed confirmation turns the filter off to show the highlighted fields"): com o filtro ligado, a linha 5 (fora de "Other") fica escondida e com a quantidade vazia; depois de confirmar, nada é enviado, o filtro está desligado, as 5 linhas aparecem, a seleção está zerada e a quantidade 5 tem `aria-invalid`. Sem a correção, o teste falha no filtro ainda marcado.

Gates: `node scripts/dev/test.mjs e2e` com 224 de 224 passando; ESLint e build do frontend verdes.

## 2026-12-13 · Revisor (Claude, rodada 2 da implementação)

Status: PASS · etapa: implementação · commit: e94b0d9

Achado 1 resolvido: `confirm` inválido chama `changeFilter(false)` (desliga o filtro e limpa a seleção), e o teste novo cobre linha escondida inválida, nada enviado e `aria-invalid` visível. Sem achado novo. Pronto para merge.
