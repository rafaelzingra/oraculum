# Feature Specification: Recipe Suggestions

**Feature Branch**: `spec/033-recipe-suggestions`

**Created**: 2026-12-13

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 033 do Product Vision: sugestões de receitas a partir da despensa estimada, indicando ingredientes faltantes.

## Contexto e Limites

A família sabe o que tem em casa (026) mas não o que cozinhar com isso. Esta feature mostra receitas de um catálogo fixo do projeto, cruzadas com a despensa estimada, indicando o que falta. É só leitura.

### Decisões de Escopo

- **Catálogo curado no repositório** (Grill Q1); sem API externa, sem custo.
- **Casamento por apelidos** de ingrediente contra o nome do produto (Q3); `in_stock` e `running_low` contam como disponível (Q4); básicos nunca faltam (Q5).
- Fora de escopo, como no Product Vision: cadastro de receitas pelo usuário, planejamento semanal, serviços pagos. Também fora: favoritos, fotos e adicionar faltantes à lista (Q7).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Receitas possíveis com o que tenho (Priority: P1)

Como usuário da família, quero ver receitas que combinam com a despensa, indicando o que falta.

**Independent Test**: Com produtos e compras na despensa, abrir Recipes e conferir lista e faltantes.

**Acceptance Scenarios**:

1. **Given** produtos disponíveis que casam com uma receita, **When** abre Recipes, **Then** a receita aparece com tempo, dificuldade e "N missing" ou "You have everything".
2. **Given** uma receita com ingrediente sem produto casado ou `out_of_stock`, **Then** esse ingrediente é marcado faltante.
3. **Given** um ingrediente básico sem produto, **Then** não conta como faltante.
4. **Given** nenhum ingrediente não básico disponível, **Then** a receita não aparece.
5. **Given** várias receitas, **Then** a ordem é a do Grill Q6.

### User Story 2 - Filtros, busca e detalhe (Priority: P2)

Como usuário, quero filtrar e ver o modo de preparo.

**Acceptance Scenarios**:

1. **Given** a lista, **Then** as abas "All", "With what I have", "Missing ingredients" e "Quick" mostram suas contagens e filtram (Quick: até 30 min).
2. **Given** um texto na busca, **Then** só receitas cujo nome contém o texto (sem acento nem maiúsculas) aparecem.
3. **Given** um cartão, **When** o usuário o expande, **Then** vê os ingredientes (disponível ou faltante) e o modo de preparo.
4. **Given** filtro sem resultado, **Then** aparece "No recipes match." sem sugerir falha.

### Edge Cases

- Família sem produtos com compra: "Register purchases to get recipe suggestions."
- Despensa sem receita casada: "No recipes match your pantry yet."
- Falha ao carregar: mensagem de indisponibilidade, sem declarar "sem receitas"; sessão expirada segue o padrão existente.
- Todas as receitas marcadas como `out_of_stock` não aparecem (cai no caso acima).

## Interface

- **Telas de referência**: `docs/ui/mocks/recipes.png` e `recipes_suggestions.png`; segue `docs/ui-guidelines.md`. Sem foto nem favoritos (Q7).
- **Navegação**: o item "Recipes" existente passa a ser link `#recipes` (só com família).
- **Ações principais**: buscar, filtrar por aba, expandir receita; nenhuma escrita.
- **Aviso fixo**: "Suggestions are estimated from your pantry and product names."
- **Estados**: carregando, sem família, sem produtos, sem receitas casadas, filtro vazio, falha de carga, sessão expirada.
- **Celular**: a partir de 360 px, cartões em uma coluna, abas roláveis só dentro do próprio contêiner, alvos de 44 px, sem rolagem horizontal da página.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE sugerir receitas do catálogo a partir da despensa estimada da família, indicando por ingrediente se está disponível ou faltante, pelas regras do Grill Q3 a Q6.
- **FR-002**: Os dados DEVEM ser isolados por família e calculados a cada consulta; nada é persistido.
- **FR-003**: O catálogo DEVE vir do repositório, sem chamada externa, e ser validado na subida.
- **FR-004**: A tela DEVE oferecer busca, as quatro abas com contagem e detalhe expansível (Q7).
- **FR-005**: A tela DEVE ser somente leitura e tratar os estados de Interface.
- **FR-006**: NÃO DEVE incluir cadastro de receitas, planejamento de refeições, favoritos, fotos nem serviços pagos.

### Key Entities

- **Receita** (do catálogo, não persistida): id, nome, tempo, dificuldade, porções, ingredientes e preparo.
- **Ingrediente** (da receita): nome, quantidade em texto, apelidos, indicador de básico.

## Success Criteria *(mandatory)*

- **SC-001**: Com produtos conhecidos na despensa, a primeira sugestão é a de menos faltantes e os faltantes batem com a despensa da 026.
- **SC-002**: Uma família chega às sugestões em um clique pelo menu.
- **SC-003**: Funciona a 360 px sem rolagem horizontal.

## Assumptions

- A Feature 026 está em `develop`.
- Nomes de produto em português ou inglês; outros nomes podem não casar (Grill K1).
