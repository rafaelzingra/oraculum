# Feature Specification: Long Lists

**Feature Branch**: `spec/039-long-lists`

**Created**: 2026-12-14

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 039 do Product Vision: listas longas paginadas e com busca, e nenhuma tela com ID técnico.

## Contexto e Limites

As listas cresceram com o uso real: cupom de 200 itens, catálogo, despensa e compras exigem muita rolagem no celular. Várias telas também mostram IDs técnicos. Esta feature muda só a tela: nenhuma API muda, e as ações de cada lista ficam como estão.

### Decisões de Escopo

- **Paginação só na tela** (Vision): a API segue devolvendo tudo. Página de 20 itens (Grill Q1), mesmo controle em todas as telas.
- **Listas paginadas** (Q3): revisão do cupom, catálogo, despensa, compras realizadas, itens de uma compra, mercados, compras por mercado, membros, receitas e lembretes de contas. A lista de compras não é paginada (Q9).
- **Busca por nome** (Q5): catálogo, despensa e revisão do cupom.
- **Sem ID técnico** (Vision): nenhuma tela mostra ID, nem em seletores, títulos ou textos lidos por leitor de tela. IDs seguem existindo nas APIs e nos endereços.
- Fora de escopo, como no Product Vision: rolagem infinita, ordenação escolhida pela pessoa, paginação nas APIs, grade de produtos (042), fotos (041), mudança nas ações de cada lista.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Revisar cupom grande por páginas (Priority: P1)

Como usuário, quero revisar um cupom de 200 itens sem rolar uma tela enorme, e confirmar tudo de uma vez.

**Independent Test**: importar um cupom de 200 itens a 360 px.

**Acceptance Scenarios**:

1. **Given** um cupom de 200 itens, **When** abro a revisão, **Then** vejo 20 itens, "Page 1 of 10", "200 items" e os botões de página.
2. **Given** a revisão, **When** busco "leite" ou ligo "Show only items in Other", **Then** a lista mostra só os itens do filtro, paginados, e volta à página 1.
3. **Given** um filtro com 45 produtos novos, **When** uso "Select all matching" e aplico categoria em lote, **Then** os 45 recebem a categoria, inclusive os de páginas que não abri.
4. **Given** um item inválido na página 7, **When** confirmo estando na página 1, **Then** a tela vai à página 7 e foca o primeiro campo inválido; nada é confirmado.
5. **Given** que preenchi um campo na página 1, **When** vou à página 2 e volto, **Then** o valor continua.

### User Story 2 - Achar um produto no catálogo e na despensa (Priority: P1)

Como usuário, quero buscar pelo nome e navegar por páginas no catálogo e na despensa.

**Acceptance Scenarios**:

1. **Given** 60 produtos, **When** abro Products, **Then** vejo 20, a página e o total.
2. **Given** a busca "linguica", **Then** vejo "Linguiça toscana" (sem distinguir acento nem maiúscula), e mudar a busca volta à página 1.
3. **Given** a despensa com filtro de status e busca, **Then** os dois se combinam com a paginação, e o texto "Showing X of Y products" segue correto.
4. **Given** que excluo o último item da última página, **Then** a tela vai para a nova última página.
5. **Given** uma lista de 20 itens ou menos, **Then** não há botões de página nem total (o total só aparece com busca ou filtro ativo).

### User Story 3 - Compras, mercados e outras listas (Priority: P2)

Como usuário, quero as demais listas longas paginadas do mesmo jeito.

**Acceptance Scenarios**:

1. **Given** 45 compras, **When** abro Purchase history, **Then** vejo 20 por página; uma compra com mais de 20 itens pagina os próprios itens.
2. **Given** mercados, compras por mercado, membros, receitas ou lembretes acima de 20, **Then** cada lista tem o mesmo controle.
3. **Given** receitas com busca e abas, **Then** mudar busca ou aba volta à página 1.

### User Story 4 - Lista de compras com comprados recolhidos (Priority: P1)

Como usuário no mercado, quero ver só o que falta e abrir os já marcados só se precisar.

**Acceptance Scenarios**:

1. **Given** itens marcados, **When** abro a lista, **Then** "Needed" aparece inteira e "Completed (N)" fica recolhido no fim.
2. **Given** o grupo recolhido, **When** toco nele, **Then** os itens aparecem; tocar de novo recolhe.
3. **Given** que marco um item, **Then** ele vai para o grupo e o N sobe, sem abrir o grupo.

### User Story 5 - Nenhum ID na tela (Priority: P1)

Como usuário, não quero ver códigos que não entendo.

**Acceptance Scenarios**:

1. **Given** qualquer tela, **Then** nenhum texto visível, opção de seletor, título ou `aria-label` contém ID de mercado, produto, compra, membro ou família.
2. **Given** dois membros ou dois mercados de mesmo nome, **Then** a tela mostra "Nome (1 de 2)" e "Nome (2 de 2)"; dois produtos de mesmo nome se distinguem por categoria e unidade; duas compras por data, mercado e total.

### Edge Cases

- Busca ou filtro sem resultado: "No items match." (distinto do vazio e do erro); onde já existe texto testado ("No recipes match.", "No items in Other."), ele é mantido.
- Erro de carga nunca vira lista vazia, nem página "0 de 0".
- Lista que encolhe para menos páginas (exclusão, edição, busca) ajusta a página atual para a última existente.
- Troca de família ou de seção reinicia busca e página.

## Interface

- **Tela de referência**: sem mock; segue `docs/ui-guidelines.md`.
- **Controle de páginas**: no fim da lista, "Previous page", "Page X of Y" e "Next page", mais "N items"; alvo de toque de 44 px; botão desativado na primeira e na última página; visível só com mais de 20 itens (com uma página só, o total aparece apenas com busca ou filtro ativo).
- **Busca**: campo `type="search"` acima da lista, na tela da lista, com o rótulo "Search products", "Search pantry" ou "Search receipt items".
- **Lista de compras**: botão "Completed (N)" com `aria-expanded`, no fim.
- **Celular**: sem rolagem horizontal a 360 px; controle em uma linha ou quebrado em duas, sem cortar texto.
- **Acessibilidade**: ao trocar de página o foco vai ao título da lista e "Page X of Y" é anunciado (`role="status"`); contraste de 4,5:1.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Toda lista da relação do Q3 DEVE mostrar 20 itens por página, com página anterior e próxima, "Page X of Y" e o total.
- **FR-002**: O controle e o tamanho da página DEVEM ser os mesmos em todas as telas.
- **FR-003**: Catálogo, despensa e revisão do cupom DEVEM ter busca por nome, sem acento nem maiúscula, que se combina com os filtros existentes.
- **FR-004**: Mudar busca ou filtro DEVE voltar à página 1; criar, editar, excluir ou marcar item DEVE manter a página, ajustada à última se a atual não existir mais.
- **FR-005**: Na revisão do cupom, "Select all matching", aplicar em lote e confirmar DEVEM valer para todos os itens do filtro atual, e nenhum item DEVE ficar fora da confirmação por estar em outra página.
- **FR-006**: A revisão DEVE preservar o que a pessoa preencheu ao trocar de página.
- **FR-007**: A confirmação com item inválido DEVE levar à página do primeiro item inválido e focar o campo.
- **FR-008**: A lista de compras NÃO DEVE ser paginada; os itens marcados DEVEM ficar no grupo recolhido "Completed (N)".
- **FR-009**: Nenhuma tela DEVE mostrar ID técnico, nem em texto visível, seletor, título ou `aria-label`.
- **FR-010**: Registros de mesmo nome DEVEM ser diferenciados por dado que a pessoa entende (Q10).
- **FR-011**: Esta feature NÃO DEVE mudar APIs, ações das listas, ordem dos itens nem criar ordenação.
- **FR-012**: As regras de listas longas e de não mostrar IDs DEVEM entrar em `docs/ui-guidelines.md`.

## Success Criteria *(mandatory)*

- **SC-001**: Um cupom de 200 itens é revisado e confirmado com 20 itens por tela, sem perder dados.
- **SC-002**: Nenhuma tela, a 360 px, tem rolagem horizontal.
- **SC-003**: Uma busca no frontend por todo o app não encontra ID em texto, opção ou `aria-label` (teste automatizado).
- **SC-004**: Os testes existentes seguem verdes, só com a navegação até a página ajustada e os rótulos sem ID.

## Assumptions

- As Features 019, 020, 025, 026, 030 (lembretes de contas, `BillReminderList`), 035 e 038 estão em `develop`.
- O volume de uma família cabe numa resposta da API (Vision).
