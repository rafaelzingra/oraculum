# Tasks: Clickable Calendar Items

**Input**: Documentos em `specs/066-clickable-calendar-items/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/066-clickable-calendar-items`, criada a partir da `spec/066-clickable-calendar-items` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO; o aceite com compromisso real (SC-004) é do Rafael.

## Phase 1: Compromisso e conta na linha (US1, US3)

- [ ] T001 [US1] **Compromisso numa linha só**: ações na ponta da própria linha no toque e no deslizar, descrição só quando existe, confirmação "Apagar" e "Manter" na linha ([Solutions, Frontend](solutions.md#frontend)).
- [ ] T002 [US3] **Conta na janela do dia**: linha com resumo, lápis e lixeira, edição pelo formulário existente e confirmação na linha ([Solutions, Frontend](solutions.md#frontend)).

## Phase 2: Anotação (US2)

- [x] T003 [US2] **Dados e API**: migration, `ref` e `note` na leitura e o `PUT` da anotação, com validação e testes de backend; id do membro em `Birthdays.Person` e `Birthdays.Birthday`; `calendar.note_invalid` em `messages_pt.properties` e `messages_en.properties` ([Solutions, Contrato de API, Dados e Backend](solutions.md#contrato-de-api)).
- [ ] T004 [US2] **Linha de feriado e aniversário**: abrir a anotação, "📝", lápis, edição na linha, salvar vazio apaga, erro ao salvar, chaves pt/en ([Solutions, Frontend](solutions.md#frontend)).

## Phase 3: "Vem aí" (US4)

- [ ] T005 [US4] **Linha clicável**: `onSelect` no `AgendaItem`, mês, `ref` em `SpecialDate` e `AgendaItemData` (preenchido por `eventItem`, `billItem` e `specialItem`), foco por tipo e `ref`, item à vista e foco de volta (linha ou título de "Vem aí") ([Solutions, Frontend](solutions.md#frontend)).

## Phase 4: Fechamento

- [ ] T006 **Testes e gates**: Playwright e unitários do Solutions e ajuste dos specs da 057, 060 e 061 afetados; paridade pt/en e `no-literal-text`; prints do Interface da Spec em 360 e 1440 px nos dois temas; build e suítes de backend e frontend verdes, `tsc` e lint.

## Dependências

T003 antes de T004; T001 e T002 compartilham a estrutura de linha (T001 primeiro); T005 depois de T001, T002 e T004 (o item aberto vale para todos os tipos); T006 por último.
