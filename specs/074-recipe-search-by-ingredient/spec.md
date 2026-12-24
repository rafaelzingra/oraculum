# Feature Specification: Recipe Search by Ingredient

**Feature Branch**: `spec/074-recipe-search-by-ingredient`

**Created**: 2026-12-24

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 074 do Product Vision: a busca de Receitas acha pelo nome da receita ou por qualquer ingrediente.

## Contexto e Limites

Hoje a busca olha só o nome da receita, no navegador, entre as receitas que a API devolve, e a API só devolve as que têm algum ingrediente na despensa (033). Buscar "leite" não acha nada, embora 10 das 30 receitas do catálogo levem leite ou creme de leite (conferido em 2026-12-24). Depende de 033, 039, 071 e 073 (concluídas).

Fora de escopo, como no Product Vision: receitas novas ou da internet; buscar no modo de preparo; excluir ingrediente; sinônimos; traduzir o catálogo; mudar os filtros, os cartões da 071 ou a regra do que está disponível na despensa.

### Decisões de Escopo (Grill)

- A busca passa a ser feita pela API (`?q=`), com o catálogo inteiro (Q1, Q2).
- Casa pelo começo da palavra, todas as palavras, ordem em dois grupos, sem alias (Q3, Q4).
- Busca vale também com a despensa vazia (Q5); contagens e "Mostrando" seguem o resultado (Q6).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Achar receita pelo ingrediente (Priority: P1)

Como pessoa da família, quero digitar "leite" e ver as receitas que levam leite, para decidir o que cozinhar a partir do que quero usar.

**Independent Test**: em Receitas, digitar "leite" e conferir as receitas com leite no nome e as com leite como ingrediente, sem repetição, e o texto "Leva ..." nas do segundo grupo.

**Acceptance Scenarios**:

1. **Given** busca "leite", **Then** aparecem as receitas com "leite" no nome e, depois delas, as que levam um ingrediente com "leite" no nome; nenhuma repetida; dentro de cada grupo vale a ordem de hoje.
2. **Given** receita achada só pelo ingrediente, **Then** o cartão mostra "Leva creme de leite" (en: "Has ..."), com o nome do primeiro ingrediente que casou; receita achada pelo nome não mostra essa linha.
3. **Given** texto na busca, **Then** a busca vale para o catálogo inteiro, inclusive receitas sem nenhum ingrediente na despensa, e o cartão continua dizendo quanto falta e a janela, os ingredientes com "tem"/"falta".
4. **Given** busca vazia, **Then** a tela e a resposta da API são as de hoje, sem o campo novo no JSON; com despensa vazia, só a caixa e o aviso de despensa vazia aparecem, e filtros e "Mostrando" voltam com texto ou sugestões.
5. **Given** "LEI", "lei" ou "leitê", **Then** o resultado é o de "leite" por começo de palavra; "ovo" não acha "novo" (trecho no meio da palavra não conta).
6. **Given** mais de uma palavra, **Then** cada palavra precisa casar (no nome ou em algum ingrediente da mesma receita).
7. **Given** a busca com filtro ativo, **Then** o filtro continua valendo junto, e o número de cada filtro e o "Mostrando X de Y" acompanham o resultado da busca.
8. **Given** família com a despensa vazia, **Then** a caixa de busca aparece e acha receitas do catálogo.
9. **Given** busca sem resultado, **Then** aparece "Nenhuma receita encontrada.".
10. **Given** o texto muda enquanto a pessoa digita, **Then** o resultado atualiza 300 ms após a última tecla e uma resposta antiga nunca sobrescreve a mais nova (o teste atrasa a primeira resposta e confere que vale a última busca).

### Edge Cases

- Ingredientes básicos (sal, óleo) também contam na busca.
- Pontuação e espaços sobrando são ignorados; só pontuação equivale a busca vazia.
- Erro da API na busca mostra a mensagem de erro e mantém a caixa; apagar o texto volta às sugestões.
- Trocar idioma, tema, filtro ou página funciona como hoje; a página volta à primeira ao mudar a busca (039).

## Interface

- **Tela de referência**: sem mock; mesma tela da 071 (`docs/ui-guidelines.md`). O rótulo da caixa passa a dizer que aceita receita ou ingrediente ("Buscar receita ou ingrediente" / "Search recipe or ingredient").
- **Cartão**: "Leva ..." é um `span` a mais dentro de `recipe-card-meta` (sem bloco novo, FR-006), com `font-size: .75rem` e cor discreta. Verificável em 360 px: sem rolagem horizontal e o nome da receita sem truncar além das duas linhas da 071.
- **PR**: prints em 360 px e 1440 px, nos dois temas: busca por "leite" e busca sem resultado.

## Requirements *(mandatory)*

- **FR-001**: A API aceita `q` e, com `q`, busca no catálogo inteiro pelo [Solutions](solutions.md#api).
- **FR-002**: A página usa a API com `q` não vazio (após normalizar) e as sugestões de hoje com a busca vazia.
- **FR-003**: Resultado em dois grupos (nome primeiro, ingrediente depois), sem repetição, ordem de hoje dentro de cada grupo.
- **FR-004**: Cartão mostra o ingrediente que casou quando a receita só casou por ele.
- **FR-005**: Filtros, contagens, "Mostrando" e paginação (20 por página) operam sobre o resultado da busca.
- **FR-006**: Sem mudança em receitas do catálogo, na regra de disponível, nos filtros e na estrutura dos cartões da 071.

## Success Criteria

- **SC-001**: buscar "leite" devolve as 10 receitas do catálogo que levam leite ou creme de leite, ou têm "leite" no nome, com despensa vazia, sem repetição.
- **SC-002**: nenhuma regressão: com a busca vazia a resposta (JSON sem o campo novo) e a tela são idênticas às de hoje.
- **SC-003**: nenhuma rolagem horizontal em 360 px, nos dois temas e idiomas.
