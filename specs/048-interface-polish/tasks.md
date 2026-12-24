# Tasks: Interface Polish

**Input**: Documentos em `specs/048-interface-polish/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/048-interface-polish`, criada a partir da `spec/048-interface-polish` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO: não há insumo externo.

## Phase 1: Cabeçalho (US1)

- [x] T001 [US1] **Logo**: `OraculumLogo` em SVG no `Brand`, sem efeito de hover, com contorno de foco, nos dois temas ([Solutions, Logo](solutions.md#logo-componentsoraculumlogotsx-layoutlayoutstsx-appcss)).
- [x] T002 [US1] **Idioma e agrupamento**: botão único de idioma com nome acessível nos dois idiomas, controles de 44 px agrupados à direita, avatar só com o círculo ([Solutions, Cabeçalho](solutions.md#cabeçalho-languageswitchtsx-themetoggletsx-profilemenu-appcss)); ajustar `language-selection`, `dark-theme` e `federated-auth` e cobrir o aviso de falha nas telas logada e pública.

## Phase 2: Mercados e calendário (US2, US3)

- [x] T003 [US2] **Compras recolhidas**: histórico por mercado no padrão recolhido, com data e total, com componente por compra e estado próprio, zerando na troca de página (teste de US2-3), sem mudar `PurchaseList` ([Solutions, Mercados](solutions.md#mercados-pagesstorepagetsx-appcss)).
- [x] T004 [US3] **Ícones e cards**: `IconButton` (lápis e X) nas contas, confirmação mantida, cards de contas e compromissos menores só por CSS, com "Excluir" do compromisso, confirmação e 44 px intactos e teste de altura/padding menores que o baseline ([Solutions, Calendário](solutions.md#calendário-componentsbillreminderlisttsx-calendareventitemtsx-appcss)).

## Phase 3: Fechamento

- [x] T005 **Testes Playwright**: cenários do Solutions (Validação) e ajuste dos testes existentes afetados.
- [x] T006 **Celular e gates**: 360 px nos dois idiomas e temas, alvos de 44 px, prints de celular do cabeçalho, de mercados e do calendário com contas no PR, `tsc`, lint e Playwright verdes.

## Dependências

T001 e T002 antes de T005; T003 e T004 independentes entre si e antes de T005; T006 por último.
