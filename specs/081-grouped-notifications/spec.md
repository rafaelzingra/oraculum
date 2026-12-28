# Feature Specification: Grouped Notifications

**Feature Branch**: `spec/081-grouped-notifications`

**Created**: 2026-12-27

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 081 do Product Vision: avisos de itens adicionados à lista pela mesma pessoa no mesmo dia viram um aviso só, com nome curto.

## Contexto e Limites

Cada produto que o outro adulto põe na lista vira um aviso (047, Q3 do Grill: sem agrupar). Com dez itens, o sino mostra "9+" e empurra para baixo compromissos, contas e estoque. O aviso também começa com o e-mail inteiro (047, Q6). Esta feature revê essas duas escolhas. Depende de 047 (sino), 049 (datas) e 060 (leitura gravada e navegação do aviso).

Fora de escopo: push, e-mail ou tempo real; escolher tipos de aviso; agrupar compromissos, contas ou estoque; mudar quando um aviso é criado ou por quanto tempo fica (janela de 7 dias); novo dado no backend.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Um aviso por pessoa e dia (Priority: P1)

Como pessoa da família, quero um aviso só para os itens que o outro adulto adicionou no dia.

**Independent Test**: com a lista simulada com 8 itens de uma pessoa hoje, o sino mostra um aviso de lista e o selo conta 1.

**Acceptance Scenarios**:

1. **Given** 8 itens adicionados por Marina hoje, **Then** o sino mostra "Marina adicionou 8 itens à lista" com "hoje" ao lado e o selo conta esse grupo como um.
2. **Given** um único item, **Then** o aviso continua "Marina adicionou Leite à lista de compras", agora com o nome curto.
3. **Given** itens de dois dias ou de duas pessoas, **Then** há um aviso por pessoa e dia.
4. **Given** o aviso do grupo, **When** toco, **Then** marca o grupo lido e abre a lista (`#shopping-list`), como hoje.

### User Story 2 - Grupo lido volta a não lido com itens novos (Priority: P1)

**Acceptance Scenarios**:

1. **Given** um grupo lido, **When** entram itens novos da mesma pessoa no mesmo dia, **Then** o grupo volta a não lido e mostra só a quantidade dos novos.
1b. **Given** um grupo lido de 8 itens e 1 item novo, **Then** o grupo volta a não lido e o aviso diz o nome do produto novo, como no aviso de um item.
2. **Given** "Marcar todos como lidos" ou o toque no grupo, **Then** todos os itens do grupo ficam lidos, e continuam lidos ao recarregar (060).
3. **Given** um grupo todo lido, **Then** mostra o total de itens, no visual de lido de hoje.

### User Story 3 - Nome curto (Priority: P2)

1. **Given** a conta `marina.silva@exemplo.com`, **Then** o aviso diz "Marina". O e-mail inteiro não aparece no sino, salvo o fallback sem nome utilizável (Edge Cases).

### Edge Cases

- Item da própria pessoa, sem autor ou fora da janela de 7 dias: não gera aviso (como hoje).
- Nome curto sem nenhuma letra (vazio, só números ou símbolos, como `123@x.com`): usa o e-mail inteiro.
- Itens removidos da lista saem do grupo; se todos saem, o aviso some.
- Duas pessoas com o mesmo nome curto no mesmo dia: dois avisos, um por e-mail.

## Interface

- **Tela de referência**: sem protótipo; sino da 047, `docs/ui-guidelines.md`. Nada muda no visual, só o texto e a contagem.
- **PR**: prints do sino em 360 px e 1440 px, com um grupo, um compromisso e um produto acabando.

## Requirements *(mandatory)*

- **FR-001**: itens da lista adicionados pela mesma pessoa (mesmo e-mail) no mesmo dia (America/Sao_Paulo) viram um aviso; o selo conta um por grupo.
- **FR-002**: o grupo está não lido se algum item dele não foi lido; mostra a quantidade de itens não lidos, ou o total se todos estão lidos; com contagem 1, mostra o nome do produto (Q5, Q7).
- **FR-003**: tocar no grupo ou "Marcar todos" grava a leitura de todos os itens do grupo.
- **FR-004**: o aviso mostra o nome curto (regra no [Solutions](solutions.md#nome-curto)), nunca o e-mail inteiro, salvo o fallback sem nome utilizável.
- **FR-005**: sem endpoint, migration ou dado novo; leituras gravadas continuam valendo.

## Success Criteria

- **SC-001**: 10 itens adicionados de uma vez ocupam uma linha e um no selo.
- **SC-002**: itens novos num grupo lido trazem o aviso de volta com a contagem só dos novos (ou o nome do produto, se for um só).
