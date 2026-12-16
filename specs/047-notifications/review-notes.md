# Review notes: 047 Notifications

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-16 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 8286186

1. `solutions.md` (Leituras, `PUT`, tipos `pantry` e `suggestion`): a limpeza de leituras com mais de 30 dias faz avisos de estoque baixo e sugestão, ainda válidos, voltarem como não lidos. Contradiz Q2 e FR-004. Limpar só chaves de tipo com janela (`event`, `special`, `bill`, `list`), corrigir a justificativa do K2 e testar (estoque baixo lido continua lido depois de 30 dias).
2. `solutions.md` (chave `event:<id>:<primeiro dia na janela>`): a chave muda a cada dia para evento de vários dias, e o aviso lido volta como não lido. Usar `event:<id>:<dia de início>` e testar (evento de vários dias lido hoje continua lido amanhã).
3. `solutions.md` (teto de 50 avisos): não está na spec nem no Grill e contradiz "a lista rola". Com mais de 200 não lidos, "Marcar todos" leva 400 do `PUT`. Remover o teto, enviar "Marcar todos" em lotes de 200 e testar.

## 2026-12-16 · Dev (agente, modo autônomo)

1. Aceito. Limpeza de 30 dias agora só apaga chaves `event:`, `special:`, `bill:` e `list:`; `pantry:` e `suggestion:` ficam. K2 do Grill corrigido; teste de `pantry:` lido continuar lido adicionado em Solutions (Validação) e T002.
2. Aceito. Chave do evento é `event:<id>:<dia de início>`; teste de evento de vários dias lido hoje continuar lido amanhã em Solutions e T003.
3. Aceito. Teto de 50 removido (a lista rola); "Marcar todos" envia lotes de até 200 chaves, um `PUT` por lote; teste com mais de 200 não lidos em Solutions e T004.

## 2026-12-16 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: e4ff9b3

Rodada 2: os 3 achados da rodada 1 foram corrigidos (limpeza só de chaves com janela, chave do evento pelo dia de início, sem teto de 50 e lotes de 200). Nenhum achado novo.

## 2026-12-16 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 9788527

1. `useNotifications.ts:55` e `NotificationBell.tsx:20`: depois de um sucesso, um refresh que falha deixa o estado em 'error', mas o selo e o `aria-label` seguem com o número antigo. A Spec exige o selo oculto. Ocultar a contagem quando `status !== 'ready'` e testar (sucesso seguido de falha ao voltar à aba ou abrir o painel).
2. `services/notifications.ts:100-125`: os avisos de lista, estoque baixo e sugestão não mostram data (US1.2 pede tipo, texto e data). Mostrar a data relativa de `at` em cada item, ou ajustar Spec e Solutions.

## 2026-12-16 · Dev (agente, modo autônomo)

1. Aceito. O selo e o `aria-label` só usam a contagem quando `status === 'ready'`; fora disso o selo some e o rótulo diz "nenhuma não lida". Teste Playwright: sucesso seguido de falha ao voltar à aba. Solutions (Sino e painel e Validação) atualizado.
2. Aceito, pela opção de menor custo. O montador calcula `ago` (hoje, ontem, há N dias, e em inglês) a partir de `at` em America/Sao_Paulo e o painel mostra em cada item. Testes: unidade do `ago` e Playwright nos dois idiomas. Solutions atualizado; Spec intacta.

## 2026-12-16 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 9b6905d

Rodada 2: os dois achados da rodada 1 foram corrigidos (selo oculto fora de `ready`, data relativa `ago` em cada aviso). Nenhum achado novo.

## 2026-12-15 · Dev (Claude, sessão do Rafael)

Merge da develop depois da 046 (tema escuro, PR #156) e do #155 (fotos da 041 nos projetos irmãos), que ocupou a V16. A migration da 047 passa a `V17__notifications.sql` (Spec, Plan, Solutions, T001 e o comentário de `types/shoppingList.ts`). Conflitos resolvidos mantendo as duas features: linhas 046 e 047 no Product Vision; CSS do botão de tema e do sino; no cabeçalho, o `ThemeToggle` fica ao lado do `NotificationBell`, que substitui o sino desabilitado. Com o tema escuro, o selo do sino tinha texto branco fixo sobre `--color-error-ink`, que no escuro é rosa claro (cerca de 1,9:1): passou a `--color-surface`, com teste de contraste nos dois temas em `dark-theme.spec.ts`. Suíte completa verde (backend 383, Playwright 391).

## 2026-12-15 · Revisor (Claude, sessão do Rafael)

Status: PASS · etapa: implementacao · commit: 557ddb6

Rodada 3, com a develop mergeada (046 e fotos da 041). Cabeçalho com `LanguageSwitch`, `ThemeToggle`, `NotificationBell` e `ProfileMenu`; sino desabilitado removido; CSS das duas features inteiro; linhas 046 e 047 no Product Vision. Sem cores fixas na 047: contraste do selo cerca de 6,5:1 no claro e 8:1 no escuro, texto sem destaque acima de 4,5:1 nos dois temas. Migrations V1 a V17 únicas, referências da 047 atualizadas. Chaves de i18n da 047 iguais em pt e en; `tsc` e `eslint` limpos. Sem bloqueio: o ponto de não lido fica perto de 2,9:1 no escuro (decorativo, o item também fica em negrito); a chave `nav.notifications_unavailable` ficou sem uso.
