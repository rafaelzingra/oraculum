# Review notes: 068 Compact Pantry

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-23 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 90a9fea

1. [trabalho] solutions.md e tasks.md (T005): lista de testes a ajustar incompleta. Quebram também `pantry-estimated.spec.ts:87` (`getByLabel('Pantry summary')`), `long-lists.spec.ts:244` (botão 'Running low' exact) e `product-grid.spec.ts:148` e `:151` (`exact: true` em 'Running low' e 'All'). Listar todos os specs que usam os contadores ou os nomes dos filtros (Grep por `Pantry summary`, `pantry-counter`, `name: 'All'|'Running low'|'Out of stock'`) e ajustar sem enfraquecer. Incluir na T005 o teste da tela Produtos e a conferência de rolagem horizontal nos dois temas (SC-002).
2. [trabalho] grill.md (Q4): as alternativas A e B são a mesma (thumb pequeno já tem 40 px e fundo pastel). Corrigir: A usa o thumb de 40 px existente; alternativa real é ícone de 2rem sem fundo. A conta da altura do cartão (ícone 40 px + padding, acima de 44 px) entra no Solutions, para sustentar a meta de 8 cartões em 360 × 740.
