# Feature Specification: Compact Recipes

**Feature Branch**: `spec/071-compact-recipes`

**Created**: 2026-12-24

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 071 do Product Vision: Receitas com cartões compactos como os do Painel, receita aberta numa janela e filtros numa linha.

## Contexto e Limites

Em Receitas (033), cada receita é um cartão de 166 px com um botão "Mostrar detalhes" de linha inteira; em 360 × 740 só uma receita aparece inteira. Depende de 033, 039, 053, 065 e 069.

Fora de escopo, como no Product Vision: receitas novas, fotos, favoritos; mudar a sugestão, os filtros, a busca, a ordem ou a paginação; mudar o conteúdo da receita.

### Decisões de Escopo (Grill)

- A receita abre numa janela (Q1); emoji por tipo de prato, no frontend (Q2).
- Colunas e textos em Q3 e Q5; filtros em Q6.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver várias receitas de uma vez (Priority: P1)

Como pessoa da família, quero ver as receitas em cartões pequenos, para escolher sem rolar muito.

**Independent Test**: abrir Receitas em 360 × 740 com 12 receitas e contar os cartões inteiros.

**Acceptance Scenarios**:

1. **Given** 360 × 740, **Then** pelo menos 4 receitas aparecem inteiras sem rolar, em duas colunas.
2. **Given** o computador, **Then** a grade tem três colunas de 640 a 1023 px e quatro a partir de 1024 px.
3. **Given** um cartão, **Then** mostra o emoji pequeno ao lado do nome e, embaixo, "10 min · fácil" e "Você tem tudo" ou "Falta 1" / "Faltam 2", em texto, sem depender da cor.
4. **Given** um nome longo, **Then** ocupa até duas linhas, sem quebrar palavra no meio e sem estourar o cartão.
5. **Given** os filtros, **Then** ficam numa linha que rola para os lados quando não cabe, com o selecionado visível, e a página não rola para os lados.

### User Story 2 - Abrir uma receita (Priority: P1)

**Acceptance Scenarios**:

1. **Given** um cartão, **When** toco em qualquer ponto dele (ou uso Enter ou Espaço), **Then** abre uma janela com o nome completo, tempo e dificuldade, o que falta, porções, ingredientes (com Tem, Falta ou Básico) e modo de preparo; a grade não se mexe.
2. **Given** a janela aberta, **When** toco no "✕", fora dela ou aperto Esc, **Then** fecha e o foco volta ao cartão.
3. **Given** o botão "Mostrar detalhes", **Then** ele não existe mais.
4. **Given** leitor de tela, **Then** o cartão é um botão cujo nome acessível traz o nome da receita, o tempo e o que falta.

### Edge Cases

- Busca ou filtro sem resultado, lista vazia, erro e paginação: iguais aos de hoje (033).
- Troca de idioma e de tema atualiza a tela; a janela aberta acompanha o idioma.
- Receita sem emoji mapeado usa 🍽️.

## Interface

- **Tela de referência**: sem mock; seguir os cartões do Painel (065) e `docs/ui-guidelines.md`.
- Alvos de toque de pelo menos 44 px (o cartão inteiro, os filtros e o "✕").
- **PR**: prints de antes e depois em 360 px e 1440 px, nos dois temas, com nomes longos e uma receita aberta.

## Requirements *(mandatory)*

- **FR-001**: Grade de cartões compactos (2, 3 e 4 colunas, Q3), cartão inteiro tocável.
- **FR-002**: Cartão com emoji, nome (até duas linhas), "tempo · dificuldade" e o que falta em texto.
- **FR-003**: Receita aberta numa janela, com o mesmo conteúdo de hoje; sem "Mostrar detalhes".
- **FR-004**: Filtros numa linha com rolagem horizontal própria, reaproveitando o padrão da 069.
- **FR-005**: Só frontend; sem mudança de API, banco, catálogo ou regra de sugestão.

## Success Criteria

- **SC-001**: em 360 × 740, pelo menos 4 cartões de receita inteiros sem rolar (medido com `boundingBox` em Playwright; hoje, 1).
- **SC-002**: nenhuma rolagem horizontal da página em 360, 768 e 1440 px, nos dois temas e idiomas.
