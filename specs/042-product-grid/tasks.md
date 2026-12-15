# Tasks: Product Grid

**Input**: Documentos em `specs/042-product-grid/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras, decisões e contrato ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/042-product-grid`, criada a partir da `spec/042-product-grid` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem insumo externo.

## Phase 1: Componentes (US1)

- [ ] T001 [US1] **`ProductCard`, `ProductActions`, `ProductThumb` grande e CSS `product-grid`** ([Solutions, Componentes e Grade](solutions.md#componentes-frontendsrccomponents)). Remover o CSS que ficar sem uso.

## Phase 2: Telas (US1, US2)

- [ ] T002 [US1] [US2] **Catálogo em grade** com painel de "Edit", "Photo" e "Delete" ([Solutions, Catálogo](solutions.md#catálogo-productcatalogtsx)); atualizar os testes que usam essas ações (`catalog-edit`, `catalog-integration`, `product-photo-dialog`, `product-photos` e afins); `openId` com chave `${query}|${page}`.
- [ ] T003 [US1] [US2] **Despensa em grade** com painel de "Ran out", "Still have" e "Remove", sem o menu "More" ([Solutions, Despensa](solutions.md#despensa-pantrypagetsx)); atualizar `pantry-cleanup`, `pantry-cleanup-integration` e afins; painel fecha só se a remoção der certo.

## Phase 3: Fechamento

- [ ] T004 **Teste novo `product-grid.spec.ts`** (SC-001, SC-003, SC-004, painel, foco, fechar ao mudar chave no catálogo, remoção com sucesso e com falha na despensa) e ajuste de `mobile-experience.spec.ts`.
- [ ] T005 **Celular e gates**: 360 px sem rolagem horizontal, alvos de 44 px, prints de celular do catálogo e da despensa no PR, suítes do frontend e do backend verdes (SC-002).

## Dependências

T001 antes de T002 e T003; T002 antes de T003; T004 e T005 por último.
