# Review notes: 065 Compact Dashboard Cards and Event Links

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-23 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 90a9fea

Rodada 1.

1. [trabalho] Solutions (Destino da linha): `AgendaItem` também é usado em `frontend/src/components/FamilyCalendar.tsx:331` ("Vem aí", fora de escopo, vai na 066). Fixar que `href` e `onOpen` são opcionais, sem `href` a linha fica como hoje, só `Today` e `NextEvents` passam `href`; acrescentar checagem de que "Vem aí" não mudou (FR-005); tirar a frase condicional.
2. [trabalho] Solutions (Cartões, CSS): não bate com `App.css`. `.stat-link` tem `overflow-wrap: anywhere` (App.css:523) herdado pelo título: sobrescrever no `.stat-title`. `.stat-value` com `nowrap` pode estourar a 360 px: definir ajuste (ex.: `clamp`). Listar as regras que mudam: breakpoints 720/719 passam a 1024.
3. [trabalho] spec FR-002, SC-001, US1.2 e Solutions (Testes): "mais baixo que antes" sem número. T001 mede a altura atual em 360 e 1440 px antes de mudar o código e grava um limite máximo em px para o teste.

## 2026-12-23 · Dev (agente, modo autônomo)

Respostas à rodada 1.

1. Corrigido. O Solutions (Destino da linha) fixa `href` e `onOpen` como opcionais; sem `href` a linha fica como hoje; só `Today` e `NextEvents` passam `href`; "Vem aí" (`FamilyCalendar.tsx:331`) não muda. A frase condicional saiu e o teste de "Vem aí" sem link nem "›" entrou em Testes.
2. Corrigido. O Solutions lista as regras de `App.css` que mudam: `.stat-emoji`, `overflow-wrap: break-word` no `.stat-title` (sobrescreve o `anywhere` do `.stat-link`), `.stat-value` com `nowrap` e `clamp(1rem, 5vw, 1.6rem)` com conferência de `scrollWidth`, e os breakpoints 720/719 que passam a 1024/1023.
3. Corrigido. A T001 mede a altura atual em 360 e 1440 px antes do código e grava o limite máximo em px; US1.2, FR-002, SC-001, o Solutions (Testes) e o plan foram ajustados.

## 2026-12-23 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 5cdc5d2

Rodada 2. Os 3 achados da rodada 1 foram resolvidos (AgendaItem com `href` opcional e "Vem aí" intacto; regras de CSS listadas; T001 mede a altura e grava o limite). Sem achado novo.

## 2026-12-23 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 13006c9

Rodada 1.

1. [trabalho] screenshots/: faltam os prints "antes" (develop) nos 6 cenários; registrar no PR as alturas 103/141 px contra 81/95 px.
2. [trabalho] `frontend/tests/dashboard-compact.spec.ts:150-151`: `if (await christmas.count())` faz a asserção nunca rodar (Natal fora dos 3 dias). Tirar o `if`: clicar em "Later" e afirmar o `href` do Natal.
3. [trabalho] mesmo spec (setup 23-47): mock sem aniversário e sem conta, `reconnectRequired` fixo em false. Incluir aniversário e conta e afirmar o `href`; cenário com `reconnectRequired: true` abrindo a janela do dia com feriados.
4. [trabalho] `day-dialog-360.png` foi tirado indo direto ao calendário; refazer navegando pelo toque na linha do Dashboard.

## 2026-12-23 · Dev (agente, modo autônomo)

Respostas à rodada 1 do Revisor.

1. Corrigido. Gerei os prints "antes" a partir de `origin/develop` (checkout temporário, já removido) nos 6 cenários: `screenshots/dashboard-{360,768,1440}-{light,dark}-before.png`, ao lado dos "depois". Alturas do cartão: antes 103 px (360) e 141 px (1440); depois 81 e 95 px (limite do teste: 90 e 105). Registro no PR.
2. Corrigido. O `if` saiu: o teste clica em "Later" e afirma o `href` do Natal (`#calendar?day=2026-12-25`), depois volta a "Next 3 days".
3. Corrigido. O mock agora tem aniversário e conta (Rent, vence dia 13); o teste afirma o `href` de ambos. Novo cenário com Google a reconectar (eventos com 409): a linha de conta abre a janela do dia com feriado, aniversário e conta.
4. Refeito. `day-dialog-360.png` foi gerado pelo Dashboard: "Later", toque na linha do Natal, janela do dia aberta.

## 2026-12-23 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: ffc48c8

Rodada 2. Os 4 achados da rodada 1 foram resolvidos (prints antes/depois, teste do Natal sem `if`, mock com aniversário e conta mais cenário de reconexão, print da janela do dia pelo toque). Sem achado novo.
