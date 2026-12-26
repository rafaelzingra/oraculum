# Review notes: 077 - Offline Shopping List

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-26 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: bdf500a

1. solutions.md (flush, "add" com estado final): o PATCH depois do `add` vai sem cabeçalho de ciclo. Se o POST devolver 200 (produto já existe na lista nova, ex.: item fixo mantido), o PATCH sem guarda marca como comprado um item fixo da lista nova, contra R7 e C4 → mandar `X-Shopping-Cycle` com o `cycle` da entrada quando o POST responder 200; não mandar no 201. Um 409 descarta só o estado. Acrescentar o caso a C4, ao teste de tela e ao teste de `flush`.
2. solutions.md (Contrato de API e Componentes): o GET precisa ler lista e ciclo de forma consistente (mesma consulta ou snapshot), e o PATCH precisa comparar e atualizar de forma atômica (ex.: `UPDATE ... WHERE` com condição no ciclo, ou travar a linha do ciclo), por causa da corrida com `finish`. Definir também o valor de `cycle` na fila quando nenhum cabeçalho foi visto (`null`) e o que o PATCH faz nesse caso. Acrescentar teste de integração.
