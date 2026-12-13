# Feature Specification: Shopping Suggestions

**Feature Branch**: `feat/027-shopping-suggestions`

**Created**: 2026-12-13

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 027 do Product Vision: produtos frequentes e acabando entram automaticamente na lista como sugeridos; o usuário mantém ou remove na hora da compra.

## Contexto e Limites

A despensa estimada (026) sabe o que está acabando, mas a lista (012, 025) só tem o que a pessoa lembrou de adicionar. Esta feature aproxima as duas: a lista mostra, destacados, os produtos que a despensa indica que devem ser repostos. Nada vira item real sem o usuário: ele mantém ou remove cada sugestão.

### Decisões de Escopo

- **O que é sugerido** (Grill Q1, Q4): produto com status "acabando" ou "sem estoque" na despensa, com pelo menos 2 datas de compra distintas (ou com ajuste vigente "Ran out"), que não está na lista e não foi dispensado.
- **Sugestão não é item** (Grill Q2, Q6): é calculada na leitura e mostrada em seção própria "Suggested" da lista; a lista real e seu contrato não mudam.
- **Manter** (Grill Q3): adiciona o produto à lista como necessário e não fixo, pela regra da 012.
- **Remover** (Grill Q3, Q5): dispensa a sugestão até uma compra do produto com data igual ou posterior à da dispensa. Remover um item da lista não dispensa nada.
- **Fora de escopo**, como no Product Vision: notificações, sugestão de mercado ou preço. Também fora: quantidades sugeridas, configurar regras, sugerir produtos nunca comprados, histórico de sugestões.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver o que provavelmente precisa repor (Priority: P1)

Como usuário da família, quero ver na lista os produtos que estão acabando, para não esquecê-los.

**Independent Test**: com compras recorrentes de um produto vencidas pela estimativa, abrir a lista e ver a sugestão.

**Acceptance Scenarios**:

1. **Given** um produto "Running low" ou "Out of stock" na despensa com 2 ou mais datas de compra, fora da lista, **Then** ele aparece em "Suggested" com o motivo "Running low" ou "Out of stock".
2. **Given** um produto "In stock", **Then** não é sugerido.
3. **Given** um produto com uma só data de compra e sem ajuste "Ran out", **Then** não é sugerido; com "Ran out" vigente, é sugerido como "Out of stock".
4. **Given** um produto já na lista (necessário ou concluído), **Then** não é sugerido.
5. **Given** uma família sem sugestões, **Then** a seção não aparece; falha ao consultar mostra aviso na seção sem esconder a lista.
6. **Given** compras de outra família, **Then** nada delas é sugerido.

### User Story 2 - Manter a sugestão (Priority: P1)

**Acceptance Scenarios**:

1. **Given** uma sugestão, **When** a pessoa toca "Keep", **Then** o produto entra na lista como necessário e não fixo e some de "Suggested".
2. **Given** falha ou resultado desconhecido ao manter, **Then** a interface segue o padrão da 012 (informa e reconsulta, sem repetir).

### User Story 3 - Remover a sugestão (Priority: P1)

**Acceptance Scenarios**:

1. **Given** uma sugestão, **When** toca "Remove", **Then** ela some e não volta ao recarregar.
2. **Given** uma sugestão removida, **When** o produto é comprado em data igual ou posterior à da remoção, **Then** a dispensa deixa de valer e o produto só volta a ser sugerido se a estimativa voltar a indicar.
3. **Given** a remoção de um item da lista (não de uma sugestão), **Then** nenhuma dispensa é gravada.
4. **Given** falha ao remover, **Then** a sugestão continua e a falha é informada.

### Edge Cases

- Depois do ciclo da 025 (compra ou "Finish shopping"), o produto que saiu da lista e ainda está acabando volta a ser sugerido.
- Produto excluído do catálogo (019) some das sugestões e sua dispensa é removida com ele.
- Ajuste "Still have" na despensa tira a sugestão na hora (produto volta a "In stock").

## Interface

- **Tela de referência**: `docs/ui/mocks/shopping_list.png`, com os itens sugeridos destacados. Segue `docs/ui-guidelines.md` e a lista da 025.
- **Ações principais**: "Keep" e "Remove" por sugestão.
- **Estados**: carregando, sem sugestões (seção oculta), erro da seção, ação em andamento (botões desabilitados). Textos em inglês, com a nota "Suggested from your pantry. It can be wrong."
- **Celular**: a partir de 360 px, uma coluna, alvos de 44 px, sem rolagem horizontal.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE sugerir os produtos da família que satisfaçam a regra de Decisões de Escopo, com o motivo derivado da despensa (026).
- **FR-002**: As sugestões DEVEM ser calculadas na leitura e NÃO DEVEM criar itens na lista.
- **FR-003**: "Keep" DEVE adicionar o produto pela regra da 012; "Remove" DEVE gravar a dispensa com a data de hoje, com a vigência da Decisão de Escopo.
- **FR-004**: Dados e dispensas DEVEM ser isolados por família e exigir autenticação.
- **FR-005**: A lista da 012/025 (contrato, ciclo, fixos) NÃO DEVE mudar.
- **FR-006**: Esta feature NÃO DEVE enviar notificações, sugerir mercado ou preço, nem decidir a compra pelo usuário.

### Key Entities

- **Sugestão**: derivada, não persistida.
- **Dispensa de sugestão**: produto e data; uma por produto.

## Success Criteria *(mandatory)*

- **SC-001**: Os cenários da US1 produzem exatamente os resultados esperados em teste.
- **SC-002**: Manter ou remover exige um toque.
- **SC-003**: Calcular as sugestões de 500 produtos não executa consulta por produto (teste de integração que conta instruções SQL, Solutions, Validação).
- **SC-004**: O fluxo roda a 360 px sem rolagem horizontal.

## Assumptions

- As Features 012, 025 e 026 estão em `develop`.
- A data de hoje é a do fuso America/Sao_Paulo.
- A qualidade das sugestões é a da estimativa da 026 e melhora com mais compras.
