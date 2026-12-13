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
