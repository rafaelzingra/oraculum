# Tasks: Receipt Product Matching

**Input**: Documentos em `specs/036-receipt-product-matching/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras, contrato e decisões ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/036-receipt-product-matching`, criada a partir da `spec/036-receipt-product-matching` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`). Um commit por task citando o ID.

## Phase 1: User Story 1 - Itens conhecidos vêm ligados (Priority: P1)

**Independent Test**: conforme a US1 da [Spec](spec.md).

- [x] T001 [US1] **Migration e GTIN** (Plan, etapa 1): `V5__receipt_gtin_mapping.sql`, classe `Gtin`, leitura de `span.RCod` no `SefazSpReceiptParser`, métodos de consulta e `upsert` em `ReceiptMappingRepository` ([Solutions, Banco, GTIN, Parser](solutions.md#banco-migration-v5)). Testes: `GtinTest`, `SefazSpReceiptParserTest`, esquema da V5. Fixture com GTINs válidos e um de prefixo 2.
- [x] T002 [US1] **Associar na confirmação**: `receiptGtin` no `PurchaseController` e `PurchaseService`, na mesma transação, sem recusar a 017 ([Solutions, Contrato](solutions.md#contrato-de-api)). Testes em `PurchaseIntegrationTest`.
- [x] T003 [US1] **GTIN no rascunho**: `gtin` e `matchSource` no `ReceiptImportService`, ordem descrição e GTIN. Testes em `ReceiptImportIntegrationTest`, incluindo isolamento por família.

## Phase 2: User Story 2 - Semelhança alta (Priority: P1)

- [x] T004 [US2] **ProductMatcher** e sua entrada no rascunho como terceira origem ([Solutions, ProductMatcher](solutions.md#productmatcher-q4-q5)). `ProductMatcherTest` com os cenários da US2; integração do rascunho.

## Phase 3: User Story 4 - Nomes únicos (Priority: P1)

- [x] T005 [US4] **Regra no backend**: `NameKey` e a recusa de nome repetido em `PurchaseService.create`, sem afetar o cadastro manual ([Solutions, Nome único](solutions.md#nome-único)). `NameKeyTest` e testes de integração (recusa sem gravar, cadastro manual intacto).

## Phase 4: User Story 3 e 4 - Revisão (Priority: P1)

- [x] T006 [US3] **Contrato e selos no frontend**: `types/receipt.ts`, `services/receipt.ts`, `ImportedPurchaseInput` com `receiptGtin`, `Line` com origem, selos e troca de produto no `ReceiptImport` ([Solutions, Frontend](solutions.md#frontend)).
- [x] T007 [US4] **Nome igual no navegador**: `nameKey` em `receiptSuggestions.ts`, ligação por nome igual em `startReview`, validação e mensagem do nome editado repetido. Unitários em `receipt-suggestions.spec.ts`.
- [x] T008 [US3] [US4] **Testes da revisão** em `frontend/tests/receipt-product-matching.spec.ts` (360 px, mocks): selos das origens, troca, `receiptGtin` enviado, nome igual, dois grupos de mesmo nome, nome editado repetido e cupom de 200 itens sem ação por item. Ajustar testes da 017, 034 e 035 afetados, sem mudar o que verificam.

## Phase 5: Fechamento

- [x] T009 **Backend real e celular**: teste em `receipt-import-integration.spec.ts` (rascunho ligado por GTIN confirmado sem produto novo, nome repetido recusado; GTIN ponta a ponta no Java); sem rolagem horizontal a 360 px; screenshots no PR; gates verdes.
- [x] T010 **Status**: marcar a 036 como concluída em `docs/product-vision.md` (tabela de status) ao final do PR.

## Dependências

T001 antes de T002 e T003. T003 antes de T004. T005 depois de T001. T006 depois de T003. T007 e T008 depois de T006. T009 por último.
