# Solutions: Feature 038 - Shopping Menu

**Feature Branch**: `spec/038-shopping-menu`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q9).

## Objetivo

Trocar a página única de Shopping por um menu em grade e cinco telas, só no frontend. Sem backend, sem API nova, sem migration, sem dependência nova.

## Contrato de API

Nenhum. Todas as chamadas existentes seguem iguais.

## Endereços

| Endereço (hash) | Tela |
|---|---|
| `#shopping-list` | Menu |
| `#shopping-list/list` | Shopping list |
| `#shopping-list/receipt` | Read receipt |
| `#shopping-list/products` | Products |
| `#shopping-list/manual` | Manual purchase |
| `#shopping-list/history` | Purchase history |

Qualquer outro valor depois de `#shopping-list/` mostra o menu (Q8). Uma função única, no frontend (`shoppingRoute(hash)`), devolve `'menu' | 'list' | 'receipt' | 'products' | 'manual' | 'history' | null`; `null` quer dizer "não é Shopping". `App.tsx` e `Layouts.tsx` a usam no lugar das comparações `=== '#shopping-list'` (K2), nos três pontos: estado inicial, `hashchange` e item ativo da navegação. O item lateral "Shopping" continua com `href="#shopping-list"` e leva ao menu. O app escuta `hashchange`, então o botão voltar do navegador já funciona (Q2).

**Detecção de mudança de hash.** `pushState` não emite `hashchange`, e `navigateToView` (`Layouts.tsx`) usa `pushState`; com `activeView` já `shopping`, tocar em "Shopping" numa seção não re-renderizaria. Por isso há um único ponto de notificação: um helper `navigateHash(hash)` (junto de `shoppingRoute`) que faz `pushState` e dispara `window.dispatchEvent(new HashChangeEvent('hashchange'))`. `navigateToView` (`Layouts.tsx`) e o `onManual` do `ReceiptImport` passam por ele; o link "Back to Shopping" e os quadradinhos são `<a href>`, que já emitem `hashchange` nativo. `ShoppingPage` assina `hashchange` e deriva a seção com `shoppingRoute(location.hash)` a cada evento, então toda mudança (link, voltar, `pushState`, `onManual`) atualiza a tela.

## Decisões Técnicas

### Estrutura

- `ShoppingPage` lê a seção do hash (estado atualizado por `hashchange`) e renderiza só ela, ou o menu.
- Componente novo `ShoppingMenu`: lista de links (`<a href>`) em grade CSS, com ícone SVG no estilo dos já existentes (`Icon` do layout), nome e alvo mínimo de 44 px. Duas colunas a 360 px; `auto-fill` com mínimo de cerca de 160 px em telas largas.
- Cada seção ganha um cabeçalho comum: link "Back to Shopping" (`href="#shopping-list"`) e o `h2` da seção, que recebe o foco ao abrir (Q9, `tabIndex={-1}`). Os `h2` e `id`s atuais dos painéis (`products`, `shopping-list`, `receipt-import`, `register-purchase`) ficam como estão.
- Sem estado compartilhado entre seções (Q7): cada uma monta ao abrir. A chave `key` por família continua.

### Catálogo (Q6)

`ShoppingPage` carrega o catálogo uma vez (`listProducts`, o mesmo serviço do `ProductCatalog`), guarda `{loading, error}` e chama `onProductsChange`. O `ProductCatalog` deixa de carregar sozinho: recebe a lista e o estado de carga por props e devolve as alterações (criar, editar, excluir) pelo callback atual, que atualiza a lista do `ShoppingPage` e o `onProductsChange` do `App`. A recarga após criação de produtos pelo cupom (hoje `catalogVersion`) vira: `onCatalogChanged` chama `listProducts` de novo no `ShoppingPage`, que atualiza `products` (lista passada ao `ProductCatalog` e à Manual purchase) e chama `onProductsChange`. Assim, após um cupom que cria produto, Products e Manual purchase já o listam. As regras de cada operação do catálogo não mudam.

### Divisão do `PurchaseRegistration`

Hoje ele carrega mercados e compras e renderiza três blocos. Passa a receber `section: 'receipt' | 'manual' | 'history'` e renderiza só o bloco da seção, mantendo o carregamento de mercados e compras que o bloco usa. `onManual` do `ReceiptImport` navega para `#shopping-list/manual` (substitui `openManualRegistration`). Depois de importar um cupom, a tela de cupom mostra o resultado como hoje; o histórico se recarrega ao ser aberto. `onListChanged` e `onCatalogChanged` viram a invalidação do que já carrega ao abrir cada tela, sem `key` forçado.

### Cadastro de produto (Q5)

Em `ProductCatalog`, botão "Add product" no cabeçalho da lista alterna a exibição do formulário atual (mesmos campos, validações e mensagens). Fecha após cadastro com sucesso; "Cancel product" limpa e fecha. Fechado, o botão fica com `aria-expanded="false"`. O botão de envio do formulário passa a se chamar "Create product", para não repetir o nome do botão "Add product" quando o formulário está aberto.

### Botão flutuante (Q3)

O `<a class="receipt-fab">` vai para `ShoppingPage`, fora de `Read receipt`, com `href="#shopping-list/receipt"` (sem o `openReceiptImport` e o `scrollIntoView`). O CSS que o esconde quando não existe `#receipt-import` (`body:not(:has(#receipt-import)) .receipt-fab`) é trocado pela regra de exibição por seção, mantendo o escondido durante a revisão (`body:has(.receipt-review)`).

## Interface

Textos em inglês: título "Shopping"; quadradinhos "Shopping list", "Read receipt", "Products", "Manual purchase", "Purchase history"; link "Back to Shopping"; botão "Add product". O texto de apoio do título do menu: "Choose what you want to do." Estilos na folha existente, com os tokens de `docs/ui-guidelines.md`; contraste mínimo 4,5:1.

## Validação

- **Playwright com mocks** (360 px), novo `frontend/tests/shopping-menu.spec.ts`: menu com cinco quadradinhos e nenhuma seção; duas colunas e alvo de 44 px; cada quadradinho abre sua tela e o endereço muda; voltar do navegador chega ao menu; abrir `#shopping-list/products` direto; endereço desconhecido mostra o menu; item lateral ativo em todas as telas; de uma seção, tocar em "Shopping" na lateral mostra o menu (`pushState`); cupom que cria produto e depois Products e Manual purchase listando-o; "Add product" abre e fecha o formulário; botão flutuante presente no menu e nas seções, ausente em Read receipt; "Register manually" abre Manual purchase; sem rolagem horizontal; foco no título.
- **Testes existentes:** ajustar só a navegação até a seção (`#shopping-list/<seção>`), sem mudar o que verificam; em `product-create`, abrir o formulário pelo botão "Add product". Backend real: fluxos de catálogo, cupom e compra seguem verdes.
- **Gates:** lint, build e suíte do frontend; o backend não muda.

## Alternativas

- **Biblioteca de rotas:** descartada (Grill Q1).
- **Manter tudo montado e esconder:** descartada (Grill Q7).

## Riscos Técnicos

- **Catálogo movido para `ShoppingPage`:** mudança mais sensível desta feature; coberta pelos testes do catálogo e das compras existentes.
- **Testes da página única:** ver Grill K1.
