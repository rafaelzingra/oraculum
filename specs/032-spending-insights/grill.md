# Grill: Feature 032 - Spending Insights

**Feature Branch**: `spec/032-spending-insights`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 032, Guardrails, Module 4), mock `insights.png`, specs 016 e 020, `services/purchase.ts`, `types/product.ts` e `layout/Layouts.tsx`.

## Perguntas obrigatórias

- **Dependências reais**: 016, 019 e 020 estão em `develop`. O `GET /families/me/purchases` já devolve data, mercado, itens com produto (categoria e unidade), quantidade, preço unitário e `total`. Implementável agora, sem feature posterior.
- **Insumos externos**: nenhum (sem conta, credencial ou dado real). Não há BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: Dados derivados das compras, sem tabelas de agregação (Product Vision).
- **D2 - Critical**: Sem previsão, exportação nem dados externos de preço (Product Vision).
- **D3 - Important**: Valores monetários em reais (R$), duas casas; total da compra e arredondamento por item HALF_UP como no backend (020).

## Questões Resolvidas

- **Q1 - Onde calcular**: Decidido no modo autônomo (2026-12-13), revisar: opção A, no frontend, a partir do `GET /families/me/purchases` existente, em funções puras testáveis. Sem endpoint, schema nem dependência. Alternativas: B) endpoint agregado no backend (menos dados no navegador, mas contrato novo sem necessidade com o volume de uma família); C) view/tabela de agregação (vetado pelo Product Vision).
- **Q2 - Metas de gasto mensais**: Decidido no modo autônomo (2026-12-13), revisar: opção A, não mantidas nesta feature (exigiriam tabela e contrato próprios; o Product Vision as marca como "se mantidas" e o resultado principal não depende delas). Alternativas: B) meta única por família, com tabela e endpoint (cabe como feature futura); C) meta só no navegador (some entre dispositivos, contraria o uso por vários adultos).
- **Q3 - Período**: Decidido no modo autônomo (2026-12-13), revisar: opção A, mês civil pela data da compra (data de calendário, sem fuso), com seletor "Previous month" e "Next month", começando no mês atual do navegador; a comparação é sempre com o mês civil anterior ao selecionado. Alternativas: B) últimos 30 dias móveis (não alinha com a fatura do mês nem com o mock "Este mês"); C) intervalo livre (mais controles, fora do pedido).
- **Q4 - Categoria e mercado**: Decidido no modo autônomo (2026-12-13), revisar: opção A, gasto por categoria atual do produto (019) e por `store.id` (nomes homônimos ficam separados, como na 016), ordenados do maior para o menor, com valor e percentual do mês. Gráfico de pizza fica fora: barras de proporção em CSS, sem biblioteca. Alternativas: B) pizza como no mock (dependência de gráfico e pior leitura a 360 px); C) só tabela sem proporção.
- **Q5 - Tendência de preço**: Decidido no modo autônomo (2026-12-13), revisar: opção A, por produto com compra no mês selecionado, compara o preço unitário médio da data de compra mais recente até o fim do mês com o da data distinta anterior do mesmo produto (qualquer mês); variação percentual arredondada a inteiro; "increased" acima de +2%, "reduced" abaixo de -2%, senão "stable". Produto com uma só data de compra não tem tendência. Lista dos 5 maiores movimentos absolutos. Alternativas: B) comparar só médias mensais (esconde alta dentro do mês); C) mediana do histórico (mais difícil de explicar).
- **Q6 - Comprados acima do histórico**: Decidido no modo autônomo (2026-12-13), revisar: opção A, produto cuja quantidade comprada no mês selecionado é pelo menos 1,5 vez a média da quantidade nos meses anteriores em que foi comprado, exigindo pelo menos 2 meses anteriores com compra do produto. Mostra produto, quantidade do mês, média e unidade. Alternativas: B) preço acima da média (já coberto pela tendência); C) limiar de 2 vezes (menos alertas, mais perdidos).
- **Q7 - Cartões de resumo**: Decidido no modo autônomo (2026-12-13), revisar: opção A, quatro cartões como no mock: "Total spent" (com variação sobre o mês anterior), "Top category", "Most bought product" (mais compras distintas que o contêm no mês; empate pelo nome) e "Most used market" (mais compras no mês). Alternativas: B) só gasto total e comparação (perde o mock); C) cartões configuráveis (fora de escopo).
- **Q8 - Entrada na navegação**: Decidido no modo autônomo (2026-12-13), revisar: opção A, o item "Insights" já existente (hoje desabilitado) vira link `#insights`. Alternativas: B) aba dentro de Markets (mistura contextos).

## Riscos

- **K1 - Important**: Muitas compras no navegador. Mitigação: a lista já é carregada inteira pela 016/020; cálculos em uma passada, sem paginação.
- **K2 - Important**: Categoria muda depois da compra (019); o gasto passado migra de categoria. Aceito e declarado na tela da spec (categoria atual).
- **K3 - Minor**: Meses sem histórico suficiente não geram tendência nem "acima do histórico". Mostrar estado vazio explicativo, nunca erro.

## Itens para Solutions

- Funções puras de agregação e arredondamento.
- Estados da tela e seletor de mês.
- Layout a 360 px e item de navegação.

## Recommendation

**Ready for Solutions**

Sem pontos em aberto nem bloqueio. Q1 a Q8 decididas no modo autônomo, para revisão do Rafael.
