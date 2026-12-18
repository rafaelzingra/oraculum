# Feature Specification: Interface Polish

**Feature Branch**: `spec/048-interface-polish`

**Created**: 2026-12-16

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 048 do Product Vision: ajustes visuais vindos do uso real (logo, cabeçalho, mercados e calendário).

## Contexto e Limites

Só apresentação. Nenhuma tela nova, nenhuma ação nova, nenhum botão muda o que faz, e não há mudança de API ou banco. Fora de escopo, como no Product Vision: novas telas ou ações, redesenho de outras telas, favicon e ícone do app instalado.

### Decisões de Escopo (Grill)

- **Logo** em SVG inline, com cores do tema, sem estado de hover (Q1).
- **Idioma**: um único botão compacto com o código atual (Q2).
- **Cabeçalho**: todos os controles com 44 px e agrupados à direita (Q3).
- **Mercados**: cada compra recolhida, no padrão do histórico da 045 (Q4).
- **Contas**: botões só com ícone, discretos; confirmação de exclusão mantida (Q5).
- **Cards menores** do calendário (Q6).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cabeçalho limpo (Priority: P1)

Como pessoa da família, quero um logo de verdade e controles compactos no cabeçalho.

**Independent Test**: Abrir o app a 360 px e a 1280 px, nos dois temas e idiomas.

**Acceptance Scenarios**:

1. **Given** qualquer tela logada ou pública, **Then** o logo é uma imagem SVG (marca e nome), legível nos temas claro e escuro.
2. **Given** o logo, **When** passo o mouse ou foco com o teclado, **Then** a aparência não muda, exceto o contorno de foco; ao tocar, vou ao Dashboard (031).
3. **Given** o cabeçalho logado, **Then** idioma, tema, sino e avatar ficam juntos à direita, com a mesma altura e espaçamento.
4. **Given** o seletor de idioma, **Then** ele mostra só o código do idioma atual ("PT" ou "EN") e, ao tocar, troca para o outro, com o mesmo tamanho do botão de tema.
5. **Given** 360 px, **Then** não há rolagem horizontal e os alvos têm 44 px.

### User Story 2 - Mercados recolhidos (Priority: P1)

Como pessoa da família, quero ver as compras de cada mercado sem uma tela enorme.

**Acceptance Scenarios**:

1. **Given** o histórico por mercado, **Then** cada compra aparece recolhida, com data e total, como no histórico de compras (045).
2. **Given** uma compra recolhida, **When** toco nela, **Then** os itens aparecem; tocar de novo recolhe.
3. **Given** a troca de página da lista de compras do mercado, **Then** as compras voltam recolhidas.

### User Story 3 - Calendário enxuto (Priority: P2)

Como pessoa da família, quero contas e compromissos menores e sem botões grandes.

**Acceptance Scenarios**:

1. **Given** uma conta, **Then** ela mostra um ícone de lápis (editar) e um X (excluir), discretos, cada um com nome acessível que cita a conta.
2. **Given** o X, **When** toco, **Then** pede a confirmação de exclusão como hoje; só confirmar exclui.
3. **Given** os cards de contas e compromissos, **Then** têm altura e padding menores que os de hoje (medidos no teste), e todo botão mantém a área de toque de 44 px de `docs/ui-guidelines.md`.
4. **Given** um compromisso, **Then** o botão "Excluir" e a confirmação seguem como hoje; só o card fica menor.

### Edge Cases

- Falha ao salvar o idioma (044): o aviso curto continua aparecendo sob o botão.
- Compra sem itens: abre sem lista, sem erro.
- Nome de conta longo: quebra linha sem empurrar os ícones para fora da tela.

## Interface

- **Tela de referência**: sem mock; segue `docs/ui-guidelines.md`.
- **Estados**: logo com e sem link (tela pública); idioma PT e EN; compra recolhida e aberta; conta normal e em confirmação.
- **Celular** (021): a partir de 360 px, sem rolagem horizontal, alvos de 44 px.
- **Tema** (046): logo, ícones e cards nos dois temas, com o contraste da `ui-guidelines.md`.
- **Textos**: nomes acessíveis novos nos dois idiomas (044).
- **PR**: prints de celular do cabeçalho, da tela de mercados e do calendário com contas.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O logo DEVE ser SVG, levar ao Dashboard quando logado e não mudar ao passar o mouse ou focar.
- **FR-002**: O seletor de idioma DEVE ser um botão compacto do tamanho do botão de tema.
- **FR-003**: Idioma, tema, sino e avatar DEVEM ficar agrupados à direita do cabeçalho.
- **FR-004**: As compras de cada mercado DEVEM aparecer recolhidas e abrir os itens ao toque.
- **FR-005**: Cada conta DEVE mostrar só os ícones de editar e excluir, com nome acessível; a exclusão DEVE continuar pedindo confirmação.
- **FR-006**: Cards de contas e compromissos DEVEM ter altura e padding computados menores que os atuais, sem reduzir alvos de toque abaixo de 44 px.
- **FR-007**: NÃO DEVE haver tela nova, ação nova, mudança de API ou do que cada botão faz.

## Success Criteria *(mandatory)*

- **SC-001**: Playwright confirma o logo como imagem com link ao Dashboard, o botão de idioma troca PT/EN (com o aviso de falha nas telas logada e pública), a compra recolhida abre, fecha e volta recolhida na troca de página, e a exclusão de conta pede confirmação.
- **SC-002**: Playwright mede 360 px nos dois idiomas e temas sem rolagem horizontal e alvos de pelo menos 44 px.
- **SC-003**: Playwright mede que a altura e o padding dos cards de conta e de compromisso são menores que o baseline de hoje.
- **SC-004**: Os testes existentes de idioma (`language-selection`, `dark-theme`, `federated-auth`), histórico por mercado e contas são ajustados e passam.

## Assumptions

- 016, 030, 044, 045 e 046 estão em `develop`.
- O botão de tema e o sino já têm 44 px; o avatar passa a ter 44 px de área de toque.
