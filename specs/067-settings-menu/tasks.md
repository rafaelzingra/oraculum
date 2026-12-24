# Tasks: Settings Menu

**Input**: Documentos em `specs/067-settings-menu/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/067-settings-menu`, criada a partir da `spec/067-settings-menu` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO para escrever e implementar.

## Phase 1: Rotas e menu (US1)

- [x] T001 [US1] **Endereços e menu**: `ViewName` com `settings`, `settingsTabFromHash`, aliases e `replaceState`, `invitation.ts` e home sem família, menu de sete destinos na ordem da Spec, remoção do redirecionamento do admin em `App.tsx`; ordem Painel, Compras, Despensa, Calendário, Análises, Receitas, Configurações, `currentSection`/`homeView` e os `setActiveView('family')` de `App.tsx` (dismissInvite, handleJoined, handleExpire, handleCreateFamily); testes unitários ([Solutions, Endereços](solutions.md#endereços) e [Menu](solutions.md#menu)).

## Phase 2: Configurações (US2)

- [x] T002 [US2] **Tela e abas**: `SettingsPage` com abas acessíveis (teclado, Home e End), regras de família e admin (`AdminPage` só para admin), o ramo final de `App.tsx` (fallback sem família), `headingLevel` nas três telas, CSS para 360 px, textos pt e en ([Solutions, Configurações](solutions.md#configurações) e [Textos](solutions.md#textos)).

## Phase 3: Fechamento

- [x] T003 **Testes e gates**: specs Playwright novos e ajuste dos existentes, incluindo a asserção de `federated-auth.spec.ts` (link Markets `href="#markets"`) e a limpeza do emoji `admin` e de `nav.admin` sem uso (menu antigo, `#family`, `#markets`, `#administracao`, `mobile-experience`), paridade pt/en e `no-literal-text`, contraste, `tsc`, lint e prints do PR (lista na Spec, seção Interface), nos dois temas ([Solutions, Testes](solutions.md#testes)).

## Dependências

T001 antes de T002 (a tela usa as rotas); T003 por último.
