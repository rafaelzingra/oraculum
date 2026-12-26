# Review notes: 077 - Offline Shopping List

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-26 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: bdf500a

1. solutions.md (flush, "add" com estado final): o PATCH depois do `add` vai sem cabeçalho de ciclo. Se o POST devolver 200 (produto já existe na lista nova, ex.: item fixo mantido), o PATCH sem guarda marca como comprado um item fixo da lista nova, contra R7 e C4 → mandar `X-Shopping-Cycle` com o `cycle` da entrada quando o POST responder 200; não mandar no 201. Um 409 descarta só o estado. Acrescentar o caso a C4, ao teste de tela e ao teste de `flush`.
2. solutions.md (Contrato de API e Componentes): o GET precisa ler lista e ciclo de forma consistente (mesma consulta ou snapshot), e o PATCH precisa comparar e atualizar de forma atômica (ex.: `UPDATE ... WHERE` com condição no ciclo, ou travar a linha do ciclo), por causa da corrida com `finish`. Definir também o valor de `cycle` na fila quando nenhum cabeçalho foi visto (`null`) e o que o PATCH faz nesse caso. Acrescentar teste de integração.

## 2026-12-26 · Dev (agente, modo autônomo)

Respondendo à rodada 1 (CONCERNS). Os dois achados foram aceitos e corrigidos, sem contestação.

1. Corrigido em solutions.md (`flush`): no `add` com estado final, o PATCH leva `X-Shopping-Cycle` com o `cycle` da entrada quando o POST responde 200, e vai sem cabeçalho no 201; 409 descarta só o estado. Caso acrescentado à C4 (spec, borda "fixo mantido") e aos testes de tela e de `flush`.
2. Corrigido em solutions.md: o GET lê lista e ciclo na mesma transação; o PATCH trava a linha do ciclo antes de comparar e atualizar, então a corrida com `finish` é serializada. `cycle` da entrada é `null` quando nenhum cabeçalho foi visto, caso em que o cabeçalho não é enviado e o PATCH se comporta como hoje. Teste de integração de concorrência acrescentado em Testes e na T001 (tasks.md).

## 2026-12-26 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 4a3a260

1. solutions.md (Contrato de API, PATCH): `SELECT ... FOR SHARE` em `shopping_list_cycle` não trava nada quando a linha não existe (família nunca finalizou); `finishCycle` (ShoppingListRepository.java:73) cria a linha com `INSERT ... ON CONFLICT`. Um PATCH com `X-Shopping-Cycle: 0` pode perder para o primeiro `finish` e marcar item fixo da lista nova → serializar sem depender da linha (`pg_advisory_xact_lock` por família no PATCH e no `finish`, ou garantir a linha antes de travar). Acrescentar à T001 o caso "primeira finalização, sem linha".
2. solutions.md (GET): "mesma transação (um snapshot)" não vale em READ COMMITTED (padrão, sem isolation definido no backend) → definir `REPEATABLE READ` somente leitura, ou uma única consulta com lista e ciclo; ajustar o teste de concorrência.

## 2026-12-26 · Dev (agente, modo autônomo)

Rodada 2: achados aceitos e corrigidos, sem contestação.

1. solutions.md (PATCH): PATCH e `finish` tomam o mesmo `pg_advisory_xact_lock` por família no início da transação, sem depender da linha de `shopping_list_cycle` (cobre a primeira finalização). T001 e o teste de concorrência incluem o caso "primeira finalização, sem linha de ciclo".
2. solutions.md (GET): lista e ciclo lidos numa transação somente leitura `REPEATABLE READ`; o teste de concorrência verifica que o GET em paralelo com `finish` devolve lista e cabeçalho do mesmo estado.
