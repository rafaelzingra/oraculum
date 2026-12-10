# Tasks: Family Management

**Input**: [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md) e [plan.md](plan.md).

**Prerequisites**: aprovação e merge dos documentos da feature; criação de `feat/010-family-management` a partir de `develop` atualizado.

**TDD**: Em cada grupo, escrever os testes, executá-los e confirmar falha relacionada ao comportamento antes de implementar. Depois executar os mesmos testes verdes e refatorar. Não implementar nesta branch `spec/*`.

**Classificação**: Testes Java novos devem usar as tags `unit` ou `integration` correspondentes aos perfis já configurados da CI.

**Format**: `[P]` indica tarefas independentes em arquivos distintos; `[US1]`, `[US2]` e `[US3]` identificam as histórias da Spec.

## Phase 1: Setup

- [X] T001 Confirmar merge da especificação e branch `feat/010-family-management` a partir de `develop` atualizado, seguindo `specs/010-family-management/plan.md`.
- [X] T002 Preparar PostgreSQL de teste isolado e os pré-requisitos dos testes conforme `specs/010-family-management/plan.md`, sem alterar ou remover dados locais da pessoa usuária.

## Phase 2: Foundational — Esquema e Resultado das Mutações

### Red — Esquema

- [X] T003 Criar testes de integração PostgreSQL em `backend/src/test/java/com/oraculum/backend/member/FamilyMemberSchemaIntegrationTest.java` para banco novo, upgrade de banco com membros responsáveis, reinicialização sem perda de dados ou de principal já designado, ausência de principal automático e rejeição de dois principais ou principal não responsável; executar a inicialização real da aplicação.
- [X] T004 Executar os testes de `backend/src/test/java/com/oraculum/backend/member/FamilyMemberSchemaIntegrationTest.java` e registrar falhas relacionadas ao esquema ainda não implementado.

### Green — Esquema

- [X] T005 Evoluir `backend/src/main/resources/schema.sql` de forma idempotente para adicionar indicador principal não nulo com padrão falso, restrição de responsabilidade e índice único parcial por família, preservando registros existentes.
- [X] T006 Reexecutar os testes de `backend/src/test/java/com/oraculum/backend/member/FamilyMemberSchemaIntegrationTest.java` e confirmar sucesso para inicialização, upgrade, reinicialização e restrições.

### Red — Resultados das Operações Existentes

- [X] T007 [P] Criar testes em `backend/src/test/java/com/oraculum/backend/member/FamilyMutationOutcomeIntegrationTest.java` para rollback após falha anterior ao commit nas operações existentes de família e membro e para distinguir rejeições conhecidas de erros inesperados.
- [X] T008 [P] Criar testes em `frontend/tests/family-mutation-outcomes.spec.ts` para sucesso confirmado, rejeição confirmada, erro inesperado, resposta incompleta, perda de resposta após persistência, falha da consulta posterior e expiração da autenticação nos fluxos existentes de família e membro; verificar que uma consulta bem-sucedida não prova o resultado original nem provoca repetição automática.
- [X] T009 Executar os testes de `backend/src/test/java/com/oraculum/backend/member/FamilyMutationOutcomeIntegrationTest.java` e `frontend/tests/family-mutation-outcomes.spec.ts`, confirmando falhas antes das mudanças correspondentes.

### Green — Resultados das Operações Existentes

- [X] T010 Ajustar fronteiras transacionais e tratamento de erros em `backend/src/main/java/com/oraculum/backend/family/FamilyService.java`, `backend/src/main/java/com/oraculum/backend/family/FamilyController.java`, `backend/src/main/java/com/oraculum/backend/member/FamilyMemberService.java` e `backend/src/main/java/com/oraculum/backend/member/FamilyMemberController.java` para rollback integral, sucesso após commit e rejeições reconhecíveis sem converter erro inesperado em falha confirmada; preservar os contratos anteriores.
- [X] T011 Adaptar `frontend/src/services/family.ts`, `frontend/src/services/member.ts`, `frontend/src/types/family.ts` e `frontend/src/types/member.ts` para distinguir sucesso confirmado, falha confirmada e resultado desconhecido; não converter falha de consulta em família inexistente ou lista vazia.
- [X] T012 Integrar em `frontend/src/App.tsx` os três resultados aos fluxos existentes de criação, responsabilidade e remoção; após resultado desconhecido, consultar os dados sem repetir a mutação nem inferir seu resultado original.
- [X] T013 Reexecutar os testes de `backend/src/test/java/com/oraculum/backend/member/FamilyMutationOutcomeIntegrationTest.java` e `frontend/tests/family-mutation-outcomes.spec.ts` e confirmar os três estados e o rollback.

**Checkpoint**: A fundação preserva os fluxos existentes; os resultados incertos não são anunciados como sucesso ou falha confirmada.

## Phase 3: User Story 1 — Atualizar dados da família (P1)

**Objetivo**: Editar o nome da família atual sem afetar outra família.

**Teste independente**: Autenticar, editar e consultar novamente; verificar persistência, cancelamento, nomes inválidos e isolamento.

### Red

- [X] T014 [P] [US1] Criar testes em `backend/src/test/java/com/oraculum/backend/family/FamilyServiceTest.java` para normalização, limites válidos de 2 e 50 caracteres e inválidos de 1 e 51, nomes repetidos e preservação do vínculo.
- [X] T015 [P] [US1] Criar testes em `backend/src/test/java/com/oraculum/backend/family/FamilyManagementIntegrationTest.java` para `PATCH /families/me`, persistência, rollback em falha, ausência de autenticação ou família e isolamento de outra família.
- [X] T016 [P] [US1] Criar cenários em `frontend/tests/family-edit.spec.ts` para editar, consultar, cancelar, validar nome e tratar resultado desconhecido sem afirmar sucesso ou falha não confirmados.
- [ ] T017 [US1] Executar os testes de `backend/src/test/java/com/oraculum/backend/family/FamilyServiceTest.java`, `backend/src/test/java/com/oraculum/backend/family/FamilyManagementIntegrationTest.java` e `frontend/tests/family-edit.spec.ts` e confirmar falhas de comportamento antes da implementação.

### Green

- [X] T018 [US1] Implementar edição de nome limitada à família autenticada em `backend/src/main/java/com/oraculum/backend/family/FamilyRepository.java`, `backend/src/main/java/com/oraculum/backend/family/FamilyService.java`, `backend/src/main/java/com/oraculum/backend/family/FamilyDtos.java` e `backend/src/main/java/com/oraculum/backend/family/FamilyController.java`.
- [X] T019 [US1] Implementar chamada, edição, cancelamento e apresentação de resultado em `frontend/src/services/family.ts` e `frontend/src/App.tsx`, reutilizando a fundação de resultados.
- [X] T020 [US1] Reexecutar os testes de `backend/src/test/java/com/oraculum/backend/family/FamilyServiceTest.java`, `backend/src/test/java/com/oraculum/backend/family/FamilyManagementIntegrationTest.java` e `frontend/tests/family-edit.spec.ts` e confirmar sucesso.

## Phase 4: User Story 2 — Atualizar dados de membros (P1)

**Objetivo**: Editar o nome de um membro preservando identidade, família, responsabilidade e eventual designação principal.

**Teste independente**: Criar membro, inclusive principal preparado no banco de teste, editar o nome e confirmar os demais atributos e o isolamento em nova consulta.

### Red

- [X] T021 [P] [US2] Ampliar `backend/src/test/java/com/oraculum/backend/member/FamilyMemberServiceTest.java` com testes de normalização, limites válidos de 2 e 50 caracteres e inválidos de 1 e 51, nomes repetidos e preservação de identidade, família, responsabilidade e indicador principal.
- [X] T022 [P] [US2] Criar testes em `backend/src/test/java/com/oraculum/backend/member/FamilyMemberEditIntegrationTest.java` para `PATCH /families/me/members/{memberId}/name`, rollback em falha, membro inexistente ou de outra família, autenticação e preservação de um principal preparado diretamente no banco isolado.
- [X] T023 [P] [US2] Criar cenários em `frontend/tests/family-member-edit.spec.ts` para edição e cancelamento, resultado desconhecido, homônimos com identificadores completos e rótulos acessíveis, e alteração somente do registro selecionado.
- [ ] T024 [US2] Executar os testes de `backend/src/test/java/com/oraculum/backend/member/FamilyMemberServiceTest.java`, `backend/src/test/java/com/oraculum/backend/member/FamilyMemberEditIntegrationTest.java` e `frontend/tests/family-member-edit.spec.ts` e confirmar falhas antes da implementação.

### Green

- [X] T025 [US2] Expor e mapear `primary` preservando os campos existentes em `backend/src/main/java/com/oraculum/backend/member/FamilyMember.java`, `backend/src/main/java/com/oraculum/backend/member/FamilyMemberDtos.java` e `backend/src/main/java/com/oraculum/backend/member/FamilyMemberRepository.java`.
- [X] T026 [US2] Implementar atualização exclusiva do nome e a rota protegida em `backend/src/main/java/com/oraculum/backend/member/FamilyMemberRepository.java`, `backend/src/main/java/com/oraculum/backend/member/FamilyMemberService.java` e `backend/src/main/java/com/oraculum/backend/member/FamilyMemberController.java`.
- [X] T027 [US2] Implementar tipos, serviço, edição e cancelamento por identificador em `frontend/src/types/member.ts`, `frontend/src/services/member.ts` e `frontend/src/App.tsx`; distinguir homônimos com identificador completo e rótulos acessíveis.
- [X] T028 [US2] Reexecutar os testes de `backend/src/test/java/com/oraculum/backend/member/FamilyMemberServiceTest.java`, `backend/src/test/java/com/oraculum/backend/member/FamilyMemberEditIntegrationTest.java` e `frontend/tests/family-member-edit.spec.ts` e confirmar sucesso.

## Phase 5: User Story 3 — Identificar responsável principal (P2)

**Objetivo**: Selecionar, substituir ou remover um principal opcional sem criar permissões ou reduzir o número de responsáveis.

**Teste independente**: Marcar dois membros responsáveis, selecionar e substituir o principal e consultar ambos, verificando no máximo um principal e preservação das responsabilidades.

### Red

- [X] T029 [P] [US3] Criar testes em `backend/src/test/java/com/oraculum/backend/member/FamilyPrimaryIntegrationTest.java` para seleção, substituição, rollback durante a troca, remoção da designação, desmarcação e exclusão do principal, alvos inválidos, autenticação, ausência de família e isolamento; validar as respostas e o contrato anterior de responsabilidade.
- [X] T030 [P] [US3] Criar testes em `backend/src/test/java/com/oraculum/backend/member/FamilyPrimaryConcurrencyIntegrationTest.java` com transações PostgreSQL independentes e sincronização controlada para seleção versus seleção, seleção versus desmarcação e seleção versus remoção, exercitando ambas as ordens; verificar os três invariantes e os demais responsáveis no banco.
- [X] T031 [P] [US3] Criar cenários em `frontend/tests/family-primary.spec.ts` para ausência, seleção, substituição, remoção do principal, resultado desconhecido e preservação dos demais responsáveis, inclusive homônimos.
- [ ] T032 [US3] Executar os testes de `backend/src/test/java/com/oraculum/backend/member/FamilyPrimaryIntegrationTest.java`, `backend/src/test/java/com/oraculum/backend/member/FamilyPrimaryConcurrencyIntegrationTest.java` e `frontend/tests/family-primary.spec.ts` e confirmar falhas antes da implementação.

### Green

- [X] T033 [US3] Implementar operações transacionais com bloqueio prévio da família e validação do membro em `backend/src/main/java/com/oraculum/backend/family/FamilyRepository.java`, `backend/src/main/java/com/oraculum/backend/member/FamilyMemberRepository.java` e `backend/src/main/java/com/oraculum/backend/member/FamilyMemberService.java`; garantir rollback e limpeza do principal na desmarcação ou remoção.
- [X] T034 [US3] Implementar `PUT /families/me/members/{memberId}/primary` e `DELETE /families/me/primary-responsible` com lista atualizada em `backend/src/main/java/com/oraculum/backend/member/FamilyMemberController.java` e `backend/src/main/java/com/oraculum/backend/family/FamilyController.java`; proteger a nova rota em `backend/src/main/java/com/oraculum/backend/auth/SecurityConfig.java`.
- [X] T035 [US3] Implementar chamadas e controles de principal em `frontend/src/services/member.ts` e `frontend/src/App.tsx`, substituindo a lista completa após sucesso e preservando os estados de resultado desconhecido.
- [X] T036 [US3] Reexecutar os testes de `backend/src/test/java/com/oraculum/backend/member/FamilyPrimaryIntegrationTest.java`, `backend/src/test/java/com/oraculum/backend/member/FamilyPrimaryConcurrencyIntegrationTest.java` e `frontend/tests/family-primary.spec.ts` e confirmar sucesso.

## Phase 6: Polish e Validação

- [X] T037 Refatorar apenas o necessário em `backend/src/main/java/com/oraculum/backend/family/`, `backend/src/main/java/com/oraculum/backend/member/` e `frontend/src/`, mantendo os testes verdes e sem ampliar o escopo.
- [X] T038 Validar a regressão de criação e consulta de família e adição, listagem, responsabilidade e remoção de membros com os testes de `frontend/tests/family-members.spec.ts` e `backend/src/test/java/com/oraculum/backend/member/`.
- [X] T039 Atualizar somente documentação de uso diretamente afetada em `docs/local-development.md` se os fluxos ou instruções existentes exigirem ajuste.
- [X] T040 Executar os gates de frontend definidos em `specs/010-family-management/plan.md`: build, Playwright, ESLint e lint adicional; registrar sucesso, falha ou não execução.
- [X] T041 Executar os gates de backend definidos em `specs/010-family-management/plan.md`: build, unit tests, integration tests, Checkstyle e Spotless; registrar sucesso, falha ou não execução.
- [X] T042 Verificar Dependabot e a regra de merge para severidades aplicáveis conforme `docs/ai-handbook.md`; registrar indisponibilidade sem tratá-la como consulta vazia.
- [X] T043 Executar os cenários de validação de `specs/010-family-management/plan.md` em ambiente isolado e registrar evidências e resultados dos gates em `specs/010-family-management/tasks.md` antes do PR de implementação.

### Evidências de validação

- T003–T006: Red do upgrade por coluna ausente; Green de banco novo, upgrade, reinicialização e restrições em PostgreSQL isolado.
- T009: Red observado em rollback/classificação no backend e nos estados da interface; Green dos cenários correspondentes.
- T017, T024 e T032: os testes foram escritos antes da implementação; no Red o frontend falhou por comportamento ausente, mas o backend falhou na compilação por métodos ainda inexistentes, sem executar os testes. Não é possível comprovar retroativamente um Red comportamental do backend; itens mantidos abertos.
- Verificação posterior: em cópia isolada, desativar a persistência de cada uma das três histórias provocou falhas comportamentais nos testes de integração correspondentes; com o código atual, os testes de unidade, integração e concorrência das três histórias passaram. Esta verificação não altera o histórico do Red original.
- Backend: build, testes unitários, testes de integração e Checkstyle passaram em contêiner Java 21. O `clean` exigiu cópias temporárias por causa do volume montado em `target`.
- Spotless: falhou no checkout Windows por finais de linha CRLF preexistentes; passou em cópia temporária com arquivos Java normalizados para LF, sem alterar arquivos não relacionados.
- Frontend: build, ESLint, oxlint e 27 testes Playwright passaram; o fluxo integrado usou backend e PostgreSQL isolados.
- Dependabot: alertas de vulnerabilidade habilitados; consulta retornou zero alertas abertos. Proteção de branch e rulesets não puderam ser consultados: GitHub retornou HTTP 403 para o plano atual. O Handbook bloqueia merge com vulnerabilidade crítica ou alta não aprovada.
- T039: o runbook local não descreve os controles de família e não exige alteração para estes fluxos.
- T043: serviços iniciados pelo Compose em projeto isolado; frontend e backend responderam, e o fluxo integrado de família e principal passou no Playwright. Upgrade, concorrência e rollback foram validados em PostgreSQL isolado.

## Dependencies & Execution Order

- Phase 1 precede Phase 2. A fundação T003-T013 precede as três histórias.
- US1 e US2 são incrementos independentes após a fundação. US3 depende de T025 para fornecer `primary` nas respostas de membro antes da integração de T034-T035, mas não do restante da US2 nem da US1; não editar os mesmos arquivos simultaneamente.
- US2 valida preservação de principal usando registro preparado no banco de teste, sem depender de a interface ou as rotas da US3 estarem prontas.
- Para cada ciclo, todos os testes Red e sua execução devem preceder a implementação correspondente; o checkpoint Green deve concluir antes de marcar a história como concluída.
- Phase 6 depende das três histórias e da fundação. O PR de implementação depende da validação e da revisão independente exigidas pelo AI Handbook.

## Parallel Opportunities

- **Fundação**: T007 e T008 podem ser preparados em paralelo após T006; T009 aguarda ambos.
- **US1**: T014, T015 e T016 podem ser preparados em paralelo; T017 aguarda os três.
- **US2**: T021, T022 e T023 podem ser preparados em paralelo; T024 aguarda os três.
- **US3**: T029, T030 e T031 podem ser preparados em paralelo; T032 aguarda os três.
- Implementações que alteram os mesmos serviços, controllers ou `frontend/src/App.tsx` devem ser coordenadas sequencialmente.

## Implementation Strategy

- **MVP**: concluir a fundação e US1 e validá-las independentemente, sem declarar a Feature 010 concluída.
- **Incremental**: acrescentar US2 e US3 com seus próprios ciclos Red/Green/Refactor e testes independentes.
- **Conclusão**: executar regressão, quality gates e validação integrada antes do PR; não criar contas de membro, permissões, convites ou múltiplas famílias.
