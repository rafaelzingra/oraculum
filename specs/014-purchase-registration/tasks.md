# Tasks: Purchase Registration

**Input**: [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md) e [plan.md](plan.md).

**Prerequisites**: Aprovação e merge dos documentos; criação de `feat/014-purchase-registration` a partir de `develop` atualizado.

**Organization**: Tarefas agrupadas por capacidade e User Story. Seguir Red → Green → Refactor: escrever e executar testes antes da implementação correspondente, observar falhas relevantes e depois fazê-los passar.

**Path conventions**: Caminhos relativos à raiz. Testes Java usam as tags e perfis Maven existentes.

## Phase 1: Setup

Nenhuma nova dependência é necessária. Usar banco e serviços isolados conforme [plan.md](plan.md).

## Phase 2: Foundational — Persistência

**Purpose**: Disponibilizar o esquema compartilhado pelas histórias.

- [X] T001 Criar testes de esquema novo e existente, inicialização idempotente, preservação de dados, restrições decimais, vínculos por família e ausência de estruturas de despensa criadas pela feature em `backend/src/test/java/com/oraculum/backend/purchase/PurchaseSchemaIntegrationTest.java`; executá-los e observar falhas antes de T002.
- [X] T002 Evoluir `backend/src/main/resources/schema.sql` para compras e itens com restrições e chaves familiares conforme [solutions.md](solutions.md), fazendo T001 passar.

## Phase 3: User Story 1 — Registrar compra manual (P1, MVP)

**Goal**: Registrar uma compra completa e consultar o resultado confirmado na família autenticada.

**Independent Test**: Selecionar estabelecimento e produtos, confirmar compra com itens e consultar novamente; verificar validação, isolamento, atomicidade e recuperação de resultado desconhecido.

### Tests first

- [X] T003 [P] [US1] Criar testes de serviço e validação em `backend/src/test/java/com/oraculum/backend/purchase/PurchaseServiceTest.java` para datas, decimais exatos, limites, itens repetidos, resolução familiar e rejeição de referências; executá-los antes de T007.
- [X] T004 [P] [US1] Criar testes de integração em `backend/src/test/java/com/oraculum/backend/purchase/PurchaseIntegrationTest.java` para POST e GET mínimo, autenticação, ausência de família, rejeições indistinguíveis, campos extras, isolamento, valores exatos, itens repetidos, rollback e lista de compras inalterada após registro; executá-los antes de T007. Despensa ainda não existe e não deve ser introduzida nesta feature.
- [X] T005 [P] [US1] Criar testes Playwright em `frontend/tests/purchase-create.spec.ts` para cadastro com múltiplos itens e homônimos, cancelamento, dependências vazias ou indisponíveis, confirmação, rejeição, resposta perdida, recuperação, expiração, aviso de reenvio e bloqueio de duplo envio; executá-los antes de T008.
- [X] T006 [P] [US1] Criar testes de validação e comparação decimal em `frontend/tests/purchase-validation.spec.ts`, cobrindo limites, entradas inválidas, equivalência de escala, multiplicidade de itens e confirmação incompleta; executá-los antes de T008.

### Implementation

- [X] T007 [US1] Implementar domínio, repositório, serviço transacional, DTOs e POST/GET mínimo em `backend/src/main/java/com/oraculum/backend/purchase/`, proteger a rota exata em `backend/src/main/java/com/oraculum/backend/auth/SecurityConfig.java` e fazer T003-T004 passar conforme [solutions.md](solutions.md).
- [X] T008 [US1] Implementar tipos, serviço, validação decimal e formulário em `frontend/src/types/purchase.ts`, `frontend/src/services/purchase.ts` e `frontend/src/components/PurchaseRegistration.tsx`; integrar à `frontend/src/pages/ShoppingPage.tsx` e fazer T005-T006 passar. Reutilizar serviços existentes, incluindo distinção entre sessão expirada e acesso indisponível, e não alterar lista ou catálogo.

## Phase 4: User Story 2 — Consultar compras (P1)

**Goal**: Apresentar compras e itens da família, inclusive registros iguais, distinguindo vazio de falha.

**Independent Test**: Consultar compras de duas famílias, verificar dados, identificações e isolamento; testar lista vazia e falha.

### Tests first

- [X] T009 [US2] Criar cenários Playwright de consulta, identidades estáveis, itens repetidos, isolamento, vazio versus falha e navegação em desktop e mobile em `frontend/tests/purchase-list.spec.ts`; executá-los antes de T010. O isolamento e o contrato GET de backend já são cobertos em T004 antes de T007.

### Implementation

- [X] T010 [US2] Implementar apresentação da consulta e seus estados em `frontend/src/components/PurchaseList.tsx` e integrá-la à `frontend/src/pages/ShoppingPage.tsx`, reutilizando `frontend/src/services/purchase.ts` e fazendo T009 passar.

## Phase 5: Polish e Validação

- [ ] T011 Executar os cenários integrados e gates definidos em `specs/014-purchase-registration/plan.md` com serviços e banco isolados; registrar os resultados reais no PR de implementação.

Validação local: build frontend e backend, testes unitários e de integração,
78 testes Playwright, ESLint, Oxlint e Checkstyle passaram. Spotless passou em
cópia isolada com finais de linha LF; o checkout Windows usa CRLF. Dependabot
habilitado, sem alertas abertos na consulta. Falta registrar os resultados no PR.

## Dependencies & Execution Order

- T001 precede T002; a fundação é pré-requisito das histórias.
- T003-T006 podem ser escritos em paralelo, em arquivos distintos, após T002; cada teste relevante deve falhar antes da implementação correspondente.
- T007 depende de T003-T004. T008 depende de T005-T007, pois integra o contrato de backend.
- T009 depende de T008 e precede T010. T010 também depende do GET coberto por T004 e implementado em T007.
- T011 depende de T007, T008 e T010. Alterações na mesma página ou serviço devem ser coordenadas; refatorar apenas após os testes correspondentes ficarem verdes.

## Parallel Examples

```text
T003 PurchaseServiceTest.java
T004 PurchaseIntegrationTest.java
T005 purchase-create.spec.ts
T006 purchase-validation.spec.ts
```

## Implementation Strategy

**MVP**: Concluir fundação e US1, com consulta mínima e testes de registro, e validar o fluxo independentemente.

**Entrega incremental**: Completar US2 com apresentação de compras e estados de consulta; executar regressão, validação integrada e gates antes do PR de implementação.
