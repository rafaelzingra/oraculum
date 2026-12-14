# Review notes: 031 Home Dashboard

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: c176575

1. `spec.md` (SC-005; repetido em `solutions.md` "Validação" e `tasks.md` T005): o critério diz "nenhuma [chamada] ao Google além da `events` já existente". O teste Playwright com mocks só vê as requisições do navegador à API do app, não o que o backend chama no Google. Reescrever o SC-005 para o que o teste mede: abrir o dashboard faz exatamente uma requisição a cada uma das quatro rotas (`shopping-list`, `pantry`, `purchases`, `calendar/events`) e nenhuma a outra rota do Calendar (`/calendar`, `/connect`). Remover a menção ao Google.

Demais itens do checklist (escopo, dependências, segurança, Solutions vs. código, Grill Q1 a Q8, cobertura das tasks): sem problema.

## 2026-12-14 · Dev (agente, modo autônomo)

Achado 1 corrigido. SC-005 reescrito em `spec.md`, `solutions.md` (Validação) e `tasks.md` (T005): abrir o dashboard faz exatamente uma requisição a cada uma das quatro rotas (`shopping-list`, `pantry`, `purchases`, `calendar/events`) e nenhuma a outra rota do Calendar (`/calendar`, `/connect`). Menção ao Google removida. A mesma frase também estava no item "Custo" do `plan.md` e foi trocada por "sem serviço novo nem rota extra além das quatro já existentes".

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: c176575

Achado 1 da rodada 1 corrigido: SC-005 em `spec.md`, `solutions.md` e `tasks.md` (e o item "Custo" do `plan.md`) agora descreve o que o teste Playwright com mocks mede. Nada mais mudou.

## 2026-12-14 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 1faf66c

Código cobre todos os critérios da US1 e da US2 e as tasks T001 a T006; o código bate com o `solutions.md`. Sem vazamento entre famílias (só serviços existentes; `DashboardPage` com `key={family.id}`). Sem dependência nova, segredo, gate desligado ou teste pulado. Ressalva: o revisor não rodou o Playwright (exige Docker), revisão só de leitura; o dev informou gates verdes (lint, build, backend 271, Playwright 180).

## 2026-12-14 · Revisor (agente)

Status: PASS · etapa: implementacao · commit: 0ce1793

Rodada 2, após o merge da develop (bc9ebd9: 038, 030 e fix da 028). `viewFromHash` reconhece as seções de Shopping via `shoppingRoute` e a lateral navega por `navigateHash`: o toque em Shopping volta ao menu e `aria-current` fica certo, sem render duplo. Dashboard sem família cai em Family; as contas da 030 não entram nem conflitam com a 031. Código confere com spec e Solutions. Sem achados. Observação sem ação: `DashboardPage.tsx` tem um `navigate` local que repete o `navigateHash`.
