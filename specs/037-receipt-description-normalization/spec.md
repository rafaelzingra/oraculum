# Feature Specification: Receipt Description Normalization

**Feature Branch**: `spec/037-receipt-description-normalization`

**Created**: 2026-12-14

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 037 do Product Vision: ao importar um cupom, os itens que a 036 não reconheceu recebem, numa única consulta a um modelo de IA, um nome genérico e uma categoria; se o nome é de um produto da família, o item vem ligado a ele.

## Contexto e Limites

A descrição da NFC-e é abreviada e traz marca e tamanho ("L TOSC SADIA"). O nome sugerido pela 034 repete esse texto, e a 036 não liga uma descrição abreviada ao produto genérico ("Linguiça toscana") quando não há GTIN. Esta feature acrescenta uma etapa automática no rascunho: um modelo de IA (Gemini Flash, free tier) devolve nome e categoria para os itens sem ligação. É sugestão, revisada na tela de revisão (034/035), nunca grava nada sem a confirmação única.

### Decisões de Escopo

- **Quando e quanto** (Q1, Q2): no rascunho, uma chamada por cupom, só com as descrições distintas dos itens sem produto sugerido pela 036 (até 100).
- **O que vai para a IA** (Q3): descrições desses itens e nome e categoria dos produtos da família. Nunca CPF, valores, quantidades, estabelecimento, datas, GTIN ou dados de pessoas.
- **Resposta** (Q4): nome genérico e categoria da lista padronizada da 019 por descrição. Resposta inválida em um item descarta só esse item.
- **Ligação** (Q5): nome igual (sem maiúsculas, acentos e espaços repetidos) ao de um produto da família liga o item a ele, com o selo "Suggested by AI". Nome sem produto igual vira o nome do produto novo da 034, com o mesmo selo.
- **Falha** (Q6): sem chave, erro, demora (mais de 8 s) ou resposta inválida: o rascunho sai exatamente como na 036.
- Fora de escopo, como no Product Vision: renomear ou mesclar produtos existentes, normalização fora da importação, base externa de códigos, conversa com a IA, foto ou OCR, provedor pago, ajuste do modelo com dados da família.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Nome genérico em vez da descrição do cupom (Priority: P1)

Como usuário da família, quero que "L TOSC SADIA" chegue na revisão como "Linguiça toscana", com categoria, sem eu digitar.

**Independent Test**: com a SEFAZ e a IA simuladas, um cupom com itens sem ligação.

**Acceptance Scenarios**:

1. **Given** um item sem ligação da 036 e a IA devolvendo "Linguiça toscana" e "meat_seafood", **When** a revisão abre, **Then** o produto novo vem com esse nome e essa categoria, com o selo "Suggested by AI".
2. **Given** a IA devolvendo categoria fora da lista, **Then** o nome da IA vale e a categoria segue a regra da 034.
3. **Given** itens ligados pela 036 (descrição, GTIN, semelhança), **Then** eles não vão para a IA.
4. **Given** duas linhas com a mesma descrição, **Then** a descrição vai uma vez e ambas usam o mesmo resultado.

### User Story 2 - Liga ao produto existente (Priority: P1)

Como usuário, quero que "QJO COALHO TIROLEZ KG" venha ligado a "Queijo coalho", que já cadastrei.

**Acceptance Scenarios**:

1. **Given** o produto "Queijo coalho" e a IA devolvendo "queijo coalho", **When** a revisão abre, **Then** o item vem ligado a "Queijo coalho", com o selo "Suggested by AI".
2. **Given** a pessoa troca o produto ou escolhe "Create new product...", **Then** vale a escolha e o selo some.
3. **Given** dois nomes da IA iguais para produtos que não existem, **Then** há um só produto novo (regra de nomes únicos da 036).

### User Story 3 - A importação nunca depende da IA (Priority: P1)

Como usuário, quero importar o cupom mesmo se a IA falhar.

**Acceptance Scenarios**:

1. **Given** sem chave configurada, **Then** nenhuma chamada é feita e o rascunho é igual ao da 036.
2. **Given** erro, limite de uso excedido, mais de 8 s ou resposta que não é o formato esperado, **Then** o rascunho sai como na 036, sem mensagem de erro.
3. **Given** a confirmação, **Then** descrição e GTIN ficam associados ao produto escolhido (036) e a próxima importação não consulta a IA para eles.

### Edge Cases

- Nome da IA com menos de 2 ou mais de 50 caracteres, ou vazio: descartado (item como na 036).
- Texto da descrição tentando instruir o modelo: a saída é só dados validados (nome e categoria), nada é executado.
- Mais de 100 descrições sem ligação: as 100 primeiras vão; as demais seguem como na 036.
- Cupom sem item pendente: nenhuma chamada.

## Interface

- **Tela de referência**: revisão do cupom da 017/034/035/036; sem mock. Segue `docs/ui-guidelines.md`.
- **Ações principais**: confirmar; trocar o produto ou editar nome e categoria do produto novo, inclusive em lote (035).
- **Estados**: selo "Suggested by AI" no cartão do item ligado e no produto novo com nome da IA; some quando a pessoa troca o produto ou edita o nome.
- **Celular**: a partir de 360 px, selo quebra linha, sem rolagem horizontal.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O rascunho DEVE consultar a IA uma vez por cupom, só para as descrições sem produto sugerido pela 036.
- **FR-002**: A consulta NÃO DEVE conter CPF, valores, quantidades, estabelecimento, datas, GTIN nem dados de pessoas; só descrições e nome e categoria dos produtos da família.
- **FR-003**: O nome e a categoria devolvidos DEVEM ser validados no servidor (nome de 2 a 50 caracteres, categoria da lista da 019); o inválido é descartado.
- **FR-004**: Nome da IA igual ao de produto da família DEVE ligar o item a ele; caso contrário DEVE ser o nome do produto novo.
- **FR-005**: Falha, demora, ausência de chave ou resposta inválida DEVEM manter o rascunho como na 036, sem bloquear.
- **FR-006**: A chave da API NÃO DEVE estar no código nem em logs; descrições e respostas da IA NÃO DEVEM ser registradas em log.
- **FR-007**: Nada DEVE ser gravado sem a confirmação única da 034; nenhum nome repetido (036).
- **FR-008**: A feature NÃO DEVE usar provedor pago nem consultar base externa de códigos.

### Key Entities

- **Sugestão da IA**: nome genérico e categoria por descrição, só no rascunho; não é persistida.
- **Origem "ai"**: nova origem de ligação, ao lado de descrição, GTIN, semelhança e nome igual.

## Success Criteria *(mandatory)*

- **SC-001**: Sem chave ou com a IA indisponível, o rascunho é idêntico ao da 036 em 100% dos casos.
- **SC-002**: Um cupom envia no máximo uma chamada à IA.
- **SC-003**: Nenhum item ligado pela 036 aparece na consulta à IA.
- **SC-004**: O fluxo roda a 360 px, sem rolagem horizontal.

## Assumptions

- As Features 017, 019, 034, 035 e 036 estão em `develop`.
- O Rafael aceitou, em 2026-12-13, que o free tier permita ao Google usar as entradas (Product Vision).
- A chave do Google AI Studio é fornecida pelo Rafael fora do repositório; sem ela a feature fica desligada e tudo o mais funciona.
