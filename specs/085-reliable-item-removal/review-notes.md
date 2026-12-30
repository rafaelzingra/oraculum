# Review notes: 085 - Reliable Item Removal

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 5627e82

1. spec.md (US3.1) e solutions.md (Componentes): a mesma mensagem «Não foi possível remover… Toque em Remover para tentar de novo» vale para sessão expirada, mas com 401/403 tocar de novo não resolve. `mutate` já devolve `authExpired` com `mutation.unknown_sign_in`. → Em `authExpired`, o item volta e a mensagem continua a de entrar de novo (`result.message`); `shopping.remove_failed` só para rede, tempo esgotado, 5xx e 4xx diferente de 409. Ajustar US3.1, Q3 e Solutions; pôr o caso em C2 e nos testes de T003.
2. spec.md (C5) e solutions.md (Testes): C5 pede que os testes existentes sigam passando, mas o Solutions prevê ajustar testes que dependem de remover desligado por `busy`. → C5 passa a dizer: seguem passando, exceto os que afirmam remover desligado por `busy`, reescritos para R1. Listar esses testes em T003.

## 2026-12-30 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto:

1. Corrigido. US3.1 cobre rede, tempo esgotado, 5xx e 4xx diferente de 409 (mensagem com nome do item e "Toque em Remover para tentar de novo"). Nova US3.2: 401/403 devolve o item com a mensagem de entrar de novo (`result.message`, `mutation.unknown_sign_in`); a antiga US3.2 virou US3.3. Grill Q3, Solutions, C2 e T003 seguem a divisão e incluem o caso 401/403.
2. Corrigido. C5 passa a dizer que os testes seguem passando, exceto os que afirmam "Remover" desligado por `busy`, reescritos para R1. T003 manda buscar esses testes; a busca do PM não achou nenhum (o `offline-list.spec.ts:204` é "desligado sem sinal" e continua valendo).
