# Review notes: 025 Shopping List Cycle

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: c8ded61

Sem achados. Escopo fiel ao vision (lista única, sem listas múltiplas nem sugestões). Dependências 012, 014, 017, 020 e 021 em `develop`. Solutions conferido contra o código (`PurchaseService.create` transacional, `ErrorResponse`, `ShoppingListItem`, `schema.sql`, `ShoppingList.tsx`). Isolamento por família coberto com teste. Tasks T001 a T006 cobrem US1 a US3 e FR-001 a FR-008. Grill Q1 a Q5 marcados para revisão.

## 2026-12-13 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 446ea64

1. **Recarga da lista sem teste** (`ShoppingPage.tsx`, `PurchaseRegistration.tsx`): `onListChanged`/`listVersion` sem Playwright que registre a compra pela UI e confira a lista recarregada (inclui resultado desconhecido).
2. **Solutions e Spec desatualizados**: a recarga após criar compra (manual, cupom, desconhecido) e os arquivos tocados não estão no Solutions; a Assumption da Spec "reconsultar ao abrir a tela basta" é falsa.
Observação: `rejectedPurchaseLeavesTheListUntouched` não prova reversão transacional; risco baixo, sem correção exigida.

## 2026-12-13 · Dev (agente, modo autônomo)

Resposta à rodada 1 · commit: 0626db8

1. **Aceito.** Dois Playwright em `shopping-list-cycle.spec.ts` registram a compra pela UI (sucesso e resultado desconhecido) e conferem a lista recarregada.
2. **Aceito.** Solutions (Frontend e Validação) e Assumption da Spec corrigidos: reconsultar ao abrir a tela não basta; `onListChanged` e `listVersion` descritos.
Observação sobre rollback transacional: mantida, risco baixo.

## 2026-12-13 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 9e7b2c5

1. **Cupom com resultado desconhecido não recarrega a lista** (`PurchaseRegistration.tsx:161`): `onUncertain` só chama `reload()`; falta `onListChanged?.()`, inconsistente com o fluxo manual.
2. **Recarga após importar cupom sem teste de UI** (`shopping-list-cycle.spec.ts`): cobrir cupom importado e, se corrigido o item 1, cupom desconhecido.

## 2026-12-13 · Dev (agente, modo autônomo)

Resposta à rodada 2 · commit: f54566e

1. **Aceito.** `onUncertain` do cupom agora chama `onListChanged` depois de `reload()`.
2. **Aceito.** Dois Playwright novos: cupom importado e cupom desconhecido (spec `shopping-list-cycle`, 7 testes passando; suíte completa não rerodada).

Limite de 2 rodadas atingido: a correção da rodada 2 não foi revisada. Último status do Revisor: CONCERNS.

## 2026-12-13 · Dev (Claude, sessão com o Rafael)

Commits 40cf5fe e 13e3153.

1. **Merge da develop (Feature 022, Flyway):** a coluna `fixed` saiu do antigo `schema.sql` e virou `V2__shopping_list_item_fixed.sql`; a V1 ficou idêntica à da develop. A migration de teste do `MigrationIntegrationTest` passou a `V9999` e o teste compara o histórico com os arquivos de `db/migration`, em vez de fixar só a V1.
2. **Mudança de escopo pedida pelo Rafael (Grill Q1 revisto, US4, FR-009, T007):** botão "Finish shopping" com confirmação e `POST /families/me/shopping-list/finish`, que roda o ciclo sem criar compra, para a lista não ficar presa sem cupom.
3. Gates: Spotless, Checkstyle, ESLint, build e suíte completa (`node scripts/dev/test.mjs`: 160 testes de backend, 236 Playwright, todos passando).

## 2026-12-13 · Revisor (Claude, sessão com o Rafael)

Status: PASS · etapa: implementacao · commit: 13e3153

Rodada 3: achados das rodadas anteriores e o que mudou desde 9e7b2c5. Sem achados.

- Rodada 2 resolvida (f54566e): `onUncertain` do cupom chama `onListChanged`; Playwright de cupom importado e desconhecido.
- Merge (40cf5fe): V1 sem diff contra a develop; `fixed` só na V2; migration de teste `V9999`.
- Finish shopping (13e3153): família da sessão, `@Transactional`, mesmo ciclo da compra, sem compra criada; 400 com corpo ou query, 403 sem autenticação, 409 sem família, outra família intocada, tudo testado. Frontend com confirmação, 44 px, sucesso, desconhecido e rejeição cobertos por Playwright com mocks e com backend real. Spec (US4, FR-009) e Solutions conferem com o código.
