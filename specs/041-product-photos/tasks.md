# Tasks: Product Photos

**Input**: Documentos em `specs/041-product-photos/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras, decisões e contrato ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/041-product-photos`, criada a partir da `spec/041-product-photos` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. A chave do Pexels só o Rafael fornece: o desenvolvimento usa Pexels simulado e T009 é aceite depois do merge.

> **Provedor trocado para o Open Food Facts (2026-12-16).** Fotos reais das embalagens, sem chave, teto de 8 buscas por minuto, higiene/pet/limpeza nos projetos irmãos (Beauty, Pet Food, Products) e V15/V16. Onde este arquivo diz Pexels ou Pixabay, vale o Open Food Facts. O contrato atual está no [Solutions](solutions.md) e na seção "Mudança de provedor" da [Spec](spec.md).
>
> **Provedor trocado para o Pixabay (2026-12-15).** O Pexels parou de emitir chaves. Onde este arquivo diz Pexels, vale o Pixabay; o teto passou a 90 buscas por minuto, com cache de 24 h por termo, e a miniatura escolhida é baixada e guardada (V12). O contrato atual está no [Solutions](solutions.md) e na seção "Mudança de provedor" da [Spec](spec.md).

## Phase 1: User Story 1 - Ver a foto (Priority: P1)

**Independent Test**: conforme a US1 da [Spec](spec.md).

- [x] T001 [US1] **Dados e configuração**: migration `V11__product_photo.sql` com `product_photo` (FK composta `(family_id, product_id)` para `product`, `claimed_until`), `photo_search_attempt` (índice em `attempted_at`) e as linhas pendentes dos produtos existentes, propriedades `app.photos.*`, repasse de `PEXELS_API_KEY` e `PEXELS_BASE_URL` no `compose.yaml`, `.env.example` só com o nome, `PEXELS_API_KEY` vazia em `scripts/dev/test.mjs` e nos testes ([Solutions, Dados e Configuração](solutions.md#dados-migration-v11__product_photosql)). Teste de migration (inclui FK composta: produto de outra família é rejeitado; apagar o produto apaga a foto e mantém as tentativas).
- [x] T002 [US1] **Cliente Pexels** (`PhotoSearchClient`, implementação real e simulada) e criação da linha pendente em `ProductRepository.create` ([Solutions, Pexels e Fluxo](solutions.md#pexels-photosearchclient-interface)). Testes: SC-001 e produto criado pelo cupom.
- [x] T003 [US1] **Lote e segurança das rotas** `POST .../product-photos/sync` com cota por hora sobre `photo_search_attempt`, reserva por `claimed_until` e estados finais ([Solutions, Fluxo e Contrato](solutions.md#fluxo)). Testes da seção Validação do Solutions, incluindo SC-002. Ajustar o `SecurityConfig` com os matchers explícitos das rotas novas, antes do `denyAll()` ([Solutions, Segurança](solutions.md#contrato-de-api)), e testar 401 sem cookie no `sync`.
- [x] T004 [US1] **`photoUrl` e `photoPending`** nas respostas de produtos, despensa, lista de compras e revisão do cupom, por `LEFT JOIN` com `product_photo` ([Solutions, Contrato](solutions.md#contrato-de-api)). Testes de isolamento entre famílias e de produto sem linha em `product_photo` (continua na resposta, `photoUrl: null`, `photoPending: false`).

## Phase 2: User Story 2 - Trocar ou remover (Priority: P2)

- [x] T005 [US2] **Opções, escolha e remoção** (`photo-options`, `PUT` e `DELETE`) com validação de URL analisada (casos de rejeição da seção Validação do Solutions, incluindo `https://images.pexels.com@evil.example/`), 404 e 502; renomear não altera a foto. Testes, incluindo SC-004, 401 sem cookie e 404 de produto de outra família nas três rotas por produto (e 401 no `sync`, de T003).

## Phase 3: Frontend

- [x] T006 [US1] **Miniatura e crédito**: `ProductThumb` com mapa de emojis por categoria, uso no catálogo, despensa, lista de compras e revisão do cupom, rodapé "Photos: Pexels", `services/productPhoto.ts` e laço de sincronização ([Solutions, Frontend](solutions.md#frontend)). Teste Playwright com mocks (SC-003).
- [x] T007 [US2] **Diálogo "Photo"** no catálogo: opções, "Use icon", "Remove photo" e erro. Teste Playwright.

## Phase 4: Fechamento

- [x] T008 **Celular e gates**: 360 px sem rolagem horizontal, alvos de 44 px, screenshots no PR (SC-005), suítes do backend e do frontend verdes.
- [ ] T009 **Aceite real pelo Rafael, depois do merge** (não bloqueia a implementação nem o PR): com `PEXELS_API_KEY` no `.env` local, abrir o catálogo, conferir fotos reais, crédito, troca e remoção; em produção, repetir quando a 023 colocar a chave no SSM. O PR só lista este aceite como pendente; a task fica desmarcada até o Rafael confirmar.

## Dependências

T001 antes de T002; T002 antes de T003 e T004; T003 e T004 antes de T005; backend (T001 a T005) antes de T006 e T007. T008 e T009 por último.
