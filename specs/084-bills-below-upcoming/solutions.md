# Solutions: 084 - Bills Below Upcoming

## Decisão

Mudança só de layout no front-end. "Vem aí" e a lista de contas passam a viver num contêiner de coluna (`calendar-side`) dentro do `calendar-layout`. No computador o contêiner é a segunda coluna; abaixo de 1100 px é um bloco empilhado. Descartado posicionar por linhas da grade, pois o vão cresceria com a altura do mês (Grill Q1).

## Contrato de API

Sem mudança.

## Dados

Sem mudança.

## Segurança

Sem dado, rota, permissão ou dependência novos.

## Componentes

- **`FamilyCalendar.tsx`:** dentro de `calendar-layout`, depois do mês, um `<div className="calendar-side">` envolve a seção "Vem aí" (ainda condicionada a `!loading`) e o `BillReminderList`. O `<CalendarDayDialog>` (hoje entre "Vem aí" e contas) vira irmão do `calendar-side`, depois dele; é `position: fixed` com foco preso, então o visual e o foco não mudam. A ordem no DOM é mês, "Vem aí", contas, diálogo.
- **`BillReminderList.tsx`:** sem mudança.
- **`App.css`:**
  - `.calendar-side { display: grid; gap: .9rem; min-width: 0; }` (mesmo `gap` de `.calendar-layout`).
  - Remover `grid-column: 1 / -1` de `.calendar-bills`.
  - No `@media (min-width: 1100px)`, `.calendar-side { align-self: start; }`; `.calendar-layout` segue `minmax(0, 1fr) 320px` com `align-items: start`.
  - `.calendar-bills .calendar-event, .calendar-bills .calendar-bill` com `min-width: 0` e `overflow-wrap: anywhere` onde faltar; botões de ação e confirmação com `flex-wrap` para caber em 320 px, incluindo texto em 130%; paginação com quebra de linha.

## Testes

Playwright (extensão de `calendar-web.spec.ts` ou novo `bills-column.spec.ts`, com o suporte de `calendar-support.ts`):

- 1440 px: mesma largura e mesmo `left` de "Vem aí" e contas; `top` das contas = `bottom` do "Vem aí" + `gap` (tolerância de 1 px), com mês mais alto que a coluna; altura do mês igual com a lista recolhida e aberta.
- 1099 e 360 px: ordem vertical mês, "Vem aí", contas.
- 1100 px: nome comprido, confirmação de exclusão e paginação sem rolagem lateral (`scrollWidth <= clientWidth`), também com raiz em 130%.
- Testes existentes de contas e calendário seguem passando; seletores que dependam da posição são ajustados.
