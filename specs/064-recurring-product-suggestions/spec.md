# Feature Specification: Recurring Product Suggestions

**Feature Branch**: `spec/064-recurring-product-suggestions`

**Created**: 2026-12-23

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 064 do Product Vision: sugerir em toda lista o produto que a família compra sempre.

## Contexto e Limites

A sugestão da lista (027) só aparece quando a despensa estimada (026) diz "acabando" ou "sem estoque". O produto que a família compra sempre some das sugestões enquanto a estimativa diz "em estoque", e a pessoa precisa lembrar dele. Depende de 025, 026, 027, 036, 040, 047 e 058.

Fora de escopo, como no Product Vision: pôr o item direto na lista sem a pessoa manter; sugerir quantidade, marca, mercado ou preço; tela para configurar a regra; marcar produto como fixo automaticamente; IA; mudar a estimativa da despensa.

### Decisões de Escopo (Grill)

- "Compra sempre" é calculado a cada leitura, sem coluna nem tabela de produto recorrente ([Solutions](solutions.md#regra)).
- Revoga, só para esses produtos, duas regras da 027: sugerir só o que está acabando e manter a dispensa até a próxima compra. Aqui a dispensa vale até a lista ser finalizada ou uma compra ser registrada (Q1, Q2).
- "Ainda tenho" (despensa) segura a sugestão na lista atual (Q3). Botão "Manter todas" na seção (Q4).
- A sugestão só por compra recorrente não gera aviso no sino (047); os avisos de estoque continuam (Q5).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Produto que compro sempre é sugerido (Priority: P1)

Como pessoa da família, quero ver na lista, sem lembrar, o produto que sempre compramos.

**Independent Test**: três compras do produto com até 45 dias entre elas e estimativa "em estoque".

**Acceptance Scenarios**:

1. **Given** um produto com as três compras mais recentes (datas distintas) a no máximo 45 dias uma da outra e despensa "em estoque", **When** abro a lista, **Then** ele aparece em "Sugeridos".
2. **Given** duas compras apenas, ou um intervalo de mais de 45 dias entre as três mais recentes, **When** a despensa diz "em estoque", **Then** não é sugerido.
3. **Given** duas compras no mesmo dia, **Then** contam como uma.
4. **Given** compras em mercados diferentes, por cupom ou manuais, **Then** todas contam; uma ida ao mercado sem o produto no meio não zera a contagem.
5. **Given** o produto já na lista (inclusive fixo), **Then** não é sugerido.
6. **Given** o produto fora da despensa pela regra da 040 (sem estoque e mais de três vezes o intervalo normal sem comprar, ou removido pela pessoa), **Then** não é sugerido; se voltar a ser comprado, a regra das três compras decide de novo.
7. **Given** compras já registradas antes da feature, **Then** contam desde o primeiro dia.
8. **Given** produto não recorrente, **Then** segue a regra da 027 sem mudança.

### User Story 2 - Dispensar vale só para esta lista (Priority: P1)

Como pessoa da família, quero tirar uma sugestão agora e vê-la de novo na próxima lista.

**Acceptance Scenarios**:

1. **Given** uma sugestão de produto recorrente, **When** removo, **Then** ela some da lista atual, inclusive após recarregar.
2. **Given** a sugestão dispensada, **When** a lista é finalizada ou uma compra é registrada (025), **Then** ela volta a ser sugerida se a regra ainda vale.
3. **Given** produto recorrente com "ainda tenho" marcado na despensa depois da última finalização, **Then** a sugestão não aparece até a próxima finalização.
4. **Given** "Manter" numa sugestão, **Then** o item entra na lista como hoje (012).

### User Story 3 - Manter todas de uma vez (Priority: P2)

Como pessoa da família, quero manter todas as sugestões de uma vez quando a seção tem muitas.

**Acceptance Scenarios**:

1. **Given** duas ou mais sugestões, **When** toco em "Manter todas", **Then** todas entram na lista e a seção some.
2. **Given** falha em alguma, **Then** as que entraram saem da seção, as outras ficam e a mensagem de erro aparece.
3. **Given** uma só sugestão, **Then** o botão não aparece.

### Edge Cases

- A razão `recurring` só aparece quando a despensa diz "em estoque"; se estiver acabando ou sem estoque, a razão continua a de estoque (e o aviso do sino também).
- Dispensa feita antes desta feature (sem horário gravado) usa a regra por data da 027.
- "Ainda tenho" e finalização no mesmo dia: o "ainda tenho" não segura a sugestão (conservador).

## Interface

- **Tela de referência**: sem mock; mesma seção "Sugeridos" e mesmas linhas da 058, sem motivo visível; `docs/ui-guidelines.md`.
- **Texto**: o aviso da seção passa a "Sugerido pelas suas compras e pela despensa. Pode estar errado." (pt e en).
- **"Manter todas"**: botão secundário no cabeçalho da seção, 44 px, 360 px sem rolagem horizontal, dois temas.
- **Estados**: ocupado durante "Manter todas"; erro da seção como hoje.
- **PR**: prints em 360 px e 1440 px, com muitas sugestões.

## Requirements *(mandatory)*

- **FR-001**: Sugerir o produto de "compra sempre" mesmo "em estoque", pela regra do [Solutions](solutions.md#regra).
- **FR-002**: Dispensa de produto recorrente vale até a próxima finalização da lista ou compra registrada.
- **FR-003**: "Ainda tenho" segura a sugestão do produto recorrente até a próxima finalização.
- **FR-004**: Sugestão só por recorrência não gera aviso no sino; avisos de estoque seguem.
- **FR-005**: "Manter todas" com duas ou mais sugestões, sem endpoint novo.
- **FR-006**: Produtos não recorrentes mantêm a regra da 027.

## Success Criteria

- **SC-001**: o produto das três compras seguidas aparece sem ação da pessoa, em toda lista nova.
- **SC-002**: a leitura continua com número constante de consultas SQL, independente do número de produtos.
- **SC-003**: com 20 sugestões, "Manter todas" leva a lista a tê-las em um toque.
