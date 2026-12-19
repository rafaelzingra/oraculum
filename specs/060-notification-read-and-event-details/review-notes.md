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

