# Grill: Feature 025 - Shopping List Cycle

**Feature Branch**: `feat/025-shopping-list-cycle`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 025, Guardrails), spec 012, `ShoppingListService/Repository/Controller`, `PurchaseService.create`, `ShoppingList.tsx`, `schema.sql` (hoje migrations Flyway, Feature 022) e o mock `shopping_list.png`.

## Perguntas obrigatórias

- **Dependências reais**: 012 (lista) e 014/017 (criação de compra) estão em `develop`; 020 e 021 também. Implementável agora.
- **Insumos externos**: nenhum (sem conta, credencial ou dado real). Não há BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: lista única da família, sem várias listas, listas por mercado ou quantidades (Product Vision).
- **D2 - Critical**: sugestões automáticas são da 027; despensa, da 026.
- **D3 - Important**: a 012 não cria produto novo pela lista; mantido.

## Questões Resolvidas

- **Q1 - O que é "finalizar a compra"**: Decidido no modo autônomo (2026-12-13) como opção A; revisto pelo Rafael (2026-12-13): **A + B**. Criar uma compra (POST da 014/017, manual ou cupom) aciona o ciclo, de forma automática e atômica, **e** a lista tem o botão "Finish shopping", que aciona o mesmo ciclo sem registrar compra. Motivo do Rafael: sem cupom (perdido ou não pedido) e sem lançar a compra à mão, a lista ficaria presa. Alternativa descartada: C) só compras com data de hoje (evita zerar ao lançar compra antiga, mas depende de fuso e deixa a regra menos previsível).
- **Q2 - O que sai e o que fica**: Decidido no modo autônomo (2026-12-13), revisar: opção A, saem todos os não fixos (necessários e concluídos); fixos ficam e voltam a "necessário". Alternativas: B) sair só os concluídos (o que ficou necessário não foi comprado, mas o Product Vision diz "zerada"); C) sair só os produtos que estavam na compra (exigiria conferência por item).
- **Q3 - Como marcar fixo**: Decidido no modo autônomo (2026-12-13), revisar: opção A, indicador por item, ação "Mark as fixed" / "Remove fixed mark" e selo "Fixed"; item novo nasce não fixo. Alternativas: B) fixo como atributo do produto no catálogo (afeta outras telas e a 019); C) marcar fixo ao adicionar (um campo a mais no formulário; ainda precisaria de ação para mudar depois).
- **Q4 - Aviso do ciclo**: Decidido no modo autônomo (2026-12-13), revisar: opção A, sem aviso novo; o contrato de compra não muda e a lista reflete o ciclo ao abrir. Alternativas: B) devolver contagem de itens removidos na resposta da compra (muda o contrato da 014/017, mais testes); C) mensagem fixa no sucesso da compra (texto sem dado real).
- **Q5 - Edição e exclusão de compra**: Decidido no modo autônomo (2026-12-13), revisar: opção A, não alteram a lista. Alternativa: B) exclusão restaurar a lista (exigiria histórico, fora de escopo).

## Riscos

- **K1 - Important**: lançar compra antiga zera a lista atual (Q1). Aceito e declarado; os fixos permanecem.
- **K2 - Important**: o ciclo zera também o que não foi comprado. Aceito (Q2); a pessoa readiciona, e fixos reduzem o retrabalho.
- **K3 - Important**: testes de frontend com mocks da lista não trazem `fixed`; passam a trazer.

## Itens para Solutions

- Coluna `fixed` e endpoint de marcação.
- Ponto do ciclo dentro de `PurchaseService.create`.
- Endpoint e botão "Finish shopping" (Q1 revisto).
- Interface da marcação a 360 px.

## Recommendation

**Ready for Solutions**

Sem pontos em aberto nem bloqueio. Q1 a Q5 decididas no modo autônomo, para revisão do Rafael.
