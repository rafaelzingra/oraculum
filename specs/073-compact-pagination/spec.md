# Feature Specification: Compact Pagination

**Feature Branch**: `spec/073-compact-pagination`

**Created**: 2026-12-24

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 073 do Product Vision: controle de páginas numa linha só, com setas, no celular.

## Contexto e Limites

No celular, "Página anterior" e "Próxima página" têm 137 px cada e o controle quebra em duas linhas desalinhadas, com 98 px de altura (medido em 360 e 390 px, 2026-12-24). O controle é um só (`Pagination`, 039), então a correção vale para todas as telas. Depende de 039, 062, 068, 070 e 071 (concluídas).

Fora de escopo, como no Product Vision: mudar os 20 itens por página, a busca, os filtros ou a ordem; rolagem infinita; pular para uma página; mudar o controle no computador; mudar outros botões das telas.

### Decisões de Escopo (Grill)

- Um só DOM; o CSS troca a apresentação em 720 px (Q1).
- Setas "‹" e "›" como na troca de mês (070); o nome acessível não muda (Q2).
- Central "1 de 3 · 45 itens", com o total menor (Q3, Q4); setas fixas nas pontas (Q5).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Trocar de página sem o controle quebrar (Priority: P1)

Como pessoa da família, quero um controle de páginas compacto no celular, para navegar nas listas longas sem o rodapé ficar desalinhado.

**Independent Test**: em 360 px, abrir a Despensa com mais de 20 produtos e conferir o controle numa linha, com no máximo 48 px, e a troca de página pelas setas.

**Acceptance Scenarios**:

1. **Given** até 720 px e mais de uma página, **When** vejo o fim da lista, **Then** o controle fica numa linha só, centralizado: seta, "1 de 3 · 45 itens" (total menor) e seta, sem texto nos botões.
2. **Given** o controle, **Then** as setas são botões redondos de 44 px com nome acessível "Página anterior" e "Próxima página" (pt) ou "Previous page" e "Next page" (en), e o controle tem no máximo 48 px de altura.
3. **Given** a primeira ou a última página, **Then** a seta sem uso fica desabilitada e visível; as setas não mudam de lugar ao trocar de página, inclusive de "9 de 10" para "10 de 10".
4. **Given** "10 de 10 · 200 itens", **Then** o controle não quebra a partir de 360 px, em pt e en.
5. **Given** a troca de página, **Then** continua anunciada ao leitor de tela ("Página 2 de 3") e o foco vai ao começo da lista (039).
6. **Given** a rolagem até o fim, **Then** o controle não fica atrás da barra inferior nem do botão "Ler cupom" (062).
7. **Given** mais de 720 px, **Then** o controle é o de hoje, em uma linha, com os textos.
8. **Given** lista com uma só página, **Then** nada muda (só o total quando há busca ou filtro, 039).

### Edge Cases

- Trocar idioma ou tema com o controle visível atualiza textos e cores.
- Zoom e fonte grande: o controle pode crescer em altura, mas as setas continuam nas pontas.
- Vale para todas as listas com páginas: Despensa, Receitas, Produtos, Família, Mercados (lista e compras de cada mercado), histórico (lista e itens de cada compra), leitura do cupom, contas do Calendário e próximos eventos do Painel.

## Interface

- **Tela de referência**: sem mock; seguir a troca de mês da 070 e `docs/ui-guidelines.md`.
- **Controle até 720 px**: ver [Solutions](solutions.md#controle); dois temas (046) e idiomas (044).
- **PR**: prints de antes e depois em 360 px, nos dois temas, da Despensa, do histórico com uma compra aberta e do cupom com 200 itens, e um print em 1440 px mostrando que o computador não mudou.

## Requirements *(mandatory)*

- **FR-001**: Até 720 px, o controle segue o [Solutions](solutions.md#controle): uma linha, setas de 44 px, central "N de M · T itens".
- **FR-002**: Acima de 720 px, nada muda visualmente.
- **FR-003**: Nome acessível dos botões, anúncio da troca e foco (039) inalterados em todas as larguras.
- **FR-004**: Correção só no componente compartilhado, sem estilo por tela.

## Success Criteria

- **SC-001**: em 360 e 390 px, o controle tem no máximo 48 px de altura (hoje, 98 px) e as duas setas ficam na mesma linha do texto, medido por `boundingBox()`.
- **SC-002**: a posição horizontal das setas é a mesma em "9 de 10" e "10 de 10".
- **SC-003**: nenhuma rolagem horizontal em 360 px, nos dois temas e idiomas.
