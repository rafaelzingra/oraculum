# Solutions: Feature 032 - Spending Insights

**Feature Branch**: `spec/032-spending-insights`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q8).

## Objetivo

Tela de insights só no frontend, derivada de `GET /families/me/purchases` (contrato da [020](../020-purchase-management/solutions.md): `PurchaseResponse` com `date`, `store {id, name}`, `items [{product {id, name, category, unit}, quantity, unitPrice}]`, `total`). Sem backend, schema, dependência ou contrato novo: não há contrato de API nesta feature.

## Decisões Técnicas

### Agregação (`frontend/src/services/insights.ts`, funções puras)

`buildInsights(purchases, month)` com `month = 'YYYY-MM'`, devolve o modelo da tela. Dinheiro em centavos inteiros: subtotal do item = `round_half_up(quantity × unitPrice)` a duas casas, igual ao backend; quantidade com 3 casas em milésimos inteiros, sem `float`. Mês de uma compra = `date.slice(0, 7)`.

- **Resumo:** `total` do mês, `previousTotal`, variação % (`null` sem mês anterior com compras), "Top category", "Most bought product" (contagem de compras distintas), "Most used market" (compras por `store.id`).
- **Categoria e mercado:** soma de subtotais por `product.category` e por `store.id`, ordenados por valor desc e depois pelo nome; percentual = valor / total do mês, arredondado a inteiro (a soma pode diferir de 100). Rótulo via `categoryLabel`.
- **Tendência (Q5):** por produto com compra no mês, preço médio por data (média simples dos `unitPrice` da data) da última data até o fim do mês versus a data distinta anterior; variação % inteira; limiar de 2%; produto com uma só data fica de fora; top 5 por variação absoluta.
- **Acima do histórico (Q6):** por produto, quantidade total no mês versus média dos meses anteriores com compra (mínimo 2 meses); sinaliza com razão ≥ 1,5; ordena pela razão desc.
- **Mês atual:** `new Date()` local, formatado `YYYY-MM`; seletor muda o mês; "Next month" fica desabilitado depois do maior entre o mês atual e o último mês com compra (datas futuras da 014 continuam acessíveis).

### Interface (`frontend/src/pages/InsightsPage.tsx`, estilos em `App.css`)

- Página carrega via `listPurchases()` (já existente), com estados de Interface da spec e o tratamento de sessão expirada do padrão das outras páginas. Mensagens de erro reaproveitam as de `listPurchases`.
- Layout: seletor de mês, quatro cartões, "Spending by category" e "Spending by market" (linhas com barra de proporção CSS), "Price trends", "Bought above usual". Textos em inglês, valores com `formatPurchaseTotal`-like pt-BR "R$". Uma coluna a 360 px, grade de duas a partir de 720 px.
- Navegação: em `Layouts.tsx`, o item "Insights" vira `<a href="#insights">` com `activeSection`; `App.tsx` renderiza `InsightsPage` para a view `insights` (`key={family.id}`), como `StorePage`. Sem escrita.

## Validação

- **Unitários** (`frontend/tests/insights.spec.ts`, Playwright sem `page`): arredondamento por item, mês sem compras, variação com e sem mês anterior, ordenação e percentuais, mercados homônimos, limiares de tendência (+2%, -2%, estável), produto de uma só data, razão 1,5 e mínimo de 2 meses, data futura.
- **Playwright com mocks** (`frontend/tests/spending-insights.spec.ts`, 360 px): cartões e variação, troca de mês, categorias e mercados, tendências e acima do histórico, estados vazio, sem família e falha, nenhuma requisição de escrita, sem rolagem horizontal e alvos de 44 px.
- **Backend real** (`spending-insights-integration.spec.ts`): criar compras em dois meses e conferir total e categoria na tela.
- **Backend:** sem mudança de código nem teste.

## Alternativas

- **Endpoint agregado:** descartado (Grill Q1).
- **Biblioteca de gráfico:** descartada (Q4); barras em CSS bastam.
- **Persistir metas:** descartado (Q2).

## Riscos Técnicos

- **Ponto flutuante:** evitado com inteiros (centavos e milésimos).
- **Categoria atual (K2) e histórico curto (K3):** conforme o Grill.
