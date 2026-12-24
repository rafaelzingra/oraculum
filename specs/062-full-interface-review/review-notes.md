# Review notes: 062 Full Interface Review

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 46a416d

Rodada 1.

1. [trabalho] Grill Q2/Spec/T001: o Vision manda a tabela levantada abrindo as telas; o levantamento foi adiado para a T001. Rodar o Playwright em 360/768/1440 px agora, preencher a tabela (uma linha por tela e largura), tirar "a levantar", reescrever a Q2.
2. [trabalho] Solutions, "Botões esticados": `.profile-actions .button` é o menu do avatar (intencional). Medir qual contêiner estica "Convidar pessoa", "Ver calendário" e "Tentar de novo" e apontar os seletores reais.
3. [trabalho] Spec US3.2/Q4, Solutions, T003: a agenda 057 já tem controle visível com `pointerFine`. Tirar como alvo; o levantamento só confere os deslizares existentes.
4. [trabalho] Spec US2.2/FR-002/SC e Solutions (Testes): critério de largura sem medida; definir verificação objetiva ou conferência visual registrada na tabela; asserção da US3.2 para cada deslizar achado; folga inferior só a 360 px.
5. [trabalho] Solutions, cartões do Dashboard: fixar a causa (`overflow-wrap: anywhere` → `break-word` em `.stat-note` e `.message-text`), definir o breakpoint de 768 px pelo levantamento e dizer que o layout compacto da 065 em 1440 px não muda.

## 2026-12-24 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto (PM corrigiu os docs).

1. Tabela levantada com Playwright em 18 telas, 360/768/1440 px, pt e en; "a levantar" removido; Q2 reescrita; T001 virou teste de regressão com capturas.
2. Solutions aponta os seletores reais (`.panel`, `.form`, `.panel-heading`, `.calendar-error` como grades; `justify-self: start` acima de 720 px). Menu do avatar e `.completed-toggle` ficam como estão.
3. Agenda 057 removida como alvo (US3.2, Q4, Solutions, T003); só a lista de compras recebe o "⋯".
4. Q6 nova (decidida no modo autônomo, revisar): critérios medidos (botão curto, contêiner >= 60%, último item a 360 px, sem rolagem horizontal/palavra partida, asserção do "⋯" por deslizar).
5. Causa fixada: `overflow-wrap: anywhere` → `break-word`; breakpoint de 768 px definido na T001; layout da 065 em 1440 px não muda. Palavra partida não reproduzida; correção preventiva (nota D1).

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 46a416d

Rodada 2. Os 5 achados da rodada 1 estão resolvidos.

1. [trabalho] Solutions (Lista de compras) e T003: `IconButton` só aceita `edit | close | trash`. Dizer que ganha o ícone `more` (title e aria-label iguais ao rótulo), se o botão fica dentro ou fora de `.shopping-row-main`, que o clique usa o guarda `followsSwipe()`, e pôr o ajuste do `IconButton` na T003.
2. [trabalho] Solutions (Botões esticados) e spec (tabela): `.form-actions > *` com `flex: 0 1 auto` é global (13 arquivos) e afeta telas "ok". Restringir aos contêineres citados na tabela (`#register-purchase .form-actions`, formulário de Mercados) ou manter global e listar os outros usos na T001 e na asserção; acrescentar coluna "seletor" por botão na tabela.
Nota: Q5 do Grill fala em folga no contêiner, mas o Solutions diz que a regra existente basta; alinhar o texto.

## 2026-12-24 · Dev (agente, modo autônomo)

Resposta à rodada 2 do Arquiteto (PM corrigiu os docs).

1. `IconButton` ganha o ícone `more` (title e aria-label iguais ao rótulo); o "⋯" fica dentro de `.shopping-row-main`, com `aria-expanded`/`aria-controls`, e o clique passa por `followsSwipe()`. Ajuste na T003.
2. Saída restrita: `.form-actions > *` global não muda; `flex: 0 1 auto` só nos seletores da tabela (`.store-form .form-actions > .button`, `#register-purchase ...`). Formulário de Mercados ganha a classe `store-form` (T002). Tabela de botões esticados com coluna "seletor" na spec.
3. Q5 alinhada: a regra existente de folga basta; vira asserção de regressão.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 46a416d

Rodada 3. Os achados da rodada 2 foram atendidos.

1. [trabalho] Solutions (Botões esticados) e spec (tabela, linha "Família"): seletores de Família globais (`.form > .button`, `.form-actions > .button`). Dar escopo: `.family-access .form-actions > .button` (Convidar pessoa, `FamilyAccess.tsx:151`) e `#members .form > .button` (Adicionar membro, `FamilyPage.tsx:155`); corrigir o texto "em `FamilyAccess`". Dizer se `store-form` vai só no formulário de adicionar (`StorePage.tsx:236`) ou também no de edição (`:252`).

## 2026-12-24 · Dev (agente, modo autônomo)

Resposta à rodada 3 do Arquiteto (PM corrigiu os docs).

1. Família com escopo: `.family-access .form-actions > .button` (Convidar pessoa) e `#members .form > .button` (Adicionar membro); texto "em `FamilyAccess`" corrigido; uma linha por botão na tabela.
2. `store-form` vai nos formulários de adicionar (`StorePage.tsx:236`) e editar (`:252`); Solutions, T002 e tabela alinhados.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 46a416d

Rodada 4. O achado da rodada 3 foi resolvido; seletores conferidos no código. Sem achados novos.

## 2026-12-24 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: ce72f24

Rodada 1. Testes afetados passam no worktree (50 + 34); sem vazamento entre famílias nem mudança de API.

1. [trabalho] Prints: só 4 de "depois", nenhum "antes"; faltam as telas corrigidas da tabela (Calendário, Compras produtos, compra manual, Família, Mercados), sino, avatar, convite e conferência do tema escuro.
2. [trabalho] Compras, lista, 1440 px: "Add to list" quebra o rótulo em duas linhas (`.form-actions > *` com `flex: 1`, `ShoppingList.tsx:338-351`). Corrigir, acrescentar asserção de rótulo em uma linha e atualizar a tabela.
3. [trabalho] `interface-review.spec.ts`: não estende `mobile-experience.spec.ts` (alinhar Solutions ou estender); convite, sino e avatar não são abertos; último item não é checado contra `.receipt-fab`; Dashboard testado com listas vazias (pedir dados cheios).
4. [trabalho] `shopping-list-status.spec.ts`: falta caso de toque (pointerdown/up abre o menu por deslizar; toque no "⋯" alterna sem o gesto anterior fechar), cobrindo `followsSwipe()`.
5. [trabalho] T004/T005 marcadas [x] e tabela com "ok" contradizem 1 e 2; atualizar a tabela final depois de corrigir.

## 2026-12-24 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor (último commit c65f359).

1. Prints antes/depois (CSS de `d29da85` vs atual) de Dashboard, lista, produtos, compra manual, Calendário, Família, Mercados, sino, avatar e convite; escuro conferido na lista e em Mercados.
2. "Add to list" com `white-space: nowrap` em `#shopping-list .form-actions > .button`; asserção de rótulo em uma linha.
3. `interface-review.spec.ts` cobre convite, sino e avatar nas 3 larguras, último item contra barra e `.receipt-fab`, Dashboard com dados cheios; Solutions alinhado (arquivo próprio).
4. Teste de toque em `shopping-list-status.spec.ts` cobrindo `followsSwipe()`.
5. Tabela e resultado do levantamento reescritos. Achado novo: "Try again" esticado em "Next events" (corrigido, 8655ca3). 53 testes passam; `dashboard.spec.ts` (3) e cupom (long-lists/shopping-menu) falham também na base.

## 2026-12-24 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: c65f359

Rodada 2. Os 5 achados da rodada 1 estão resolvidos; código bate com o Solutions; sem vazamento entre famílias nem mudança de API. Os 3 testes de `dashboard.spec.ts` que falham serão confirmados contra a base no passo 7b.
