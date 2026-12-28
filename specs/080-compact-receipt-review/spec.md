# Feature Specification: Compact Receipt Review

**Feature Branch**: `spec/080-compact-receipt-review`

**Created**: 2026-12-27

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 080 do Product Vision: revisão do cupom com uma linha compacta por item, pendências primeiro, resumo no topo e mudança em lote recolhida.

## Contexto e Limites

Na revisão do cupom (034, 035, 036, 037), cada item é um formulário aberto de 560 a 785 px em 360 px; um cupom de 14 itens passa de 9.700 px. Depende de 017, 034, 035, 036, 037 e 058 (linhas no lugar de cartões).

Fora de escopo, como no Product Vision: mudar a leitura do QR, o reconhecimento de produtos (036 e 037), as regras de unidade e categoria (035) ou o que é gravado; confirmar sem a pessoa apertar "Confirmar compra"; editar compra já registrada.

Mantém a meta da 035: um cupom de 200 itens é confirmado sem ação obrigatória por item.

### Decisões de Escopo (Grill)

- Um item aberto por vez (Q1); o que conta como pendência e a ordem (Q2); resumo (Q3); lote recolhido (Q4); rótulos e o "Criar novo produto" duplicado (Q5).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Percorrer o cupom por linhas (Priority: P1)

Como pessoa da família, quero ver cada item numa linha, para achar o que precisa de correção sem rolar o cupom inteiro.

**Independent Test**: importar um cupom de 14 itens, dois com pendência, em 360 × 740.

**Acceptance Scenarios**:

1. **Given** a revisão, **Then** cada item é uma linha com o nome do produto, a descrição do cupom embaixo em letra menor, a quantidade e o preço.
2. **Given** itens com pendência (sem produto, quantidade ou preço faltando ou inválido, nome de produto novo inválido ou repetido, unidade sem equivalência, categoria "Outros" num produto novo), **Then** aparecem antes dos demais, cada um com o motivo escrito na linha; os prontos ficam depois. Num grupo de itens que compartilham o mesmo produto novo, o motivo de nome e de categoria aparece só na linha dona do grupo (a primeira); as demais linhas do grupo contam como prontas no resumo, se não tiverem outro motivo.
3. **Given** o topo, **Then** uma frase resume: itens, prontos, produtos novos e total (ex.: "14 itens · 12 prontos · 2 produtos novos · R$ 187,40").
4. **Given** 14 itens, todos fechados, em 360 × 740, **Then** a região da lista (só as linhas, sem busca, resumo e lote) tem `boundingBox().height` ≤ 1.400 px (hoje, mais de 9.700 px).
5. **Given** itens pendentes, **Then** a regra é em duas partes: unidade sem equivalência e categoria "Outros" são só destaque e ordem, e não bloqueiam "Confirmar compra" nem exigem abrir o item; sem produto, quantidade ou preço inválido e nome de produto novo inválido ou repetido continuam bloqueando como hoje (US2.5).

### User Story 2 - Corrigir um item (Priority: P1)

**Acceptance Scenarios**:

1. **Given** uma linha, **When** toco nela (ou Enter, Espaço), **Then** abre os campos daquele item, com os mesmos controles de hoje; a linha que estava aberta fecha.
2. **Given** o item aberto, **Then** os rótulos são curtos ("Produto", "Quantidade", "Preço unitário") e o leitor de tela ainda lê o número do item.
3. **Given** a busca de produto, **Then** "Criar novo produto" aparece uma vez só por item.
4. **Given** que mudo um campo, **Then** o motivo e o resumo atualizam na hora, mas a linha só muda de posição ao fechar o item.
5. **When** aperto "Confirmar compra" com campo inválido (os motivos que bloqueiam, US1.5), **Then** o item aberto fecha e a ordem é recalculada; o primeiro item inválido da lista ordenada abre, com foco no campo, e a mensagem de hoje aparece.

### User Story 3 - Mudar em lote só quando quiser (Priority: P2)

**Acceptance Scenarios**:

1. **Given** a revisão, **Then** o bloco de lote ("só itens em Outros", selecionar, categoria, unidade, aplicar) vem recolhido, num botão com `aria-expanded`, e não ocupa espaço antes do primeiro item.
2. **When** abro o bloco, **Then** tudo funciona como hoje.
3. **Given** o bloco fechado com itens selecionados ou filtro "só em Outros" ligado, **Then** o botão mostra o estado (ex.: "Mudar em lote · 3 selecionados · filtrando"); a seleção item a item e o filtro só se mexem com o bloco aberto.

### Edge Cases

- O resumo (US1.3) conta sempre o cupom inteiro, não a lista filtrada nem a página.
- Busca, filtro "só em Outros", paginação, remoção de item e "mesmo produto novo do item N" funcionam como hoje; a ordem de pendências vale antes da paginação.
- Cupom sem pendência: sem grupo de pendentes; todos "prontos".
- Troca de idioma e de tema atualiza a tela. Nome longo: até duas linhas, sem estourar.

## Interface

- **Tela de referência**: sem mock; linhas como na 058 e `docs/ui-guidelines.md`.
- Linha com alvo de toque de pelo menos 44 px e sem rolagem horizontal da página.
- **PR**: prints de antes e depois em 360 px e 1440 px, com um cupom de pelo menos 14 itens, dois com pendência.

## Requirements *(mandatory)*

- **FR-001**: Item como linha compacta e tocável; um item aberto por vez.
- **FR-002**: Pendências primeiro, com motivo em texto (não só cor).
- **FR-003**: Resumo no topo com itens, prontos, produtos novos e total.
- **FR-004**: Lote recolhido até a pessoa abrir.
- **FR-005**: Rótulos curtos, número do item no nome acessível, um só "Criar novo produto".
- **FR-006**: Só frontend: sem mudança de API, banco, leitura do QR, regras de 035 a 037 nem do payload gravado.

## Success Criteria

- **SC-001**: com 14 itens em 360 × 740, a primeira pendência está visível sem rolar e a região da lista, com os 14 itens fechados, tem `boundingBox().height` ≤ 1.400 px (Playwright, viewport 360 × 740).
- **SC-002**: um cupom de 200 itens, parte deles em "Outros" e com unidade sem equivalência (pendências que não bloqueiam), é confirmado sem abrir nenhum item, com o mesmo payload de antes.
- **SC-003**: nenhuma rolagem horizontal em 360, 768 e 1440 px, nos dois temas e idiomas.
