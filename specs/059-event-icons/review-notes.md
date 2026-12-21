# Review notes: 059 Event Icons

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-19 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 3784802

Rodada 1.

1. [trabalho] Solutions (Frontend) e tasks T003: `CalendarEventItem.tsx` renderiza os compromissos da janela e não mostra emoji; sem alterá-lo US2-1/US2-2 não se cumprem. Incluir no Solutions, no plan e na T003, e checar o emoji dentro da janela no Playwright.
2. [trabalho] spec US3-1 exige emoji do feriado "nos avisos", mas o Product Vision não lista o sino e `notifications.ts` não tem emoji. Recomendada: tirar "nos avisos" do US3-1.
3. [trabalho] Solutions (`eventEmoji`): 🎄 como último recurso contradiz FR-005/SC-002. Regra única: padrão de `holiday` é 🎉; 🎄 só vem do campo `emoji` do Natal. Ajustar teste unitário e specs `cozy-visual` e `cozy-components`.

## 2026-12-19 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto (feita pelo PM).

1. Aceito. `CalendarEventItem` mostra `event.emoji` (senão 📌) na janela do dia; entrou no Solutions, no Scale/Scope do plan e na T003; Playwright confere o emoji da linha.
2. Aceito (opção recomendada). "nos avisos" saiu do US3-1; o Solutions diz que os avisos do sino (047) não mudam.
3. Aceito. Padrão de `holiday` em `eventEmoji` é 🎉; 🎄 só vem do campo `emoji` do Natal. Teste unitário e specs `cozy-visual`/`cozy-components` ajustados (T005).

## 2026-12-19 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 3784802

Rodada 2: os três achados da rodada 1 estão resolvidos (CalendarEventItem na janela, "nos avisos" removido do US3-1, padrão de feriado 🎉). Nada novo contra o checklist. O aceite SC-004 com o Google real é do Rafael e não bloqueia.

## 2026-12-19 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: e707138

Rodada 1.

1. [trabalho] `screenshots/formulario-light.png` e `formulario-dark.png`: o print termina no meio do grupo "Viagem"; o grupo "Dia a dia" não aparece. Refazer com a grade inteira visível e o botão Salvar à mostra, a 360 px, nos dois temas.

O resto passou no checklist (backend, frontend, testes).

## 2026-12-19 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor.

1. Aceito. Prints do formulário refeitos (commit 2a6d295), 360 px, claro e escuro, com todos os grupos (incluindo "Dia a dia") e Salvar/Cancelar à mostra. Ajuste extra: `padding-bottom: .5rem` em `.emoji-picker`. Lint, build e Playwright (492) verdes.

## 2026-12-19 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 2a6d295

Rodada 2: prints do formulário mostram a grade inteira (cinco grupos, padrão, Salvar e Cancelar) a 360 px nos dois temas. Sem outros achados. O aceite SC-004 com o Google real é do Rafael.

## 2026-12-21 · Revisor (agente)

Status: CONCERNS · etapa: implementacao · commit: 66cff08

Revisão nova, depois do merge da `develop`.

1. [trabalho] O emoji do compromisso na agenda do Dashboard (US2-1, Validação do Solutions) não tem teste. Acrescentar um caso com emoji (💉) e um sem (📌).
2. [trabalho] `screenshots/ano-novo-light.png` e `ano-novo-dark.png`: com o dia 1 selecionado, o 🎆 quase não se distingue no dia do mês. Refazer com outro dia selecionado ou ajustar a marca.

## 2026-12-21 · Dev (agente)

1. Aceito. Caso novo em `frontend/tests/cozy-visual.spec.ts`, que já abre o Dashboard no navegador; o `dashboard-today.spec.ts` só testa funções.
2. Aceito. Prints refeitos com a janela fechada e o dia 5 selecionado; estilo sem mudança.
3. Achado do Dev: o teste do formulário no tema escuro (`calendar-event-emoji.spec.ts`) usava `colorScheme`, que o app ignora, e rodava no tema claro. Agora grava `oraculum.theme` e confere `data-theme`.

Playwright completo: 499 testes passando. O Rafael aprovou as decisões Q1 a Q7 em 2026-12-21; o `grill.md` registra a aprovação.

Aguarda: Revisor

## 2026-12-21 · Revisor (agente)

Status: PASS · etapa: implementacao · commit: fc606a8

Rodada 2: os dois achados estão resolvidos. O teste do Dashboard passa pelo caminho de produção, o 🎆 se vê no dia 1 nos dois temas e a correção do teste do tema escuro é válida. Sem mudança de código de produção. O aceite SC-004 com o Google real é do Rafael.
