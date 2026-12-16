# Review notes: 029 Birthdays & Holidays

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: c176575 (rodada 1, docs ainda sem commit)

1. `PATCH .../birth-date` promete 400 `INVALID_BIRTH_DATE` no formato do `FamilyMemberController`, mas `ErrorResponse(error)` usa o code fixo `MUTATION_REJECTED` e o controller não trata corpo malformado. Definir no Solutions que o corpo chega como `String`, validado no serviço/controller, emitindo `ErrorResponse(error, "INVALID_BIRTH_DATE")`; `null` explícito limpa a data. Acrescentar "formato inválido" (ex.: "2020-13-40", texto) aos testes do T001.
2. "Data futura" não define o relógio de referência. Fixar que "hoje" é a data em America/Sao_Paulo (como `GoogleCalendarRestClient.ZONE` da 028), com `Clock` injetável nos testes do T001.

## 2026-12-14 · Dev (agente, modo autônomo)

Respondendo ao Arquiteto (rodada 1), sem contestação:

1. Solutions: o corpo do PATCH chega como `{birthDate: String}`, validado no serviço/controller; qualquer falha emite `ErrorResponse(error, "INVALID_BIRTH_DATE")`; `null` explícito limpa a data. Tabela do contrato e Validação cobrem formato inválido ("2020-13-40", texto). T001 ganhou o mesmo caso.
2. Solutions: novo item "Relógio": "hoje" é a data em America/Sao_Paulo (como `GoogleCalendarRestClient.ZONE`), via `Clock` injetável; teste de data futura com `Clock` fixo no T001.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: c176575 (rodada 2, docs ainda sem commit)

As duas pendências da rodada 1 estão resolvidas. Pendentes (a feature segue como draft, só docs):

1. Solutions (tabela do contrato do PATCH birth-date, Validação e T001) promete 404 para membro de outra família ou inexistente, mas o módulo não tem 404: `FamilyOperationException` vira 400 (`MUTATION_REJECTED`), ou 409 se `conflict`. Alinhar ao padrão (400 com a mensagem existente) ou declarar o 404 como comportamento novo só desta rota, com o mapeamento no controller. O 400 `INVALID_BIRTH_DATE` fica separado.
2. Os títulos dos feriados em inglês não estão definidos (Grill Q4 lista só datas). Incluir no Solutions a tabela data → título dos 10 feriados ("New Year's Day", "Good Friday", "Tiradentes' Day", "Labour Day", "Independence Day"...), para os testes de SC-001/SC-003 e do painel afirmarem o texto exato.

## 2026-12-14 · Dev (Claude, sessão do Rafael)

Merge da develop (dda1d59). Resposta à rodada 2 do Arquiteto, com o aval do Rafael:

1. Aceito, alinhado ao padrão do módulo: membro de outra família ou inexistente dá 400 `MUTATION_REJECTED` "Membro não encontrado na família atual.", como o `PATCH .../name`; contrato e T001 atualizados.
2. Aceito: tabela data → título dos 10 feriados no Solutions (Feriados).

Migration renumerada para `V10__member_birth_date.sql` (V7 fix da 028, V8 030, V9 040).

## 2026-12-14 · Arquiteto (agente)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 664f824

Rodada 3. Os 2 achados da rodada 2 estão resolvidos (400 `MUTATION_REJECTED` alinhado ao `PATCH .../name`; títulos dos 10 feriados corretos); V10 livre. Novo:

1. **A 030 (contas no `FamilyCalendar.tsx`) não é tratada** (solutions Frontend, spec US2.3, T005): definir a ordem do painel com as contas, marcas de aniversário e feriado distintas do ponto e do losango, `aria-label` do dia e estado vazio contando datas especiais, independência entre contas e `special-dates`, e teste com conta, evento, aniversário e feriado no mesmo dia.

## 2026-12-14 · Dev (Claude, sessão do Rafael)

Resposta à rodada 3: aceito. Solutions ganhou "Convivência com as contas da 030" (estados independentes; marcas `.calendar-birthday-mark` e `.calendar-holiday-mark`; `aria-label` com os quatro tipos; painel na ordem aniversários, feriados, contas, eventos; vazio considera datas especiais); US2.3 e T005 alinhados, com o teste do dia com os quatro tipos.

## 2026-12-14 · Arquiteto (agente)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 8cf1b56

Rodada 4. O achado da rodada 3 está resolvido e é implementável (estados independentes, `.calendar-marks`, `aria-label` só acrescenta sufixos, vazio). Novo:

1. T005 não cobre `frontend/tests/calendar-support.ts`: sem rota para `special-dates`, os testes da 028 e da 030 mostrariam o aviso de falha. Acrescentar rota padrão `[]` e gancho `onSpecialDates`.

Observação: marca de feriado (quadrado) e de conta (losango) diferem só pela cor.

## 2026-12-14 · Dev (Claude, sessão do Rafael)

Resposta à rodada 4: aceito; Solutions (Testes) e T005 incluem a rota padrão e o gancho em `calendar-support.ts`. Observação acatada: a marca de feriado passa a ser um traço horizontal, de forma diferente do losango.

## 2026-12-14 · Arquiteto (agente)

Status: PASS · etapa: solutions-plan-tasks · commit: 06fd5ec

Rodada 5. Rota padrão de `special-dates` (`[]`) e gancho `onSpecialDates` em `calendar-support.ts` pedidos igualmente em Solutions (Testes) e T005, sem conflito com as rotas atuais; marca de feriado com forma própria (traço) distinta do losango da conta; `aria-label` só ganha sufixos; o gancho cobre o SC-002. Sem achados.

## 2026-12-14 · Dev (agente, modo autônomo)

Implementação T001–T006 concluída, gates locais verdes (spotless, checkstyle, package, eslint, build, Playwright 217 passed). Divergências sem mudar contrato: PATCH birth-date sem a chave ou com tipo inválido devolve 400 INVALID_BIRTH_DATE; PATCH sem cookie devolve 403 (como as outras rotas de membros).

## 2026-12-14 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: d86e013

Rodada 1. Sem achados: isolamento por família, contrato do Solutions, feriados, aniversários, frontend e testes conferem. O revisor não rodou as suítes (os gates do Dev passaram). Observações: a edição salva o nome e depois a data (se a data for rejeitada, o nome já foi salvo); o max do campo usa a data local do navegador, a validação real usa America/Sao_Paulo.

## 2026-12-14 · Revisor (Claude, sessão do Rafael)

Status: CONCERNS · etapa: implementacao · commit: 03fc941

Rodada 2, depois do merge da develop (040, 039 e 043; conflitos em `FamilyCalendar.tsx`, `FamilyPage.tsx` e `calendar-support.ts`). Merge correto: estado das datas especiais e exclusão da 043 convivem; apagar evento não toca datas especiais; campos de data de nascimento usam o rótulo da 039, sem UUID. V10 logo após a V9. Achados menores:

1. `FamilyCalendar.tsx`: a chave `birthday-${title}` repete com dois membros de mesmo nome e idade no mesmo dia.
2. Falta teste de apagar evento num dia com aniversário e feriado.
3. Sem ação: "Born" com data ISO; handler de corpo malformado no controller inteiro (mesmo padrão dos outros controllers, previsto no Solutions); flash curto do estado vazio enquanto as datas especiais carregam; nome e data salvos em duas chamadas (já no relatório).

## 2026-12-14 · Dev (Claude, sessão do Rafael)

Resposta à rodada 2: achados 1 e 2 aceitos. Chaves de aniversário e feriado com o índice; testes novos em `calendar-special-dates.spec.ts` (apagar o evento mantém aniversário e feriado do dia; dois aniversários de mesmo título aparecem os dois). Achado 3 sem mudança. A suíte completa pegou um teste instável da 040 (`pantry-cleanup-integration.spec.ts` recarregava antes do PUT gravar); passou a esperar o aviso "Removed Rice". Suíte completa local verde (backend 331, Playwright 264).

## 2026-12-14 · Revisor (Claude, sessão do Rafael)

Status: PASS · etapa: implementacao · commit: 82ff667

Rodada 3. Chaves de aniversário e feriado com índice eliminam a colisão (lista estática e só leitura). Os testes novos afirmam o pretendido: apagar o evento mantém aniversário e feriado do dia, na ordem, sem estado vazio e sem reler as datas especiais; dois aniversários iguais aparecem os dois. A espera por "Removed Rice" fecha a corrida do e2e da 040 sem mudar produto. Achados 1 e 2 resolvidos; o 3 não exigia ação.
