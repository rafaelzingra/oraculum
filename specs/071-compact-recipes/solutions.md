# Solutions: Feature 071 - Compact Recipes

**Feature Branch**: `spec/071-compact-recipes`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend: marcação, CSS e textos. Sem endpoint, banco, catálogo, dependência ou serviço novo; contrato de API inalterado (continua `GET /families/me/recipes/suggestions`, via `listRecipeSuggestions`).

## Cartão

`RecipesPage.tsx`, `<li>` com um `<button type="button" className="recipe-card">` dentro (sem `Button` de linha inteira):

- Linha de cima: emoji (`aria-hidden`, cerca de 1.1 rem) e o nome em `<strong>`, com `-webkit-line-clamp: 2`, `overflow: hidden`, `overflow-wrap: normal` e `hyphens: manual` (sem quebrar palavra); `word-break: normal`. Palavra maior que a coluna usa `overflow-wrap: break-word` só como último recurso para não estourar.
- Linha de baixo: "{minutes} min · {difficulty}" e o texto do que falta, `font-size: .75rem`, o que falta com `recipe-badge` (cor e texto).
- `aria-label` do botão: "{name}, {minutes} min, {difficulty}, {falta}" (chave nova `recipes.card_aria`); `aria-haspopup="dialog"`. O foco visível usa o anel padrão.
- Altura alvo de cerca de 76 px (K2); `min-height: 44px` garantido.
- `RecipeEmoji(id)` em `services/recipes.ts` (função pura): primeira regra cujo trecho aparece no `id`, nesta ordem: `frango`🍗, `carne`🥩, `macarrao`🍝, `arroz-doce`🍮, `bolo`🍰, `arroz`/`feijao`/`cuscuz`🍚, `ovo`/`omelete`/`panqueca`🍳, `sopa`/`creme`/`feijoada`🍲, `salada`🥗, `pizza`🍕, `pao`/`misto`🥪, `batata`/`pure`🥔, `vitamina`🥤, `quibe`/`torta`🥧; senão 🍽️.

## Grade

`.recipe-list` em `grid-template-columns: repeat(2, minmax(0, 1fr))` com `gap: .5rem`; `repeat(3, ...)` a partir de 640 px e `repeat(4, ...)` a partir de 1024 px (Q3). Aviso (`Message`) e "Mostrando X de Y" com `font-size: .8rem` e margens menores (Q4); busca sem mudança.

## Filtros

`.recipe-tabs` em `display: flex; flex-wrap: nowrap; overflow-x: auto; min-width: 0; scrollbar-width: none; scroll-snap-type: x proximity; overscroll-behavior-x: contain`, com botões `flex: 0 0 auto; white-space: nowrap; min-height: 44px`, no padrão de `.settings-tab` (069). Ao trocar de filtro, o botão selecionado chama `scrollIntoView({ inline: 'nearest', block: 'nearest' })`. Os botões continuam `Button` com `aria-pressed`.

## Janela da receita

`CalendarDayDialog` (já existe, 057) com `title` = nome completo e `returnFocus` apontando o cartão tocado; estado `open: string | null` já existente na página. Corpo: linha "{tempo} · {dificuldade}", o que falta, `recipes.serves`, ingredientes e passos exatamente como o `recipe-detail` de hoje (mesmo marcação e `recipe-badge`). As chaves `recipes.show`, `recipes.hide`, `recipes.show_aria` e `recipes.hide_aria` saem em pt e en.

## Textos

Em `i18n/{pt,en}/recipes.ts`, com paridade:

- `recipes.minutes`: "{minutes} min · {difficulty}" (en: "{minutes} min · {difficulty}").
- `recipes.missing_one`: "Falta 1" (en "1 missing"); `recipes.missing_count` passa a "Faltam {count}" (en "{count} missing"). A página escolhe pela contagem.
- `recipes.card_aria` (novo). Nenhum literal no código (`no-literal-text`).

## Testes

- Playwright em 360 × 740: pelo menos 4 cartões inteiros (`boundingBox` dentro de 740), duas colunas, sem rolagem horizontal da página; em 768 e 1440 px, três e quatro colunas.
- Cartão: toque abre a janela com ingredientes e passos; "✕", fora e Esc fecham e devolvem o foco; Enter e Espaço abrem; "Mostrar detalhes" não existe.
- Nome longo: até duas linhas, sem estourar; janela mostra o nome completo.
- Filtros: linha única (altura única), rolagem horizontal própria, selecionado visível, contagens e comportamento de filtro e busca iguais.
- Textos: "Você tem tudo", "Falta 1", "Faltam 2" nos dois idiomas; `RecipeEmoji` por id e fallback.
- Dois temas e idiomas; paridade pt/en, `no-literal-text`, `tsc` e lint.
- Ajustar, sem enfraquecer, `recipe-suggestions*.spec.ts`, `long-lists.spec.ts`, `dark-theme.spec.ts`, `interface-review.spec.ts`, `language-selection.spec.ts` e demais (Grep por `recipes.show`, `Mostrar detalhes`, `faltando`, `.recipe-card`).
