# Grill: Feature 074 - Recipe Search by Ingredient

**Feature Branch**: `spec/074-recipe-search-by-ingredient`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 074, Guardrails), `specs/071-*`, `RecipeController`, `RecipeService`, `RecipeMatcher`, `RecipeDtos`, `RecipesPage.tsx`, `services/recipes.ts`, `i18n/{pt,en}/recipes.ts`.

## Perguntas obrigatórias

- **Dependências reais**: 033, 039, 071 e 073 estão concluídas e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos**: nenhum. Sem banco novo, AWS ou Google; o catálogo já está no código.

## Limites Já Documentados

- **D1 - Critical**: busca por nome da receita e por nome de ingrediente; começo de palavra; todas as palavras; nome antes de ingrediente; catálogo inteiro; ingredientes básicos contam; mostrar o ingrediente no cartão; filtros continuam; despensa vazia pode buscar (Product Vision).
- **D2 - Critical**: sem sinônimos, sem busca no preparo, sem excluir ingrediente, sem tradução, sem mudar a regra de disponível, filtros ou cartões da 071.
- **D3 - Important**: busca vazia = comportamento de hoje, inclusive a API (JSON idêntico, sem o campo novo, Q9).
- **D4 - Important**: isolamento por família preservado (despensa lida pelo usuário autenticado).

## Questões Resolvidas

- **Q1 - Onde buscar**: Decidido no modo autônomo (2026-12-24), revisar: opção A, na API (`GET .../suggestions?q=`), porque só o servidor conhece o catálogo inteiro e a normalização já está em `RecipeMatcher` (hoje duplicada no navegador). Alternativas: B) devolver o catálogo inteiro sempre e filtrar no navegador (muda a regra de "disponível" da lista padrão e exige duas regras iguais em dois lugares); C) novo endpoint `/recipes/search` (rota a mais para o mesmo recurso).
- **Q2 - Atualizar enquanto digita**: Decidido no modo autônomo (2026-12-24), revisar: opção A, espera de 300 ms após a última tecla, ignorando respostas antigas. Alternativas: B) uma chamada por tecla (ruído e corrida); C) botão "Buscar" (contraria o pedido).
- **Q3 - Nome do ingrediente que vale**: Decidido no modo autônomo (2026-12-24), revisar: opção A, o nome exibido do ingrediente (`ingredient.name`), sem os aliases, que existem para casar com a despensa e seriam sinônimos (fora de escopo). Alternativas: B) incluir aliases (sinônimos, fora de escopo).
- **Q4 - Várias palavras**: Decidido no modo autônomo (2026-12-24), revisar: opção A, cada palavra precisa casar no nome da receita ou em algum ingrediente da mesma receita (podem vir de fontes diferentes); a receita é do grupo "nome" se todas casam no nome, senão do grupo "ingrediente". Alternativas: B) todas as palavras no mesmo campo (esconde "arroz leite" de "Arroz-doce").
- **Q5 - Caixa de busca com despensa vazia**: Decidido no modo autônomo (2026-12-24), revisar: opção A, a caixa aparece sempre que a lista carregou sem erro; com busca vazia e sem sugestões, aparece o aviso de hoje (despensa vazia ou sem combinação) abaixo da caixa; com texto, vale o resultado da busca. Alternativas: B) esconder a caixa até haver sugestões (impede a busca, contraria o Product Vision).
- **Q6 - Contagens com busca**: Decidido no modo autônomo (2026-12-24), revisar: opção A, contagem dos filtros e "Mostrando X de Y" sobre o resultado da busca (Y = tamanho do resultado antes do filtro). Alternativas: B) manter contagens das sugestões (número não bate com a lista).
- **Q7 - Linha "Leva ..."**: Decidido no modo autônomo (2026-12-24), revisar: opção A, texto `recipes.found_in` ("Leva {ingredient}" / "Has {ingredient}") na linha de baixo do cartão e também no `aria-label`; só quando a receita não casou pelo nome. Alternativas: B) mostrar também nas receitas achadas pelo nome (ruído).
- **Q8 - Limite da busca**: Decidido no modo autônomo (2026-12-24), revisar: opção A, `q` bruto com até 80 caracteres (antes de normalizar); acima disso, `q` repetido ou outra chave, `400 recipe.invalid`; a caixa limita a digitação em 80. Alternativas: B) sem limite (entrada sem teto); C) limite sobre o `q` normalizado (aceita entrada bruta sem teto).
- **Q9 - Campo novo sem `q`**: Decidido no modo autônomo (2026-12-24), revisar: opção A, `@JsonInclude(NON_NULL)` em `matchedIngredient`: sem busca o JSON é idêntico ao de hoje. Alternativas: B) enviar `null` e reescrever D3 como "igual, exceto o campo novo" (muda o JSON de quem já consome).

## Riscos

- **K1 - Minor**: `recipe-suggestions*.spec.ts` assume que a caixa some com a despensa vazia; o ajuste muda só essa asserção, sem enfraquecer o resto.
- **K2 - Minor**: o parâmetro de consulta hoje é rejeitado com `recipe.invalid`; só `q` passa a ser aceito, qualquer outro continua rejeitado.
