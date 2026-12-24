# Feature Specification: Pantry Action Dialog

**Feature Branch**: `spec/072-pantry-action-dialog`

**Created**: 2026-12-24

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 072 do Product Vision: ao tocar num produto da Despensa, uma janela pequena só com as ações, no lugar do quadro no fim da lista.

## Contexto e Limites

Na Despensa, tocar num produto abre o quadro da 042 abaixo da grade: longe do produto, com 276 px de altura em 360 px (medido em 2026-12-24), repetindo categoria, unidade e última compra. Depende de 026, 040, 057 e 068 (todas concluídas).

Fora de escopo, como no Product Vision: mudar o que cada ação faz (026, 040), o "Desfazer" depois de remover, os status, os filtros, o cartão da 068; ações direto no cartão; mudar o quadro da tela Produtos (tem formulário e continua com `ProductActions`).

### Decisões de Escopo (Grill)

- Reaproveitar a janela do dia (057) com um tamanho pequeno, em vez de criar outra (Q1).
- Janela pequena e centralizada em qualquer largura (Q2).
- Durante a ação, os botões ficam desabilitados e a janela só fecha no sucesso (Q3).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Agir sobre o produto sem sair do lugar (Priority: P1)

Como pessoa da família, quero tocar num produto e dizer se acabou ou se ainda tenho, para manter a despensa certa sem rolar a página.

**Independent Test**: com a lista rolada até um produto no meio, tocar nele, escolher "Acabou" e conferir que a posição da página não mudou e o status do cartão foi atualizado.

**Acceptance Scenarios**:

1. **Given** a Despensa, **When** toco num produto, **Then** abre uma janela pequena por cima da tela, com o nome do produto no título e só os botões "Acabou", "Ainda tenho" e "Remover" (este com menos destaque), sem categoria, unidade, data ou selo de ajustado.
2. **Given** a janela aberta, **When** escolho "Acabou" ou "Ainda tenho", **Then** a ação da 026/040 é aplicada, a janela fecha, o cartão mostra o novo status e a página não sai do lugar.
3. **Given** a janela aberta, **When** escolho "Remover", **Then** o produto sai da lista, a janela fecha e o aviso com "Desfazer" aparece como hoje (040).
4. **Given** a janela aberta, **When** toco fora, no "✕" ou aperto Esc, **Then** fecha sem mudar nada, e o foco volta ao produto tocado.
5. **Given** a janela aberta, **When** a ação falha, **Then** a janela continua aberta, com a mensagem de erro e os botões habilitados para tentar de novo.
6. **Given** o produto removido ou que saiu da lista, **When** a janela fecha, **Then** o foco vai ao título da página (042, FR-005).
7. **Given** 360 px e 1440 px, **Then** a janela cabe na tela, sem rolagem horizontal, e os botões têm pelo menos 44 px.

### Edge Cases

- Durante uma ação em andamento, os botões ficam desabilitados e não há segunda requisição.
- Trocar de idioma com a janela aberta atualiza os textos; erro em estado volta no idioma novo, como em `useLanguageChange`.
- O "voltar" do celular fecha a janela, como na janela do dia (057).
- A tela Produtos não muda.

## Interface

- **Tela de referência**: sem mock; seguir a janela do dia (057) no comportamento e `docs/ui-guidelines.md`.
- **Janela**: título com o nome (até duas linhas, sem estourar), "✕" de 44 px, botões "Acabou" e "Ainda tenho" em destaque e "Remover" em estilo secundário, abaixo; foco preso e devolvido; dois temas (046) e idiomas (044).
- **PR**: prints em 360 px e 1440 px, nos dois temas, da janela aberta e da janela com erro.

## Requirements *(mandatory)*

- **FR-001**: Tocar no produto abre a janela do [Solutions](solutions.md#janela); o quadro abaixo da grade deixa de existir na Despensa.
- **FR-002**: A janela mostra só título e os três botões; as ações são as de hoje.
- **FR-003**: Sucesso fecha a janela e atualiza o produto; erro mantém a janela com a mensagem.
- **FR-004**: Fechar por toque fora, "✕", Esc ou "voltar" não muda dados.
- **FR-005**: A página não rola ao abrir, agir ou fechar; foco conforme os cenários 4 e 6.

## Success Criteria

- **SC-001**: a janela tem no máximo 200 px de altura em 360 px, com título de uma linha e sem erro (hoje, 276 px do quadro), medida por `boundingBox().height`, e não desloca a rolagem da página.
- **SC-002**: nenhuma rolagem horizontal em 360 px e 1440 px, nos dois temas.
