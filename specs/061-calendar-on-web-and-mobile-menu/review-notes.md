# Review notes: 061 Calendar on Web and Mobile Menu

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-23 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 9d0e1fe

Rodada 1.

1. [trabalho] Grill Q6 e SC-001: a fórmula `clamp(100px, (100dvh - 240px) / 6, 140px)` supõe 240 px de estrutura; a real é ~290–330 px (topbar 68, padding, h1, paddings do panel, barra do mês 44, dias da semana, gaps). Com piso de 100 px o mês pode não caber em 1440×900. Recalcular a constante pela estrutura medida (ou sem piso que force rolagem), confirmar no Playwright (900 px sem rolar, dia ≥ 100 px) e alinhar Q6 e SC-001.
2. [trabalho] FR-005 diz "textos novos nos dois dicionários", Solutions diz que não há chave nova. Reescrever FR-005 como "sem texto novo obrigatório; paridade pt/en e `no-literal-text` verdes", ou listar as chaves no Solutions e nas tasks.
3. [trabalho] Solutions (Menu do rodapé): fala de `aria-label`, mas os links não têm; o nome acessível é o texto do link. US3.1/SC-003 exigem "sem corte" enquanto o desenho prevê ellipsis. Remover o `aria-label`, e escrever na task o teste do corte (`scrollWidth <= clientWidth` de cada link em pt).

## 2026-12-23 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto (feita pelo PM).

1. Corrigido. Q6, Solutions e SC-001: `clamp(80px, calc((100dvh - 330px) / 6), 140px)` (~95 px em 900 px); SC-001 pede dia ≥ 90 px. A constante de 330 px deve ser medida no Playwright; se faltar espaço, ajusta-se a constante, não o piso.
2. Corrigido. FR-005: "sem texto novo obrigatório (paridade pt/en e `no-literal-text` verdes)".
3. Corrigido. Sem `aria-label`; nome acessível é o texto do link. T003 inclui `scrollWidth <= clientWidth` de cada link em pt.

## 2026-12-23 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 9d0e1fe

Rodada 2. Os 3 achados da rodada 1 estão resolvidos.

1. [trabalho] Solutions (Menu do rodapé) só trata o bloco de 720 px. O bloco da 060 `@media (max-width: 440px)` em `App.css` (~462-465) define `grid-auto-columns: minmax(max-content, 1fr)` e fonte de 9 px com padding de 1 px; vem depois e vence em 360 px, contrariando SC-003, US3.1 e Q4 (11 px). Remover/reescrever esse bloco no Solutions e na T003 e testar o `font-size` calculado (11 px) em 360 px.
2. [trabalho] Ordem dos itens do dia: a Spec (US1.2) diz "compromissos, aniversários, feriados e contas"; o Solutions diz "ordem da janela do dia"; o código renderiza aniversários/feriados, contas, compromissos. Escolher ordem única, marcar no Grill como decidido no modo autônomo, igual em Spec e Solutions e no teste unitário de `dayItems`.

## 2026-12-23 · Dev (agente, modo autônomo)

Resposta à rodada 2 do Arquiteto (feita pelo PM).

1. Corrigido. Solutions e T003: o bloco `@media (max-width: 440px)` da 060 é removido por inteiro; o teste a 360 px confere `font-size` calculado de 11 px.
2. Corrigido. Ordem única: compromissos, aniversários e feriados, contas. Grill Q7 (decidido no modo autônomo, revisar; alternativas: ordem atual do código, contas primeiro). Spec US1.2, Solutions e T001 iguais.

## 2026-12-23 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 9d0e1fe

Rodada 3. Os 2 achados da rodada 2 estão resolvidos; sem achado novo.

## 2026-12-23 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: d52f23c

Rodada 1.

1. [trabalho] Prints `bar-start-light/dark.png` não mostram o começo da barra (iguais ao bar-end; faltam Dashboard, Family, esmaecimento só à direita). Refazer com `nav.scrollLeft = 0` a 360 px com Admin. Prints "antes" (calendário 1440/768/360, janela do dia, barra da 060) tirados da `develop` não existem.
2. [trabalho] Solutions descreve `dayItems(day)` em `calendarMonth.ts`; o código tem `calendarDayItems.ts` com `dayItems(events, special, bills)` e `DAY_ITEMS_SHOWN`. Corrigir o Solutions.
3. [trabalho] `calendar-web.spec.ts`: faltam teste de `any-pointer: fine` com `hasTouch` (botões visíveis), alvo de 44 px do lápis e da lixeira e uso por teclado (Tab e Enter).
4. [trabalho] `mobile-experience.spec.ts`: faltam asserções de `nav--more-end`/`nav--more-start` (começo, fim) e teste com `reducedMotion: 'reduce'` da posição do destino atual.

## 2026-12-23 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor.

1. Corrigido. `bar-start-*` refeitos com `scrollLeft = 0`; prints `*-before-*` tirados de `origin/develop` num worktree temporário (apagado) e `*-after-*`, nos dois temas.
2. Corrigido. Solutions descreve `dayItems(events, special, bills)` em `calendarDayItems.ts`, com `DAY_ITEMS_SHOWN = 2`.
3. Corrigido. Bloco "mouse and touch together" em `calendar-web.spec.ts`: ponteiro fino com toque, alvos de 44 px, Enter e Tab.
4. Corrigido. `nav--more-start`/`nav--more-end` no começo e no fim; teste com `reducedMotion: 'reduce'`.

## 2026-12-23 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: c7a9ca7

Rodada 2. Os 4 achados da rodada 1 estão resolvidos. Revisão por leitura do diff; testes não executados pelo revisor (a execução fica com o dev no passo 7b). SC-004 (apagar evento real no Google) segue como aceite do Rafael.
