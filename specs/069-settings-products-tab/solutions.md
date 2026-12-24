# Solutions: Feature 069 - Settings Products Tab

**Feature Branch**: `spec/069-settings-products-tab`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend (React e CSS). Sem rota de API, migration ou dependência. Nenhum contrato de API muda: o catálogo segue chamando as mesmas rotas de produtos.

## Endereços

- `SettingsTab` ganha `'products'`; `settingsTabs` fica `family`, `products`, `markets`, `infrastructure`. `settingsHash('products')` é `#settings/products`.
- `isSettingsHash` passa a aceitar também `#shopping-list/products` (alias, Q1). `settingsTabFromHash` devolve `products` para `#settings/products` e para o alias. `viewFromHash` testa Configurações antes de Compras, para o alias não cair em Compras.
- `resolveSettingsTab`: `products` segue a regra de `markets` (Q2): durante `familyLoading` ou `familyLoadError`, aba `family` sem reescrever o endereço; depois, `products` com família e `family` sem. Com `rewrite: true` o endereço vira o canônico por `replaceState`, sem `hashchange` (como na 067).
- `shoppingRoute.ts`: `products` sai de `ShoppingSection` e de `sections`; `#shopping-list/products` não chega a Compras.

## Aba Produtos

- Novo `components/ProductsTab.tsx`, usado por `SettingsPage` só quando a aba resolvida é `products` e há família, com `key={family.id}`. Recebe `products` e `onProductsChange` (o `updateProducts` do `App.tsx`, repassado por `SettingsPage`). Carrega com `listProducts()` ao montar, guarda `loading` e `error` e renderiza o `ProductCatalog` atual sem mudar suas props (Q3). A lógica de carga e de recarga por troca de idioma é a do trecho equivalente de `ShoppingPage` (`useLanguageChange`), copiada para o componente novo e removida de `ShoppingPage` só no que servia à seção Produtos (o catálogo continua carregado em Compras para a lista e as compras).
- Sem `SectionShell`, sem link "voltar": o foco fica na aba (Q7). O título do catálogo é o `h2` já existente.
- `SettingsPage` passa a receber `products` e `onProductsChange`; `App.tsx` repassa `products` e `updateProducts` ao ramo `settings`.

## Compras

- `ShoppingMenu.tsx`: remove a opção Produtos; ficam Lista, Ler cupom, Compra manual e Histórico, na ordem atual. CSS da grade não muda (2 colunas, Q4).
- `ShoppingPage.tsx`: remove o ramo `section === 'products'` e o import de `ProductCatalog`; `onLoadStateChange` deixa de existir.

## Abas roláveis

- `.settings-tabs`: `overflow-x: auto`, `scrollbar-width: none`, `scroll-snap-type: x proximity`, `overscroll-behavior-x: contain`, mesmo recurso do menu do rodapé (061). `.settings-tab`: `flex: 0 0 auto`, `white-space: nowrap`, `min-height: 44px`, `padding: .5rem .85rem`; sem `overflow-wrap`. A borda inferior da faixa continua e a aba ativa mantém o sublinhado (053/067). Sem sombra nem seta (Q6). A página não ganha rolagem horizontal (`min-width: 0` no contêiner).
- Aba atual à vista: efeito em `SettingsPage` que, ao abrir, trocar de aba (clique, setas, Home, End, endereço) chama `scrollIntoView({ inline: 'center', block: 'nearest', behavior })` na aba ativa, com `behavior` `auto` se `prefers-reduced-motion: reduce` e `smooth` caso contrário (K2). O foco continua indo para a aba, com `preventScroll: true`.
- ARIA, teclado e histórico: sem mudança em relação à 067 (setas com `replaceState`; clique, Home e End empilham). A ordem das setas e de Home e End inclui Produtos.

## Textos

- Nova chave `settings.tab_products` (Produtos / Products). `menu.products` sai (sem uso).
- `purchase.selection_unavailable` em pt e en passa a citar "Produtos em Configurações" / "Products in Settings". Conferir com busca por "Produtos" e "Products" nos catálogos de texto qualquer outra frase que mande a pessoa ao menu de Compras para achar Produtos.
- Paridade pt/en e `no-literal-text`.

## Testes

- Unitário: `settingsTabFromHash`, `isSettingsHash` e `resolveSettingsTab` com `products` (novo endereço, alias, sem família, carregando, erro de carga); `shoppingRoute` sem `products`.
- Playwright: abas em ordem com e sem admin e família; Produtos busca, cadastra, edita e exclui; `#settings/products` e `#shopping-list/products` abrem a aba (alias troca o endereço, sem empilhar); sem família cai em Família; menu de Compras com 4 opções, 2 por 2 em 360 px; faixa de abas rola em 360 px com admin e em en, sem rolagem horizontal da página, aba atual à vista após Home, End e setas; alvo de 44 px; texto de `purchase.selection_unavailable`; ajuste dos specs existentes (K1).
- Contraste nos dois temas, `tsc`, lint.
