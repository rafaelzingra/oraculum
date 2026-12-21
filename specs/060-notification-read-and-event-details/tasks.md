# Tasks: Notification Read and Event Details

**Input**: Documentos em `specs/060-notification-read-and-event-details/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/060-notification-read-and-event-details`, criada a partir da `spec/060-notification-read-and-event-details` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO para escrever e implementar; o aceite em produção (SC-003) é do Rafael.

## Phase 1: Reproduzir e corrigir o lido (US1)

- [x] T001 [US1] **Reproduzir**: Playwright de integração, sem `page.route` nas leituras, usando uma conta com vencimento na janela criada por `page.request`; de preferência falha antes da correção. Se não reproduzir, entra como regressão verde, com o teste do Q2, e o PR registra "causa não confirmada localmente" (T002 não fica bloqueada) ([Solutions, Causa do não lido](solutions.md#causa-do-não-lido)).
- [x] T002 [US1] **Corrigir**: `markRead` devolve o resultado, o aviso espera a gravação antes de fechar e navegar, falha mantém o painel aberto com a mensagem; correção da causa confirmada em T001 ([Solutions, Sino](solutions.md#sino)).

## Phase 2: Data e janela do dia (US2, US3)

- [x] T003 [US2] **Data no aviso**: `dateLabel` e horário em `buildNotifications`, formatação em `i18n/format.ts`, segunda linha no sino, textos pt e en ([Solutions, Data no aviso](solutions.md#data-no-aviso)).
- [ ] T004 [US3] **Destino com dia**: alvo `#calendar?day=...&event=...`, `viewFromHash` com `?`, `CalendarPage` lê e limpa o endereço, janela da 057 no dia com o compromisso em foco aberto e rolado; sem calendário conectado ou a reconectar, janela só com aniversários, feriados e contas ([Solutions, Destino do aviso](solutions.md#destino-do-aviso)).

## Phase 3: Fechamento

- [ ] T005 **Testes e gates**: Playwright e unitários do Solutions (incluindo "Marcar todos como lidos", limpeza de `markFailed` ao tocar de novo, Ctrl/Shift e botão do meio (`onAuxClick`), leitura do mês falhando, compromisso inexistente ou feito e calendário não conectado ou a reconectar) e ajuste dos specs da 047 e 057 afetados; paridade pt/en e `no-literal-text`; 360 px e dois temas; prints de celular do sino com as datas e da janela aberta pelo aviso; `tsc`, lint e suítes verdes.

## Dependências

T001 antes de T002; T003 e T004 depois de T002 (T003 e T004 independentes entre si); T005 por último.
