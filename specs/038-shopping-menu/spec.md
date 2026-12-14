# Feature Specification: Shopping Menu

**Feature Branch**: `spec/038-shopping-menu`

**Created**: 2026-12-14

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 038 do Product Vision: ao entrar em Shopping, a pessoa vê um menu em grade com uma seção por quadradinho, e cada seção abre na sua própria tela, com endereço próprio.

## Contexto e Limites

A tela de Shopping junta catálogo, cadastro de produto, lista de compras, leitura do cupom, compra manual e histórico numa página só, longa demais no celular. Esta feature só reorganiza a navegação: o conteúdo e as regras de cada seção não mudam.

### Decisões de Escopo

- **Seções** (Q4): Shopping list, Read receipt, Products (lista e cadastro), Manual purchase, Purchase history. Cadastro de produto não tem quadradinho próprio (Vision).
- **Endereços** (Q1): cada tela tem endereço próprio; voltar do navegador e do celular volta ao menu; um link abre uma seção direto.
- **Só Shopping** (Vision): Família, Despensa, Mercados e outras telas não ganham submenu.
- Fora de escopo, como no Product Vision: mudança no conteúdo e nas regras das seções, paginação (039), fotos e grade de produtos (041 e 042).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Menu em grade (Priority: P1)

Como usuário, quero ver os atalhos de Shopping de uma vez, sem rolar uma página longa.

**Independent Test**: abrir Shopping a 360 px.

**Acceptance Scenarios**:

1. **Given** uma família, **When** abro Shopping, **Then** vejo cinco quadradinhos com ícone e nome, em duas colunas a 360 px, e nenhuma seção renderizada.
2. **Given** o menu, **When** toco em "Products", **Then** abre a tela de produtos, com a lista e a ação de cadastrar.
3. **Given** uma seção aberta, **When** uso o link de volta ou o botão voltar do navegador, **Then** volto ao menu.

### User Story 2 - Endereço por seção (Priority: P1)

Como usuário, quero abrir uma seção direto por link e voltar pelo botão do celular.

**Acceptance Scenarios**:

1. **Given** o endereço de uma seção, **When** abro a página já autenticado, **Then** a seção abre direto, e voltar leva ao que havia antes (o menu, se vim dele).
2. **Given** um endereço de seção desconhecido, **Then** vejo o menu.
3. **Given** o item "Shopping" da navegação lateral, **When** estou numa seção e toco nele, **Then** volto ao menu e o item segue marcado como ativo em todas as telas de Shopping.

### User Story 3 - Ler cupom sempre à mão (Priority: P2)

Como usuário no mercado, quero o botão flutuante "Read receipt" para abrir a leitura do cupom.

**Acceptance Scenarios**:

1. **Given** o menu ou qualquer seção, exceto a do cupom, no celular, **When** toco no botão flutuante, **Then** abre a seção Read receipt.
2. **Given** a seção Read receipt, ou a revisão de um cupom aberta, **Then** o botão não aparece.
3. **Given** na leitura do cupom, **When** escolho "Register manually", **Then** abre a seção Manual purchase.

### Edge Cases

- Catálogo com erro de carga: as seções que dependem dele (Manual purchase, Read receipt, Shopping list) mostram o erro já existente; Products mostra o erro da lista. Nenhuma mostra lista vazia no lugar do erro.
- Sem família: Shopping segue indisponível como hoje.
- Cupom importado ou produto criado no cupom: a lista de compras e o catálogo se recarregam ao serem abertos, como hoje.

## Interface

- **Tela de referência**: sem mock; segue `docs/ui-guidelines.md`.
- **Menu**: título "Shopping" e grade de quadradinhos (ícone e nome), alvo de toque de 44 px no mínimo, duas colunas a 360 px e mais colunas em telas largas.
- **Seções**: título da seção e link "Back to Shopping" no topo; o conteúdo é o atual da seção.
- **Estados**: carregando, vazio e erro de cada seção ficam como estão; o menu não tem estado próprio.
- **Celular**: sem rolagem horizontal a 360 px; botão flutuante "Read receipt" como hoje.
- **Acessibilidade**: quadradinhos são links com nome acessível; ao abrir uma tela o foco vai para o título dela.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Shopping DEVE abrir um menu com um quadradinho por seção e sem conteúdo de seção.
- **FR-002**: Cada seção DEVE ter endereço próprio, abrir direto por ele e voltar ao menu pelo botão voltar do navegador.
- **FR-003**: O conteúdo e as regras de cada seção NÃO DEVEM mudar.
- **FR-004**: O cadastro de produto DEVE ficar em Products, como ação da lista, sem quadradinho próprio.
- **FR-005**: O botão flutuante "Read receipt" DEVE continuar disponível no celular, fora da seção do cupom.
- **FR-006**: O item "Shopping" da navegação lateral DEVE ficar ativo em todas as telas de Shopping.
- **FR-007**: A feature NÃO DEVE criar submenu fora de Shopping.

## Success Criteria *(mandatory)*

- **SC-001**: O menu e cada seção rodam a 360 px sem rolagem horizontal.
- **SC-002**: Cada seção abre direto por endereço e o botão voltar chega ao menu.
- **SC-003**: Os testes existentes de Shopping seguem verdes, só com a navegação até a seção ajustada.

## Assumptions

- As Features 017, 019, 020, 021 e 025 estão em `develop`.
- A navegação do app continua por hash (`#shopping-list` já existe), sem biblioteca de rotas nova.
