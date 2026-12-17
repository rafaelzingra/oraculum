# Review notes: 053 Cozy Visual Refresh

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-16 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 2eb0204

Rodada 1. Achados:

1. `spec.md` (Story 2 cenário 1, Assumptions, Edge Cases) e `grill.md` Q5: a saudação usa o "primeiro nome da conta", que não existe no código (`AuthUser` só tem `id`, `email`, `language`; o avatar usa a inicial do e-mail). Pedido: escolher e documentar a fonte do nome com dados existentes (registrar como decidido no modo autônomo, com alternativas) ou tirar o nome; critério testável.
2. `solutions.md` (`eventEmoji.ts`, "Hoje na família", "Vem aí") e `spec.md` (Story 2 cenário 4, Story 3 cenário 2): `CalendarEvent` e `NextEvent` não têm tipo; aniversários, feriados e contas ficam em `SpecialDate` e `BillReminder`, carregados só pela agenda. Faltam filtro de hoje e amanhã, fontes de "Vem aí" e comportamento na virada do mês. Pedido: definir fontes, como o tipo é obtido e se "Vem aí" cruza o mês.
3. `spec.md` (Story 2 cenários 2 e 3) e `solutions.md` (Dashboard): a fileira de bonequinhos exige leitura nova (`listFamilyMembers`); faltam carregando, erro e vazio dessa fileira em spec, Solutions, T004/T008.
4. `spec.md` (Assumptions) e `grill.md` (Q9): `categoryEmoji` está em `frontend/src/types/product.ts`, não em `labels.ts`, e já cobre as 13 categorias. Pedido: corrigir a referência; trocar a task por fundo pastel por categoria e teste que cubra todas as categorias de `productCategories`.

## 2026-12-16 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto. Os 4 achados foram corrigidos:

1. Nome na saudação: tirado. A saudação é só "Bom dia ☀️", sem nome (Grill Q5 reescrita, alternativas registradas).
2. Fontes de dados: Grill Q11 (Hoje na família lê eventos, datas especiais e contas, com tipo vindo da fonte, hoje e amanhã) e Q12 (Vem aí usa só o que a agenda já carregou, sem cruzar o mês). Solutions, spec e T004/T006 ajustados.
3. Fileira de bonequinhos: Grill Q13 define carregando, erro com "Tentar de novo" e vazio, como bloco independente. Spec, Solutions, T004 e T008 ajustados.
4. `categoryEmoji` fica em `types/product.ts` (referência corrigida). Q9 e T005 passam a acrescentar só o fundo pastel por categoria, com teste que cobre todas as `productCategories`.

## 2026-12-16 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 6fe5627

Rodada 2. Os 4 achados da rodada 1 foram resolvidos. Achado pendente:

1. `solutions.md` (Dashboard, "Hoje na família") e `grill.md` Q11: a conta entra quando `dueDay` é igual a hoje ou amanhã, mas `billDay(year, month, dueDay)` em `frontend/src/services/calendarDates.ts` limita o dia ao último do mês (`dueDay` 29 a 31 vence no último dia de fevereiro). A comparação direta deixaria essas contas de fora no fim de meses curtos e divergiria da agenda e de `notifications.ts`. Pedido: usar `billDay` para o mês de hoje e o de amanhã, e acrescentar a T004 um teste de `loadToday` com `dueDay` 31 em fevereiro.

Não trivial (muda a regra de quais contas aparecem): a feature segue como draft só de docs com este achado pendente.

## 2026-12-17 · Rafael (registrado pelo Claude Code a pedido dele)

Status: PASS · etapa: solutions-plan-tasks · commit: b0323f8

Docs da 053 aprovados. O achado da rodada 2 foi corrigido: "Hoje na família" (Grill Q11, Solutions, T004) e "Vem aí" (Q12) calculam o vencimento das contas por `billDay` (`calendarDates.ts`), e a T004 testa uma conta com `dueDay` 31 em fevereiro. Implementação autorizada no modo autônomo, na `feat/053` a partir desta branch, com PR único para `develop`.

Decisões do Grill: Q1 a Q13 aceitas como decididas no modo autônomo (incluindo Q5, saudação sem nome).

## 2026-12-17 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 7816549

Rodada 1. Achados:

1. `frontend/src/services/agenda.ts`: módulo novo não citado no Solutions. Pedido: documentar em "Componentes novos".
2. `frontend/src/main.tsx`: importava todos os subsets do Nunito; o Solutions prevê só latin e latin-ext.

## 2026-12-17 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor, commit 22f776e. Os 2 achados eram triviais e foram corrigidos: Solutions cita `services/agenda.ts`; a fonte passou a usar dois `@font-face` (latin e latin-ext) em `index.css`, sem o import do pacote inteiro. Lint, build e cozy-visual verdes.

## 2026-12-17 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 22f776e

Rodada 2. Os 2 achados da rodada 1 estão resolvidos. Nada novo.
