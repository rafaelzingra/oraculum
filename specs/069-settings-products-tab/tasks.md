# Tasks: Settings Products Tab

**Input**: Documentos em `specs/069-settings-products-tab/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/069-settings-products-tab`, criada a partir da `spec/069-settings-products-tab` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO para escrever e implementar.

## Phase 1: Produtos em Configurações (US1)

- [x] T001 [US1] **Rotas e aba**: `products` em `SettingsTab`, alias `#shopping-list/products`, `resolveSettingsTab` e `viewFromHash`, `ProductsTab` e repasse de `products` pelo `App.tsx`, saída de Produtos de `ShoppingMenu`, `ShoppingPage` e `shoppingRoute`, textos pt e en; testes unitários ([Solutions, Endereços](solutions.md#endereços), [Aba Produtos](solutions.md#aba-produtos), [Compras](solutions.md#compras) e [Textos](solutions.md#textos)).

## Phase 2: Abas roláveis (US2)

- [x] T002 [US2] **Faixa rolável**: CSS de `.settings-tabs` e `.settings-tab` e aba atual à vista em `SettingsPage` ([Solutions, Abas roláveis](solutions.md#abas-roláveis)).

## Phase 3: Fechamento

- [ ] T003 **Testes e gates**: Playwright novos e ajuste dos existentes (`shopping-menu`, `interface-review`, `language-selection`), paridade pt/en e `no-literal-text`, contraste, `tsc`, lint e prints do PR (lista na Spec, seção Interface), nos dois temas ([Solutions, Testes](solutions.md#testes)).

## Dependências

T001 antes de T002 (a faixa precisa das quatro abas); T003 por último.
