# Tasks: Receipt Import

**Input**: Documentos em `specs/017-receipt-import/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Uma tarefa manual de viabilidade (etapa 0) e, depois, tarefas por user story, divididas em backend, frontend e validação. Contratos, regras e decisões técnicas ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: T001 em diante só começam quando T000 passar no critério de saída do [Plan](plan.md#etapa-0--prova-de-viabilidade-da-consulta-à-sefaz-antes-de-qualquer-implementação) **e** as Features 019 e 021 estiverem mergeadas na `develop`. A implementação acontece em `feat/017-receipt-import`.

## Phase 0: Viabilidade (manual)

- [ ] T000 **[MANUAL — Rafael]** Executar a etapa 0 do [Plan](plan.md) com cupons reais e a conta AWS do Rafael. O agente não cria recursos na AWS, não pede nem manuseia credenciais e não recebe cupons sem anonimização. **Entregáveis**, num PR de docs que atualiza o [Grill](grill.md):
  - Resultado: **passou** ou **bloqueado** (captcha, desafio, `403`/bloqueio vindo da AWS, timeouts), com status, tempos e a comparação com a rede residencial.
  - Allowlist: a cadeia de hosts observada em cada consulta, inclusive nos redirecionamentos.
  - Formatos de QR: as versões encontradas (v2, v3) e um exemplo de cada, com a chave trocada por uma sintética com DV válido.
  - Páginas anonimizadas: uma por cupom, sem CPF e sem nome do consumidor, com a chave sintética, para servir de fixture em `backend/src/test/resources/receipt/`.

  Se o resultado for **bloqueado**, a feature para e volta para decisão do Rafael. Nenhuma tarefa abaixo é iniciada.

## Phase 1: Foundational (backend)

- [ ] T001 Implementar a consulta do cupom no backend, no pacote `receipt`, conforme [Solutions](solutions.md) (validação do QR e da chave, consulta à SEFAZ, interpretação da página) e as etapas 2 e 3 do [Plan](plan.md):
  - validação do QR e da chave com os formatos entregues em T000;
  - política de hosts com a allowlist de T000 como constante de produção, e a substituição só em `src/test`, ativada pelo perfil de teste;
  - cliente HTTP com redirecionamentos manuais, bloqueio de endereços privados, timeouts e limite de resposta;
  - `SefazSpReceiptParser` com Jsoup e as fixtures de T000.

  Inclui testes unitários: QR e chave, allowlist (inclusive a rejeição de `localhost` fora do perfil de teste), redirecionamentos contra o `HttpServer` do JDK, parser tudo ou nada, dados do consumidor ignorados e decimais sem arredondamento.

## Phase 2: User Story 1 - Importar compra pela foto do cupom (Priority: P1)

**Goal**: Foto (câmera ou galeria) → rascunho → revisão → compra registrada pela 014 com a chave de acesso.

**Independent Test**: conforme a US1 da [Spec](spec.md).

- [ ] T002 [US1] **Backend da US1**:
  - persistência de `purchase.access_key`, em `schema.sql` ou migration conforme a 022;
  - endpoint `POST /families/me/receipt-imports`, com `alreadyImported` por família e os erros `RECEIPT_UNSUPPORTED` e `RECEIPT_LOOKUP_FAILED`;
  - campo opcional `accessKey` no `POST /families/me/purchases`.

  Testes de integração: rascunho a partir do stub, `alreadyImported` só para a mesma família, confirmação gravando a chave, nada gravado ao montar o rascunho e testes da 014 passando sem alteração.
- [ ] T003 [US1] **Frontend da US1**:
  - ações "Tirar foto" e "Escolher da galeria", com `zxing-wasm` carregado sob demanda e `.wasm` servido pela própria origem;
  - chamada do rascunho e tela de revisão com data, seleção de estabelecimento existente e associação a produto existente;
  - equivalência de unidade (Q1), valores do cupom como referência, validação de casas decimais da 014 (Q2) e remoção de linhas;
  - aviso de cupom já importado (Q3);
  - confirmação com o "Resultado do Registro" da 014, e cancelamento sem gravar;
  - layout de celular da 021.
- [ ] T004 [US1] **Validação da US1**:
  - Playwright com viewport de celular, imagens com QR gerado e rascunho por `page.route`, cobrindo os cenários 1 a 12 da US1: câmera e galeria, linhas repetidas e removidas, unidade equivalente e sem equivalência, decimais excedentes, aviso de duplicidade e cancelamento;
  - uma spec de integração com o backend real, que confirma uma compra importada e a encontra na consulta de compras.

## Phase 3: User Story 2 - Registro manual quando a importação falha (Priority: P1)

**Goal**: As três falhas distintas, cada uma com acesso ao registro manual, sem nada gravado.

**Independent Test**: conforme a US2 da [Spec](spec.md). O backend desta US (erros do endpoint e falhas da consulta) é entregue em T001 e T002.

- [ ] T005 [US2] **Frontend da US2**: estado "QR não lido", decidido no navegador, com nova foto; "cupom não suportado"; "falha de consulta" com tentar novamente; e, em todos, "Registrar manualmente", que abre o formulário da 014 vazio. Nenhum dado parcial é exibido como lido.
- [ ] T006 [US2] **Validação da US2**: Playwright cobrindo imagem sem QR, `422` e `502` (incluindo a nota ainda não disponível, simulada como `502`), as mensagens distintas, a abertura do registro manual e nenhuma compra criada. Teste de integração no backend: QR fora da allowlist e redirecionamento para fora dela não geram requisição ao destino (SC-004).

## Phase 4: User Story 3 - Itens já conhecidos vêm preenchidos (Priority: P2)

**Goal**: A associação de descrição gravada na confirmação e o produto preenchido nas importações seguintes da família.

**Independent Test**: conforme a US3 da [Spec](spec.md).

- [ ] T007 [US3] **Backend da US3**:
  - tabela `receipt_description_mapping` e normalização (Solutions);
  - campo opcional `receiptDescription` por item;
  - no `PurchaseService`, deduplicação das descrições normalizadas (vale a última linha), seguida de um único `INSERT ... ON CONFLICT` na transação da compra (etapa 4 do [Plan](plan.md));
  - `suggestedProduct` no rascunho, só com produto existente da família atual.

  Testes de integração: preenchimento na segunda importação, troca de produto que atualiza a associação, descrições repetidas na mesma compra (variando maiúsculas e espaços, produtos A e B, resultando numa única associação para B, sem erro), rascunho cancelado sem associação e isolamento entre famílias.
- [ ] T008 [US3] **Frontend da US3**: enviar `receiptDescription` em cada item, mostrar de forma identificável o produto preenchido por associação e permitir trocá-lo.
- [ ] T009 [US3] **Validação da US3**: Playwright com rascunho contendo `suggestedProduct`, cobrindo item preenchido, troca de produto refletida no envio e item sem sugestão.

## Phase 5: User Story 4 - Criar produto ou estabelecimento no fluxo (Priority: P2)

**Goal**: Produto e estabelecimento novos criados na revisão e gravados só na confirmação.

**Independent Test**: conforme a US4 da [Spec](spec.md).

- [ ] T010 [US4] **Backend da US4**: `newStore` e `newProducts`, com `newProductKey` nos itens, criados na transação da compra, reutilizando a validação e a gravação de `ProductService` e `StoreService` vigentes (Solutions, Confirmação). Testes de integração: criação com várias linhas usando o mesmo produto novo, exatamente um entre `storeId`/`newStore` e entre `productId`/`newProductKey`, e rollback total (item inválido resulta em nenhuma compra, cadastro ou associação).
- [ ] T011 [US4] **Frontend da US4**: a opção "criar novo" nos seletores abre o formulário de cadastro existente em modo local, com nome sugerido pelo cupom e unidade sugerida pela equivalência (FR-014). Os dados são validados pelas regras da 011, da 013 e da 019 no momento da criação, preservando o rascunho. A comparação do "Resultado do Registro" usa nome, categoria e unidade nos itens de produto novo.
- [ ] T012 [US4] **Validação da US4**: Playwright cobrindo a criação de estabelecimento e de produto com sugestões, cadastro inválido com o rascunho preservado, e cancelamento depois de criar localmente sem nenhum cadastro gravado. A spec de integração de T004 é estendida com um produto novo.

## Dependencies & Execution Order

- **T000** bloqueia todas as demais. O merge das Features 019 e 021 também bloqueia T001 em diante.
- **Backend**: T001 → T002 → T007 → T010. T002, T007 e T010 alteram `PurchaseService` e o contrato do `POST /families/me/purchases`, então são sequenciais.
- **Frontend**: T003 depende de T002. T005 depende de T003. T008 depende de T003 e T007. T011 depende de T003 e T010. Todas alteram a tela de revisão, então são sequenciais entre si.
- **Validação**: cada tarefa de validação depende do frontend e do backend da sua US (T004: T002, T003; T006: T001, T005; T009: T007, T008; T012: T010, T011).

### Parallel Opportunities

- Depois de T002, o backend (T007, T010) e o frontend (T003, T005) podem andar em paralelo.
- As specs Playwright de US diferentes ficam em arquivos distintos (`frontend/tests/receipt-import*.spec.ts`) e podem ser escritas em paralelo.

## Implementation Strategy

1. MVP: T001 a T006 (US1 e US2, ambas P1) entregam a importação com o registro manual como saída para falhas.
2. Depois US3 e US4 (P2), que reduzem o trabalho a partir da segunda importação e evitam sair do fluxo.

## Critério de conclusão

A feature termina quando todas as tarefas acima estão concluídas, todos os gates do handbook (Frontend Build, ESLint, auditoria de dependências, Backend Build, Checkstyle, Spotless, Unit Tests, Integration Tests, Playwright) passam e o PR para a `develop` segue o template do handbook com os resultados reais, revisado por um revisor independente.
