# Feature Specification: Compact Pantry

**Feature Branch**: `spec/068-compact-pantry`

**Created**: 2026-12-23

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 068 do Product Vision: Despensa com cartões baixos e topo menor, para ver mais produtos por tela.

## Contexto e Limites

Na Despensa (042), cada produto é um quadrado de cerca de 160 px, quase todo ocupado pelo ícone. Em 360 × 740, os quadrados só começam a 465 px do topo (depois dos três contadores, dos filtros e da busca) e dois produtos cabem antes de rolar (medido em 2026-12-23). Depende de 026, 039, 040, 042, 050 e 053.

Fora de escopo, como no Product Vision: mudar a estimativa, os status, os filtros, a busca, a ordem ou as ações; tirar a paginação de 20 por página (039); mudar os ícones das categorias (050); mostrar quantidade; a lista de compras.

### Decisões de Escopo (Grill)

- A tela Produtos (catálogo) usa o mesmo `ProductCard` e muda junto, sem status (Q1).
- Contadores saem do topo e os números entram nos botões de filtro (Q2).
- Duas colunas no celular e colunas automáticas no computador (Q3).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver mais produtos por tela (Priority: P1)

Como pessoa da família, quero ver muitos produtos da despensa de uma vez, para achar o que procuro sem rolar muito.

**Independent Test**: abrir a Despensa com 20 produtos em 360 × 740 e contar os cartões inteiros visíveis sem rolar.

**Acceptance Scenarios**:

1. **Given** a Despensa com 20 produtos, **When** abro em 360 × 740, **Then** pelo menos 8 cartões aparecem inteiros sem rolar, em duas colunas.
2. **Given** o computador (1440 px), **Then** os cartões ficam em mais colunas, todos baixos.
3. **Given** um cartão, **Then** mostra o ícone da categoria pequeno à esquerda e, ao lado, o nome e o status em texto ("Abóbora", "Em estoque"), com a cor do status como hoje.
4. **Given** nome longo, **Then** ocupa até duas linhas com reticências, sem estourar o cartão, e o nome completo aparece no painel de ações.
5. **Given** os filtros, **Then** os botões mostram o número: "Todos 12", "Acabando 4", "Em falta 4", e os três contadores em cartões não existem mais.

### User Story 2 - Ações iguais (Priority: P1)

Como pessoa da família, quero que tocar no cartão abra as mesmas ações de hoje.

**Acceptance Scenarios**:

1. **Given** um cartão, **When** toco nele (ou uso Enter/Espaço), **Then** abre o painel com "acabou", "ainda tenho" e remover, com o mesmo comportamento da 040 e da 042, e o foco volta ao cartão ao fechar.
2. **Given** a tela Produtos, **Then** os cartões ficam no mesmo formato, sem status, e abrem as mesmas ações de hoje.

### Edge Cases

- Troca de filtro, busca, página, remover e desfazer seguem como hoje (039, 040, 042).
- Idioma en e pt: rótulos como "Out of stock 4" não quebram a linha de filtros além do necessário; botões podem ir para a linha de baixo.
- Os números dos botões contam a despensa inteira, não só a busca atual, como os contadores de hoje.

## Interface

- **Tela de referência**: sem mock; seguir esta descrição e `docs/ui-guidelines.md`.
- **Cartão**: mínimo 44 px de altura, todo tocável, borda e fundo como hoje, foco visível e estado aberto como hoje; status com texto e marcador, não só cor; dois temas (046) e idiomas (044); sem rolagem horizontal em 360 px.
- **PR**: prints de antes e depois em 360 px e 1440 px, nos dois temas, com 20 produtos e nomes longos.

## Requirements *(mandatory)*

- **FR-001**: Cartão de produto em linha: ícone pequeno à esquerda, nome e status ao lado; detalhes no [Solutions](solutions.md#cartão).
- **FR-002**: Contadores em cartões removidos; números nos botões de filtro.
- **FR-003**: Em 360 × 740, pelo menos 8 produtos inteiros sem rolar, com 20 produtos.
- **FR-004**: Ações, filtros, busca, ordem, paginação, estimativa e status inalterados.
- **FR-005**: A tela Produtos usa o mesmo cartão (Q1).

## Success Criteria

- **SC-001**: medição em 360 × 740 com 20 produtos: pelo menos 8 cartões inteiros visíveis (hoje, 2).
- **SC-002**: nenhuma rolagem horizontal em 360 px, 768 px e 1440 px, nos dois temas.
