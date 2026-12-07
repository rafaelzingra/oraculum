# Tasks: Product Catalog Foundation

**Input**: [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md) e [plan.md](plan.md).

**Prerequisites**: aprovação e merge dos documentos da feature; criação de `feat/011-product-catalog-foundation` a partir de `develop` atualizado.

**TDD**: Escrever os testes antes do comportamento correspondente, executar e observar falha relacionada ao requisito, implementar e reexecutar os mesmos testes. Se faltarem tipos ou assinaturas para compilar, preparar somente o mínimo necessário e repetir o Red antes de implementar o comportamento. Não implementar nesta branch `spec/*`.

**Classificação**: Testes Java novos usam as tags `unit` ou `integration` dos perfis existentes. `[P]` indica tarefas independentes em arquivos distintos; `[US1]`, `[US2]` e `[US3]` identificam as histórias da Spec.

## Phase 1: Setup

- [ ] T001 Confirmar merge da especificação e branch `feat/011-product-catalog-foundation` a partir de `develop` atualizado, conforme `specs/011-product-catalog-foundation/plan.md`.
- [ ] T002 Preparar PostgreSQL, backend e frontend de teste isolados conforme `specs/011-product-catalog-foundation/plan.md`, sem alterar ou remover dados, volumes ou serviços locais da pessoa usuária.

## Phase 2: Foundational — Esquema de Produtos

### Red

- [ ] T003 Criar testes de integração em `backend/src/test/java/com/oraculum/backend/product/ProductSchemaIntegrationTest.java` para banco novo, banco existente com famílias e membros, reinicialização idempotente, preservação dos dados, chave estrangeira, campos obrigatórios, limites de texto, unidades permitidas e coexistência de produtos idênticos; exercitar a inicialização real da aplicação.
- [ ] T004 Executar `backend/src/test/java/com/oraculum/backend/product/ProductSchemaIntegrationTest.java` e registrar falhas relacionadas ao esquema ainda não implementado.

### Green

- [ ] T005 Evoluir `backend/src/main/resources/schema.sql` com tabela de produtos, UUID, referência obrigatória à família, nome e categoria com limites, unidade restrita aos cinco valores e sem unicidade dos atributos; preservar inicialização idempotente e dados existentes.
- [ ] T006 Reexecutar `backend/src/test/java/com/oraculum/backend/product/ProductSchemaIntegrationTest.java` e confirmar banco novo, upgrade, reinicialização, restrições e duplicatas.

**Checkpoint**: O esquema suporta produtos por família sem alterar os dados existentes.

## Phase 3: User Story 1 — Cadastrar produtos da família (P1)

**Objetivo**: Cadastrar produto com nome, categoria e unidade para a família autenticada, tratando validação e os três resultados da operação.

**Teste independente**: Enviar cadastro autenticado e verificar o registro no banco isolado; testar o formulário e a recuperação com respostas controladas. A consulta ponta a ponta da Spec depende também da US2.

### Red

- [ ] T007 [P] [US1] Criar testes unitários em `backend/src/test/java/com/oraculum/backend/product/ProductServiceTest.java` para nome e categoria ausentes, espaços externos e internos, capitalização, limites de 1, 2, 50 e 51 pontos de código Unicode, as cinco unidades válidas e unidade ausente ou inválida.
- [ ] T008 [P] [US1] Criar testes de integração em `backend/src/test/java/com/oraculum/backend/product/ProductCreateIntegrationTest.java` para `POST /families/me/products`, resposta 201 após commit, persistência por família, duplicatas, autenticação, ausência de família, corpo inválido, campos adicionais ou identificadores de família e usuário no corpo ou em parâmetros, rejeição reconhecível inclusive em erro de parsing, falha inesperada e rollback após inserção antes do commit.
- [ ] T009 [P] [US1] Criar cenários em `frontend/tests/product-create.spec.ts` para cadastro, cancelamento, limites e Unicode equivalentes ao backend, as cinco unidades, categoria em texto, sucesso e rejeição confirmados, erro inesperado, resposta incompleta ou divergente, resposta perdida, recuperação falha, autenticação expirada e ausência de repetição automática; usar consultas controladas e requisições atrasadas para verificar bloqueio de novos envios e consultas durante cadastro ou recuperação pendentes.
- [ ] T010 [P] [US1] Criar cenário integrado em `frontend/tests/product-catalog-integration.spec.ts` com frontend, backend e PostgreSQL isolados para cadastro e consulta, categorias distintas, cada uma das cinco unidades, duplicatas e isolamento entre duas famílias; preparar os dados pelo fluxo autenticado real.
- [ ] T011 [US1] Executar os testes de `backend/src/test/java/com/oraculum/backend/product/ProductServiceTest.java`, `backend/src/test/java/com/oraculum/backend/product/ProductCreateIntegrationTest.java`, `frontend/tests/product-create.spec.ts` e `frontend/tests/product-catalog-integration.spec.ts`; se necessário, criar somente assinaturas mínimas explicitamente não implementadas em `backend/src/main/java/com/oraculum/backend/product/` para compilar, e registrar falhas de comportamento antes de implementá-lo.

### Green

- [ ] T012 [US1] Implementar o modelo, validação por pontos de código e persistência transacional em `backend/src/main/java/com/oraculum/backend/product/Product.java`, `backend/src/main/java/com/oraculum/backend/product/ProductRepository.java` e `backend/src/main/java/com/oraculum/backend/product/ProductService.java`, obtendo a família pela conta autenticada e preservando duplicatas.
- [ ] T013 [US1] Implementar o contrato estrito de criação e rejeições reconhecíveis, inclusive falhas anteriores ao serviço, em `backend/src/main/java/com/oraculum/backend/product/ProductDtos.java` e `backend/src/main/java/com/oraculum/backend/product/ProductController.java`; proteger a rota em `backend/src/main/java/com/oraculum/backend/auth/SecurityConfig.java` sem alterar contratos existentes.
- [ ] T014 [US1] Implementar tipos, serviço e formulário em `frontend/src/types/product.ts`, `frontend/src/services/product.ts` e `frontend/src/App.tsx`, reutilizando `frontend/src/services/mutation.ts`; validar resposta e dados normalizados, permitir cancelamento e tratar os três resultados sem repetir ou inferir o cadastro após resposta perdida.
- [ ] T015 [US1] Reexecutar `backend/src/test/java/com/oraculum/backend/product/ProductServiceTest.java`, `backend/src/test/java/com/oraculum/backend/product/ProductCreateIntegrationTest.java` e `frontend/tests/product-create.spec.ts` e confirmar sucesso; o cenário integrado de consulta aguarda a US2.

**Checkpoint**: Cadastro é testável pelo contrato e banco; a recuperação simulada da interface não afirma resultados desconhecidos.

## Phase 4: User Story 2 — Consultar o catálogo atual (P1)

**Objetivo**: Consultar todos os produtos da família atual, inclusive registros idênticos, distinguindo catálogo vazio de falha.

**Teste independente**: Preparar produtos diretamente no banco isolado para duas famílias e consultar cada catálogo; testar a interface com respostas controladas.

### Red

- [ ] T016 [P] [US2] Criar testes em `backend/src/test/java/com/oraculum/backend/product/ProductListIntegrationTest.java` para `GET /families/me/products`, famílias distintas, autenticação e família ausentes, identificadores em parâmetros, lista vazia e registros idênticos sem deduplicação, incluindo categorias e unidades distintas preparadas no banco.
- [ ] T017 [P] [US2] Criar cenários em `frontend/tests/product-list.spec.ts` para carregamento, catálogo vazio, falha de consulta, família ausente, categorias e unidades apresentadas, produtos idênticos em itens separados e requisições atrasadas; verificar que falha não é exibida como lista vazia.
- [ ] T018 [US2] Executar os testes de `backend/src/test/java/com/oraculum/backend/product/ProductListIntegrationTest.java` e `frontend/tests/product-list.spec.ts`; se necessário, preparar somente assinaturas mínimas explicitamente não implementadas em `backend/src/main/java/com/oraculum/backend/product/` e registrar falhas de comportamento antes de implementar a consulta.

### Green

- [ ] T019 [US2] Implementar consulta limitada à família autenticada, rejeição de identificadores em parâmetros e retorno de todos os registros em `backend/src/main/java/com/oraculum/backend/product/ProductRepository.java`, `backend/src/main/java/com/oraculum/backend/product/ProductService.java` e `backend/src/main/java/com/oraculum/backend/product/ProductController.java`.
- [ ] T020 [US2] Implementar carregamento e apresentação do catálogo em `frontend/src/services/product.ts` e `frontend/src/App.tsx`, usando o identificador para cada item, distinguindo vazio de erro e coordenando consultas, cadastro e recuperação sem sobreposição ou envio duplicado.
- [ ] T021 [US2] Reexecutar `backend/src/test/java/com/oraculum/backend/product/ProductListIntegrationTest.java`, `frontend/tests/product-list.spec.ts`, `frontend/tests/product-create.spec.ts` e `frontend/tests/product-catalog-integration.spec.ts`; confirmar consulta, isolamento, recuperação e regressão do cadastro.

## Phase 5: User Story 3 — Classificar produtos e informar unidades (P2)

**Objetivo**: Confirmar categorias informadas em texto e as cinco unidades em cadastro e consulta, sem entidade separada ou conversões.

**Teste independente**: Cadastrar produtos com categorias iguais ou distintas e com cada unidade; consultar novamente e conferir os atributos.

Os comportamentos desta história são obrigatórios no cadastro e na consulta das US1 e US2. Por isso, seus testes foram escritos antes da implementação em T007, T009, T010, T016 e T017, sem duplicar uma implementação posterior.

- [ ] T022 [US3] Executar os cenários de categoria, limites Unicode e cinco unidades em `backend/src/test/java/com/oraculum/backend/product/ProductServiceTest.java`, `frontend/tests/product-create.spec.ts`, `backend/src/test/java/com/oraculum/backend/product/ProductListIntegrationTest.java` e `frontend/tests/product-catalog-integration.spec.ts`; confirmar persistência e consulta sem catálogo separado, quantidade ou conversão.

## Phase 6: Polish e Validação

- [ ] T023 Refatorar apenas o necessário em `backend/src/main/java/com/oraculum/backend/product/` e `frontend/src/`, mantendo os testes verdes e o escopo da Spec.
- [ ] T024 Validar a regressão de autenticação, família e membros com os testes existentes em `backend/src/test/java/com/oraculum/backend/` e `frontend/tests/family-members.spec.ts`, sem alterar seus contratos.
- [ ] T025 Atualizar `docs/local-development.md` somente se os fluxos ou instruções existentes forem diretamente afetados; caso contrário, registrar que não houve necessidade em `specs/011-product-catalog-foundation/tasks.md`.
- [ ] T026 Executar os gates de frontend de `specs/011-product-catalog-foundation/plan.md`: build, Playwright, ESLint e lint adicional; registrar sucesso, falha ou não execução em `specs/011-product-catalog-foundation/tasks.md`.
- [ ] T027 Executar os gates de backend de `specs/011-product-catalog-foundation/plan.md`: build, unit tests, integration tests, Checkstyle e Spotless; registrar sucesso, falha ou não execução em `specs/011-product-catalog-foundation/tasks.md`.
- [ ] T028 Verificar Dependabot e a regra de merge para severidades aplicáveis em `docs/ai-handbook.md`; registrar o resultado ou a indisponibilidade em `specs/011-product-catalog-foundation/tasks.md`, sem tratar consulta indisponível como vazia.
- [ ] T029 Executar os cenários de validação de `specs/011-product-catalog-foundation/plan.md` em ambiente isolado e registrar evidências e resultados em `specs/011-product-catalog-foundation/tasks.md` antes do PR de implementação.

## Dependencies & Execution Order

- Phase 1 precede Phase 2. T003 e T004 precedem T005; T006 conclui a fundação.
- US1 depende da fundação. T007-T010 precedem T011; T011 precede T012-T014; T015 valida o cadastro. O teste integrado criado em T010 só fica verde após a consulta da US2.
- US2 depende da fundação e segue a US1 nesta execução para integrar os arquivos compartilhados. T016 e T017 precedem T018; T018 precede T019 e T020; T021 valida as duas histórias integradas.
- US3 reutiliza os comportamentos e testes criados antes da implementação nas US1 e US2; T022 depende de T015 e T021. Não criar uma segunda implementação para categoria ou unidade.
- Phase 6 depende das três histórias. O PR de implementação depende da validação e da revisão independente exigidas pelo AI Handbook.
- Trabalhos que alteram os mesmos arquivos de backend, `frontend/src/services/product.ts` ou `frontend/src/App.tsx` devem ser coordenados sequencialmente.

## Parallel Opportunities

- **US1**: T007, T008, T009 e T010 podem ser preparados em paralelo após T006; T011 aguarda os quatro.
- **US2**: T016 e T017 podem ser preparados em paralelo após T015; T018 aguarda ambos.
- **US3**: Os testes de backend e interface de T022 podem ser executados em paralelo após T015 e T021, usando recursos de teste isolados.

## Implementation Strategy

- **Incremento inicial**: concluir a fundação e o cadastro da US1, verificando a persistência diretamente no banco e a interface com consultas controladas.
- **MVP integrado**: acrescentar a consulta da US2 e executar o cenário ponta a ponta de T010. A consulta posterior exigida pela Spec não é declarada concluída apenas com a US1.
- **Classificação**: validar a US3 por meio dos testes escritos antes das implementações das US1 e US2; não duplicar funcionalidades.
- **Conclusão**: executar regressão, quality gates e validação integrada antes do PR, sem adicionar edição ou exclusão de produtos, categorias próprias, compras, preços ou estoque.
