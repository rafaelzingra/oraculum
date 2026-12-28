# Papéis

Cada agente atua só no seu papel e não aprova o próprio trabalho. Esta é a única lista de papéis.

## Modo manual (padrão)

| Papel | Quem | O que faz |
|---|---|---|
| Dev | Claude Code no computador do dono | Escreve os documentos na `spec/*` e implementa na `feat/*` |
| Revisor | Outra conversa do Claude, de preferência um projeto do Claude com o repo conectado (`instrucoes-projeto-claude.md`) | Revisa em cada parada e responde no `review-notes.md` |
| Dono | A pessoa do campo `dono` | Responde ao Grill e faz o merge, que é a aprovação final |

## Modo autônomo (opcional)

Quatro agentes, em `metodo/agentes/`, coordenados pelo `metodo/orquestrador.md`. O merge é do dono, a não ser que ele ligue o merge na integração (`modo-autonomo.md`):

| Papel | Escreve | Revisa |
|---|---|---|
| PM | Os cinco documentos | |
| Arquiteto | | Os documentos |
| Dev | Código, testes e prints | |
| Revisor | | O código e os prints |

Não há papéis separados de frontend, backend, infraestrutura ou QA: o Dev cobre tudo.
