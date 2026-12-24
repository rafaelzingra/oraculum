# Feature Specification: Insights Dashboard

**Feature Branch**: `spec/070-insights-dashboard`

**Created**: 2026-12-24

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 070 do Product Vision: Análises como painel visual, com comparação justa, gráfico dos últimos 6 meses e troca de mês que cabe no celular.

## Contexto e Limites

A tela Análises (032) tem a troca de mês quebrada em duas linhas em 360 px, quatro cartões altos (três repetem o primeiro item das listas), e compara o mês em andamento com o mês anterior inteiro. Depende de 031, 032, 053, 062, 063 e 065.

Fora de escopo, como no Product Vision: tendência ou comparação de preço por produto; metas; previsão; análise por pessoa ou dia da semana; exportar; filtros além do mês; mudar a regra do "acima do usual"; tabelas de agregação no banco.

### Decisões de Escopo (Grill)

- Tocar numa categoria não faz nada (Q1); sem biblioteca de gráficos (Q2).
- O gráfico termina no mês aberto (Q3); média por mês e janela de comparação definidas em Q4 e Q5.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Entender o mês de relance (Priority: P1)

Como pessoa da família, quero trocar de mês numa linha e ver o resumo em cartões compactos, para saber quanto gastamos sem rolar.

**Independent Test**: abrir Análises em 360 px com compras e conferir a troca de mês em uma linha e a grade 2 por 2.

**Acceptance Scenarios**:

1. **Given** qualquer largura de 360 px para cima, nos dois idiomas, **Then** seta, nome do mês e seta ficam na mesma linha; as setas têm nome acessível ("Mês anterior", "Próximo mês") e a seta de próximo mês fica desabilitada no último mês possível.
2. **Given** o celular, **Then** quatro cartões em 2 por 2 (no computador, em linha): **Gasto no mês** com a variação, **Compras** com a quantidade e a diferença, **Por compra** com o valor médio e **Média por mês**.
3. **Given** o mês em andamento (24 de dezembro), **Then** as comparações usam os mesmos dias (1 a 24 de novembro) e o texto diz isso; em mês fechado, comparam os meses inteiros e o texto diz isso.
4. **Given** o mês anterior sem compras na janela de comparação, **Then** não há porcentagem nem diferença e o texto diz que não há compras no mês anterior.
5. **Given** nenhum mês fechado anterior com compras, **Then** "Média por mês" diz que ainda não há histórico.

### User Story 2 - Ver a evolução (Priority: P1)

Como pessoa da família, quero ver os últimos 6 meses num gráfico e abrir um mês tocando nele.

**Acceptance Scenarios**:

1. **Given** compras em pelo menos dois dos 6 meses, **Then** aparece um gráfico de barras, com o mês aberto mais forte e com o valor, e uma linha tracejada na média por mês (some se não há histórico).
2. **Given** uma barra, **When** toco nela, **Then** aquele mês abre e a tela se atualiza.
3. **Given** leitor de tela, **Then** cada mês tem o valor em texto ("novembro de 2026: R$ 1.200,00") e o mês aberto é identificado sem depender da cor.
4. **Given** compras em só um mês, **Then** o gráfico não aparece.

### User Story 3 - Saber para onde vai o dinheiro (Priority: P1)

**Acceptance Scenarios**:

1. **Given** um mês com compras, **Then** "Para onde foi o dinheiro" mostra as cinco categorias de maior gasto com emoji, valor, barra, porcentagem e diferença em reais para a janela anterior; "Ver as outras" mostra as demais.
2. **Given** os mercados, **Then** cada um mostra gasto, barra, número de compras e valor médio por compra.
3. **Given** "Produtos do mês", **Then** cinco produtos, com os botões "Mais comprados" (em quantas compras apareceu, padrão) e "Maior gasto" (custo no mês); o botão ativo é identificado sem depender da cor.
4. **Given** "Acima do costume", **Then** lista, em linhas, o que o "Comprado acima do usual" mostra hoje, com a mesma regra.
5. **Given** um mês sem compras (com compras em outros meses), **Then** os cartões mostram zero e uma mensagem simples, e as listas não aparecem.

### Edge Cases

- Primeiro mês de uso: sem comparação, sem média e sem gráfico.
- Sem nenhuma compra: o estado vazio de hoje (032).
- O cartão "Gasto neste mês" do Painel usa a mesma conta e o mesmo número de variação (Q10).
- Troca de idioma e de tema atualizam a tela sem perder o mês aberto.

## Interface

- **Tela de referência**: `docs/ui/mocks/analises-celular.png` e `analises-computador.png`, que substituem o `insights.png` desta tela; seguir `docs/ui-guidelines.md` e o estilo do Painel (053 e 065).
- Alvos de toque de pelo menos 44 px; uma cor no gráfico; sem rolagem horizontal em 360 px.
- **PR**: prints em 360, 768 e 1440 px, nos dois temas: mês em andamento, mês fechado, primeiro mês de uso e mês sem compras.

## Requirements *(mandatory)*

- **FR-001**: Troca de mês numa linha, com setas de nome acessível.
- **FR-002**: Quatro cartões de resumo; saem "categoria principal", "produto mais comprado" e "mercado mais usado".
- **FR-003**: Comparação com os mesmos dias no mês em andamento e com o mês inteiro em mês fechado, com o texto dizendo qual; regras de borda no [Solutions](solutions.md#regras-dos-números).
- **FR-004**: Média por mês dos até três meses fechados anteriores com compras (Q4); sem histórico, mensagem e sem linha.
- **FR-005**: Gráfico dos últimos 6 meses, só com compras em dois ou mais meses, tocável, com texto equivalente.
- **FR-006**: Categorias (cinco e "Ver as outras"), mercados, produtos do mês e acima do costume.
- **FR-007**: O cartão "Gasto neste mês" do Painel usa a mesma comparação, e o texto da variação diz a janela (ajuste em pt e en, [Solutions](solutions.md#regras-dos-números)).
- **FR-008**: Só frontend, calculado das compras já recebidas.

## Success Criteria

- **SC-001**: em 360 × 740, troca de mês em uma linha e a troca de mês mais a grade de quatro cartões ocupam no máximo 296 px (40% de 740 px), medidos em Playwright (hoje, mais de uma tela).
- **SC-002**: nenhuma rolagem horizontal em 360, 768 e 1440 px, nos dois temas e idiomas.
- **SC-003**: em 24 de dezembro, o Painel e a Análises mostram a mesma variação, comparando com 1 a 24 de novembro.
