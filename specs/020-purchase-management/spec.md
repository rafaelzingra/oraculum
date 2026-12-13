# Feature Specification: Purchase Management

**Feature Branch**: `spec/020-purchase-management`

**Created**: 2026-12-13

**Status**: Approved (decisões do Grill incorporadas, modo autônomo)

**Input**: Feature 020 do Product Vision: editar e excluir compras e seus itens, e ver total e quantidade de itens de cada compra na lista "Compras Realizadas" (`docs/ui/mocks/purchases.png`).

## Contexto e Limites

A 014 registra e lista compras, sem edição, exclusão ou total. A 017 importa compras de cupom pelo mesmo endpoint. Compras com erro de data, mercado, quantidade ou preço hoje ficam para sempre no histórico, e a lista mostra os itens mas não diz quanto custou a compra. Esta feature fecha as duas lacunas.

### Decisões de Escopo

- **Total derivado, sem persistência** (Decisão tomada). O total de uma compra é a soma dos subtotais dos itens, calculada na leitura. Subtotal do item = quantidade × preço unitário, arredondado para centavos (meio para cima) item a item, como num cupom (Grill Q1). A quantidade de itens é o número de linhas da compra.
- **Editar a compra inteira** (Grill Q3): data, mercado e itens (trocar produto, quantidade e preço, remover e acrescentar). As regras de validação são as da 014. A edição só escolhe mercado e produtos que já existem; criar mercado ou produto na edição não faz parte (o cadastro vem da 013, 011 e 034).
- **Itens substituídos em bloco** (Grill Q4). Depois de salvar, a compra tem exatamente os itens enviados. A unidade de cada item é a unidade atual do produto (014). Se a unidade atual do produto de um item já registrado difere da unidade gravada no item, o formulário limpa quantidade e preço desse item e pede os dois de novo, porque os valores antigos eram de outra unidade.
- **Compra importada** (Grill Q7). A compra vinda de cupom pode ser editada e excluída como as outras. Editar preserva a chave de acesso e as associações de descrição da 017. Excluir remove a compra e libera o cupom para ser importado de novo; as associações de descrição ficam, porque pertencem ao catálogo e não à compra.
- **Exclusão definitiva com confirmação** (Grill Q2): a compra e seus itens somem, sem lixeira nem desfazer. Excluir uma compra não altera produtos, mercados, despensa ou lista de compras.
- **Ordem da lista** (Grill Q5): da data mais recente para a mais antiga, como no mock; em empate, ordem estável por identificação.
- **Sem paginação** (Grill Q6): a lista mostra todas as compras, como hoje.
- **Fora de escopo, como no Product Vision**: descontos, formas de pagamento, impostos.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver total e quantidade de itens (Priority: P1)

Como usuário da família, quero ver em cada compra da lista o total e quantos itens ela tem, para entender quanto gastei sem somar à mão.

**Why this priority**: É metade do resultado esperado e não depende da edição.

**Independent Test**: Registrar uma compra com itens de quantidade fracionária e preços com centavos, abrir a lista e conferir o total e a contagem de itens.

**Acceptance Scenarios**:

1. **Given** uma compra com itens, **When** a lista é apresentada, **Then** cada compra mostra data, mercado, quantidade de itens e total em reais, além dos itens e identificações já exibidos pela 014.
2. **Given** itens com quantidade e preço que geram mais de duas casas decimais no produto, **When** o total é calculado, **Then** cada subtotal é arredondado para centavos antes da soma (Grill Q1).
3. **Given** uma compra editada ou com itens repetidos do mesmo produto, **When** a lista é apresentada, **Then** o total e a contagem refletem os itens atuais, sem valor guardado.
4. **Given** várias compras, **When** a lista é apresentada, **Then** a mais recente vem primeiro.

---

### User Story 2 - Editar uma compra (Priority: P1)

Como usuário da família, quero corrigir a data, o mercado e os itens de uma compra registrada com erro.

**Why this priority**: Corrigir erros é o motivo da feature.

**Independent Test**: Registrar uma compra com preço errado, editá-la, salvar e ver o item e o total corrigidos na lista.

**Acceptance Scenarios**:

1. **Given** uma compra na lista, **When** a pessoa escolhe editar, **Then** o item vira um formulário preenchido com data, mercado e itens atuais, com salvar e cancelar.
2. **Given** o formulário de edição, **When** a pessoa altera data, mercado, produto, quantidade ou preço, remove ou acrescenta itens e salva com dados válidos, **Then** a compra passa a ter exatamente os dados enviados, com a mesma identificação, e a lista mostra o novo total.
3. **Given** dados inválidos pelas regras da 014 (data, mercado, produto ausente, nenhum item, quantidade ou preço inválidos), **When** a pessoa tenta salvar, **Then** o salvamento é impedido, os campos são indicados e nada muda.
4. **Given** um item cujo produto teve a unidade trocada depois da compra (019), **When** o formulário abre, **Then** quantidade e preço desse item vêm vazios, com aviso da nova unidade, e o salvamento exige os dois.
5. **Given** a pessoa cancela a edição, **Then** nada é gravado e a compra segue como estava.
6. **Given** a resposta ao salvar, **When** for sucesso, rejeição ou resultado desconhecido, **Then** a interface segue o "Resultado do Registro" da 014: sucesso só com resposta que corresponde ao envio; rejeição informa que a compra não foi alterada; resultado desconhecido recarrega a lista sem afirmar sucesso nem repetir o envio.
7. **Given** uma compra importada de cupom, **When** é editada, **Then** a chave de acesso e as associações de descrição ficam como estavam.
8. **Given** uma compra que não existe mais (por exemplo excluída por outro usuário da família), **When** a pessoa salva, **Then** a tela informa que a compra não existe mais e recarrega a lista.

---

### User Story 3 - Excluir uma compra (Priority: P2)

Como usuário da família, quero excluir uma compra registrada por engano.

**Why this priority**: Completa a correção; menos frequente que a edição.

**Independent Test**: Excluir uma compra com confirmação e ver que ela some da lista, e que desistir não exclui.

**Acceptance Scenarios**:

1. **Given** uma compra na lista, **When** a pessoa escolhe excluir, **Then** o próprio item pergunta "Delete this purchase?" com excluir e manter.
2. **Given** a confirmação, **When** a pessoa exclui, **Then** a compra e seus itens deixam de existir, e produtos, mercado, despensa e lista de compras ficam como estavam.
3. **Given** a pessoa escolhe manter, **Then** nada é excluído.
4. **Given** uma compra importada de cupom excluída, **When** o mesmo cupom é importado de novo, **Then** a importação não o trata como já registrado (017).
5. **Given** resultado desconhecido ou compra já inexistente, **When** a exclusão termina, **Then** a lista é recarregada e a interface não afirma sucesso sem comprovação; compra já inexistente é apresentada como "já não existe".

---

### Edge Cases

- Compra com um único item: o formulário não permite remover o último (014: ao menos um item). Excluir a compra é a ação para isso.
- Compras de outra família: editar, excluir e ver recebem a mesma recusa de compra inexistente, sem revelar dados.
- Mercado ou produto excluído (019) depois de aberto o formulário: o salvamento é recusado como referência indisponível, sem alterar a compra.
- Duas edições ao mesmo tempo na mesma compra: vale a última, sem mistura de itens das duas.
- Total no limite: itens de 999999,999 × 999999,99 resultam em valor maior que o de um item isolado; o total é exibido sem perda e não tem teto próprio.
- Lista vazia e falha de consulta continuam distintas (014).

## Interface

- **Tela de referência**: `docs/ui/mocks/purchases.png` ("Compras Realizadas", colunas Data, Mercado, Itens, Total). Dados do mock são exemplos. Paginação e busca do mock ficam fora (Grill Q6).
- **Ações principais**: em cada compra, resumo (data, mercado, "N items", total em R$ no formato `R$ 152,40`) mais "Edit" e "Delete". "Edit" troca o item por um formulário com os campos da 014 e "Save" e "Cancel". "Delete" pede confirmação no próprio item, sem modal.
- **Estados**: salvando e excluindo (ações travadas contra clique duplo, uma por vez); rejeição; resultado desconhecido; compra inexistente; item com unidade trocada aguardando quantidade e preço; lista vazia; falha de consulta.
- **Celular**: a partir de 360 px, o resumo e o formulário em uma coluna, alvos de toque de pelo menos 44 px, sem rolagem horizontal (`docs/ui-guidelines.md`).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE apresentar, para cada compra da família, a quantidade de itens e o total, derivados dos itens na leitura, sem persistir o total (Decisão tomada).
- **FR-002**: O total DEVE ser a soma dos subtotais dos itens, cada um quantidade × preço unitário arredondado para centavos (meio para cima) (Grill Q1).
- **FR-003**: O sistema DEVE permitir editar data, mercado e itens de uma compra da família, com as validações da 014, substituindo os itens em bloco e mantendo a identificação da compra, a chave de acesso e as associações de descrição.
- **FR-004**: A edição DEVE ser atômica: ou a compra fica com todos os dados novos, ou fica como estava.
- **FR-005**: O sistema DEVE permitir excluir uma compra da família com seus itens, de forma atômica, sem alterar produtos, mercados, despensa, lista de compras ou associações de descrição.
- **FR-006**: Editar e excluir DEVEM exigir autenticação e família; a família vem da sessão. Compra inexistente ou de outra família DEVE receber a mesma resposta pública, sem dados alheios.
- **FR-007**: A edição DEVE usar só mercado e produtos já existentes na família atual; referências indisponíveis DEVEM rejeitar a edição inteira com a resposta indistinta da 014.
- **FR-008**: A unidade de cada item após a edição DEVE ser a unidade atual do produto. A interface DEVE exigir nova quantidade e novo preço dos itens cujo produto mudou de unidade desde o registro.
- **FR-009**: A lista DEVE vir ordenada da data mais recente para a mais antiga.
- **FR-010**: Salvar e excluir DEVEM seguir o "Resultado do Registro" da 014: sem afirmar sucesso nem rejeição não comprovados, sem repetir a operação sozinha, com recarga da lista após resultado desconhecido.
- **FR-011**: Excluir uma compra importada DEVE liberar o cupom para nova importação (017).
- **FR-012**: Esta feature NÃO DEVE incluir descontos, formas de pagamento, impostos, criação de mercado ou produto durante a edição, paginação, nem alterar a lista de compras ou a despensa.

### Key Entities

- **Compra** (014): ganha quantidade de itens e total derivados; pode ser editada e excluída.
- **Item de compra** (014): substituído em bloco na edição; unidade segue o produto.
- **Chave de acesso** (017): preservada na edição; removida junto com a compra na exclusão.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em 100% das compras da lista, o total exibido é igual à soma dos subtotais arredondados dos itens exibidos.
- **SC-002**: Após edição com sucesso, a consulta posterior devolve exatamente os dados enviados; após edição recusada ou com falha, devolve os dados anteriores, sem item parcial.
- **SC-003**: Após exclusão, a compra e seus itens não aparecem; produtos, mercado, despensa e lista de compras não mudam.
- **SC-004**: Editar ou excluir compra de outra família recebe resposta indistinguível da de compra inexistente.
- **SC-005**: Listar, editar e excluir são executáveis no celular a partir de 360 px, sem rolagem horizontal.

## Assumptions

- As Features 011, 013, 014, 017 e 019 estão em `develop`.
- Dados do mock (valores, paginação) são ilustrativos.
- A tabela `purchase_item` já grava a unidade do item; nenhuma coluna nova é necessária.
- Nenhuma outra feature consome o total: a 020 só o exibe, e análises futuras o recalculam dos itens.
