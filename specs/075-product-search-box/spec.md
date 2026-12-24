# Feature Specification: Product Search Box

**Feature Branch**: `spec/075-product-search-box`

**Created**: 2026-12-24

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 075 do Product Vision: caixa de busca de produto no lugar do menu, na lista de compras, no registro e edição de compra e na leitura do cupom.

## Contexto e Limites

Hoje o produto é escolhido num `<select>` com o catálogo inteiro: `ShoppingList` (025), `PurchaseFormFields` (registrar e editar compra) e `ReceiptImport` (cupom, uma linha por item). O cupom cadastra produtos sozinho (035), então o catálogo só cresce. Depende de 021, 034, 035, 036, 058 e 062 (concluídas).

Fora de escopo, como no Product Vision: menus de mercado, categoria e unidade; reconhecimento de produtos do cupom (034 a 037) e ações em lote; buscar entre os itens já na lista; sugestões (027 e 064), deslizar e "Finalizar compras"; servidor de busca; tolerância a erro de digitação; voz.

### Decisões de Escopo (Grill)

- Componente único `ProductSearchBox`, busca no navegador sobre os produtos já carregados (decisão do Rafael/Product Vision).
- Sem resultado: mensagem "Nenhum produto encontrado" e atalho para Produtos (lista, registro e edição; no registro abre em nova aba para não perder o rascunho, Q8); no cupom, a opção de cadastrar de hoje (Q1).
- Tocar em item já marcado como comprado: volta para "Falta comprar" (Q2).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Achar o produto digitando (Priority: P1)

Como pessoa da família, quero digitar parte do nome e ver os produtos que combinam, para não procurar numa lista de mil.

**Independent Test**: com 1000 produtos, digitar "integral" e ver "Leite integral" entre os resultados.

**Acceptance Scenarios**:

1. **Given** a caixa vazia, **Then** nenhum resultado aparece.
2. **Given** texto digitado, **When** cada letra muda, **Then** os resultados atualizam sem botão de buscar, ignorando acento e maiúscula, e acham qualquer palavra do nome.
3. **Given** vários produtos combinando, **Then** aparecem no máximo 8, os nomes que começam com o texto primeiro (depois ordem alfabética), e um aviso "digite mais para ver os outros" quando houver mais.
4. **Given** produtos de mesmo nome, **Then** cada resultado mostra categoria e unidade para diferenciar (como hoje no registro e no cupom).
5. **Given** nenhum combina, **Then** aparece "Nenhum produto encontrado" (Q1).
6. **Given** teclado, **Then** setas movem o destaque, Enter escolhe e Esc fecha os resultados; o leitor de tela ouve a quantidade de resultados.
7. **Given** celular, **Then** cada resultado tem pelo menos 44 px e a caixa focada fica dentro da viewport em 360 px (rola ao focar).

### User Story 2 - Pôr o produto na lista de compras (Priority: P1)

**Acceptance Scenarios**:

1. **Given** um resultado, **When** toco, **Then** o produto entra na lista na hora, a caixa limpa e o cursor continua nela. Os botões "Adicionar à lista" e "Cancelar" saem.
2. **Given** produto já na lista em "Falta comprar", **Then** o resultado aparece com "já na lista" e tocar não adiciona de novo (fecha os resultados e limpa a caixa).
3. **Given** produto já na lista marcado como comprado, **Then** aparece "já na lista, comprado" e tocar o devolve para "Falta comprar" (Q2).
4. **Given** falha ao adicionar, **Then** o texto digitado continua na caixa, com a mensagem de erro de hoje.
5. **Given** a lista sem produtos cadastrados, **Then** a caixa fica desabilitada como o menu hoje.
6. **Given** busca sem resultado na lista, **Then** "Cadastrar em Produtos" abre a tela Produtos (`#settings/products`) na mesma aba (Q8).

### User Story 3 - Escolher o produto de um item de compra ou de cupom (Priority: P1)

**Acceptance Scenarios**:

1. **Given** um item do registro ou edição de compra, **When** toco num resultado, **Then** o produto do item fica escolhido e seu nome fica na caixa; digitar de novo troca (o produto some até nova escolha).
2. **Given** um item do cupom, **Then** igual ao registro; a busca também acha produtos novos do cupom ainda não salvos (locais e automáticos de 035), marcados como "novo", e a opção de cadastrar produto continua sempre disponível na linha.
3. **Given** texto digitado sem escolher resultado, **Then** o item continua sem produto e o salvar mostra o erro de hoje.
4. **Given** um cupom de 200 itens e 1000 produtos, **Then** digitar numa linha atualiza os resultados sem travar; só a linha em foco calcula resultados.
5. **Given** ao editar uma compra, **Then** cada item abre com o nome do produto atual na caixa.
6. **Given** busca sem resultado no registro ou na edição, **Then** "Cadastrar em Produtos" abre Produtos em nova aba, o rascunho continua intacto, e ao voltar para a aba um produto cadastrado lá aparece nos resultados (Q8). No cupom não há esse atalho: fica a opção de cadastrar da linha.

### Edge Cases

- Trocar idioma ou tema com resultados abertos atualiza textos e cores.
- Perder o foco ou tocar fora fecha os resultados sem escolher.
- Produto escolhido que sai do catálogo (exclusão em outra aba) deixa o item sem produto, como hoje.
- Nomes com cedilha, til e caixa mista casam por forma normalizada (NFD sem marcas, minúsculas).

## Interface

- **Tela de referência**: sem mock; seguir a lista da 058 e `docs/ui-guidelines.md`. Desenho em [Solutions](solutions.md#componente).
- **PR**: prints em 360 px e 1440 px, nos dois temas: resultados com 1000 produtos, produto já na lista, busca sem resultado, um item no registro de compra e um item no cupom.

## Requirements *(mandatory)*

- **FR-001**: `ProductSearchBox` único, usado nas três telas, substituindo os menus de produto.
- **FR-002**: Busca local, sem chamada ao servidor, normalizada, por qualquer palavra, até 8 resultados com aviso de excedente.
- **FR-003**: Lista de compras adiciona ao tocar, sem duplicar, e oferece o atalho sem resultado na mesma aba, conforme US2 (cenários 1-6).
- **FR-004**: Registro, edição e cupom guardam o produto só ao escolher um resultado; registro e edição oferecem o atalho sem resultado em nova aba, o cupom mantém a opção atual, conforme US3 (cenários 1-6).
- **FR-005**: Acessível por teclado e leitor de tela; alvo de 44 px; dois temas e idiomas (044, 046).
- **FR-006**: Sem mudança de API, banco ou serviço.

## Success Criteria

- **SC-001**: com 1000 produtos, cada consulta de `searchProducts` leva menos de 50 ms (teste unitário) e o cupom de 200 itens renderiza só uma lista de resultados por vez.
- **SC-002**: nas três telas nenhum `<select>` de produto resta; fluxos existentes (adicionar, registrar, editar, importar) passam com a busca.
- **SC-003**: sem rolagem horizontal em 360 px, nos dois temas e idiomas.
