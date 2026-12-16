# Tasks: Remove Product Photos

**Input**: Documentos em `specs/050-remove-product-photos/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras e contrato ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/050-remove-product-photos`, criada a partir da `spec/050-remove-product-photos` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO: não há insumo externo.

## Phase 1: Frontend (US1)

- [x] T001 [US1] **Só o ícone**: `ProductThumb` só com o ícone da categoria; remover `PhotoCredit`, `ProductPhotoDialog`, `usePhotoSync`, `services/productPhoto.ts`, o botão "Foto" e a sincronização em `ProductCatalog`, `PantryPage`, `ShoppingList`, `ReceiptImport`, `ProductCard`; campos de foto dos tipos; chaves `photo.*` e `catalog.photo*` dos dois idiomas; estilos de foto em `App.css` ([Solutions, Frontend](solutions.md#frontend)).

## Phase 2: Backend e banco (US2)

- [x] T002 [US2] **Backend sem foto**: remover o pacote `productphoto`, `PhotoView`, joins e inserts de `product_photo`, campos de foto das respostas, rotas e regras de `SecurityConfig`, mensagens `photo.*` (paridade pt/en), propriedades `app.photos.*`. No mesmo commit, apagar `backend/src/test/.../productphoto/` e ajustar `ProductSchemaIntegrationTest`, `ReceiptImportIntegrationTest`, `MessagesParityTest` e demais testes de backend que usam `FakePhotoSearchClient`, `PhotoView` ou campos de foto, para o build fechar a cada commit ([Solutions, Backend e Contrato](solutions.md#contrato-de-api)).
- [x] T003 [US2] **Migration V18**: `DROP TABLE IF EXISTS` das três tabelas, idempotente; testes de integração da ausência das tabelas e da reaplicação; apagar ou ajustar `ProductPhotoSchemaIntegrationTest` e outros testes de esquema que esperam as tabelas, no mesmo commit da V18 ([Solutions, Banco](solutions.md#banco)).

## Phase 3: Configuração, docs e fechamento

- [x] T004 **Variáveis e docs**: remover `OFF_CONTACT`, `PHOTOS_ENABLED` e `*_BASE_URL` de foto de `.env.example`, `compose.yaml`, `scripts/dev/test.mjs` e documentação ([Solutions](solutions.md#configuração-e-documentação)).
- [x] T005 **Testes Playwright**: apagar `product-photos.spec.ts` e `product-photo-dialog.spec.ts` e ajustar os specs que citam foto (os testes de backend ficam em T002 e T003); Playwright do ícone nas cinco telas e da ausência de botão e crédito ([Solutions, Validação](solutions.md#validação)).
- [x] T006 **Celular e gates**: busca do SC-001 sem resultados (escopo e exceções do próprio SC-001), 360 px nos dois idiomas e nos dois temas, grade da 042 sem regressão, prints de celular da grade de produtos e da lista de compras no PR, suíte do backend, `tsc`, lint e Playwright verdes.

## Dependências

T001 e T002 antes de T003 (nada usa a tabela quando ela cai); T004 e T005 depois de T001 a T003; T006 por último.
