# Grill: Feature 064 - Recurring Product Suggestions

**Feature Branch**: `spec/064-recurring-product-suggestions`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 064, Guardrails), `specs/027-shopping-suggestions`, `ShoppingSuggestionService/Repository`, `PantryEstimator`, `PantryGroups`, `ShoppingListRepository.finishCycle`, `PurchaseService`, `ShoppingList.tsx`, `services/notifications.ts`.

## Perguntas obrigatórias

- **Dependências reais**: 025, 026, 027, 036, 040, 047 e 058 estão concluídas. Sem BLOQUEIO.
- **Insumos externos**: nenhum. Sem BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: regra de "compra sempre" (três compras mais recentes, datas distintas, no máximo 45 dias entre uma e a próxima), produto na lista não é sugerido, saída da despensa (040) encerra a sugestão (Product Vision).
- **D2 - Critical**: sem aviso no sino só por recorrência (047).
- **D3 - Important**: sem mudança na estimativa da despensa nem no "Keep" da 012.

## Questões Resolvidas

- **Q1 - Quando a dispensa expira**: Decidido no modo autônomo (2026-12-23), revisar: opção A, a dispensa de produto recorrente vale até a próxima finalização da lista; como o registro de compra (025) também finaliza o ciclo, um só marcador cobre os dois casos. Alternativas: B) por data, voltando no dia seguinte (volta antes de a lista acabar); C) só ao registrar compra (não cobre quem finaliza sem cupom).
- **Q2 - Onde guardar o marcador de finalização**: Decidido no modo autônomo (2026-12-23), revisar: opção A, tabela `shopping_list_cycle` (uma linha por família com o instante da última finalização) e coluna `dismissed_at` na dispensa, comparando instantes; sem apagar linhas. Alternativas: B) apagar as dispensas no `finishCycle` (apagaria também a dispensa dos não recorrentes, que a 027 manda manter até a próxima compra); C) comparar só datas (erra no mesmo dia).
- **Q3 - "Ainda tenho" segura a sugestão**: Decidido no modo autônomo (2026-12-23), revisar: opção A, sim, como uma dispensa: vale para produto recorrente enquanto o ajuste for posterior à última compra e à última finalização (por data, estrito). Alternativas: B) ignorar o ajuste (a pessoa que disse "ainda tenho" vê a sugestão de novo).
- **Q4 - "Manter todas"**: Decidido no modo autônomo (2026-12-23), revisar: opção A, botão no cabeçalho da seção com duas ou mais sugestões, feito no frontend com as chamadas existentes da 012, uma de cada vez; sem endpoint novo. Alternativas: B) endpoint em lote (contrato novo para um caso raro); C) sem botão (até vinte toques).
- **Q5 - Razão e aviso do sino**: Decidido no modo autônomo (2026-12-23), revisar: opção A, novo valor `recurring` em `reason`, só quando a despensa diz "em estoque"; o sino ignora esse valor. Alternativas: B) campo extra (contrato maior sem ganho).
- **Q6 - Ordem**: Decidido no modo autônomo (2026-12-23), revisar: opção A, `out_of_stock`, `running_low` e depois `recurring`, cada grupo por nome. Alternativas: B) tudo por nome (urgência se perde).
- **Q7 - Dispensa antiga sem horário**: Decidido no modo autônomo (2026-12-23), revisar: opção A, linhas sem `dismissed_at` seguem a regra por data da 027. Alternativas: B) preencher por migration (inventa horário).
- **Q8 - Texto da seção**: Decidido no modo autônomo (2026-12-23), revisar: opção A, "Sugerido pelas suas compras e pela despensa. Pode estar errado." Alternativas: B) manter o texto atual (fica incorreto).

## Riscos

- **K1 - Minor**: seção longa quando a família tem muitos produtos recorrentes. Mitigação: "Manter todas" e dispensa por lista.
- **K2 - Minor**: produto comprado a cada 40 dias ainda é sugerido mesmo "em estoque" por semanas. Aceito: a pessoa decide.
