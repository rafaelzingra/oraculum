# Feature Specification: Receipt Bulk Registration

**Feature Branch**: `spec/035-receipt-bulk-registration`

**Created**: 2026-12-13

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 035 do Product Vision: na revisão do cupom (017/034), todo produto novo já vem com unidade e categoria preenchidas, e a correção pode ser feita em lote.

## Contexto e Limites

A 034 deixa a unidade vazia quando o código do cupom não está na equivalência da 017 (UN, KG, G, L, ML) e a categoria vazia quando não é identificada, e a confirmação exige o preenchimento item a item. Num cupom de 200 itens isso inviabiliza a importação. Esta feature troca o "vazio que bloqueia" por padrões que não bloqueiam e acrescenta correção em lote na mesma tela. Não muda o backend nem o contrato.

### Decisões de Escopo

- **Unidade sempre preenchida** (Grill Q1, Q2): código reconhecido (UN, UND, UNID, PC, PCT, CX, FD, DZ → unidade; KG, KGS → quilograma; G, GR → grama; L, LT, LTS → litro; ML → mililitro) usa a unidade equivalente; qualquer outro vira "unidade". Sem conversão: 1 DZ vira 1 unidade. A quantidade e o preço do cupom ficam preenchidos. A regra vale para todo o fluxo de revisão, inclusive produto existente e criação manual da 017: com código desconhecido e produto em "unidade", quantidade e preço são copiados e o aviso de unidade diferente não aparece.
- **Categoria sempre preenchida** (Grill Q3): a sugestão da 034 (produto parecido, dicionário) continua; sem sugestão, a categoria é "Other", identificada na tela como não identificada. Isso substitui a regra da 034 de categoria vazia.
- **Edição em lote** (Grill Q4, Q6, Q7): a pessoa seleciona produtos novos marcados para cadastro e aplica a mesma categoria ou unidade a todos de uma vez.
- **Filtro "Other"** (Grill Q5): mostra só os produtos novos cuja categoria está em "Other".
- **Meta**: confirmar um cupom de 200 itens sem nenhuma ação obrigatória por item.
- Fora de escopo, como no Product Vision: conversão de unidades, base externa ou código de barras, aprendizado ou IA, mudança nos parecidos da 034, edição em lote fora da revisão do cupom.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Confirmar sem preencher item a item (Priority: P1)

Como usuário da família, quero que todo produto novo do cupom já venha com unidade e categoria, para confirmar um cupom grande sem ação por item.

**Independent Test**: Importar (SEFAZ simulada) um cupom de 200 itens, com códigos como PCT, CX, LT e um código inventado, e descrições que o dicionário não identifica, numa família sem produtos. Confirmar sem tocar em nenhum item e conferir que a compra, os produtos e as associações foram gravados.

**Acceptance Scenarios**:

1. **Given** um item sem associação e com código "PCT", **When** a revisão abre, **Then** o produto novo vem com unidade "unidade" e quantidade e preço do cupom.
2. **Given** um código desconhecido (por exemplo "XYZ"), **When** a revisão abre, **Then** a unidade é "unidade", sem bloquear.
3. **Given** uma descrição que a 034 não identifica, **When** a revisão abre, **Then** a categoria é "Other", com o aviso "Category not identified", e a confirmação não é bloqueada.
4. **Given** uma descrição identificada, **When** a revisão abre, **Then** a categoria sugerida e o selo "Suggested category" da 034 continuam.
5. **Given** a revisão com 200 itens e nada alterado, **When** a pessoa confirma, **Then** a compra é gravada numa única confirmação, sem aviso de campos pendentes.

### User Story 2 - Corrigir categoria e unidade em lote (Priority: P1)

Como usuário, quero selecionar vários itens e aplicar a mesma categoria ou unidade, para corrigir o que ficou em "Other" ou com a unidade errada sem mexer item a item.

**Independent Test**: Numa revisão com itens em "Other", selecionar vários, escolher uma categoria e aplicar; repetir com unidade.

**Acceptance Scenarios**:

1. **Given** itens marcados para cadastro, **When** a pessoa seleciona três e aplica a categoria "Cleaning", **Then** os produtos novos dos três ficam em "Cleaning", o selo "Category not identified" some e os outros não mudam.
2. **Given** itens selecionados, **When** aplica a unidade "litro", **Then** os produtos novos ficam em litro; os itens cuja unidade do cupom não equivale ficam sem quantidade e preço, e a tela informa quantas linhas.
3. **Given** itens da mesma descrição (mesmo produto novo), **When** um deles é selecionado, **Then** a mudança vale para o produto novo do grupo, uma vez.
4. **Given** nada selecionado, **Then** "Apply to 0 selected items" fica desabilitado, e sem categoria nem unidade escolhida também.
5. **Given** "Select all shown", **Then** todos os itens visíveis marcados para cadastro são selecionados; "Clear selection" limpa.

### User Story 3 - Filtrar os itens em "Other" (Priority: P2)

Como usuário, quero ver só os itens que ficaram em "Other", para revisá-los em sequência.

**Acceptance Scenarios**:

1. **Given** itens em categorias variadas, **When** liga "Show only items in Other", **Then** só os produtos novos em "Other" aparecem, com "Showing M of N items"; os escondidos continuam na compra.
2. **Given** o filtro ligado e uma categoria aplicada em lote, **Then** os itens corrigidos saem da vista.
3. **Given** o filtro, **When** liga ou desliga, **Then** a seleção é limpa (Grill Q7).

### Edge Cases

- **Contadores**: na seleção e em "Apply to N selected items", "item" é um produto novo (um grupo de descrição); em "Showing M of N items" e "N lines need quantity and price." é uma linha do cupom. Os rótulos da tela dizem qual.
- Item pesável com código desconhecido entra como "unidade" com os valores do cupom, sem aviso; a pessoa corrige a unidade (em lote) e confere a quantidade.
- Produto automático desmarcado (associado a um produto existente) não entra na seleção nem no filtro.
- Lote com unidade diferente da do cupom: quantidade e preço esvaziam (regra da 017); ao tentar confirmar, a validação da 017 destaca os campos vazios (sem destaque novo).
- Cupom sem produtos novos: a barra de lote e o filtro não aparecem.
- Produto novo criado à mão (017) não entra no lote.
- Filtro ligado sem itens em "Other": mensagem "No items in Other." e a confirmação segue possível.

## Interface

- **Tela de referência**: revisão do cupom da 017/034; sem mock. Segue `docs/ui-guidelines.md`.
- **Ações principais**: confirmar; selecionar, escolher categoria ou unidade e aplicar; filtrar "Other".
- **Estados**: sem itens marcados, a barra de lote não aparece; "Apply" desabilitado sem seleção; textos e avisos em inglês.
- **Celular**: a partir de 360 px, barra de lote em uma coluna, controles de 44 px, sem rolagem horizontal, acima da confirmação fixa da 021.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE inferir a unidade de todo produto novo do código do item, pela tabela da Spec; código não reconhecido DEVE resultar em "unidade", sem bloquear a confirmação.
- **FR-002**: Quantidade e preço do cupom DEVEM vir preenchidos quando a unidade inferida é a do produto novo, inclusive no fallback.
- **FR-003**: Sem sugestão da 034, a categoria do produto novo DEVE ser "Other", sem bloquear a confirmação, e a tela DEVE identificá-la como não identificada enquanto continuar "Other".
- **FR-004**: A sugestão da 034 (parecido, dicionário, selo) NÃO DEVE mudar quando há sugestão.
- **FR-005**: A pessoa DEVE poder selecionar produtos novos marcados para cadastro (um por grupo de descrição) e aplicar a mesma categoria e/ou unidade a todos de uma vez, com ação explícita.
- **FR-006**: A edição em lote DEVE reaproveitar a regra de unidade da 017 (quantidade e preço esvaziam quando a unidade difere) e informar quantos itens ficaram sem quantidade e preço.
- **FR-007**: A pessoa DEVE poder filtrar os produtos novos em "Other"; itens escondidos DEVEM continuar na compra, e a seleção DEVE ser limpa ao mudar o filtro e depois de aplicar.
- **FR-008**: Nenhuma compra DEVE ser criada sem a confirmação única da 034; a gravação continua atômica.
- **FR-009**: Esta feature NÃO DEVE converter unidades, consultar base externa, usar IA, mudar os parecidos da 034 nem alterar backend ou contrato.

### Key Entities

- **Produto automático** (034): passa a ter categoria e unidade sempre preenchidas.
- **Código de unidade do cupom**: texto do item da NFC-e, mapeado pela tabela única.

## Success Criteria *(mandatory)*

- **SC-001**: Um cupom de 200 itens, com códigos de unidade e descrições variados, é confirmado sem nenhuma ação por item.
- **SC-002**: Aplicar uma categoria a 50 produtos novos selecionados exige uma seleção e um toque em "Apply".
- **SC-003**: 100% dos produtos criados têm nome, unidade e categoria válidos pela 011 e 019.
- **SC-004**: O fluxo roda a 360 px, sem rolagem horizontal.

## Assumptions

- As Features 011, 017, 019, 021 e 034 estão em `develop`.
- "Other" é a categoria padrão da 019 e pode ser corrigida depois pela edição da 019.
- Todos os itens da revisão ficam renderizados; sem paginação.
