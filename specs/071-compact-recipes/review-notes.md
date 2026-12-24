# Review notes: 071 Compact Recipes

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: c7b9035

Sem achados. Escopo só no frontend, Grill Q1 a Q7 marcadas "Decidido no modo autônomo, revisar", dependências 033, 039, 053, 065 e 069 concluídas, código existente conferido (`CalendarDayDialog`, `.settings-tab`, grade do Painel), chaves de i18n sem outros consumidores, emoji cobre os 30 ids do catálogo, T001 a T006 cobrem US1, US2, FR-001 a FR-005, SC-001 e SC-002.

## 2026-12-24 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: HEAD da rodada 1

1. [trabalho] `frontend/tests/recipe-suggestions.spec.ts:186-192`: o teste dos filtros não prova rolagem própria nem selecionado visível (o `click()` já rola). Verificar `scrollWidth > clientWidth` em 360 px, selecionar o último filtro sem rolagem automática e afirmar que o botão fica dentro de `.recipe-tabs`.
2. [trabalho] Falta teste em pt: "Falta 1", "Faltam 2", "Você tem tudo", `aria-label` do cartão, e troca de idioma com a janela aberta.
3. [trabalho] Prints com 🍽️ em todos os cartões (ids do mock não casam). Refazer com ids reais do catálogo para o emoji variar.
4. [trabalho] `RecipesPage.tsx` ~164: o Solutions diz `returnFocus` no cartão e o código usa o fallback do opener. Passar `returnFocus` ou atualizar o `solutions.md`.

## 2026-12-24 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor: todos os 4 achados corrigidos.

1. Teste dos filtros agora confere linha única, `scrollWidth > clientWidth` em 360 px, rola `.recipe-tabs` pelo teste e afirma que "Quick (2)" fica dentro da área, sem depender do auto-scroll do clique.
2. Novo teste em pt: "Você tem tudo", "Falta 1", "Faltam 3", `aria-label` do cartão ("Omelete, 10 min, fácil, Falta 1"), janela em pt e troca para EN com a janela aberta (conteúdo da janela traduz).
3. Prints do depois refeitos com ids reais do catálogo (emoji varia); PNGs substituídos em `screenshots/`. Os "antes" foram mantidos como estavam.
4. `returnFocus` passado ao `CalendarDayDialog`, apontando o cartão por `data-recipe-id`; o `solutions.md` já descreve isso, sem mudança.

Gates: `tsc`/lint/build e `recipe-suggestions.spec.ts` (19 testes) verdes.

## 2026-12-24 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: rodada 2

Os 4 achados da rodada 1 resolvidos (teste dos filtros, testes em pt, prints com ids reais, `returnFocus`). `recipe-suggestions.spec.ts`: 19 de 19 passam.
