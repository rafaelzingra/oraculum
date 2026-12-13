# Feature Specification: Shopping List Cycle

**Feature Branch**: `feat/025-shopping-list-cycle`

**Created**: 2026-12-13

**Status**: Approved (decisões do Grill do modo autônomo; Q1 revisto pelo Rafael em 2026-12-13: botão "Finish shopping")

**Input**: Feature 025 do Product Vision: ao finalizar a compra, a lista é zerada mantendo só os itens fixos; itens podem ser adicionados à mão a qualquer momento.

## Contexto e Limites

A lista da 012 é única por família, mas não conversa com a compra: depois de comprar, a pessoa remove item a item e remonta o que se repete (arroz, óleo, papel higiênico). Esta feature fecha o ciclo: itens podem ser marcados como **fixos** e, quando uma compra é registrada ou a pessoa finaliza a compra pelo botão, a lista é zerada, ficando só os fixos, de volta ao status necessário.

### Decisões de Escopo

- **Lista única da família, usada sempre** (Product Vision). Nada de seletor "Lista da Semana" nem "Nova lista" do mock.
- **Finalizar a compra** (Grill Q1): a criação de compra da 014/017 dispara o ciclo, na mesma transação; o botão "Finish shopping" da lista dispara o mesmo ciclo sem registrar compra (cupom perdido ou não pedido). Editar ou excluir compra (020) não mexe na lista.
- **Zerar** (Grill Q2): todo item não fixo sai da lista, necessário ou concluído; os fixos permanecem e voltam a "necessário".
- **Fixo** (Grill Q3): marca por item, ligada e desligada a qualquer momento, por ação própria; item novo nasce não fixo.
- **Adição manual**: continua como na 012 (produto do catálogo, sem duplicar), a qualquer momento. Criar produto novo pela lista segue fora.
- Fora de escopo, como no Product Vision: várias listas, listas por mercado, quantidades na lista. Também fora: sugestões automáticas (027), reordenação, histórico da lista, desfazer o ciclo.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Marcar itens como fixos (Priority: P1)

Como usuário da família, quero marcar os itens que compro sempre como fixos, para que não precise remontá-los.

**Independent Test**: com itens na lista, marcar um como fixo, recarregar e ver que continua fixo; desmarcar.

**Acceptance Scenarios**:

1. **Given** um item da lista, **When** a pessoa aciona "Mark as fixed", **Then** o item mostra o selo "Fixed" e a ação passa a "Remove fixed mark", e o estado persiste ao recarregar.
2. **Given** um item fixo, **When** aciona "Remove fixed mark", **Then** deixa de ser fixo.
3. **Given** item concluído, **Then** também pode ser marcado ou desmarcado.
4. **Given** item de outra família, **When** a marca é pedida, **Then** é rejeitada sem alterar dados.
5. **Given** resultado desconhecido na marcação, **Then** a interface segue o padrão da 012 (informa e reconsulta, sem repetir).

### User Story 2 - Zerar a lista ao registrar a compra (Priority: P1)

Como usuário, quero que a lista se prepare sozinha depois da compra, para só ter o que se repete e o que eu adicionar.

**Independent Test**: com itens fixos e não fixos, necessários e concluídos, registrar uma compra e consultar a lista.

**Acceptance Scenarios**:

1. **Given** itens não fixos e fixos, **When** uma compra é registrada (manual ou por cupom), **Then** os não fixos saem da lista e os fixos ficam.
2. **Given** um fixo concluído, **When** a compra é registrada, **Then** ele volta a "necessário".
3. **Given** uma compra rejeitada ou que falha, **Then** a lista não muda (atomicidade).
4. **Given** uma lista vazia, **When** a compra é registrada, **Then** nada muda e não há erro.
5. **Given** a edição ou exclusão de uma compra, **Then** a lista não muda.
6. **Given** duas famílias, **When** uma registra compra, **Then** a lista da outra não muda.

### User Story 4 - Finalizar a compra sem registrá-la (Priority: P1)

Como usuário, quero finalizar a compra pela lista quando não tenho o cupom nem vou lançar a compra, para a lista não ficar presa.

**Independent Test**: com itens fixos e não fixos, acionar "Finish shopping", confirmar e consultar a lista e as compras.

**Acceptance Scenarios**:

1. **Given** itens não fixos e fixos, **When** a pessoa aciona "Finish shopping" e confirma, **Then** os não fixos saem, os fixos ficam como "necessário" e nenhuma compra é criada.
2. **Given** a confirmação aberta, **When** a pessoa escolhe "Keep shopping", **Then** nada muda.
3. **Given** a lista vazia, **Then** o botão não aparece.
4. **Given** resultado desconhecido, **Then** a interface informa e reconsulta a lista, sem repetir (padrão da 012).
5. **Given** duas famílias, **When** uma finaliza, **Then** a lista da outra não muda.

### User Story 3 - Adicionar itens à mão a qualquer momento (Priority: P2)

Como usuário, quero adicionar itens na lista antes, durante ou depois do ciclo.

**Acceptance Scenarios**:

1. **Given** a lista logo após o ciclo, **When** adiciona um produto do catálogo, **Then** ele entra como necessário e não fixo.
2. **Given** um produto fixo já na lista, **When** tenta adicioná-lo de novo, **Then** não duplica e o item continua fixo (regra da 012).

### Edge Cases

- Compra registrada com data antiga também aciona o ciclo (Grill Q1).
- Compra com produtos diferentes dos da lista zera a lista do mesmo jeito: a lista é intenção, não conferência.
- Produto fixo sem uso em compras continua fixo; a exclusão de produto da 019 segue bloqueada enquanto o produto estiver na lista.
- Falha de rede ao registrar a compra: a lista só muda se a compra foi gravada; a tela da lista reconsulta ao abrir.

## Interface

- **Tela de referência**: `docs/ui/mocks/shopping_list.png`, só a lista única (sem seletor "Lista da Semana", "Nova lista", barra de progresso nem arrastar). Segue `docs/ui-guidelines.md`.
- **Ações principais**: adicionar item, marcar ou desmarcar fixo, concluir, remover (existentes) e "Finish shopping", com confirmação na própria lista ("Finish" / "Keep shopping").
- **Estados**: selo "Fixed" no item; ação "Mark as fixed" / "Remove fixed mark" com `aria-pressed`; textos em inglês; resultados no padrão da 012 (sucesso, rejeição, desconhecido).
- **Celular**: a partir de 360 px, a ação cabe no menu "More" já existente da 021 ou ao lado do status, alvos de 44 px, sem rolagem horizontal.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Cada item da lista DEVE ter um indicador fixo, falso por padrão, alterável a qualquer momento por ação explícita.
- **FR-002**: A marcação DEVE respeitar autenticação, família e isolamento como a 012, e o estado DEVE persistir.
- **FR-003**: Ao criar uma compra (014 e 017), o sistema DEVE, na mesma transação, remover da lista da família os itens não fixos e voltar os fixos a "necessário".
- **FR-004**: Se a criação da compra falhar, a lista NÃO DEVE mudar.
- **FR-005**: Editar ou excluir compra NÃO DEVE alterar a lista.
- **FR-006**: A adição manual DEVE seguir a 012 e funcionar a qualquer momento, sem duplicar; item adicionado nasce não fixo.
- **FR-007**: O ciclo NÃO DEVE afetar a lista de outra família, o catálogo nem as compras.
- **FR-009**: A lista DEVE oferecer "Finish shopping", com confirmação, que executa o mesmo ciclo da FR-003 sem criar compra, com autenticação, família e isolamento como a 012.
- **FR-008**: Esta feature NÃO DEVE criar várias listas, listas por mercado, quantidades, sugestões automáticas ou histórico da lista.

### Key Entities

- **Item da lista** (012): ganha o indicador fixo.
- **Ciclo da lista**: efeito de uma compra criada, ou do "Finish shopping", sobre a lista da família, sem entidade própria.

## Success Criteria *(mandatory)*

- **SC-001**: Em 100% dos cenários avaliados, após uma compra criada ou um "Finish shopping" a lista contém exatamente os itens fixos, todos necessários.
- **SC-002**: Em 100% das compras rejeitadas, a lista fica igual.
- **SC-003**: O estado fixo persiste após reconsulta e nunca vaza entre famílias.
- **SC-004**: O fluxo roda a 360 px, sem rolagem horizontal.

## Assumptions

- As Features 012, 014, 017, 020 e 021 estão em `develop`.
- A tela de compras e a lista convivem na mesma página, então reconsultar ao abrir não basta: após criar compra (manual, cupom ou resultado desconhecido) a lista em tela é recarregada do servidor.
