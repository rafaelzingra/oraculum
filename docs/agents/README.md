# Agentes

Lista única dos papéis no Oraculum e de quando cada um entra. Outros documentos apontam para cá em vez de repetir a lista.

Todo agente segue `docs/ai-handbook.md` e `docs/context-policy.md`, atua só no seu papel e não aprova o próprio trabalho.

## Modo manual (padrão)

| Papel | Quem | Quando entra | O que faz |
|---|---|---|---|
| Dev | Claude Code no VS Code do Rafael | Do início ao fim da feature | Escreve spec, grill, solutions, plan e tasks na `spec/*` (princípios em `product-owner.md`) e implementa na `feat/*` |
| Revisor (arquiteto) | Claude no projeto do Rafael | Em cada parada do `docs/workflow.md` (Spec, Grill, Solutions/Plan/Tasks, código) | Revisa e responde no `review-notes.md` com `Status: PASS`, `CONCERNS` ou `FAIL` (`architect.md`) |
| Rafael | | Grill e merge | Decide as perguntas de produto e faz o merge, que é a aprovação final |

## Modo autônomo (opcional)

Regras em `docs/workflow.md`, seção "Modo autônomo". Um script escolhe a próxima feature ⬜ do roadmap e abre a sessão do orquestrador, que coordena os agentes de `scripts/agents/agentes/`, nesta ordem:

1. **PM** (`pm.md`): escreve os cinco documentos e decide o Grill pela opção recomendada, marcada para revisar.
2. **Arquiteto** (`arquiteto.md`): revisa o pacote de documentos sem editar; achados voltam ao PM.
3. **Dev** (`dev.md`): implementa as tasks, roda os gates e gera os prints.
4. **Revisor** (`revisor.md`): revisa o código sem editar; achados voltam ao Dev.

O orquestrador (`scripts/agents/orquestrador.md`) abre um PR único de docs e código para a `develop`, e o merge do Rafael aprova tudo.

Não há agentes separados de frontend, backend, DevOps ou QA: o Dev cobre essas áreas, e a validação fica nos testes e nas revisões.
