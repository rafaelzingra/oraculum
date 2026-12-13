# Feature Specification: Receipt Product Matching

**Feature Branch**: `spec/036-receipt-product-matching`

**Created**: 2026-12-13

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 036 do Product Vision: ao importar um cupom, itens que já existem no catálogo da família vêm ligados ao produto certo (descrição já associada, GTIN ou semelhança alta), sem duplicar nomes.

## Contexto e Limites

Hoje o cupom só reconhece a descrição exata já associada (017). Qualquer outra descrição vira produto novo (034/035), e a sugestão de parecidos passa despercebida num cupom de 200 itens. O catálogo acumula "Leite integral" repetido e despensa, sugestões e insights contam o mesmo produto em pedaços. Esta feature liga o item ao produto existente antes de a revisão abrir e impede nomes repetidos na confirmação.

### Decisões de Escopo

- **Ordem do reconhecimento** (Grill Q1): descrição já associada (017), depois GTIN, depois semelhança alta. A primeira que acertar vale.
- **GTIN** (Q2, Q3): o código exibido no cupom conta só se for um GTIN válido (8, 12, 13 ou 14 dígitos, dígito verificador correto, 8 e 13 dígitos fora do prefixo 2). Vários GTINs podem apontar para o mesmo produto; um GTIN nunca cria produto sozinho.
- **Semelhança alta** (Q4, Q5): todas as palavras que contam do nome de um produto da família aparecem na descrição, e esse é o único produto da família nessa condição. Ambíguo (2 ou mais) ou parcial: o item segue como na 034/035 (produto novo com parecidos).
- **Revisão** (Q7): item ligado automaticamente vem com selo da origem e pode ser trocado como na 017.
- **Gravação** (Q8): na confirmação, descrição e GTIN do item ficam associados ao produto escolhido, por família.
- **Nomes únicos** (Q6): a confirmação não cria produto com nome igual ao de outro da família nem a outro do mesmo cupom.
- Fora de escopo, como no Product Vision: base externa de códigos, XML da NFC-e, código interno do mercado que não é GTIN válido, mescla de produtos já duplicados, mudança no cadastro manual (011/019), entre famílias, IA, busca aproximada, serviços pagos.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Itens conhecidos vêm ligados (Priority: P1)

Como usuário da família, quero que itens de produtos que já tenho venham ligados a eles, mesmo de outro mercado ou com outra descrição.

**Independent Test**: com a SEFAZ simulada, um produto existente com GTIN associado e um cupom de outro mercado com descrição diferente e o mesmo GTIN.

**Acceptance Scenarios**:

1. **Given** uma descrição já associada a um produto, **When** a revisão abre, **Then** o item vem ligado a ele (como na 017).
2. **Given** um GTIN já associado ao produto "Leite integral" e uma descrição nova, **When** a revisão abre, **Then** o item vem ligado a "Leite integral" com o selo "Matched by barcode".
3. **Given** um código que não é GTIN válido (dígito verificador errado, prefixo 2, tamanho fora dos permitidos), **When** a revisão abre, **Then** o código é ignorado e o item segue pela descrição e pela semelhança.
4. **Given** a descrição e o GTIN apontando para produtos diferentes, **Then** vale a descrição.
5. **Given** um GTIN sem associação e sem semelhança, **Then** o item vira produto novo, como na 035.

### User Story 2 - Semelhança alta liga ao produto único (Priority: P1)

Como usuário, quero que "LEITE INTEG PIRAC 1L" seja ligado a "Leite integral" sem eu escolher.

**Acceptance Scenarios**:

1. **Given** o produto "Leite integral" e a descrição "LEITE INTEG PIRAC 1L", **When** a revisão abre, **Then** o item vem ligado, com o selo "Matched by similar name".
2. **Given** "Arroz" e "Arroz integral" na família e a descrição "ARROZ INTEGRAL TIO JOAO 5KG", **Then** não há ligação (dois candidatos), e o item vira produto novo com parecidos.
3. **Given** "Leite integral" e "Leite desnatado" e a descrição "LEITE INTEGRAL DESNATADO 1L", **Then** não há ligação (dois candidatos), e o item vira produto novo com parecidos.
4. **Given** "Arroz integral" e a descrição "ARROZ TIO JOAO 5KG", **Then** não há ligação (falta "integral").
5. Marca, tamanho e embalagem na descrição não impedem a ligação.

### User Story 3 - Ver, trocar e guardar a ligação (Priority: P1)

Como usuário, quero ver como cada item foi ligado, trocar se estiver errado e que a próxima compra já venha certa.

**Acceptance Scenarios**:

1. **Given** itens ligados automaticamente, **Then** cada um mostra o selo da origem ("Product from a previous import", "Matched by barcode" ou "Matched by similar name").
2. **Given** um item ligado por semelhança, **When** a pessoa troca o produto ou escolhe "Create new product...", **Then** vale a escolha, e o selo some.
3. **Given** a confirmação, **Then** descrição e GTIN válido de cada item ficam associados ao produto escolhido, e a próxima importação traz o mesmo produto sem depender da semelhança.
4. **Given** um GTIN já associado a outro produto, **When** a pessoa confirma com outro produto, **Then** o GTIN passa a apontar para o novo; um produto pode ter vários GTINs.

### User Story 4 - Sem nomes repetidos (Priority: P1)

Como usuário, quero que a importação nunca crie dois produtos com o mesmo nome.

**Acceptance Scenarios**:

1. **Given** um grupo cujo nome sugerido é igual ao de um produto da família (ignorando maiúsculas, acentos e espaços), **When** a revisão abre, **Then** o grupo vem ligado a esse produto, com o selo "Same name as existing product".
2. **Given** dois grupos com o mesmo nome sugerido, **Then** o segundo usa o produto novo do primeiro.
3. **Given** a pessoa editar o nome de um produto novo para um nome já usado, **When** confirma, **Then** o campo fica destacado com "A product named this already exists.", e a compra não é gravada.
4. **Given** um envio direto à API com nome repetido, **Then** a compra é recusada por inteiro, sem gravar nada.

### Edge Cases

- Produto sem palavras que contam no nome (por exemplo "7 Up") nunca é ligado por semelhança; só por descrição, GTIN ou nome igual.
- Item sem código ou com código ilegível: sem GTIN, nenhum erro; a leitura do cupom não falha por causa do código.
- Linhas com a mesma descrição formam um grupo (034); vale a primeira ligação encontrada.
- Produto ligado excluído antes de confirmar: a 017 já recusa a compra por referência indisponível.
- Cupom sem nenhum item reconhecido: igual à 035.

## Interface

- **Tela de referência**: revisão do cupom da 017/034/035; sem mock. Segue `docs/ui-guidelines.md`.
- **Ações principais**: confirmar; trocar o produto de um item ligado.
- **Estados**: selos em inglês no cartão do item; erro de nome repetido no campo de nome do produto novo.
- **Celular**: a partir de 360 px, selo quebra linha, sem rolagem horizontal.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O rascunho DEVE ligar cada item a um produto da família pela ordem descrição, GTIN, semelhança alta, e informar a origem.
- **FR-002**: Só código com formato e dígito verificador de GTIN válidos, fora do prefixo 2 (8 e 13 dígitos), DEVE contar como GTIN.
- **FR-003**: A ligação por semelhança DEVE acontecer só quando houver exatamente um produto com todas as palavras do nome presentes na descrição.
- **FR-004**: A pessoa DEVE poder trocar qualquer ligação automática antes de confirmar; nenhuma compra é criada sem a confirmação única da 034.
- **FR-005**: A confirmação DEVE associar descrição e GTIN válido de cada item ao produto escolhido, na mesma transação da compra, por família.
- **FR-006**: A confirmação NÃO DEVE criar produto com nome igual (sem diferenciar maiúsculas, acentos e espaços) ao de produto da família ou de outro produto novo do mesmo cupom; a recusa DEVE desfazer tudo.
- **FR-007**: O cupom DEVE continuar sendo lido se o código do item faltar ou for ilegível.
- **FR-008**: Todas as associações DEVEM ser isoladas por família.
- **FR-009**: Esta feature NÃO DEVE consultar base externa, usar IA ou busca aproximada, nem mudar o cadastro manual do catálogo.

### Key Entities

- **Associação por GTIN**: GTIN (normalizado em 14 dígitos) ligado a um produto da família; vários por produto, um produto por GTIN.
- **Origem da ligação**: descrição, GTIN, semelhança ou nome igual, mostrada na revisão.

## Success Criteria *(mandatory)*

- **SC-001**: Um item cujo GTIN já foi associado vem ligado em 100% das importações seguintes, de qualquer mercado.
- **SC-002**: Importar o mesmo cupom duas vezes (com a primeira confirmada) não cria nenhum produto novo na segunda.
- **SC-003**: Nenhuma confirmação deixa dois produtos de mesmo nome (normalizado) na família a partir da importação.
- **SC-004**: O fluxo roda a 360 px, sem rolagem horizontal.

## Assumptions

- As Features 011, 017, 019, 034 e 035 estão em `develop`.
- A página da SEFAZ-SP exibe o código do item em `span.RCod`, como na fixture de testes da 017.
- Produtos já duplicados no catálogo continuam como estão; a 036 só impede novos.
