# Grill: Feature 027 - Shopping Suggestions

**Feature Branch**: `feat/027-shopping-suggestions`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 027, Guardrails), specs 025 (lista, fixos, ciclo) e 026 (despensa estimada, `PantryEstimator`), `ShoppingListService`/`ShoppingList.tsx` e `docs/ui/mocks/shopping_list.png`.

## Perguntas obrigatórias

- **Dependências reais**: 025 e 026 estão em `develop`. Implementável agora.
- **Insumos externos**: nenhum (sem conta, credencial ou dado real). Sem BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: sem notificações, sugestão de mercado ou preço (Product Vision).
- **D2 - Critical**: o usuário sempre decide se compra; nada entra na lista real sem ação dele.
- **D3 - Important**: a despensa (026) é estimativa e pode errar; as sugestões herdam o erro.

## Questões Resolvidas

- **Q1 - O que é "frequente e acabando"**: Decidido no modo autônomo (2026-12-13), revisar: opção A, sugerir o produto cujo status na despensa (026) é "acabando" ou "sem estoque" e que tem pelo menos 2 datas de compra distintas (frequência real; com uma só data o intervalo de 30 dias é um chute). Um ajuste vigente "Ran out" também qualifica, mesmo com uma só compra, pois a pessoa disse que acabou. Alternativas: B) sugerir também produtos "em estoque" muito frequentes (sugere o que ainda existe em casa); C) exigir N compras nos últimos 90 dias (regra nova além da estimativa da 026).
- **Q2 - Onde as sugestões aparecem**: Decidido no modo autônomo (2026-12-13), revisar: opção A, derivadas na leitura, sem gravar na lista: a lista mostra uma seção "Suggested" destacada, acima dos itens, e a pessoa mantém ou remove cada uma. A lista real (012/025) e o contrato dela não mudam. Alternativas: B) gravar a sugestão como item da lista com marca "sugerido" (precisa de escrita em leitura ou de job, e o ciclo da 025 teria regra nova); C) só um aviso com contagem (não cumpre "entram na lista").
- **Q3 - Manter e remover**: Decidido no modo autônomo (2026-12-13), revisar: opção A, "Keep" adiciona o produto pela rota existente da 012 (nasce necessário e não fixo) e a sugestão some por já estar na lista; "Remove" grava uma dispensa que vale até uma compra do produto com data igual ou posterior à da dispensa (mesma regra da 026, Q3). Alternativas: B) dispensa permanente (esquece que o produto voltou a acabar); C) dispensa por prazo fixo (regra arbitrária).
- **Q4 - Produto já na lista**: Decidido no modo autônomo (2026-12-13), revisar: opção A, produto presente na lista (necessário ou concluído) não é sugerido. Alternativas: B) sugerir também o concluído (ruído: a pessoa acabou de marcá-lo).
- **Q5 - Remover da lista não dispensa**: Decidido no modo autônomo (2026-12-13), revisar: opção A, remover um item da lista não grava dispensa; se o produto continua acabando, volta a ser sugerido. Alternativas: B) dispensar ao remover (muda a semântica da 012 e esconde produto que ainda acaba).
- **Q6 - Quando calcular**: Decidido no modo autônomo (2026-12-13), revisar: opção A, endpoint próprio de leitura, chamado quando a lista carrega, reutilizando a estimativa da 026 em uma consulta agregada. Alternativas: B) embutir `suggestions` no `GET` da lista (muda o contrato da 012 e acopla as duas telas).
- **Q7 - Interface do mock**: Decidido no modo autônomo (2026-12-13), revisar: opção A, seção "Suggested" com realce, motivo ("Running low" / "Out of stock") e botões "Keep" e "Remove" por item; sem notificação, mercado ou preço. Alternativas: B) misturar sugeridos aos itens da lista com selo (confunde o que já foi decidido com o que é palpite).
