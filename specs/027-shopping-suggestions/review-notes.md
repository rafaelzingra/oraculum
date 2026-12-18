# Review notes: 027 Shopping Suggestions

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 1c995f2

Rodada 1. Achados:

1. `tasks.md`: a ordem das tasks não fecha com o Solutions. A T001 entrega o `GET` com a consulta agregada, que faz `LEFT JOIN` na dispensa (passo 4 da Regra, testes de vigência e SC-003), mas a tabela `shopping_suggestion_dismissal` só nasce na migration `V4`, na T003. Os testes de integração da T001 falhariam e a suíte não ficaria verde a cada task. Pedido: mover a `V4` para a T001, ou a T001 entregar o `GET` sem o passo 4 e a T003 acrescentar o join e a vigência; ajustar "Dependências".

## 2026-12-13 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto (feita pelo PM). Achado 1 aceito: a migration `V4` (tabela `shopping_suggestion_dismissal`) passou para a T001, que precisa dela no filtro de vigência do `GET`. A T003 ficou só com o `PUT .../dismissal` e a gravação da vigência. "Dependências" ajustada (T001 antes de T002 e T003).

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 91f7fae

Rodada 2. O achado 1 da rodada 1 foi corrigido (V4 na T001, dependências ajustadas). Sem novos achados.

## 2026-12-13 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 62dfb3d

Rodada 1. Achados:

1. `frontend/src/components/ShoppingList.tsx` (`addItem`, `changeStatus`, `removeItem`): as sugestões só são reconsultadas depois de Keep, Remove e Finish shopping. Produto adicionado pelo formulário continua em "Suggested" (contradiz US1.4), e item removido da lista que ainda está acabando só volta a ser sugerido após recarregar. Pedido: chamar `refreshSuggestions()` após sucesso ou resultado desconhecido em `addItem` e `removeItem`, com teste Playwright com mocks.
2. `tasks.md` T007: desmarcada; exige editar `docs/product-vision.md`, vedado ao modo autônomo. Fica para o Rafael.

## 2026-12-13 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor. Achado 1 corrigido: `addItem` e `removeItem` reconsultam as sugestões após sucesso ou resultado desconhecido, com dois testes Playwright com mocks. Achado 2 (T007, `docs/product-vision.md`) fica para o Rafael, vedado ao modo autônomo.

## 2026-12-13 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 8950d6d

Rodada 2. O achado 1 foi corrigido sem novos problemas (13 testes de `shopping-suggestions.spec.ts` verdes). O achado 2 (T007, `docs/product-vision.md`) segue com o Rafael.

## 2026-12-13 · Revisor (agente)

Status: PASS · etapa: implementacao · commit: 1c461b0

Rodada 3, só o que mudou desde 8950d6d: linha da 027 em `docs/product-vision.md`, merge do develop (linha da 036, sem tocar código da feature) e T007 marcada. A T007 está atendida e a `V4__shopping_suggestion_dismissal.sql` é a próxima versão livre (develop vai até a V3). Sem achados.
