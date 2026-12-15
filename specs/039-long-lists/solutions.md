# Solutions: Feature 039 - Long Lists

**Feature Branch**: `spec/039-long-lists`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q13).

## Objetivo

Paginar e buscar listas no frontend, recolher os comprados da lista de compras e tirar IDs técnicos da tela. Sem backend, sem API nova, sem migration, sem dependência nova.

## Contrato de API

Nenhum. Todas as chamadas existentes seguem iguais e continuam devolvendo as listas inteiras (Vision). Os IDs seguem nas respostas e nos endereços internos; só deixam de ser exibidos.

## Decisões Técnicas

### Paginação (Q1, Q2, Q4, Q6, Q12)

Módulo novo `frontend/src/pagination.ts` e componente `frontend/src/components/Pagination.tsx`.

- `PAGE_SIZE = 20`, constante única.
- `usePagination(items, resetKey)` devolve `{ pageItems, page, pageCount, total, setPage, headingRef }`. A página é estado local; quando `resetKey` muda (texto da busca, filtro, aba) volta à 1; quando `items` encolhe, `page = min(page, pageCount)` (nunca abaixo de 1). Criar, editar, excluir e marcar não mexem em `resetKey`, então a página se mantém.
- `Pagination` recebe o retorno do hook. Renderiza `<nav aria-label="Pagination">` com "Previous page", `<span role="status">Page X of Y</span>`, "Next page" e "N items", só com `pageCount > 1`; com uma página só mostra apenas o total quando a lista tem busca ou filtro ativos (propriedade `showTotal`). Botões `Button variant="secondary"` de 44 px, desativados nas pontas. Trocar de página chama `headingRef.current.focus()` e `scrollIntoView({ block: 'start' })`; o título da lista recebe `tabIndex={-1}`.
- Cada tela guarda a lista completa no estado atual e passa pelo hook só para renderizar. Nada de estado por linha sai do componente, então não se perde digitação ao trocar de página (K2).
- Telas e listas: `ProductCatalog` (produtos), `PantryPage` (itens, depois do filtro de status e da busca), `PurchaseList` (compras e, dentro de cada compra, `purchase.items` com hook próprio), `StorePage` (mercados; e, no histórico, as compras de cada mercado, um hook por mercado), `FamilyPage` (membros), `RecipesPage` (depois de busca e aba), `BillReminderList` (lembretes). Como o hook não pode ser chamado em laço, os blocos repetidos (itens da compra, compras por mercado) viram um pequeno componente `PagedList<T>` com `items`, `resetKey`, `heading` e `render(item)`, que usa o hook por dentro; o mesmo `PagedList` serve as demais telas quando mais simples.
- Sem paginação (Q3): `ShoppingList`, sugestões, "Most recently used", rankings do Insights, eventos de um dia, usuários com acesso, resumo da despensa, cartões do dashboard (031).

### Busca (Q5)

`matchesQuery(text, query)` em `pagination.ts`: normaliza com `normalize('NFD')`, remove marcas combinantes, `toLowerCase()`, `trim()`; consulta vazia casa tudo; casa se o texto contém a consulta. Campos `type="search"` com os rótulos "Search products" (catálogo, sobre o nome), "Search pantry" (despensa, sobre o nome) e "Search receipt items" (revisão, sobre a descrição do cupom e o nome do produto escolhido). A `RecipesPage` já tem busca e só passa a paginar. Sem resultado: `EmptyState` "No items match."; o texto "Showing X of Y products" da despensa conta a lista depois de busca e filtro. Onde já há texto de vazio testado ("No recipes match.", "No items in Other."), ele é mantido; "No items match." vale só para as telas novas sem texto próprio. `Pagination` não renderiza durante carga nem em erro.

### Revisão do cupom (Q7, Q8, K2)

`ReceiptImport` mantém `lines`, `autoProducts` e `selected` como hoje. Mudanças:

- Os campos do produto novo aparecem só na primeira linha de cada grupo (`first === index` em `ReceiptImport.tsx`). Por isso a visibilidade e a busca valem por grupo: `visible(group)` é verdadeira se qualquer linha do grupo passa no filtro "Other" ou na busca, e então todas as linhas do grupo ficam visíveis. `visibleLines` é a lista de linhas dos grupos visíveis, na ordem original; `usePagination(visibleLines, [onlyOther, query].join('|'))` decide as linhas renderizadas. Um grupo pode se espalhar por duas páginas; os campos do produto novo ficam na página da primeira linha. A numeração do rótulo (`Receipt item N`) segue o índice em `lines`, estável entre páginas.
- "Select all shown" vira "Select all matching" e seleciona todos os `autoProducts` de grupos visíveis (todas as páginas, inclusive grupo com linhas em páginas diferentes). `selectedCount`, `applyBulk` e o texto "Apply to N selected items" não mudam de regra: já operam sobre `selected` e `autoProducts`, não sobre o DOM. Mudar busca ou filtro limpa `selected` (como `changeFilter` hoje) e volta à página 1.
- `confirm()` já valida e envia todas as `lines`, não só as visíveis; não muda. No ramo de erro, em vez de só `changeFilter(false)`, também limpa a busca, calcula o índice da primeira linha inválida em `lines`, vai à página dela e, depois do render, foca o primeiro campo `aria-invalid="true"`. Quando o erro é do produto novo (campos só na primeira linha do grupo), a página alvo é a da primeira linha do grupo, não a da linha inválida. Quando o inválido está na data, no mercado ou no nome de produto novo, vale o mesmo para o primeiro campo inválido da tela.
- O resumo "Showing X of Y items" mostra-se com busca ou filtro ativos.
- Seletores de mercado e de produto da revisão: opções sem ID (Q10, ver abaixo). Os valores internos (`s:<id>`, `p:<id>`) são `value`, não texto.

### Lista de compras (Q9)

Em `ShoppingList`, `renderItems('necessary', 'Needed')` não muda. `completed` vira um botão `aria-expanded` "Completed (N)" (N = itens marcados) com `aria-controls` no `id` da lista; começa recolhido; estado `useState(false)` local à tela. Sem marcados, o botão não aparece. Marcar e desmarcar mantém o estado do grupo. O texto de cada item continua "Completed" como hoje, para os testes.

### Sem ID na tela (Q10, Q11, K3)

Helpers em `frontend/src/labels.ts`:

- `productLabel(product)` = "Nome — Categoria — unidade" (já usado nos seletores, sem o ID). Nos botões do catálogo e do histórico: `aria-label` "Edit <nome>, <categoria>, <unidade>" e equivalentes (Delete, Confirm delete, Keep).
- `purchaseLabel(purchase)` = "<data> — <mercado> — <total>" para `aria-label` de compra (Edit, Delete, Confirm delete, Keep, e o formulário "Edit purchase ...") e para o título do formulário de edição.
- `disambiguate(items, name)` devolve "Nome (i de n)" só quando há nomes repetidos, pela ordem da lista; usado em mercados (lista, `aria-label`, opções dos seletores, histórico por mercado), membros e no rótulo do responsável principal (`App.tsx`).
- Alvos de `disambiguate` além dos acima: em `FamilyPage.tsx`, `Edit member name ${member.id}`, `Save member`, `Cancel edit` e o `{member.id}` visível; em `StorePage.tsx`, `Edit`, `Delete`, `Confirm delete` e `Keep` com `${store.name} ${store.id}`. Todos passam a usar o nome (com "(i de n)" se repetido), sem ID.
- Remoções de texto visível: linha com `{purchase.id}` e `{store.id}`, `{item.product.id}`, `{store.id}` nos mercados, "Family ID: ..." e `{member.id}` na Família, ` — {store.id}` e ` — {product.id}` nos seletores (`PurchaseFormFields`, `ReceiptImport`).
- A `key` do React e o `id` de elementos HTML internos continuam usando IDs; não são lidos por leitor de tela. O foco em itens da lista (`item-more-<id>`) fica.
- Teste de varredura (SC-003): Playwright percorre as telas com dados mockados de IDs reconhecíveis (por exemplo, UUIDs) e falha se algum aparecer em `innerText`, no texto das `option` ou em algum `aria-label`. A varredura visita Família, Mercados e Compras com nomes e dados duplicados, além do catálogo, da despensa e da revisão do cupom.

### Guia de interface (Q13)

Duas regras curtas em `docs/ui-guidelines.md`, em "Padrões no celular" e em nova linha de "Estados": "Lista que pode passar de 20 itens usa o controle de páginas único (`Pagination`, 20 por página) e busca por nome quando a pessoa precisa achar um item" e "Tela nunca mostra ID técnico, nem em `aria-label`; registros de mesmo nome se diferenciam por dado que a pessoa entende". A linha atual "Item marcado fica riscado e vai para o fim da lista" passa a dizer que o item marcado fica riscado e vai para o grupo recolhido "Completed (N)" no fim da lista (US4), para a regra nova não contradizer a antiga.

## Interface

Textos em inglês: "Previous page", "Next page", "Page X of Y", "N items", "No items match.", "Search products", "Search pantry", "Search receipt items", "Select all matching", "Completed (N)". Estilos na folha existente, com os tokens de `docs/ui-guidelines.md`; barra de páginas com `flex-wrap` e sem rolagem horizontal a 360 px.

## Validação

- **Funções puras** (o frontend só tem Playwright, sem vitest nem RTL): `clampPage(page, total)` e `slicePage(items, page)` ficam em `pagination.ts` como funções puras, junto com `matchesQuery`, `disambiguate`, `purchaseLabel` e `productLabel`; são testadas no Playwright sem `page` (acento, maiúscula, vazio, ajuste da página). O hook `usePagination` e o componente `Pagination` são cobertos pelo Playwright com mocks.
- **Playwright com mocks** (360 px), novo `frontend/tests/long-lists.spec.ts`: cupom de 200 itens com 10 páginas; grupo de produto novo com linhas em páginas diferentes (busca por grupo, "Select all matching", erro de `confirm()` focando a primeira linha do grupo); troca de família ou de seção reinicia busca e página; erro de carga sem lista vazia nem "Page 0 of 0" e sem `Pagination`; busca e "Other" combinados, voltando à página 1; lote global ("Select all matching" com produtos de várias páginas e aplicar); confirmação com item inválido em outra página levando a ela; valor preservado ao trocar de página; catálogo com 60 produtos e busca sem acento; despensa com status e busca; excluir o último item da última página; compras e itens de uma compra; lista curta sem botões de página; lista de compras com "Completed (N)"; varredura sem ID; sem rolagem horizontal.
- **Testes existentes:** ajustar só a navegação até a página (ou a busca) e os rótulos sem ID, sem mudar o que verificam. Backend real: cupom, catálogo, compras e despensa seguem verdes, com um cupom grande de ponta a ponta.
- **Gates:** lint, build e suíte do frontend; o backend não muda.

## Alternativas

- **Paginar na API:** descartada (Vision).
- **Rolagem infinita:** descartada (Vision).
- **Paginar renderizando só a página e mantendo o estado no pai:** é o escolhido; a alternativa de esconder a página com CSS manteria 200 linhas montadas, contra o objetivo.

## Riscos Técnicos

- **ReceiptImport:** componente grande; mudar só a seleção do que renderizar e o ramo de erro de `confirm()` (K2). Coberto pelos testes 035 e 036 existentes.
- **Rótulos sem ID:** testes antigos que localizam botões pelo ID precisam de ajuste (K3).
