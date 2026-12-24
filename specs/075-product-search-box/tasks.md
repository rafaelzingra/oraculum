# Tasks: Product Search Box

**Input**: Documentos em `specs/075-product-search-box/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/075-product-search-box`, criada a partir da `spec/075-product-search-box` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO.

## Phase 1: Busca e componente (US1)

- [x] T001 [US1] **Busca e caixa**: `productSearch.ts` com teste unitário, `ProductSearchBox`, textos `product_search.*` (pt e en) e estilos ([Solutions, Busca e Componente](solutions.md#busca)).

## Phase 2: Telas (US2, US3)

- [x] T002 [US2] **Lista de compras**: caixa no lugar do menu, adicionar ao tocar, "já na lista", item comprado volta para "Falta comprar", erro mantém o texto, sai "Adicionar à lista" e "Cancelar", atalho sem resultado via `noResultAction` ([Solutions, Telas](solutions.md#telas)).
- [x] T003 [US3] **Registro e edição de compra**: caixa no item, `onClear` ao digitar, `noResultAction` em `PurchaseFormFields` (nova aba, rascunho preservado, listener `visibilitychange` em `PurchaseRegistration` chamando `onCatalogChanged`, com cleanup; teste: produto cadastrado na outra aba aparece ao voltar) ([Solutions, Telas](solutions.md#telas)).
- [x] T004 [US3] **Ler cupom**: caixa na linha, produtos novos nos resultados, cadastrar produto sempre disponível ([Solutions, Telas](solutions.md#telas)).

## Phase 3: Fechamento

- [x] T005 **Testes e gates**: Playwright (inclui atalho sem resultado no registro, caixa na viewport em 360 px, um `listbox` no cupom de 200 itens), unitário de desempenho e ajuste dos testes que usavam `selectOption` de produto ([Solutions, Testes](solutions.md#testes)); paridade pt/en e `no-literal-text`; prints em 360 e 1440 px nos dois temas (resultados com 1000 produtos, já na lista, sem resultado, item de compra, item de cupom); `tsc`, lint e suítes verdes.

## Dependências

T001 antes de T002 a T004 (independentes entre si); T005 por último.
