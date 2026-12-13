# Feature Specification: Spending Insights

**Feature Branch**: `spec/032-spending-insights`

**Created**: 2026-12-13

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 032 do Product Vision: tela "Insights" com gasto do mês e comparação, gastos por categoria e por mercado, tendência de preço e produtos comprados acima do histórico.

## Contexto e Limites

A família registra compras (014, 017, 020) mas não vê para onde vai o dinheiro. Esta feature mostra, só leitura, números derivados das compras existentes. Não cria tabela, endpoint nem cópia de dado.

### Decisões de Escopo

- **Mês civil** (Grill Q3): a tela mostra um mês por vez, com seletor; compara com o mês anterior.
- **Metas mensais não entram** (Grill Q2).
- **Categoria atual do produto** (Grill Q4, K2): o gasto é agrupado pela categoria que o produto tem hoje.
- Fora de escopo, como no Product Vision: previsão, exportação, dados externos de preço.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Gasto do mês e comparação (Priority: P1)

Como usuário da família, quero ver quanto gastamos no mês e como isso se compara ao anterior.

**Independent Test**: Com compras em dois meses, abrir Insights e conferir total, variação e cartões.

**Acceptance Scenarios**:

1. **Given** compras no mês atual e no anterior, **When** abre Insights, **Then** vê "Total spent" do mês e a variação percentual sobre o anterior (alta, queda ou igual).
2. **Given** mês anterior sem compras, **Then** a variação não é mostrada e aparece "No purchases in the previous month."
3. **Given** o seletor, **When** troca para outro mês, **Then** todos os números mudam para o mês escolhido.
4. **Given** compras no mês, **Then** os cartões "Top category", "Most bought product" e "Most used market" aparecem com os valores do Grill Q7.

### User Story 2 - Gasto por categoria e por mercado (Priority: P1)

Como usuário, quero saber em que categorias e em quais mercados gastamos mais.

**Acceptance Scenarios**:

1. **Given** compras no mês, **Then** "Spending by category" lista cada categoria com valor e percentual, do maior para o menor, usando os rótulos da 019.
2. **Given** compras no mês, **Then** "Spending by market" lista cada mercado (por identidade, não por nome) com valor e percentual.
3. **Given** dois mercados de mesmo nome, **Then** aparecem em linhas separadas.

### User Story 3 - Tendência de preço e produtos acima do histórico (Priority: P2)

Como usuário, quero saber se o preço de um produto subiu e se estamos comprando mais que o normal.

**Acceptance Scenarios**:

1. **Given** um produto comprado no mês e em data anterior, **Then** "Price trends" mostra a variação percentual e "increased", "reduced" ou "stable" (regra do Grill Q5).
2. **Given** um produto com uma só data de compra, **Then** não aparece nas tendências.
3. **Given** um produto cuja quantidade no mês é pelo menos 1,5 vez a média dos meses anteriores (mínimo 2 meses anteriores com compra), **Then** aparece em "Bought above usual" com a quantidade do mês e a média.
4. **Given** nenhum produto nas condições, **Then** cada lista mostra o texto vazio ("No price changes to show.", "Nothing above your usual.").

### Edge Cases

- Família sem compras: "No purchases yet." e sem números zerados enganosos.
- Mês sem compras: totais em R$ 0,00 e listas vazias com o texto do estado.
- Falha ao carregar: mensagem de indisponibilidade, sem declarar "sem compras"; autenticação expirada segue o padrão existente.
- Compras com data futura entram no mês da sua data.
- Produto excluído ou renomeado: vale o dado devolvido pela compra.

## Interface

- **Tela de referência**: `docs/ui/mocks/insights.png`; segue `docs/ui-guidelines.md`. A pizza do mock vira barras de proporção (Grill Q4).
- **Navegação**: o item "Insights" existente passa a ser link `#insights` (só com família).
- **Ações principais**: trocar o mês; só leitura, nenhuma escrita.
- **Estados**: carregando, sem família, sem compras, mês sem compras, falha de carga, sessão expirada.
- **Celular**: a partir de 360 px, cartões e listas em uma coluna, alvos de 44 px, sem rolagem horizontal.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A tela DEVE calcular tudo das compras do `GET /families/me/purchases`, sem persistir agregados nem criar endpoint.
- **FR-002**: DEVE mostrar o gasto total do mês selecionado e a variação sobre o mês civil anterior.
- **FR-003**: DEVE mostrar gasto por categoria e por mercado (por identidade), com valor e percentual, do maior para o menor.
- **FR-004**: DEVE mostrar a tendência de preço por produto e os produtos acima do histórico, pelas regras do Grill Q5 e Q6.
- **FR-005**: Valores em R$ com duas casas, somando por item com arredondamento HALF_UP como na 020.
- **FR-006**: A tela DEVE ser somente leitura e tratar os estados de Interface.
- **FR-007**: NÃO DEVE incluir metas, previsão, exportação nem dados externos.

### Key Entities

Nenhuma nova: usa Compra, Item, Produto e Mercado existentes.

## Success Criteria *(mandatory)*

- **SC-001**: Os números da tela batem com as compras exibidas na área de compras, para o mesmo mês.
- **SC-002**: A família chega ao gasto do mês em um clique pelo menu.
- **SC-003**: Funciona a 360 px sem rolagem horizontal.

## Assumptions

- As Features 016, 019, 020 e 021 estão em `develop`.
- O mês atual vem da data do navegador.
