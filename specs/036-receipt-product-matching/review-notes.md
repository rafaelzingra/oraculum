# Review notes: 036 Receipt Product Matching

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 99a162b

1. **Q5 refaz decisão do Product Vision** (solutions.md ProductMatcher "Resultado"; grill.md Q5; spec.md FR-003, US2 cenário 2, "Decisões de Escopo"). O Vision manda ligar por semelhança só com exatamente um produto totalmente coberto; com 2 ou mais, não liga e o item segue como produto novo com parecidos. A Q5 escolhia "o de mais palavras" ("Arroz" e "Arroz integral" ligava a "Arroz integral"). Alinhar ao Vision: remover "o mais específico" do FR-003, do ProductMatcher e da Q5; US2.2 passa a "não liga"; ajustar `ProductMatcherTest` e cenários. Mudar a regra exige mudar o Vision antes.

## 2026-12-13 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto: achado 1 aceito. Q5 alinhada ao Product Vision: só liga com exatamente um candidato totalmente coberto; 2+ candidatos não ligam e o item segue como produto novo com parecidos. Ajustados spec.md (Decisões de Escopo, FR-003, US2.2), solutions.md (ProductMatcher, `ProductMatcherTest`) e grill.md (Q5: A passa a ser a regra do Vision, "mais palavras" vira alternativa descartada). tasks.md não citava a regra.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 99a162b

Rodada 2. Achado 1 da rodada 1 resolvido: a ligação por semelhança só ocorre com exatamente um candidato totalmente coberto, como manda o Product Vision. Sem novos achados no checklist (dependências, segurança da V4, Solutions contra o código, cobertura das tasks T001 a T010, Grill Q1 a Q10).
