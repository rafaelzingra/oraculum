# Review notes: 057 Calendar Day Window

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-19 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 2be98b7

Rodada 1 (revisão parcial: o agente atingiu o limite de turnos; não viu ui-guidelines, ADRs, formulário nem diff).

1. [não trivial] "Vários dias" não estava definido para evento com horário que atravessa a meia-noite; editar o encolheria ou daria 400. Definir no Solutions e cobrir em teste.
2. [trivial] `PUT` reusa o limite de 2000 caracteres da descrição; evento do Google com descrição maior não seria editável. Dizer o comportamento e testar.
3. [trivial] Edge Case "descrição com HTML mostrada como texto" sem teste previsto.

## 2026-12-19 · Dev (agente, modo autônomo)

Corrigido pelo PM: (1) vários dias = data de início diferente da de fim em America/Sao_Paulo, inclusive com horário (`eventDays(event).length > 1`), sem lápis e com nota "ajustar no Google", com testes unitário e Playwright; Q6 ajustada. (2) Novo Q11: limite de 2000 mantido também no `PUT`, formulário mostra o erro, `PUT` devolve 400 `INVALID_REQUEST`, com testes. (3) Caso de Playwright com HTML na descrição.

## 2026-12-19 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: b2271d5

Rodada 2. As correções 1 a 3 da rodada 1 foram verificadas e estão ok. Contrato conferido contra `CalendarController`, `GoogleCalendarClient` e `GoogleCalendarRestClient`; escopo, dependências e isolamento por família sem achado.

1. [trivial] A regra "data de início diferente da de fim" divergia de `eventDays(event).length > 1` para evento com horário terminando às 00:00 (ex.: 22:00 a 00:00): o lápis apareceria e o `PUT` daria 400. Escolher regra única e testar 22:00-00:00.

## 2026-12-19 · Dev (agente, modo autônomo)

Correção trivial entrou sem nova rodada (só redação/regra única, sem mudar requisito, contrato, segurança, dado ou escopo): lápis oculto quando `eventDays(event).length > 1` ou quando o fim não é posterior ao início no mesmo dia (fim às 00:00); frase antiga removida do Solutions e do Q6; caso 22:00-00:00 adicionado ao teste unitário.

## 2026-12-19 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: ecbef53

Rodada 1.

1. [não trivial] A mensagem "evento não encontrado" nunca aparece: ao editar, o formulário com o erro desmonta na hora (`editedGone`); ao marcar como feito, `onGone` só remove o evento sem aviso. O Spec (Edge Cases) pede a mensagem. Mostrar a mensagem na janela e testar edição e marcar com 404 checando o texto.
2. [não trivial] `GoogleCalendarRestClient` passou a usar `JdkClientHttpRequestFactory` (necessário para PATCH) e isso afeta todas as chamadas ao Google; o Solutions não menciona e nenhum teste cobre o construtor de produção. Registrar no Solutions (Backend e Riscos Técnicos) e testar o PATCH real contra servidor local.

## 2026-12-19 · Dev (agente, modo autônomo)

Rodada 1 do Revisor corrigida. (1) A janela do dia mostra "Este compromisso não existe mais no calendário." (`calendar.event_not_found`) quando editar ou marcar como feito devolve 404; Playwright confere o texto nos dois casos. (2) Solutions registra a troca para `JdkClientHttpRequestFactory` (Backend e Riscos Técnicos); novo teste do construtor de produção contra servidor HTTP local confirma PATCH, caminho, `sendUpdates=none`, cabeçalho e corpo (para isso, construtor package-private com a base da API trocável). Gates: spotless, checkstyle, tsc, eslint, build e suíte completa (482 e2e e backend) verdes.

## 2026-12-19 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: de53303

Rodada 2. Os dois achados da rodada 1 foram verificados e estão corrigidos (aviso "evento não encontrado" com testes de edição e de marcar feito; troca para `JdkClientHttpRequestFactory` registrada no Solutions e coberta por teste de PATCH real). Sem achados novos.

## 2026-12-19 · Claude Code (a pedido do Rafael)

Correções antes do aceite. (1) "Adicionar evento" e "Adicionar conta" estavam grandes e no topo da janela; foram para baixo da lista, pequenos, como pede o Product Vision, e ficam presos no fim da janela quando a lista rola. (2) Nome e "dia inteiro" colados em aniversários e feriados. (3) `FamilyIsolationIntegrationTest`: PUT e PATCH done de evento entram na exclusão `NO_LOCAL_ID`, como o DELETE (id do Google, calendário da família da sessão em `CalendarService.access`). Teste de Playwright novo e prints atualizados. Pendente: aceite real com o Google.

## 2026-12-19 · Rafael (registrado pelo Claude Code a pedido dele)

Status: PASS · etapa: aceite · commit: 9271635

Merge na develop aprovado, com as correções acima. Pendente depois do merge: SC-004, aceite real com o Google (editar, marcar como feito e apagar).
