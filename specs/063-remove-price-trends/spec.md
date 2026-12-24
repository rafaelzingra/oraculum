# Feature Specification: Remove Price Trends

**Feature Branch**: `spec/063-remove-price-trends`

**Created**: 2026-12-23

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 063 do Product Vision: tirar "Tendências de preço" da tela Análises.

## Contexto e Limites

A tela Análises (032) compara o preço de cada produto com o da compra anterior. Desde que os nomes ficaram genéricos (036 e 037), "Suco" reúne caixinha e garrafa de 1 litro: a variação mostra a troca de embalagem, não aumento de preço. A comparação não tem como ficar correta, então sai. Depende de 032, 036 e 037.

Fora de escopo, como no Product Vision: preço por litro, quilo, marca ou tamanho; guardar o tamanho da embalagem; outra análise de preço por produto; análises novas; mudar as análises que ficam; tirar o preço dos itens do cupom, das compras ou do histórico. Sem mudança de banco nem de API: a tendência é calculada só no frontend.

### Decisões de Escopo (Grill)

- Depois da remoção, "Comprado acima do usual" ocupa a linha inteira, sem coluna vazia (Q1).
- Não há aviso nem texto explicando a ausência (Q2).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Análises sem tendência de preço (Priority: P1)

Como pessoa da família, quero ver só análises que fazem sentido, sem uma "variação de preço" que na verdade é troca de embalagem.

**Independent Test**: abrir Análises com compras em dois meses seguidos, do mesmo produto, a preços diferentes; o painel não existe.

**Acceptance Scenarios**:

1. **Given** compras do mesmo produto em dois meses com preços diferentes, **When** abro Análises, **Then** não há "Tendências de preço" nem "Price trends", nos dois idiomas.
2. **Given** a tela sem o painel, **Then** "Comprado acima do usual" ocupa a largura toda, no computador e no celular, sem coluna ou espaço vazio.
3. **Given** a tela Análises, **Then** continuam iguais: total do mês e comparação com o anterior, categoria principal, produto mais comprado, mercado mais usado, gastos por categoria, gastos por mercado e "Comprado acima do usual".
4. **Given** o preço pago de cada compra, **Then** continua guardado e usado nos totais e gastos.

### Edge Cases

- Mês sem compras: a tela mostra o que mostra hoje (estado vazio da 032), sem painel de tendência.

## Interface

- **Tela de referência**: sem mock novo; `docs/ui/mocks/insights.png` vale sem a tendência de preço. Segue `docs/ui-guidelines.md`.
- **Layout**: cartões de resumo e gastos por categoria e por mercado como estão; "Comprado acima do usual" em linha própria, largura toda.
- **PR**: prints da tela Análises em 360 px e 1440 px.

## Requirements *(mandatory)*

- **FR-001**: o painel "Tendências de preço" não aparece na tela Análises.
- **FR-002**: o cálculo, os tipos, os textos pt e en e os testes da tendência saem do código, sem deixar chave de tradução sem uso.
- **FR-003**: as demais análises e seus valores não mudam.
- **FR-004**: nenhuma mudança de backend, banco ou API.

## Success Criteria

- **SC-001**: em 360 px e 1440 px, a tela Análises não tem painel vazio nem coluna sobrando.
- **SC-002**: busca no código por tendência de preço (tipos, funções, chaves `insights.trend*` e `insights.no_trends`) não encontra nada fora de `specs/` e dos documentos históricos.
