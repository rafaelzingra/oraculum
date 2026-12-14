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
