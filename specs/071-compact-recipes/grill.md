# Grill: Feature 071 - Compact Recipes

**Feature Branch**: `spec/071-compact-recipes`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 071, Guardrails), `specs/033-*`, `RecipesPage.tsx`, `types/recipes.ts`, `App.css` (`.recipe-*`, `.day-dialog*`, `.dashboard-cards`, `.settings-tab`), `CalendarDayDialog.tsx`, `i18n/{pt,en}/recipes.ts`, `recipes/catalog.json` (30 receitas, só `id`, sem tipo de prato), testes `recipe-suggestions*.spec.ts`, `long-lists.spec.ts`.

## Perguntas obrigatórias

- **Dependências reais**: 033, 039, 053, 065 e 069 estão concluídas e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos**: nenhum. Sem API, banco, AWS ou Google; continua `GET /families/me/recipes/suggestions` (033), sem mudança.

## Limites Já Documentados

- **D1 - Critical**: nada de receita nova, foto ou favorito; sugestão, filtros, busca, ordem, paginação e conteúdo da receita não mudam.
- **D2 - Critical**: "o que falta" continua em texto; nome longo até duas linhas sem quebrar palavra e completo ao abrir; filtros reaproveitam a rolagem das abas da 069.
- **D3 - Critical**: dois temas (046), dois idiomas (044), 360 px sem rolagem horizontal da página, `docs/ui-guidelines.md`.

## Questões Resolvidas

- **Q1 - Onde a receita abre**: Decidido no modo autônomo (2026-12-24), revisar: opção A, numa janela (`CalendarDayDialog`, a mesma do dia no calendário), para a grade não se mexer. Alternativas: B) expandir dentro do cartão (a grade de duas colunas mudaria de altura e empurraria as outras receitas).
- **Q2 - Emoji de cada receita**: Decidido no modo autônomo (2026-12-24), revisar: opção A, um por tipo de prato, escolhido no frontend por palavra do `id` da receita (frango, carne, macarrão, arroz e feijão, bolo e doce, ovo, sopa, salada, pizza, pão, batata, vitamina), com 🍽️ para o que não casar; sem mudar o banco nem a API. Alternativas: B) campo `emoji` no catálogo (mexe no backend e no contrato, fora do pedido); C) emoji único 🍳 (não ajuda a distinguir).
- **Q3 - Colunas**: Decidido no modo autônomo (2026-12-24), revisar: opção A, duas colunas até 639 px, três de 640 a 1023 px e quatro a partir de 1024 px (o menu lateral ocupa espaço), como o Painel. Alternativas: B) `auto-fill` por largura mínima (em 360 px daria uma coluna).
- **Q4 - Onde ficam o aviso e o contador**: Decidido no modo autônomo (2026-12-24), revisar: opção A, o aviso "As sugestões são estimadas..." e o "Mostrando X de Y" ficam, mais curtos em altura (texto menor, sem margem extra); nada é removido. Alternativas: B) mover o aviso para dentro da janela (muda quando a pessoa o vê; fora do pedido).
- **Q5 - Rótulo do que falta**: Decidido no modo autônomo (2026-12-24), revisar: opção A, "Falta 1" no singular e "Faltam {count}" no plural (o pedido usa "Falta 1"; hoje é "{count} faltando"); "Você tem tudo" não muda. O texto de dificuldade passa a "10 min · fácil". Alternativas: B) manter "{count} faltando" (fora do pedido).
- **Q6 - Filtros "Com o que eu tenho" etc.**: Decidido no modo autônomo (2026-12-24), revisar: opção A, os quatro botões continuam, com o mesmo texto e contagem, numa linha que rola para os lados, sem quebrar; o botão selecionado rola até ficar visível. Alternativas: B) encurtar os nomes (muda texto dos filtros, fora do pedido).
- **Q7 - Janela da receita**: Decidido no modo autônomo (2026-12-24), revisar: opção A, o título é o nome completo, o corpo traz tempo e dificuldade, o que falta, porções, ingredientes e passos como hoje; fechar por "✕", fora ou Esc devolve o foco ao cartão tocado. Alternativas: B) página própria (nova rota, fora do pedido).

## Riscos

- **K1 - Minor**: `recipe-suggestions*.spec.ts`, `long-lists.spec.ts`, `dark-theme.spec.ts`, `interface-review.spec.ts` e `language-selection.spec.ts` procuram "Mostrar detalhes" e "{count} faltando"; ajustar sem enfraquecer.
- **K2 - Minor**: quatro receitas inteiras em 360 × 740 exigem cartão de no máximo cerca de 76 px e filtros numa linha de 44 px; medir em Playwright.
- **K3 - Minor**: emoji por palavra do `id` pode errar para receita futura; o fallback 🍽️ evita quebra.
