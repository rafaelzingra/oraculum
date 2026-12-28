# Tasks: 081 - Grouped Notifications

Feitas na `feat/081-grouped-notifications`, criada a partir da `spec/081-grouped-notifications` sem esperar merge, com PR único de docs e código (`metodo/modo-autonomo.md`), um commit por task com o ID. As regras ficam na spec e o desenho no Solutions.

- [x] T001 [US1,US3] **Agrupar e nome curto**: `buildNotifications` devolve um aviso de lista por pessoa e dia, com `keys`, contagem e `shortName`; textos pt/en; unitários ([Solutions, Agrupamento](solutions.md#agrupamento-buildnotifications))
- [ ] T002 [US1,US2] **Leitura do grupo**: `markTapped(keys, read)` no hook, `NotificationBell.tsx` passando `notice.keys ?? [notice.key]` no toque, no `onAuxClick` e em "Marcar todos", testes do hook; gravam e desfazem as chaves de todos os itens do grupo; selo conta um por grupo ([Solutions, Leitura](solutions.md#leitura-sino-e-hook))
- [ ] T003 **Testes e gates**: Playwright e ajuste dos specs da 047 e 060 afetados; paridade pt/en e `no-literal-text`; prints do sino em 360 px e 1440 px (grupo, compromisso e produto acabando); `tsc`, lint e suítes verdes ([Solutions, Testes](solutions.md#testes))

## Ordem

T001 antes de T002; T003 por último.
