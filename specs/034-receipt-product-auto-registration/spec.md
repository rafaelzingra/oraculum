# Feature Specification: Receipt Product Auto-Registration

**Feature Branch**: `spec/034-receipt-product-auto-registration`

**Created**: 2026-12-12

**Status**: Draft

**Input**: Feature 034 do Product Vision: na revisão do cupom (017), os itens sem produto associado vêm marcados para cadastro automático, com nome, unidade e categoria sugeridos, sugestão de produtos parecidos da família e gravação de tudo numa única confirmação.

## Contexto e Limites

Na importação do cupom (Feature 017), cada item sem associação de descrição precisa ser associado a um produto existente ou ter um produto criado à mão, um de cada vez. Na primeira importação, um cupom de 30 itens pede 30 associações ou cadastros. Esta feature muda o ponto de partida da revisão: os itens sem associação já vêm marcados para virar produtos novos, com os campos preenchidos a partir do cupom. A pessoa só confere, corrige o que precisar e confirma. Para não duplicar produtos que a família já tem, a revisão mostra os produtos da família com nome parecido em cada item marcado.

### Decisões de Escopo

- **Só os campos do catálogo.** O produto criado tem os campos da 011 e da 019: nome, categoria da lista padronizada e unidade. Quantidade, peso e preço continuam no item da compra, como na 017.
- **Nome sugerido a partir da descrição do cupom**, com as regras de nome da 011 (2 a 50 caracteres após remover os espaços externos). A pessoa pode editar o nome antes de confirmar.
- **Unidade pela equivalência da 017** (UN→unidade, KG→quilograma, G→grama, L→litro, ML→mililitro). Sem equivalência (PCT, CX e similares), a unidade fica vazia e a pessoa escolhe uma das unidades da 011 antes de confirmar.
- **Categoria sugerida da lista padronizada da 019 e confirmada pela pessoa**, sem categoria padrão provisória (Decisão tomada no Product Vision). Quando o sistema não consegue sugerir uma categoria, o campo fica vazio e a pessoa escolhe antes de confirmar. Nenhum produto é criado com categoria que a pessoa não viu.
- **Itens sem associação vêm marcados para cadastro automático**, com opção de desmarcar e associar a um produto existente (Decisão tomada). Itens com associação de descrição da 017 continuam vindo com o produto preenchido, sem marcação.
- **Produtos parecidos.** Em cada item marcado, a revisão mostra os produtos da família cujo nome compartilha palavras com o nome sugerido, comparando os nomes normalizados (sem diferenciar maiúsculas e acentos). A pessoa escolhe usar um deles, o que desmarca o cadastro e associa o item a esse produto, ou manter a criação de um produto novo (Decisão tomada).
- **Uma única confirmação.** Produtos novos, compra, itens e associações de descrição da 017 são gravados juntos na confirmação da compra. Se a confirmação falhar, nada é gravado. Antes da confirmação nenhum produto existe.
- **Isolamento por família.** A sugestão de produtos parecidos só considera produtos da família atual.
- Fora de escopo, como no Product Vision: base externa de produtos ou código de barras, leitura do XML da NFC-e, associação pelo par mercado + código interno do item, mescla de produtos já duplicados, associação entre famílias, biblioteca de busca aproximada ou extensão nova no PostgreSQL, serviços pagos.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Itens novos vêm prontos para cadastro (Priority: P1)

Como usuário da família, quero que os itens do cupom sem produto venham marcados para cadastro, com nome, unidade e categoria sugeridos, para confirmar a primeira importação de um mercado sem cadastrar item por item.

**Why this priority**: É o valor central da feature: transformar 30 cadastros manuais em uma revisão.

**Independent Test**: Importar um cupom (com a SEFAZ simulada) numa família sem produtos, conferir que todos os itens vêm marcados com nome e unidade sugeridos e com categoria sugerida quando houver sugestão (fonte definida no Grill), completar o que faltar, confirmar e verificar que a compra, os produtos e as associações de descrição foram gravados juntos.

**Acceptance Scenarios**:

1. **Given** um rascunho com itens sem associação de descrição, **When** a revisão é apresentada, **Then** cada um desses itens vem marcado para cadastro automático, com o nome sugerido a partir da descrição, a unidade pela equivalência da 017 e a categoria sugerida da lista padronizada, quando houver sugestão.
2. **Given** um item marcado com unidade do cupom sem equivalência ou sem categoria sugerida, **When** a pessoa tenta confirmar sem escolher a unidade ou a categoria, **Then** a confirmação é impedida e os campos a preencher são indicados.
3. **Given** um item marcado, **When** a pessoa edita o nome, a categoria ou a unidade antes de confirmar, **Then** o produto é criado com os valores editados.
4. **Given** itens marcados com dados válidos, **When** a pessoa confirma, **Then** a compra é registrada pelas regras da 014 e da 017, cada item marcado cria um produto da família associado ao item, e a descrição de cada item fica associada ao produto criado.
5. **Given** um item marcado com nome fora das regras da 011, **When** a pessoa tenta confirmar, **Then** a confirmação é impedida e o nome é indicado para correção.
6. **Given** o envio da confirmação, **When** a resposta for de sucesso, rejeição ou resultado desconhecido, **Then** a interface segue o "Resultado do Registro" da 014, como na 017, e um produto só é apresentado como criado depois de gravado.
7. **Given** um rascunho com itens marcados, **When** a pessoa cancela ou sai da tela, **Then** nenhum produto, compra ou associação é criado.

---

### User Story 2 - Usar um produto parecido em vez de criar (Priority: P1)

Como usuário da família, quero ver os produtos que já tenho com nome parecido ao do item, para usar o existente e não duplicar o produto a cada mercado.

**Why this priority**: Sem isso, o cadastro automático duplica o mesmo produto a cada mercado, porque cada varejista descreve o produto de um jeito.

**Independent Test**: Numa família com o produto "Leite Integral", importar um cupom com a descrição "LEITE INTEGRAL UHT 1L" sem associação, verificar que "Leite Integral" aparece como parecido, escolhê-lo, confirmar e verificar que nenhum produto novo foi criado e a descrição ficou associada ao produto existente.

**Acceptance Scenarios**:

1. **Given** um item marcado e produtos da família cujo nome compartilha palavras com o nome sugerido, **When** a revisão é apresentada, **Then** esses produtos aparecem como parecidos no item.
2. **Given** um item marcado com produtos parecidos, **When** a pessoa escolhe um deles, **Then** o item deixa de estar marcado e fica associado ao produto escolhido, com quantidade e preço pela regra de unidade da 017.
3. **Given** um item marcado com produtos parecidos, **When** a pessoa mantém a criação, **Then** um produto novo é criado na confirmação.
4. **Given** um item marcado sem produtos parecidos, **When** a revisão é apresentada, **Then** o item não mostra sugestões e continua marcado.
5. **Given** produtos de outra família com nome parecido, **When** a revisão é apresentada, **Then** eles não aparecem como parecidos.

---

### User Story 3 - Desmarcar e associar manualmente (Priority: P2)

Como usuário da família, quero desmarcar o cadastro automático de um item e associá-lo a qualquer produto da família, para os casos em que o produto certo não aparece entre os parecidos.

**Why this priority**: Cobre o que a comparação de nomes não acha; a associação manual da 017 já existe e só precisa conviver com a marcação.

**Independent Test**: Importar um cupom, desmarcar um item, associá-lo a um produto que não estava entre os parecidos, confirmar e verificar a associação e que nenhum produto foi criado para esse item.

**Acceptance Scenarios**:

1. **Given** um item marcado, **When** a pessoa desmarca o cadastro, **Then** o item fica sem produto e pode ser associado a um produto da família como na 017.
2. **Given** um item desmarcado, **When** a pessoa volta a marcar o cadastro, **Then** os valores sugeridos voltam a ser apresentados.
3. **Given** um item desmarcado e sem produto, **When** a pessoa tenta confirmar, **Then** a confirmação é impedida como na 017.

---

### Edge Cases

- Descrição do cupom com mais de 50 caracteres: [NEEDS CLARIFICATION: o nome sugerido vem cortado em 50 caracteres ou vem completo e marcado como inválido, como na 017?]
- Descrição em maiúsculas e abreviada (por exemplo, "LTE INT PIRACANJ 1L"): [NEEDS CLARIFICATION: o nome sugerido mantém a descrição como está ou muda a capitalização?]
- Duas linhas do mesmo cupom com a mesma descrição, ambas sem associação: criam um único produto, usado pelas duas linhas, porque a associação de descrição da 017 é uma por descrição na família. As linhas continuam itens distintos da compra.
- Linhas com descrições diferentes que a pessoa quer no mesmo produto novo: [NEEDS CLARIFICATION: um produto marcado para criação neste rascunho aparece como opção para as outras linhas? A 017 já permite várias linhas apontando para o mesmo produto novo; falta decidir se a tela oferece isso.]
- Palavras comuns como unidades e números ("1L", "500G", "UN") não devem bastar para tornar dois produtos parecidos.
- Muitos produtos parecidos: [NEEDS CLARIFICATION: limite de sugestões por item e ordem de apresentação.]
- Outro usuário da família (018) cria um produto com o mesmo nome durante a revisão: a confirmação cria o produto novo mesmo assim, porque nomes repetidos são permitidos (011).
- Linha removida do rascunho: não cria produto.
- Falha ao carregar os produtos da família: apresentada como falha, não como "nenhum parecido".

## Interface

- **Tela de referência**: sem mock; tela de revisão do cupom da 017, seguindo `docs/ui-guidelines.md`.
- **Ações principais**:
  - Em cada item sem associação: marcação "New product" ativa, com nome, categoria (lista da 019) e unidade editáveis no próprio item.
  - Lista curta de produtos parecidos no item, com ação para usar um deles.
  - Desmarcar o cadastro e escolher um produto da família, como na 017.
  - Resumo antes de confirmar com quantos produtos serão criados.
- **Estados**: item marcado com sugestões completas, com campo a preencher (unidade sem equivalência, categoria sem sugestão, nome inválido) e com produtos parecidos; confirmação enviando, recusada e com resultado desconhecido; falha ao carregar produtos distinta de lista sem parecidos.
- **Celular**: a partir de 360 px, item em cartão de uma coluna, marcação e escolha de parecido com alvos de toque de pelo menos 44 px, sem rolagem horizontal.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Ao montar o rascunho, o sistema DEVE marcar para cadastro automático todo item sem associação de descrição na família atual.
- **FR-002**: Para cada item marcado, o sistema DEVE sugerir o nome a partir da descrição do cupom, a unidade pela equivalência da 017 e, quando conseguir, uma categoria da lista padronizada da 019. [NEEDS CLARIFICATION: fonte da sugestão de categoria (por exemplo, dicionário de palavras de cupom por categoria, categoria do produto parecido da família, ou as duas) e quem escreve o dicionário, se houver. A primeira importação, sem produtos na família, precisa de uma fonte que não dependa deles.]
- **FR-003**: Unidade sem equivalência e categoria sem sugestão DEVEM ficar vazias e impedir a confirmação até a pessoa escolher. O sistema NÃO DEVE usar categoria ou unidade padrão provisória.
- **FR-004**: O produto criado DEVE seguir as regras de cadastro da 011 e da 019 (nome de 2 a 50 caracteres, unidade da 011, categoria da lista padronizada), com os valores editados pela pessoa.
- **FR-005**: Para cada item marcado, o sistema DEVE apresentar os produtos da família cujo nome normalizado (sem diferenciar maiúsculas e acentos) compartilha palavras com o nome sugerido, sem usar biblioteca de busca aproximada nem extensão nova no PostgreSQL.
- **FR-006**: A pessoa DEVE poder usar um produto parecido, desmarcar o cadastro e associar o item a qualquer produto da família, ou manter a criação.
- **FR-007**: Na confirmação, produtos novos, compra, itens e associações de descrição DEVEM ser gravados de forma atômica: ou tudo é gravado, ou nada.
- **FR-008**: Cada descrição de item com produto criado DEVE ficar associada a esse produto, como as associações da 017.
- **FR-009**: A confirmação DEVE seguir o "Resultado do Registro" da 014, como na 017 (FR-006): uma falha sem resposta NÃO DEVE ser apresentada como sucesso, e um produto só DEVE ser apresentado como criado depois de gravado. Esta feature não acrescenta deduplicação de reenvio.
- **FR-010**: A sugestão de produtos parecidos e a criação de produtos DEVEM considerar só a família atual, determinada pela sessão.
- **FR-011**: Esta feature NÃO DEVE consultar base externa de produtos, ler o XML da NFC-e, associar por mercado + código interno nem mesclar produtos já existentes.
- **FR-012**: Linhas do rascunho com a mesma descrição marcadas para cadastro DEVEM criar um único produto, associado a todas elas.

### Key Entities

- **Linha do rascunho** (Feature 017): ganha a marcação de cadastro automático, com nome, categoria e unidade sugeridos e editáveis, e a lista de produtos parecidos.
- **Produto** (Features 011 e 019): criado na confirmação, com os mesmos campos e regras do cadastro manual.
- **Associação de descrição** (Feature 017): criada também para os itens com produto criado automaticamente.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Num cupom em que todos os itens têm unidade equivalente e categoria sugerida, a primeira importação é confirmada sem nenhum cadastro manual: só conferência e confirmação. A parcela de itens com categoria sugerida na primeira importação depende da fonte definida no Grill, e este critério é alinhado a ela depois do Grill.
- **SC-002**: Nenhum produto, compra ou associação existe depois de um cancelamento ou de uma confirmação que falhou.
- **SC-003**: 100% dos produtos criados pela importação têm nome, unidade e categoria válidos pelas regras da 011 e da 019.
- **SC-004**: Nenhum produto de outra família aparece como parecido.
- **SC-005**: O fluxo completo de revisão com itens marcados é executável no celular a partir de 360 px, sem rolagem horizontal.

## Assumptions

- As Features 011, 014, 017 e 019 estão em `develop` e fornecem catálogo, registro de compra, importação do cupom e lista padronizada de categorias.
- A criação de produto à mão na revisão (017, US4) continua existindo; esta feature muda o ponto de partida dos itens sem associação.
- A comparação de nomes roda sobre os produtos da família, que são poucos (centenas), sem índice ou serviço novo.
