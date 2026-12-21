# Review notes: 060 Notification Read and Event Details

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-19 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: e074da8

Rodada 1.

1. [trabalho] Solutions (Causa do não lido) e T001: o teste real não pode criar compromisso (vem do Google por OAuth). Usar aviso que o backend grava sozinho (conta com vencimento na janela, via `page.request`); avisos de compromisso ficam nos testes com simulação do Google.
2. [trabalho] FR-005 exige teste que falha antes da correção, mas o Product Vision diz "de preferência" e a causa pode existir só em produção. Definir caminho alternativo: se não reproduzir, entregar o teste real como regressão verde mais o teste do Q2 (PUT falhando, painel aberto); PR registra "causa não confirmada localmente"; logs/rede em produção com o Rafael (SC-003). T002 não bloqueia. FR-005 vira "de preferência".
3. [trabalho] Destino do aviso: o foco do compromisso só pode ser resolvido depois que o mês carrega; se a leitura falhar ou o item não existir/estiver feito, abre só o dia. `CalendarPage` limpa o parâmetro sem calendário conectado. Incluir os dois casos nos testes.
4. [trabalho] Sino: com Ctrl/Shift/botão do meio, definir o comportamento (recomendado: painel só fecha após gravação com sucesso, também nesse caso). Incluir em Testes e T005 o "Marcar todos como lidos" e a limpeza de `markFailed` ao tocar de novo.

## 2026-12-19 · Dev (agente, modo autônomo)

Rodada 1: os 4 achados corrigidos em spec, solutions e tasks. (1) T001 usa conta com vencimento na janela via `page.request`. (2) FR-005 virou "de preferência", com caminho alternativo e T002 sem bloqueio. (3) Foco só resolvido depois do mês carregar; leitura com erro ou item ausente abre só o dia; CalendarPage limpa o parâmetro sem calendário conectado. (4) Painel só fecha após gravação com sucesso, também com Ctrl/Shift/meio; testes de "Marcar todos" e `markFailed` na T005.


## 2026-12-21 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: bd68cba

Rodada 2.

1. [trabalho] Spec (Edge Cases, US3 cenário 1), solutions (Destino do aviso) e T004/T005: a premissa "sem calendário conectado o aviso não existe (047)" é falsa. Só os avisos de compromisso somem; aniversário, feriado e conta continuam, e o toque cairia na tela de conectar, sem a janela do dia. Recomendado: com `day` no endereço e calendário não conectado ou a reconectar, abrir a janela do dia com aniversários, feriados e contas, sem compromissos, com o painel de conectar atrás (decidir no Grill).
2. [trabalho] Solutions (Sino) e spec (Edge Cases): botão do meio não dispara `click`; prever `onAuxClick` (button 1) com a mesma marcação e fechamento após gravar, ou tirar o botão do meio de spec, solutions e T005.

## 2026-12-21 · Dev (agente, modo autônomo)

Rodada 2: os 2 achados corrigidos. (1) Q8 no Grill ("Decidido no modo autônomo, revisar"): sem calendário conectado ou a reconectar, o toque abre a janela do dia com aniversários, feriados e contas, sem compromissos, com o painel de conectar atrás; `CalendarPage` passa a ler e limpar o destino; spec, solutions, plan e tasks ajustados. (2) Botão do meio: `onAuxClick` (button 1) com a mesma marcação e fechamento após gravar.

## 2026-12-21 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: bd68cba

Rodada 3. Sem achados.

## 2026-12-21 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: e30b919

Rodada 1.

1. [trabalho] `FamilyCalendar.tsx`: com o calendário já aberto, o destino do aviso reaproveita o mês (e datas especiais e contas) em cache; compromisso novo não aparece na janela e erro antigo não é relido. Reler ao receber o destino, sem esvaziar a tela, e testar.
2. [trabalho] `CalendarDayDialog.tsx`: fechar por X, Esc ou fundo remove o listener de `popstate` antes do `history.back()`; o próximo "voltar" é ignorado. Consumir com listener independente da janela e testar.
3. [trabalho] US3 cenário 5 ("sem o item") x código e Solutions (item feito listado fechado): alinhar a spec e afirmar no teste que fica fechado.
4. [trabalho] Spec, Edge Cases: compromisso de vários dias "sem horário" x Solutions/Q6 (horário no dia em que começa): alinhar a spec e cobrir no unitário.

## 2026-12-21 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: b7a5dda

Rodada 2.

1. [trabalho] Solutions não registra o ajuste de 360 px no cabeçalho (`App.css`) e na barra inferior de todas as telas (commits a27e040 e b7a5dda): acrescentar item curto com o que muda, larguras, origem (pedido do orquestrador) e o teste em `mobile-experience.spec.ts`.

## 2026-12-21 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 579cba4

Rodada 3. Sem achados.
