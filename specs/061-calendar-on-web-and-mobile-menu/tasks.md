# Tasks: Calendar on Web and Mobile Menu

**Input**: Documentos em `specs/061-calendar-on-web-and-mobile-menu/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/061-calendar-on-web-and-mobile-menu`, criada a partir da `spec/061-calendar-on-web-and-mobile-menu` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO para escrever e implementar; o aceite com o Google real (SC-004) é do Rafael.

## Phase 1: Calendário (US1, US2)

- [ ] T001 [US1] **Mês grande no computador**: "Vem aí" irmão do mês, layout de 1100 px, dia alto, `dayItems` (ordem compromissos, aniversários e feriados, contas) com dois nomes e "+N", testes unitário e Playwright em 1440, 1099, 768 e 360 px ([Solutions, Calendário no computador](solutions.md#calendário-no-computador-us1)).
- [ ] T002 [US2] **Lápis e lixeira visíveis**: `usePointerFine` e `CalendarEventItem` com as ações na linha, vários dias, erro e confirmação, testes Playwright com ponteiro fino e com toque ([Solutions, Editar e apagar](solutions.md#editar-e-apagar-com-mouse-us2)).

## Phase 2: Menu (US3)

- [ ] T003 [US3] **Barra inferior rolável**: CSS (remover o bloco de 440 px da 060, `font-size` calculado de 11 px em 360 px), sinal de continuação, destino atual à vista, testes Playwright a 360 px com e sem Admin, incluindo `scrollWidth <= clientWidth` de cada link em pt ([Solutions, Menu do rodapé](solutions.md#menu-do-rodapé-us3)).

## Phase 3: Fechamento

- [ ] T004 **Testes e gates**: paridade pt/en e `no-literal-text`; contraste e prints do PR (lista na Spec, seção Interface), nos dois temas; `mobile-experience.spec.ts` e specs do calendário (`calendar-*`, `cozy-*`) ajustados e verdes; `tsc`, lint e Playwright verdes.

## Dependências

T001 e T002 podem andar juntas (T002 depende do layout só pelos prints); T003 é independente; T004 por último.
