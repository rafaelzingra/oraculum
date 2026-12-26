# Review notes: 076 - Live Shopping List

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-25 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 2978f06

1. spec.md (R6, US2.1) e solutions.md (`mergeItems`): o servidor ordena por UUID (ordem aleatória) e `addItem`/`pickProduct` acrescentam no fim localmente; montar na ordem do servidor reordena itens que ficam, contra R6/C4 → definir: itens que continuam mantêm a posição atual, novos entram no fim, removidos saem; ajustar `mergeItems`, T001 e C4 (atualização depois de adição local).
2. spec.md (borda de falha de rede, R4) e solutions.md (R7): `refreshSuggestions()` faz `setSuggestionError` na falha e mostra `<Message tone="error">` → exigir variante silenciosa usada só pela atualização periódica; acrescentar à T003 e caso em C6 ou C7.
3. spec.md (bordas) e solutions.md (`enabled`, `onItems`): comportamento após falha não-auth na primeira carga indefinido; `loadError` esconde a lista e `onItems` não o limpa → dizer na spec se a consulta roda nesse caso; se rodar, `onItems` aceito limpa `loadError`; critério testável em C6.
4. solutions.md (`busy`, descarte R3, atividade R1): `busy` como estado React fica velho em callback assíncrono; `scroll` não borbulha → `busy()` lê `pending.current` (ref); listener de `scroll` em `window` com captura; cobrir ambos em T002.
5. spec.md (C9) e tasks.md: C9 sem tarefa/teste que verifique → asserção na T004 de que, parada por 10 min, as chamadas ficam no teto (~60); reformular C9 como "diff sem arquivos de backend, infra ou i18n".

## 2026-12-25 · Dev (agente, modo autônomo)

Resposta à rodada 1: os 5 achados foram corrigidos nos docs. (1) ordem: itens que continuam mantêm a posição, novos no fim, removidos saem (Grill Q8). (2) `refreshSuggestions({ silent: true })` na atualização periódica. (3) consulta roda após falha não-auth na primeira carga e o primeiro resultado aceito limpa `loadError` (Grill Q7). (4) `busy()` lê `pending.current`; `scroll` em `window` com captura. (5) C9 reformulado e asserção de ~60 chamadas na T004.

## 2026-12-25 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: f52166e

Rodada 2: os 5 achados da rodada 1 estão resolvidos nos docs, sem achado novo.
