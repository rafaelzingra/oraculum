# Feature Specification: Pantry Cleanup

**Feature Branch**: `spec/040-pantry-cleanup`

**Created**: 2026-12-14

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 040 do Product Vision: a pessoa remove produtos da despensa estimada (026) com opção de desfazer, e o produto sem estoque que passa de três vezes o seu intervalo de recompra sai sozinho. A compra seguinte traz o produto de volta.

## Contexto e Limites

A despensa (026) lista todo produto já comprado, então só cresce: o que acabou e não será comprado de novo fica como "sem estoque" para sempre, e cupons antigos importados trazem itens fora da rotina. Esta feature só **esconde** o produto: catálogo, compras e ajustes ("Ran out", "Still have") não mudam.

### Decisões de Escopo

- **Remover** (Q1): ação "Remove" no menu "More" de cada cartão, com aviso "Removed <nome>" e botão "Undo" logo em seguida. Sem gesto de deslizar nesta feature (o menu é o padrão já usado na lista de compras).
- **Sumir sozinho** (Q2): produto cujo status é "sem estoque" e que passou de 3 vezes o seu intervalo de recompra (o da 026; 90 dias quando só há uma compra) sem ser comprado. Múltiplo fixo.
- **Volta sozinho** (Q3): uma compra do produto **registrada depois da remoção** (pelo momento do registro, não pela data da compra) o traz de volta, inclusive pelo cupom, mesmo com data antiga; se a compra for antiga demais, a regra automática o esconde de novo.
- **Onde vale** (Q4): produto fora da despensa não aparece na lista da despensa, nas sugestões (027) nem entra nas receitas (033), nos contadores nem em "Showing M of N".
- Fora de escopo, como no Product Vision: excluir produto do catálogo ou compras, tela de removidos para restaurar, prazo configurável, regra por número de compras.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Remover um produto da despensa (Priority: P1)

Como usuário, quero tirar da despensa um produto que não vou mais comprar.

**Independent Test**: despensa com produtos e compras reais ou simuladas.

**Acceptance Scenarios**:

1. **Given** um produto na despensa (inclusive comprado hoje ou com compra de data futura), **When** escolho "Remove" no menu "More", **Then** ele some da lista e dos contadores e aparece "Removed <nome>" com "Undo".
2. **Given** o aviso visível, **When** toco "Undo", **Then** o produto volta, com o mesmo status e ajuste de antes.
3. **Given** a remoção, **Then** o produto continua no catálogo e suas compras no histórico.
4. **Given** falha ao remover ou ao desfazer, **Then** a lista não muda e a mensagem de erro aparece.
5. **Given** um produto removido, **Then** ele não é sugerido na lista de compras (027) nem conta como disponível nas receitas (033).

### User Story 2 - Sumir sozinho quando esquecido (Priority: P1)

Como usuário, quero que o que acabou há muito tempo saia da despensa sem eu fazer nada.

**Acceptance Scenarios**:

1. **Given** um produto com uma só compra há 91 dias, **Then** não aparece (30 x 3 = 90). Aos 90 dias ainda aparece.
2. **Given** um produto comprado a cada 10 dias, última compra há 31 dias, **Then** não aparece; há 30 dias aparece.
3. **Given** um produto "sem estoque" há menos que isso, **Then** continua visível; produto "em estoque" ou "acabando" nunca some pela regra.
4. **Given** "Still have" ativo, **Then** a contagem parte do dia do ajuste (como na 026).

### User Story 3 - Volta quando comprado de novo (Priority: P1)

Como usuário, quero que o produto reapareça sozinho quando eu comprá-lo.

**Acceptance Scenarios**:

1. **Given** um produto removido ou escondido pela regra, **When** uma compra dele é registrada ou um cupom é confirmado com data de hoje, **Then** ele volta à despensa como "em estoque".
2. **Given** removido hoje, **When** um cupom com data antiga é confirmado depois, **Then** ele volta; se estiver sem estoque além de 3 intervalos, a regra automática o esconde de novo.
3. **Given** uma compra registrada antes da remoção, **Then** ele continua fora.
4. **Given** removido e depois comprado, **Then** uma nova remoção vale de novo.

### Edge Cases

- Remover produto de outra família, inexistente ou sem compra: 404.
- Remover dois produtos seguidos: o aviso mostra o último; o primeiro continua removido e só se desfaz de novo pela compra.
- Despensa que fica vazia depois de remover: estado vazio da 026.
- Remover produto já escondido (outra aba): sucesso sem efeito.

## Interface

- **Tela de referência**: `docs/ui/mocks/pantry.png`; a tela atual da 026 ganha o botão "More" com "Remove" e o aviso com "Undo". Segue `docs/ui-guidelines.md`.
- **Estados**: aviso "Removed <nome>" com "Undo", visível por 8 segundos ou até a próxima ação; erro na remoção ou no desfazer no próprio cartão ou aviso.
- **Celular**: a partir de 360 px, alvos de 44 px, menu e aviso sem rolagem horizontal; aviso acima da barra inferior.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A pessoa DEVE poder remover da despensa qualquer produto listado, e desfazer logo em seguida.
- **FR-002**: Produto "sem estoque" que passou de 3 vezes o seu intervalo de recompra sem compra DEVE sair da despensa.
- **FR-003**: Compra do produto registrada depois da remoção DEVE trazê-lo de volta, qualquer que seja a data da compra; também ao esconder pela regra, a compra seguinte o traz.
- **FR-004**: Produto fora da despensa NÃO DEVE aparecer na despensa, nas sugestões (027) nem contar nas receitas (033).
- **FR-005**: Catálogo, compras, ajustes e dispensas de sugestão NÃO DEVEM ser alterados nem apagados.
- **FR-006**: As operações DEVEM respeitar a família da sessão e não revelar produtos de outra família.

### Key Entities

- **Remoção da despensa**: produto e instante da remoção (um por produto). Não é exclusão; a visibilidade é derivada das compras (026).

## Success Criteria *(mandatory)*

- **SC-001**: Produto removido ou escondido não aparece em nenhuma das três telas/consultas (despensa, sugestões, receitas).
- **SC-002**: A listagem continua com número constante de consultas SQL (SC-003 da 026).
- **SC-003**: O fluxo roda a 360 px, sem rolagem horizontal.

## Assumptions

- As Features 026, 027 e 033 estão em `develop`; a migration desta feature é a V9 (a develop tem até a V8).
- A visibilidade é calculada no servidor, com o mesmo `Clock` (America/Sao_Paulo) da 026.
