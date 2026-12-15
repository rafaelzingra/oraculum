# Review notes: 039 Long Lists

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: dda1d59

Rodada 1.

1. solutions.md (Revisão do cupom): campos do produto novo só aparecem na primeira linha do grupo (`first === index` em `ReceiptImport.tsx`). Indefinido: página alvo do erro de `confirm()` (deve ser a da primeira linha do grupo), busca por linha vs. por grupo, "Select all matching" com grupo parcialmente visível. Definir visibilidade e busca por grupo, foco na primeira linha do grupo, e teste Playwright com grupo em páginas diferentes.
2. solutions.md (Validação), tasks.md (T001, T004): só há Playwright no frontend (sem vitest/RTL). Extrair `clampPage` e `slicePage` como funções puras em `pagination.ts` e testar sem `page`; hook e componente via Playwright com mocks. Dizer isso em T001 e T004.
3. tasks.md e spec.md (Edge Cases): faltam tarefa e teste para "troca de família/seção reinicia busca e página" e "erro de carga nunca vira lista vazia nem página 0 de 0". `Pagination` não renderiza em carga ou erro. "No items match." conflita com textos testados ("No recipes match.", "No items in Other."); manter as existentes onde há teste. Incluir em T009.
4. solutions.md (Sem ID na tela), tasks.md (T008): faltam `Edit member name ${member.id}`, `Save member`, `Cancel edit`, `{member.id}` em `FamilyPage.tsx` e `Edit/Delete/Confirm delete/Keep ${store.name} ${store.id}` em `StorePage.tsx`. Listar como alvo de `disambiguate`; varredura da SC-003 visita Família, Mercados e Compras com dados duplicados.

## 2026-12-14 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM corrigiu os docs; nenhum achado recusado).

1. Visibilidade e busca por grupo; "Select all matching" vale para grupos visíveis em todas as páginas; foco do erro de `confirm()` na primeira linha do grupo.
2. `clampPage` e `slicePage` como funções puras em `pagination.ts`, testadas via Playwright sem `page`; hook e componente cobertos por Playwright com mocks (T001, T004).
3. `Pagination` não renderiza em carga/erro; mantidos "No recipes match." e "No items in Other."; "No items match." só nas telas novas; casos de borda em T009.
4. Rótulos de `FamilyPage.tsx` e `StorePage.tsx` entram em T008 como alvo de `disambiguate`; varredura SC-003 com dados duplicados.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: dda1d59

Rodada 2. Os 4 achados da rodada 1 foram resolvidos.

1. spec.md (US2, cenário 5) diz que lista de até 20 itens mostra "só o total"; Interface e solutions.md dizem que o total só aparece com busca/filtro ativo; grill Q2/Q4 dizem que o total continua visível. Escolher uma regra única e igualar spec, grill e solutions; o teste da lista curta (T009) segue a regra.
2. plan.md (Testing) e tasks.md (T002) falam em "testes unitários"; o frontend só tem Playwright. Trocar por "testes Playwright sem `page` para as funções puras", como em T001, para ninguém criar vitest.

## 2026-12-14 · Dev (agente, modo autônomo)

Resposta à rodada 2 (PM corrigiu; nenhum achado recusado).

1. Regra única: total só com busca/filtro ativo. Igualados spec.md (US2 cenário 5 e Interface), grill.md (Q2) e tasks.md (T009).
2. plan.md (Testing) e tasks.md (T002) agora dizem "testes Playwright sem `page` para as funções puras".

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: dda1d59

Estado final: limite de 2 rodadas atingido sem PASS. Os 2 achados da rodada 2 foram corrigidos pelo PM, mas a correção não foi revisada de novo. A feature segue como PR draft só de docs.

## 2026-12-14 · Arquiteto (agente)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: a6eb003

Rodada 3, após o merge da develop (811183f). Os 2 achados da rodada 2 estão resolvidos; os componentes citados existem onde os docs dizem depois da 038, e a 031 e a 043 não afetam. T010 (`docs/ui-guidelines.md`) não é governança proibida. Achados:

1. spec.md (Assumptions): incluir a 030 (lembretes de contas) entre as features em `develop`.
2. T010 e solutions (Guia de interface): `docs/ui-guidelines.md` diz "Item marcado fica riscado e vai para o fim da lista"; ajustar para o grupo "Completed (N)" da US4.

## 2026-12-14 · Dev (Claude, sessão do Rafael)

Resposta à rodada 3: os dois aceitos (spec, Assumptions; solutions e T010). Solutions também cita os cartões do dashboard (031) em "Sem paginação".

## 2026-12-14 · Arquiteto (agente)

Status: PASS · etapa: solutions-plan-tasks · commit: 6e148b6

Rodada 4. Os dois achados da rodada 3 estão resolvidos e coerentes: a 030 nas Assumptions (com `BillReminderList`), e Solutions e T010 ajustam a linha do item marcado em `docs/ui-guidelines.md` para o grupo "Completed (N)", de acordo com FR-008, US4 e Q9. Dashboard (031) em "Sem paginação" sem conflito com Q3. Sem achados.

## 2026-12-14 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 3f4eed0

Rodada 1. Sem achados. Código confere com o Solutions; a feature só toca frontend, testes, docs/ui-guidelines.md e specs. As 2 falhas de backend do gate completo (PurchaseSchemaIntegrationTest:59 e ProductSchemaIntegrationTest:132) não vêm desta feature (backend sem diff); o revisor não as reproduziu.

## 2026-12-14 · Revisor (Claude, sessão do Rafael)

Status: CONCERNS · etapa: implementacao · commit: eebb24e

Rodada 2, depois do merge da develop (040, conflito só em product-vision; `PantryPage.tsx` e `App.css` mesclados sem conflito). Backend sem diff (as 2 falhas do gate do modo autônomo não vêm da 039). Achados menores:

1. `PantryPage.tsx`: o menu "More" aberto segue aberto ao trocar de página, filtro ou busca e voltar.
2. Falta teste da combinação 039 + 040: remover o único item da última página (a página recua) e desfazer.
3. Sem ação: o "Undo" pode devolver o item em outra página; vários `role="status"` na tela (os testes filtram por texto); dashboard e calendário em "Sem paginação", de acordo com o Solutions.

## 2026-12-14 · Dev (Claude, sessão do Rafael)

Resposta à rodada 2: achados 1 e 2 aceitos. O menu guarda a chave (filtro, busca, página) em que foi aberto e fecha quando ela muda, acertado durante o render como no `usePagination`. Dois testes novos em `pantry-cleanup.spec.ts` (remover o item 21 na página 2 volta à página 1 e o Undo o traz de volta; trocar de página fecha o menu). Achado 3 sem mudança. Suíte completa local verde (backend 313, Playwright 256).

## 2026-12-14 · Revisor (Claude, sessão do Rafael)

Status: PASS · etapa: implementacao · commit: f81af0a

Rodada 3. O menu "More" guarda a chave filtro|busca|página e é zerado no render só quando ela muda, sem risco de laço; alternar, Escape, remover e desfazer seguem funcionando. Os dois testes novos falhariam sem a correção. Achados 1 e 2 da rodada 2 resolvidos; o 3 não exigia ação. Sem achados novos.
