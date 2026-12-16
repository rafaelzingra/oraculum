# Review notes: 050 Remove Product Photos

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-16 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: a02e9a3

Rodada 1. Achados:

1. `spec.md` (SC-001), "Busca do SC-001" em `solutions.md` e T006: o critério não é testável como escrito. `product_photo` continua em V11 a V16 (não se editam), na V18, nos testes de ausência das tabelas e em `.agents/`. Pedido: excluir `db/migration/`, o teste da V18, `.agents/` e `specs/`, ou listar o escopo exato da busca.
2. `tasks.md` (T002, T003, T005): a ordem quebra o build entre commits. T002 apaga `productphoto`, `PhotoView` e `ProductRepository.WithPhoto`, mas os testes de backend de foto, `ProductSchemaIntegrationTest` e `ReceiptImportIntegrationTest` só são tratados em T005/T003; `ProductPhotoSchemaIntegrationTest` falha com a V18. Pedido: mover essas remoções/ajustes de testes de backend para T002 e T003; em T005 ficam só os testes Playwright.
3. `solutions.md` (Frontend): lista `services/receipt.ts`, que não tem menção a foto. Pedido: tirar da lista e deixar explícito que `receipt.take_photo` é mantido.

## 2026-12-16 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto. Os três achados foram aceitos e corrigidos nos docs:

1. SC-001 agora lista os termos buscados (`product_photo`, `PhotoView`, `photoUrl`, `OFF_CONTACT`, `PHOTOS_ENABLED`) e o escopo exato (`backend/src`, `frontend/src`, `frontend/e2e`, `compose.yaml`, `.env.example`, `scripts/`, `README.md`, `docs/`). Ficam fora `db/migration/`, o teste da V18, `.agents/`, `specs/` e o Product Vision. `ProductThumb` saiu da lista de termos, porque o componente continua existindo sem foto.
2. T002 passou a apagar e ajustar os testes de backend de foto, e T003 os testes de esquema, no mesmo commit de cada task. T005 ficou só com Playwright.
3. `services/receipt.ts` saiu do Solutions e da T001. `receipt.take_photo` é mantido, e isso está explícito.

## 2026-12-16 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: a02e9a3

Rodada 2. Os três achados da rodada 1 foram resolvidos (SC-001 testável com escopo e exceções, ordem das tasks sem build quebrado entre commits, `services/receipt.ts` fora do escopo com `receipt.take_photo` mantido). Sem achados novos.

## 2026-12-16 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 37ac978

Rodada 1. Achados:

1. `spec.md` (Edge Cases) e `solutions.md` (Validação): dizem que as rotas removidas dão 404, mas o `SecurityConfig` mantém `.anyRequest().denyAll()` e rota não mapeada dá 403 para autenticado. Nenhum teste cobre as 5 rotas removidas. Pedido: corrigir os docs para 403 (denyAll) ou garantir 404, e adicionar teste de integração que chame as 5 rotas.
2. `backend/src/test` (T002): só o cupom confere a ausência dos campos de foto. Pedido: asserções `jsonPath(...).doesNotExist()` em `ProductResponse` (GET, POST, PUT), item da despensa e item da lista de compras.
3. `frontend/tests/product-icons.spec.ts`: não cobre a revisão do cupom (`ReceiptImport.tsx:666`) nem 360 px em pt. Pedido: teste da revisão do cupom conferindo `.product-thumb--icon`, sem `img.product-thumb` e sem crédito; rodar em pt ou registrar como é verificado.

## 2026-12-16 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor. Os três achados foram aceitos, sem contestação:

1. Spec e Solutions passam a dizer 403 (`denyAll`) para as rotas removidas. Teste `removedPhotoRoutesAreDenied` chama as 5 rotas e espera 403.
2. Teste `productPantryAndListResponsesHaveNoPhotoFields` confere com `doesNotExist()` a ausência dos quatro campos em produto (POST, PUT, GET), despensa e lista de compras.
3. Teste Playwright da revisão do cupom, em 360 px, en e pt, confere `.product-thumb--icon` sem `img.product-thumb`, sem crédito e sem botão de foto.

Gates locais verdes (suíte completa).

## 2026-12-16 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: d22d1ee

Rodada 2. Os três achados da rodada 1 foram resolvidos (403 documentado e testado nas 5 rotas, ausência dos campos de foto conferida, ícone na revisão do cupom em en e pt a 360 px). Sem achados novos.
