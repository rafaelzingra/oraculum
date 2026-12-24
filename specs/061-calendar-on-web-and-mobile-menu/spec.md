# Feature Specification: Calendar on Web and Mobile Menu

**Feature Branch**: `spec/061-calendar-on-web-and-mobile-menu`

**Created**: 2026-12-23

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 061 do Product Vision: calendário maior no computador, editar e apagar com mouse e menu do rodapé rolável.

## Contexto e Limites

Três problemas do uso real: o calendário no computador usa só dois terços da largura, com dias de 44 px (a 057 tirou a coluna do card do dia e deixou o espaço vazio); o lápis e a lixeira da janela do dia só aparecem depois de clicar no nome, e nada diz isso; a barra inferior do celular espreme 8 ou 9 destinos em 360 px. Fora de escopo, como no Product Vision: revisão das outras telas (062), visão de semana ou agenda, arrastar evento, mudar regras de edição (043 e 057), editar ou apagar aniversários e feriados, tirar, juntar ou reordenar destinos, mudar o menu lateral do computador.

### Decisões de Escopo (Grill)

- No computador, o dia do mês mostra emoji e o nome de até dois itens, com "+N" para o resto; no celular segue só o emoji (Q1).
- "Vem aí" vai para o lado do mês a partir de 1100 px; abaixo disso, fica embaixo (Q2).
- Mouse ou toque segue `any-pointer: fine`, não a largura da tela (Q3).
- A barra inferior rola, com destinos de 72 px e o atual centralizado ao abrir a tela (Q4).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Calendário grande no computador (Priority: P1)

Como pessoa da família no computador, quero o mês como elemento principal da página.

**Independent Test**: Abrir o calendário em 1440 × 900 e conferir mês sem rolagem, dias altos e "Vem aí" ao lado.

**Acceptance Scenarios**:

1. **Given** 1440 × 900, **Then** o mês ocupa a largura disponível, sem coluna vazia, e aparece inteiro (seis semanas) sem rolar a página.
2. **Given** 1440 × 900, **Then** cada dia tem altura bem maior que 44 px e mostra o emoji legível e o nome de até dois itens (nesta ordem: compromissos, aniversários e feriados, contas), com "+N" quando houver mais; o dia continua um botão que abre a janela do dia.
3. **Given** largura de 1100 px ou mais, **Then** "Vem aí" fica ao lado do mês, estreito e compacto, menor que o mês.
4. **Given** largura entre 721 e 1099 px, **Then** "Vem aí" fica embaixo do mês, e o mês continua com dias altos.
5. **Given** 720 px ou menos, **Then** a página fica como está hoje: só emoji no dia, "Vem aí" embaixo.
6. **Given** qualquer largura, **Then** sem rolagem horizontal e com o `aria-label` do dia como hoje (a contagem por tipo continua sendo o nome acessível).

### User Story 2 - Editar e apagar com mouse (Priority: P1)

Como pessoa da família no computador, quero ver como editar e apagar um compromisso.

**Acceptance Scenarios**:

1. **Given** aparelho com mouse (`any-pointer: fine`), **When** abro a janela do dia, **Then** cada compromisso mostra o lápis e a lixeira na própria linha, sempre visíveis, sem clicar no nome nem passar o mouse.
2. **Given** a linha com os botões, **When** clico no nome, **Then** abre ou fecha só a descrição, como na 057.
3. **When** clico na lixeira, **Then** aparece a confirmação ("Apagar" e "Manter"); confirmar apaga o evento, como na 043.
4. **Given** o Google recusa a exclusão, **Then** a mensagem de erro aparece na janela, no compromisso, e o evento continua na lista.
5. **Given** compromisso de vários dias, **Then** mostra a lixeira, sem lápis, e a nota da 057 em lugar do lápis.
6. **Given** aparelho só de toque, **Then** deslizar e tocar no nome seguem como na 057 (lápis e lixeira dentro dos detalhes). Aparelho com os dois ponteiros mostra os botões.
7. **Given** lápis e lixeira, **Then** têm alvo de 44 px, nome acessível com o título do compromisso e funcionam por teclado.

### User Story 3 - Menu do rodapé rolável (Priority: P1)

Como pessoa da família no celular, quero ler e tocar todos os destinos sem espremer.

**Acceptance Scenarios**:

1. **Given** 360 px, **Then** a barra inferior mostra os destinos em largura confortável (72 px, alvo de pelo menos 44 px de altura e largura), com nome legível e sem encostar um no outro, e rola para os lados até o último (com o Admin, nove destinos).
2. **Given** a barra em qualquer posição de rolagem, **Then** um destino cortado na borda indica que há mais para o lado; sem rolagem não há nada cortado.
3. **When** abro uma tela, **Then** o destino atual aparece à vista na barra (centralizado, sem animação se o aparelho pede menos movimento).
4. **Given** a barra, **Then** a página em si não ganha rolagem horizontal, e o conteúdo não fica atrás da barra.
5. **Given** o computador (721 px ou mais), **Then** o menu lateral não muda.

### Edge Cases

- Mês com seis semanas e muitos itens: a altura do dia é fixa, o texto corta com reticências e o "+N" garante o resto.
- Nome longo de compromisso na linha com lápis e lixeira: quebra o texto, os botões não se movem.
- Janela do dia no celular com mouse conectado: mostra os botões (tem ponteiro fino).
- Admin ausente: oito destinos, mesma barra.
- Idioma en: nomes dos destinos mais longos podem cortar com reticências (o nome acessível é o próprio texto do link); em pt nenhum destino corta.

## Interface

- **Tela de referência**: sem mock; segue `docs/ui-guidelines.md` (Shell, 061) e o estilo da 053.
- **Estados**: mês cheio, mês vazio, janela do dia com botões, confirmação, erro de exclusão, barra no começo, no meio e no fim da rolagem.
- **Temas e idiomas**: claro e escuro (046), pt e en (044).
- **PR**: prints de antes e depois, nos dois temas: calendário em 1440, 768 e 360 px; janela do dia no computador com lápis e lixeira e com a confirmação; barra inferior em 360 px no começo e no fim, com o Admin.

## Requirements *(mandatory)*

- **FR-001**: No computador, o mês usa a largura disponível, com dias altos e nome dos itens (Solutions, Calendário no computador).
- **FR-002**: "Vem aí" fica ao lado a partir de 1100 px e embaixo abaixo disso.
- **FR-003**: Com ponteiro fino, lápis e lixeira ficam visíveis na linha do compromisso; sem ele, a 057 não muda.
- **FR-004**: A barra inferior rola para os lados, com destinos de largura fixa, indício de continuação e destino atual à vista.
- **FR-005**: Sem texto novo obrigatório (paridade pt/en e `no-literal-text` continuam verdes); nenhuma regra de negócio nem rota muda.

## Success Criteria

- **SC-001**: Em 1440 × 900, o mês inteiro aparece sem rolar e cada dia tem pelo menos 90 px de altura.
- **SC-002**: Apagar um compromisso no computador leva dois cliques (lixeira e confirmar), sem clicar no nome antes.
- **SC-003**: Em 360 px, nenhum destino da barra tem menos de 72 px de largura nem texto cortado no idioma pt; a página não tem rolagem horizontal em 360, 768 e 1440 px.
- **SC-004 (aceite real do Rafael)**: no computador, com o Google conectado, apagar um evento real pela lixeira e conferir que sumiu do Google. Se a exclusão falhar, a correção entra nesta feature.
