# Tasks: Receipt Description Normalization

**Input**: Documentos em `specs/037-receipt-description-normalization/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras, contrato e decisões ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/037-receipt-description-normalization`, criada a partir da `spec/037-receipt-description-normalization` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`). Um commit por task citando o ID.

## Phase 1: User Story 3 - A importação nunca depende da IA (Priority: P1)

**Independent Test**: conforme a US3 da [Spec](spec.md).

- [x] T001 [US3] **Cliente de IA**: propriedades `app.ai.*` e variáveis de ambiente documentadas, interface `DescriptionNormalizer` e `GeminiDescriptionNormalizer` com entrada limitada, saída validada, tempo de 8 s, fallback total e logs sem conteúdo, limite injetável cobrindo o corpo e chave vazia no `application.properties` de teste ([Solutions, Cliente de IA](solutions.md#cliente-de-ia-backend-pacote-receipt)). Testes: `GeminiDescriptionNormalizerTest` com servidor HTTP local falso (inclui demora com limite curto e sem chave sem abrir conexão).

## Phase 2: User Stories 1 e 2 - Nome genérico e ligação (Priority: P1)

- [x] T002 [US1] [US2] **Rascunho**: chamada única no `ReceiptImportService` para os itens pendentes, `aiSuggestion` e `matchSource = "ai"` ([Solutions, Aplicação no rascunho](solutions.md#aplicação-no-rascunho)). Testes em `ReceiptImportIntegrationTest` (contrato, itens da 036 fora da consulta, falha sem efeito, isolamento por família, e descrição já confirmada que não volta ao normalizador: US3.3). Ajustar testes da 036 afetados, sem mudar o que verificam.
- [x] T003 [US1] [US2] **Revisão**: tipos e leitura do rascunho, nome e categoria da IA no produto novo, selo "Suggested by AI" e `fromAi` ([Solutions, Frontend](solutions.md#frontend)). Unitários de leitura do rascunho.
- [ ] T004 [US1] [US2] **Testes da revisão** em `frontend/tests/receipt-description-normalization.spec.ts` (360 px, mocks): casos da [Solutions, Validação](solutions.md#validação). Ajustar testes da 034 a 036 afetados, sem mudar o que verificam.

## Phase 3: Fechamento

- [ ] T005 **Backend real e celular**: fluxo da 036 intacto sem chave (backend do Playwright sobe sem `GEMINI_API_KEY`); sem rolagem horizontal a 360 px; screenshots no PR; gates verdes.

## Dependências

T001 antes de T002. T003 depois de T002. T004 depois de T003. T005 por último.
