# Tasks: Compact Dashboard Cards and Event Links

**Input**: Documentos em `specs/065-compact-dashboard-cards-and-event-links/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/065-compact-dashboard-cards-and-event-links`, criada a partir da `spec/065-compact-dashboard-cards-and-event-links` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO; o aceite com compromisso real (SC-003) é do Rafael.

## Phase 1: Cartões (US1)

- [x] T001 [US1] **Layout do cartão**: antes de mudar o código, medir a altura atual de cada cartão em 360 e 1440 px e gravar no teste de layout um limite máximo em px menor que a medida (registrar as duas medidas no PR); então emoji menor e título na mesma linha em `StatCard`, nota e valor embaixo, cartão mais baixo ([Solutions, Cartões de resumo](solutions.md#cartões-de-resumo)).
- [x] T002 [US1] **Grade**: 2 por 2 abaixo de 1024 px, sem quebra no meio de palavra ou valor em 360, 768, 1024 e 1440 px, pt e en, dois temas ([Solutions, Cartões de resumo](solutions.md#cartões-de-resumo)).

## Phase 2: Linhas clicáveis (US2)

- [x] T003 [US2] **Destino**: `calendarHash` em `services/agenda.ts` e teste unitário ([Solutions, Destino da linha](solutions.md#destino-da-linha)).
- [x] T004 [US2] **Linha como link**: `AgendaItem` com `href`, "›" e alvo de 44 px; `Today` e `NextEvents` navegam pelo `navigate` do Dashboard, com Ctrl, Shift e botão do meio abrindo nova aba ([Solutions, Destino da linha](solutions.md#destino-da-linha)).

## Phase 3: Fechamento

- [ ] T005 **Testes e gates**: Playwright e unitários do Solutions e ajuste dos specs da 031 e 058 afetados; paridade pt/en e `no-literal-text`; prints de antes e depois do Dashboard em 360, 768 e 1440 px nos dois temas e da janela do dia aberta a partir do Natal; `tsc`, lint e suítes verdes.

## Dependências

T001 antes de T002; T003 antes de T004; as fases 1 e 2 são independentes entre si; T005 por último.
