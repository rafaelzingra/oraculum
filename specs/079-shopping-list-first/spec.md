# Feature Specification: Shopping List First

**Feature Branch**: `spec/079-shopping-list-first`

**Created**: 2026-12-27

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 079 do Product Vision: lista de compras com o essencial visível sem rolar, sugestões recolhidas e botão "Ler cupom" fora do caminho.

## Contexto e Limites

No mercado a lista é o que importa. Hoje, com 7 sugestões em 360 px, o primeiro item começa a 942 px do topo e o progresso fica fora da tela. O botão flutuante "Ler cupom" (021) cobre os botões das sugestões. "Manter", numa sugestão que ainda não está na lista, não diz que adiciona. Depende de 021, 027, 058, 062, 064, 076 e 077 (concluídas).

Fora de escopo, como no Product Vision: quais produtos são sugeridos (027 e 064); a linha do item, o "⋯" e o deslizar (058 e 062); agrupar por categoria; ordem dos itens; menu de Compras.

### Decisões de Escopo (Grill)

- Sugestões continuam acima dos itens, recolhidas (Product Vision). Abrem sozinhas com a lista vazia.
- O botão flutuante fica no menu de Compras e no Histórico; sai da Lista e da Compra manual.
- O app não lembra se a pessoa deixou as sugestões abertas (Q1).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver a lista ao abrir (Priority: P1)

Como pessoa no mercado, quero abrir a lista e ver logo o campo de adicionar, o progresso e os primeiros itens.

**Independent Test**: 7 sugestões e 15 itens em 360 x 640 px: o campo, o progresso e pelo menos o primeiro item aparecem sem rolar.

**Acceptance Scenarios**:

1. **Given** a lista com itens e sugestões, **Then** as sugestões aparecem como uma linha recolhida "Sugeridos (7)" acima dos itens, e o campo, o progresso e os primeiros itens ficam visíveis sem rolar em 360 px.
2. **Given** a linha recolhida, **When** toco, **Then** abre a lista de sugestões com os botões de hoje; tocar de novo recolhe. A linha é um botão com `aria-expanded` e alvo de 44 px.
3. **Given** a lista carregada com sucesso (do servidor ou da cópia guardada da 077) e sem itens, com sugestões, **When** abro a tela, **Then** as sugestões já vêm abertas, pois são o ponto de partida. Com erro ao carregar a lista, vêm recolhidas. Sugestões que chegam depois da lista não mudam o estado já definido.
4. **Given** sem sugestões, **Then** a linha não aparece. O contador acompanha a remoção e a adição de sugestões.
5. **Given** que deixei as sugestões abertas e saí da tela, **When** volto, **Then** elas vêm recolhidas (a lista vazia continua abrindo sozinha).
6. **Given** sugestões abertas, **When** adiciono ou dispenso uma, **Then** continuam abertas; ao acabarem, a linha some.

### User Story 2 - Botões que dizem o que fazem (Priority: P1)

**Acceptance Scenarios**:

1. **Given** uma sugestão, **Then** os botões dizem "Adicionar" e "Dispensar", e o de todas diz "Adicionar todas". Em inglês: "Add", "Dismiss" e "Add all".
2. **Given** leitor de tela, **Then** os nomes completos dizem o efeito ("Adicionar {nome} à lista", "Dispensar {nome} das sugestões", "Adicionar todas as sugestões à lista").
3. **Given** que "Dispensar" faz o mesmo de hoje, **Then** a sugestão sai das sugestões e não entra na lista.
4. **Given** sem sinal (077), **Then** os botões ficam desligados como hoje, com o motivo da linha de aviso.

### User Story 3 - Ler cupom sem cobrir controles (Priority: P2)

**Acceptance Scenarios**:

1. **Given** a Lista ou a Compra manual, **Then** não há botão flutuante "Ler cupom", logo nenhum controle é coberto por ele.
2. **Given** o menu de Compras ou o Histórico, **Then** o botão flutuante continua como hoje.
3. **Given** a Lista ou a Compra manual, **Then** "Ler cupom" fica a um toque no menu de Compras e a dois toques a partir da Lista e da Compra manual (voltar, depois "Ler cupom"). Atalho novo é outra feature.

### Edge Cases

- Trocar idioma ou tema com as sugestões abertas atualiza textos e cores.
- Erro ao carregar sugestões: a mensagem de erro de hoje aparece, sem a linha recolhida.
- A dica "Sugerido pelas suas compras e pela despensa. Pode estar errado." fica dentro da área aberta, não na linha recolhida.
- Sem rolagem horizontal em 360 px.

## Interface

- **Tela de referência**: sem protótipo; seguir a lista da 058 e `docs/ui-guidelines.md`. Desenho em [Solutions](solutions.md).
- **PR**: prints de antes e depois em 360 px e 1440 px, com sugestões recolhidas, abertas e com a lista vazia.

## Requirements *(mandatory)*

- **FR-001**: sugestões em linha recolhida com a quantidade, aberta por toque e sozinha com a lista vazia (US1).
- **FR-002**: botões "Adicionar", "Adicionar todas" e "Dispensar", com nomes acessíveis que dizem o efeito (US2).
- **FR-003**: botão flutuante "Ler cupom" só no menu de Compras e no Histórico (US3).
- **FR-004**: sem mudança de API, banco, sugestões, linha do item ou ordem.
- **FR-005**: acessível por teclado e leitor de tela; alvo de 44 px; dois temas e idiomas.

## Success Criteria

- **SC-001**: em 360 x 640 px, com 7 sugestões, o campo, o progresso e o primeiro item aparecem sem rolar (Playwright).
- **SC-002**: o botão flutuante não existe na Lista nem na Compra manual (`.receipt-fab` com `toHaveCount(0)`); no menu e no Histórico não cobre controles (checagem de sobreposição de hoje).
- **SC-003**: os fluxos de manter e dispensar sugestões passam com os novos textos.
