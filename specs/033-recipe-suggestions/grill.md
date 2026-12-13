# Grill: Feature 033 - Recipe Suggestions

**Feature Branch**: `spec/033-recipe-suggestions`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 033, Guardrails), mocks `recipes.png` e `recipes_suggestions.png`, Solutions da 026 (`GET /families/me/pantry`) e `PantryService`.

## Perguntas obrigatórias

- **Dependências reais**: 026 está em `develop`; o `GET /families/me/pantry` já devolve nome, categoria e status estimado por produto. Implementável agora.
- **Insumos externos**: nenhum (sem conta, credencial ou dado real). Não há BLOQUEIO. Pendência de governança: o Product Vision pede um ADR para a fonte das receitas e não há ADR no repositório; o agente não edita `docs/adr/`. A decisão está na Q1, e o Rafael pode registrá-la em ADR ao revisar.

## Limites Já Documentados

- **D1 - Critical**: Custo zero; sem serviços pagos (Product Vision).
- **D2 - Critical**: Sem cadastro de receitas pelo usuário nem planejamento semanal de refeições (Product Vision).
- **D3 - Important**: Dados da despensa vêm da estimativa da 026, sem nova tabela de estoque.

## Questões Resolvidas

- **Q1 - Fonte das receitas**: Decidido no modo autônomo (2026-12-13) e confirmado pelo Rafael (2026-12-13) como solução por enquanto, sem ADR: opção A, catálogo curado e versionado no repositório (arquivo JSON no classpath do backend, cerca de 30 receitas brasileiras comuns, texto próprio sem cópia de terceiros), validado na subida. Alternativas: B) API gratuita de terceiros (dependência externa, cota, idioma e licença incertos, falha fora do nosso controle); C) tabela no banco com seed (migration a cada ajuste de catálogo, sem ganho para um catálogo fixo).
- **Q2 - Onde casar ingredientes com a despensa**: Decidido no modo autônomo (2026-12-13), revisar: opção A, no backend, em `GET /families/me/recipes/suggestions`, reaproveitando o serviço da despensa da 026 (uma regra só, sem baixar a despensa para recalcular no navegador). Alternativas: B) no frontend com `GET /pantry` e o catálogo (duplica regra e expõe catálogo inteiro); C) endpoint por receita (várias chamadas).
- **Q3 - Como casar nomes**: Decidido no modo autônomo (2026-12-13), revisar: opção A, cada ingrediente do catálogo tem uma lista de apelidos em português e inglês; casa quando algum apelido aparece como palavra inteira no nome do produto, sem acento e sem diferenciar maiúsculas. Sem inferência por categoria. Alternativas: B) só por categoria (impreciso: "frango" e "carne" são a mesma categoria); C) fuzzy/IA (custo e imprevisibilidade).
- **Q4 - O que conta como "tenho"**: Decidido no modo autônomo (2026-12-13), revisar: opção A, produto casado com status `in_stock` ou `running_low` conta como disponível; `out_of_stock` ou ausência de produto casado conta como faltante. Alternativas: B) só `in_stock` (esconde receitas viáveis); C) o usuário escolhe (mais controle, fora do pedido).
- **Q5 - Ingredientes básicos**: Decidido no modo autônomo (2026-12-13), revisar: opção A, sal, água, óleo e similares ficam marcados `basic` no catálogo, são listados mas nunca contam como faltantes. Alternativas: B) contar todos (receitas sempre "faltam ingredientes"); C) o usuário marca básicos (fora de escopo).
- **Q6 - Quais receitas aparecem**: Decidido no modo autônomo (2026-12-13), revisar: opção A, só receitas com pelo menos um ingrediente não básico disponível, ordenadas por menos faltantes, depois por maior proporção de disponíveis e por nome. Alternativas: B) todo o catálogo (ruído com despensa pequena); C) mínimo de 50% (esconde receitas úteis cedo).
- **Q7 - Elementos do mock**: Decidido no modo autônomo (2026-12-13), revisar: opção A, entram busca por nome, abas "All", "With what I have" (sem faltantes), "Missing ingredients" e "Quick" (até 30 min), com contagens, tempo e dificuldade; detalhe expansível com ingredientes (disponível/faltante) e modo de preparo. Ficam fora: favoritos (sem persistência definida), foto (sem assets, sem custo de armazenamento) e adicionar faltantes à lista de compras (feature futura). Alternativas: B) incluir favoritos (tabela e contrato novos); C) só lista sem filtros (perde o mock).
- **Q8 - Entrada na navegação**: Decidido no modo autônomo (2026-12-13), revisar: opção A, o item "Recipes" do menu vira link `#recipes` (só com família). Alternativas: B) dentro de Pantry (mistura contextos).
- **Q9 - Idioma**: Decidido no modo autônomo (2026-12-13), revisar: opção A, textos da interface em inglês como nas demais telas; nome, ingredientes e preparo das receitas em português do Brasil (conteúdo do catálogo). Alternativas: B) catálogo em inglês (estranho para pratos brasileiros).

## Riscos

- **K1 - Important**: Nome de produto sem apelido conhecido não casa e a receita parece "faltar" o item. Mitigação: apelidos amplos; a tela avisa que a sugestão é uma estimativa a partir dos nomes dos produtos.
- **K2 - Important**: Despensa é estimada (026); o faltante pode estar em casa. Mesmo aviso.
- **K3 - Minor**: Catálogo pequeno. Aceito; evolução é nova feature.

## Itens para Solutions

- Contrato do endpoint, formato do catálogo e `RecipeMatcher` puro.
- Estados e filtros da tela; item de navegação.

## Recommendation

**Ready for Solutions**

Sem pontos em aberto nem bloqueio. Q1 a Q9 decididas no modo autônomo, para revisão do Rafael.
