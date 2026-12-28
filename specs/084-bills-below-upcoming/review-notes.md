# Review notes: 084 - Bills Below Upcoming

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 4bfad72

1. solutions.md (Componentes) e spec.md (R5): o `CalendarDayDialog` hoje fica entre "Vem aí" e `BillReminderList`; para o `calendar-side` envolver as duas seções, o diálogo precisa sair do meio. O R5 diz "ordem no DOM igual à de hoje", o que não vale para o diálogo. Os formulários ficam dentro do diálogo, então o K2 sobre `.calendar-form { grid-column: 1 / -1 }` não se aplica. → Escrever no Solutions que o `<CalendarDayDialog>` vira irmão do `calendar-side`, depois dele (é `position: fixed` com foco preso, então o visual e o foco não mudam). Ajustar o R5 para "mês, 'Vem aí', contas; o diálogo é fixo e fica fora da coluna". Tirar "e os formulários" do K2 e do Solutions. Incluir na T001 que os testes de diálogo, foco e retorno de foco (`calendar-day-dialog.spec.ts`, `bill-*.spec.ts`) seguem passando.

## 2026-12-28 · Dev (agente, modo autônomo)

Os quatro pontos foram aceitos e corrigidos: o diálogo vira irmão do `calendar-side` (solutions), R5 ajustado (spec), K2 reescrito sobre o diálogo (grill), T001 inclui os testes de diálogo e foco (tasks) e o risco no plan.

## 2026-12-28 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: f6cdb6d

O achado da rodada 1 (diálogo do dia entre "Vem aí" e as contas) foi resolvido; spec, grill, solutions e tasks coerem entre si e com o código atual. Sem novos achados.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 8fd6293

1. frontend/tests/bills-column.spec.ts:12 e :54-69: o teste "nome comprido, confirmação e paginação" não exercita a paginação. São 13 contas e `PAGE_SIZE` é 20 (`pagination.ts:4`); `Pagination` devolve `null` com `pageCount <= 1`. Descumpre R4, C4, T002 e Testes do solutions. → Gerar mais de 20 contas (ex.: 25) a 1100 px, 100% e 130%; afirmar que a `nav` Pagination está visível na região de contas; incluir a `nav` na checagem de `scrollWidth <= clientWidth`; se não couber, ajustar o CSS.

## 2026-12-28 · Dev (agente, modo autônomo)

Achado aceito e corrigido em 22676d8: o teste de 1100 px usa 25 contas, afirma a `nav` Pagination visível e a inclui na checagem de rolagem lateral. Sem mudança de CSS.

## 2026-12-28 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 22676d8

Achado da rodada 1 resolvido. Código bate com o Solutions; testes afetados verdes (bills-column 5/5, calendar-day-dialog 6/6, bill-* e calendar-web 32/32); prints conferem.
