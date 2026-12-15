# Grill: Feature 040 - Pantry Cleanup

**Feature Branch**: `spec/040-pantry-cleanup`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 040 e Guardrails), specs 026, 027 e 033, `PantryEstimator`, `PantryGroups`, `PantryRepository`, `ShoppingSuggestionService`, `RecipeService`, `PantryPage.tsx`, o menu "More" da lista de compras.

## Perguntas obrigatórias

- **Dependências reais**: 026, 027 e 033 estão em `develop`. Implementável agora.
- **Insumos externos**: nenhum (sem AWS, Google nem dado real). Sem BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: só esconde; não exclui produto, compra nem catálogo (Vision).
- **D2 - Critical**: regra de 3x o intervalo do produto, fixa, sem tela de removidos nem prazo configurável (Vision).

## Questões Resolvidas

- **Q1 - Gesto ou menu**: Decidido no modo autônomo (2026-12-14), revisar: opção A, menu "More" com "Remove" e aviso "Undo", igual à lista de compras. Alternativas: B) deslizar (sem biblioteca de gestos no app; menos descobrível e inacessível por teclado); C) os dois (mais código sem ganho).
- **Q2 - Quando some sozinho**: Decidido no modo autônomo (2026-12-14), revisar: opção A, só quando o status é "sem estoque" e os dias desde a referência da 026 (última compra, ou o dia do "Still have") passam de 3x o intervalo (estritamente maior); com "Ran out" vigente conta-se da última compra. Alternativas: B) contar sempre da última compra (ignora o "Still have" e esconde o que a pessoa disse ter); C) não dar efeito ao "Ran out" (esconde o que a pessoa acabou de marcar).
- **Q3 - Como volta**: Decidido no modo autônomo (2026-12-14), revisar: opção A, a remoção guarda o instante (`removed_at`) e vale enquanto nenhuma compra do produto tiver sido registrada (`purchase.created_at`) depois dele; assim remover produto comprado hoje ou com compra de data futura funciona, e comprar no mesmo dia depois da remoção traz de volta. Cupom de data antiga confirmado depois também traz, e a regra dos 3 intervalos o esconde de novo se for o caso. Alternativas: B) comparar datas (`removed_on > última compra`; não esconde produto comprado hoje nem com compra futura, e compra do mesmo dia é ambígua); C) apagar a remoção a cada compra (mexe no fluxo de compras e cupom).
- **Q4 - Onde guardar**: Decidido no modo autônomo (2026-12-14), revisar: opção A, tabela `pantry_removal` (um registro por produto, com o instante), como a dispensa da 027. Alternativas: B) novo valor em `pantry_adjustment` (mistura com "Ran out"/"Still have" e perde o ajuste ao desfazer); C) coluna em `product` (mistura despensa com catálogo).
- **Q5 - Desfazer**: Decidido no modo autônomo (2026-12-14), revisar: opção A, o "Undo" apaga a remoção (rota `DELETE`), 8 s de aviso. Alternativas: B) desfazer só no cliente, adiando o PUT (perde a remoção se a aba fechar); C) aviso permanente (ruído).
- **Q6 - Sugestões e receitas**: Decidido no modo autônomo (2026-12-14), revisar: opção A, as duas leem a mesma regra de visibilidade da despensa, em uma só função. Alternativas: B) cada uma filtra a seu modo (regras divergem).
- **Q7 - Produto escondido na lista de compras**: Decidido no modo autônomo (2026-12-14), revisar: opção A, item que já está na lista de compras não muda. Alternativas: B) remover da lista (muda a 025, fora de escopo).

## Riscos

- **K1 - Important**: produto de compra rara (anual) some após 3x o intervalo. Mitigação: volta na próxima compra; múltiplo fixo é decisão do Rafael.
- **K2 - Minor**: compra de data futura ou retroativa; coberto pelo instante de registro (Q3). Editar uma compra (020) não reaviva o produto: só o registro novo conta.

## Itens para Solutions

- Contrato das rotas e do filtro, migration e consulta.

## Recommendation

**Ready for Solutions**

Sem pontos em aberto nem bloqueio. Q1 a Q7 decididas no modo autônomo, para revisão do Rafael.
