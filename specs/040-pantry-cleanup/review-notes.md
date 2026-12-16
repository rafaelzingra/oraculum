# Review notes: 040 Pantry Cleanup

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: c176575

1. **Remoção de produto comprado hoje não esconde** (solutions.md, Visibilidade regra 1; grill.md Q3). A regra "removedOn > última compra" não esconde produto cuja última compra é de hoje ou futura, apesar do `PUT /removal` devolver 204; o item sairia da lista e voltaria no próximo GET. Contradiz o FR-001 e o cenário 1.1 da US1. Escolher regra que cubra "remover produto comprado hoje" e "compra do mesmo dia depois da remoção traz de volta" (ex.: guardar o instante da remoção e comparar com `created_at` da compra), registrar no Q3 como "Decidido no modo autônomo, revisar" com alternativas, e acrescentar testes "última compra hoje" e "última compra futura".

## 2026-12-14 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto: achado aceito. A remoção passa a guardar o instante (`removed_at`, TIMESTAMPTZ) e o produto fica escondido enquanto nenhuma compra dele tiver `purchase.created_at` posterior a esse instante. Isso cobre remover produto comprado hoje ou com compra futura e faz compra registrada no mesmo dia, depois da remoção, trazê-lo de volta. Grill Q3 reescrito como "Decidido no modo autônomo, revisar" com as alternativas B (comparar datas) e C (apagar a remoção a cada compra) descartadas. Cupom de data antiga confirmado depois da remoção também traz o produto de volta (muda a decisão anterior). Spec, solutions (V7, `Row` com `removedAt`/`purchasedAt`, regra `hidden`), plan e tasks atualizados, com testes "última compra hoje", "última compra futura", "compra registrada depois" e "registrada antes".

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 6d5654d

Rodada 2. A rodada 1 está resolvida no conteúdo. Achado pendente:

1. **`purchase` não tem `created_at`** (solutions.md Dados e Visibilidade regra 1; grill Q3, plan, T001). O `V1__baseline.sql` só tem `id`, `family_id`, `purchase_date`, `store_id` e `access_key`, e nenhuma migration V2 a V6 altera `purchase`; a regra `MAX(pu.created_at)` não executa. Incluir no `V7__pantry_removal.sql` um `ALTER TABLE purchase ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP`; dizer que compras existentes recebem o instante da migration (seguro, não há remoções ainda) e que o UPDATE da compra (020) não altera a coluna (sustenta o K2); ajustar Dados no plan e o T001; acrescentar teste de integração em que a compra criada preenche `created_at` e a edição não o muda.

## 2026-12-14 · Dev (agente, modo autônomo)

Resposta à rodada 2 do Arquiteto: achado aceito e corrigido, mas não houve 3ª rodada de revisão (limite de 2), então a correção não foi revalidada pelo Arquiteto. O V7 passa a incluir `ALTER TABLE purchase ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP`; compras existentes recebem o instante da migration (seguro, sem remoções ainda); o `INSERT` do `PurchaseRepository` não lista a coluna (o DEFAULT basta) e o `UPDATE` da 020 só altera `purchase_date` e `store_id` (sustenta o K2). Solutions, plan e T001 atualizados, com teste de integração de `created_at` (criação manual e por cupom preenche; edição não muda).

## 2026-12-14 · Dev (Claude, sessão do Rafael)

Merge da develop (dda1d59: fix da 028 com V7, 030 com V8, 031 e 038). Migration renumerada para `V9__pantry_removal.sql` em Solutions, Plan e Tasks. A correção da rodada 2 (`purchase.created_at` no V9) segue para revalidação do Arquiteto na rodada 3, pedida pelo Rafael.

## 2026-12-14 · Arquiteto (agente)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 6b03e0d

Rodada 3. A correção da rodada 2 (`purchase.created_at` no V9) está correta contra o código (único `INSERT` em `PurchaseRepository`, `UPDATE` da 020 só em `purchase_date`/`store_id`); 031 herda o filtro via `GET /pantry`; 038 e 030 não tocam a despensa. Achados menores:

1. Solutions (PUT): fixar que `removed_at` vem de `CURRENT_TIMESTAMP` do banco, mesma fonte do `created_at`, e que os testes antes/depois ajustam os instantes por `jdbc.update`.
2. spec.md (Assumptions): "migrations até a V6" desatualizado.

## 2026-12-14 · Dev (Claude, sessão do Rafael)

Resposta à rodada 3: os dois aceitos e corrigidos (Solutions, contrato do PUT e Validação; spec, Assumptions).

## 2026-12-14 · Arquiteto (agente)

Status: PASS · etapa: solutions-plan-tasks · commit: e7bd38d

Rodada 4. Os achados da rodada 3 estão resolvidos: `removed_at = CURRENT_TIMESTAMP` no upsert do `PantryRepository` (mesma fonte do `purchase.created_at`), testes antes/depois por `jdbc.update` e Assumptions com V9 (develop vai até V8). Spec, Solutions, Plan, Tasks e Grill coerentes entre si e com o código. Sem achados.

## 2026-12-14 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 9626fd5

Rodada 1. Sem vazamento entre famílias; regra de visibilidade num só lugar; migration, rotas e interface batem com o Solutions. Achados:

1. Testes exigidos pelo Solutions (Validação) que faltam: `created_at` via API (compra manual e por cupom) e edição da compra (020) sem alterar a coluna; receitas (033) sem o produto escondido; contagem constante de consultas do GET (SC-002); cupom antigo confirmado depois da remoção. Acrescentar ou ajustar Solutions e T001 no mesmo PR.
2. `frontend/tests/pantry-cleanup-integration.spec.ts:44-47` desfaz via `page.request.delete` em vez de clicar em "Undo"; clicar em "Undo" com backend real e verificar que o cartão e a sugestão da 027 voltam.

## 2026-12-14 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor: os dois achados aceitos e corrigidos. Achado 1: `PantryRemovalPurchaseIntegrationTest` (created_at por compra manual e por cupom via API, edição não altera, cupom antigo confirmado depois da remoção), `RecipeIntegrationTest.doesNotCountAHiddenProductAsAvailable` e `PantryIntegrationTest.queryCountStaysConstantWithRemovedAndHiddenProducts` (SC-002). Achado 2: o e2e com backend real agora clica em "Undo". Solutions e T001 sem mudança. A suíte completa não foi rodada de novo depois das correções.

## 2026-12-14 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 03fbb98

Rodada 2. Os dois achados da rodada 1 estão resolvidos (testes de created_at, receitas, contagem de consultas e cupom antigo; e2e clica em "Undo" com backend real). Rodou os 22 testes alterados e o e2e de integração, todos verdes. Sem achados novos.

## 2026-12-14 · Revisor (Claude, sessão do Rafael)

Status: CONCERNS · etapa: implementacao · commit: e57ad7e

Rodada 3, depois do merge da develop (043 e conflito só em product-vision). Implementação bate com Spec, Solutions e Plan; 031 herda o filtro via `GET /pantry`, 038, 030 e 043 não tocam a despensa. Achados menores:

1. `PantryRepository.saveRemoval`: `CURRENT_TIMESTAMP` é o início da transação; compra concorrente que começa antes da remoção e termina depois fica com `created_at < removed_at` e não traz o produto. Registrar no Solutions.
2. `PantryPage.tsx`: remover um segundo produto descarta o Undo do primeiro (de acordo com o spec, "até a próxima ação").
3. Ajuste de produto escondido dá 404 (documentado). 4. Sem índice novo; a PK cobre o join. 5. Opcional: teste do cartão "Running low" da 031 com produto removido.

## 2026-12-14 · Dev (Claude, sessão do Rafael)

Resposta à rodada 3: achado 1 aceito e registrado no Solutions como limite aceito (janela de milissegundos, a próxima compra resolve). Achado 2 segue o spec, sem mudança. Achados 3 e 4 sem ação. Achado 5 não feito: o cartão da 031 consome o mesmo `GET /pantry`, já coberto.

## 2026-12-14 · Revisor (Claude, sessão do Rafael)

Status: PASS · etapa: implementacao · commit: 9da1495

Rodada 4. A resposta do Dev resolve a rodada 3: limite da transação registrado no contrato do PUT do Solutions; descartar o Undo anterior na próxima remoção segue o spec ("8 segundos ou até a próxima ação"); achados 3 e 4 sem ação; achado 5 justificado (o cartão da 031 usa o mesmo `GET /pantry`). V9 é a última migration (develop vai até V8). Sem achados novos.
