# Feature Specification: Product Grid

**Feature Branch**: `spec/042-product-grid`

**Created**: 2026-12-15

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 042 do Product Vision: produtos do catálogo (038) e da despensa (026) em grade de cartões quadrados, com a imagem da 041 e o nome; um toque no cartão abre as ações.

## Contexto e Limites

Hoje cada produto ocupa uma linha inteira, com miniatura de 40 px. A feature muda só a apresentação do catálogo (tela Produtos) e da despensa: sem API nova, sem dado novo. Fora de escopo, como no Product Vision: grade na lista de compras, na revisão do cupom e no histórico de compras; alternar entre grade e linhas; arrastar para reordenar; novas ações nos produtos.

### Decisões de Escopo

- **Só frontend.** Busca, filtros e paginação da 039, fotos da 041, remover e desfazer da 040 e as regras de cada ação não mudam (Grill Q1).
- **Ações no painel do cartão**, não no cartão. As ações existentes só mudam de lugar, inclusive "Photo" da 041 (Grill Q2).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver os produtos em grade (Priority: P1)

Como usuário, quero ver mais produtos por tela, com a imagem em destaque, para achar um de relance.

**Independent Test**: Com 12 produtos mockados, abrir Produtos e Despensa a 360 px e contar as colunas.

**Acceptance Scenarios**:

1. **Given** o catálogo ou a despensa, **When** a tela abre a 360 px, **Then** os produtos aparecem em cartões quadrados em duas colunas, com a imagem (foto ou ícone da categoria) e o nome embaixo, sem rolagem horizontal.
2. **Given** uma tela mais larga, **Then** há mais colunas, na mesma largura mínima de cartão.
3. **Given** a despensa, **Then** cada cartão mostra o status em texto ("In stock", "Running low", "Out of stock"), além da cor.
4. **Given** busca, filtro de status ou página, **Then** a grade respeita a 039: mudar busca ou filtro volta à página 1, e o total e o "página X de Y" continuam.
5. **Given** nome longo, **Then** ele quebra em até duas linhas com reticências, sem estourar o cartão.
6. **Given** a lista de compras, a revisão do cupom e as compras realizadas, **Then** continuam em linhas, como hoje.

### User Story 2 - Agir pelo toque no cartão (Priority: P1)

**Independent Test**: Tocar num cartão e usar cada ação.

**Acceptance Scenarios**:

1. **Given** um cartão do catálogo, **When** a pessoa toca nele, **Then** abre o painel do produto com "Edit", "Photo" e "Delete", com as mesmas regras e mensagens de hoje (formulário de edição, confirmação de exclusão, diálogo de foto).
2. **Given** um cartão da despensa, **When** toca, **Then** o painel mostra nome, categoria e unidade, última compra, "Adjusted manually" quando houver, e as ações "Ran out", "Still have" e "Remove".
3. **Given** "Remove" na despensa, **Then** o painel fecha e o aviso "Removed X" com "Undo" da 040 aparece como hoje.
4. **Given** o painel aberto, **When** a pessoa aperta Esc, toca em "Close" ou troca de página, filtro ou busca, **Then** ele fecha e o foco volta ao cartão (ou ao título da lista, se o cartão saiu).
5. **Given** o painel aberto, **When** a pessoa toca em outro cartão, **Then** o painel passa a mostrar o novo produto; só um painel fica aberto.
6. **Given** uma ação que falha, **Then** a mensagem de erro aparece no painel, que continua aberto.

### Edge Cases

- Produto excluído ou removido da despensa some da grade e fecha o painel.
- Recarga de fotos da 041 não fecha o painel nem apaga o formulário de edição em andamento.
- Imagem que falha ao carregar cai para o ícone, como na 041.

## Interface

- **Referência**: sem mock; o PR traz print de celular (360 px) da grade do catálogo e da despensa, seguindo `docs/ui-guidelines.md`; textos em inglês.
- **Cartão**: botão quadrado (alvo inteiro, mínimo 44 px), imagem ocupando a parte de cima, nome embaixo; na despensa, selo de status abaixo do nome. `aria-label` com nome (e status na despensa), `aria-haspopup="dialog"`.
- **Painel**: `role="dialog"`, abre abaixo da grade no fluxo da página (sem sobreposição), botões de 44 px, crédito da 041 ("Fotos: Open Food Facts · CC BY-SA" desde a troca de provedor) mantido no rodapé da tela.
- **Estados**: carregando, vazio, sem resultados, cartão com foto, cartão com ícone, painel aberto, erro no painel.
- **Celular** (021): duas colunas a 360 px, sem rolagem horizontal.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Catálogo e despensa DEVEM mostrar os produtos em grade de cartões quadrados, com imagem e nome; na despensa, também o status em texto.
- **FR-002**: A grade DEVE ter 2 colunas a 360 px, mais colunas em telas maiores, e nenhuma rolagem horizontal.
- **FR-003**: Tocar no cartão DEVE abrir o painel com as ações que hoje ficam na linha; nenhuma ação nova e nenhuma regra de ação alterada.
- **FR-004**: Busca, filtros, total e paginação da 039 DEVEM continuar valendo, com o mesmo tamanho de página.
- **FR-005**: O painel DEVE ser acessível: foco entra ao abrir, Esc fecha, foco volta ao cartão, alvos de 44 px.
- **FR-006**: Lista de compras, revisão do cupom e histórico NÃO DEVEM mudar.
- **FR-007**: Nenhuma tela DEVE mostrar ID técnico (039).

### Key Entities

Nenhuma nova: usa `Product` e `PantryItem` existentes.

## Success Criteria *(mandatory)*

- **SC-001**: A 360 px, catálogo e despensa têm 2 colunas nas duas telas (medidas pelas posições dos cartões) e `scrollWidth <= clientWidth` (Playwright).
- **SC-002**: Todo teste existente de editar, excluir, foto, ajustar, remover e desfazer continua passando, agora a partir do painel.
- **SC-003**: Com 25 produtos, a paginação, a busca e o filtro da despensa funcionam na grade (Playwright).
- **SC-004**: O cartão da despensa expõe o status em texto (Playwright).

## Assumptions

- As Features 038, 039, 040 e 041 estão em `develop`.
- A miniatura da 041 (no Open Food Facts, `image_front_small_url` de 200 px, guardada pelo backend; antes, o Pixabay `previewURL` de até 150 px e o Pexels `small` de ~130 px) basta para o cartão de ~140 a 160 px (Grill Q4); a validação visual com fotos reais acompanha o aceite da 041.
