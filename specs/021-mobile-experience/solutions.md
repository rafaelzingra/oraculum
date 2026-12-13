# Solutions: Feature 021 - Mobile Experience

**Feature Branch**: `spec/021-mobile-experience`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q7 decididas no modo autônomo).

## Objetivo

Adaptar ao celular a navegação, a lista de compras e o registro de compra, só com CSS e pequenos ajustes de marcação no frontend. Sem backend, contrato de API, schema ou dependência. Não há contrato de API nesta feature.

## Decisões Técnicas

### Um DOM, dois layouts

A marcação serve desktop e celular; o que muda é o CSS em `@media (max-width: 720px)` (o breakpoint que já existe em `App.css`, Q7). Acima de 720 px nada muda de aparência nem de comportamento, o que preserva os testes de desktop (1280 px). Os testes de 390 px que usam o menu colapsável são reescritos (Validação). Os nomes acessíveis atuais ("Navigation menu", "Complete <nome>", "Mark necessary <nome>", "Remove <nome> from shopping list", rótulos do formulário de compra) não mudam. Os testes não usam o texto "Oraculum", então a marca extra na barra superior não colide.

### Navegação: barra inferior (Q1, Q2)

Em `Layouts.tsx`:

- A `<aside class="sidebar">` e o `<nav aria-label="Main navigation">` continuam os mesmos, com os mesmos links. No celular, o CSS fixa a `aside` embaixo da tela (`position: fixed; inset: auto 0 0 0`), mostra só o `nav` em grade de colunas iguais (4 com família, 1 sem) e oculta marca, rodapé, subitem "Family members", itens `navigation-unavailable` e o botão "Navigation menu" (`.menu-toggle`).
- Cada link vira coluna com ícone sobre o texto, `min-height: 56px`, e o link de `aria-current="page"` usa fundo e cor de texto escuros (contraste de 4,5:1, e o texto já o identifica). Padding inferior com `env(safe-area-inset-bottom)`.
- O `ApplicationLayout` ganha `<Brand />` dentro do `header.topbar`, em um `div.topbar-brand` com `display: none` no desktop. No celular, a barra superior mostra a marca e o menu da conta (`.topbar-search` e o botão de notificações ficam `display: none`; só o `profile-menu` fica).
- O estado `menuOpen` e o handler de Escape continuam no código, porque o menu colapsável ainda não é removido do desktop estreito acima de 720 px. Como o botão fica oculto no celular, o `menuOpen` nunca abre nele.
- O helper `openSection` de `tests/helpers.ts` já clica no link quando ele está visível, então os testes de navegação funcionam sem alteração.
- `.application-content` ganha `padding-bottom` de `calc(72px + env(safe-area-inset-bottom))` no celular, para a barra não cobrir o fim da tela (FR-008).
- Teclado virtual: a barra é `fixed`. `html` ganha `scroll-padding-bottom` igual ao padding inferior do conteúdo, para o campo focado rolar até ficar acima da barra (Edge Cases). Teste: `focus()` no último campo do formulário de compra e `toBeInViewport`.

### Lista de compras (Q3)

Em `ShoppingList.tsx`, `renderItems`:

- Cada item vira cartão em uma coluna no celular (`.list-item` já vira uma coluna em 720 px). O botão de status (o mesmo `Button`, mesmo `aria-label`) fica com `min-height: 44px` e largura total do cartão. É o "marcar com um toque" (FR-003).
- O item concluído (`status === 'completed'`) ganha a classe `shopping-item--completed`, com o nome riscado. O texto `Completed` já aparece no cartão (`<span>{title}</span>`), então a informação não é só visual.
- **Menu do item:** um botão `More` por item (`aria-label="More actions for <nome>"`, `aria-expanded`), controlado por um estado `openMenuId` (um menu aberto por vez, fecha ao remover ou com Escape). O botão "Remove" existente (mesmo `aria-label`) fica dentro de um `div.item-menu`. No desktop, o botão `More` é `display: none` e o `.item-menu` é sempre visível. No celular, `.item-menu` é `display: none` e `.item-menu--open` o mostra, e o botão "Remove" tem `min-height: 44px`. Sem gesto de deslizar.
- O formulário "Product" + "Add to list" já fica no topo da lista (FR-003/US2-5), em coluna no celular pelo `.inline-form`. `.form-actions` mantém os botões lado a lado com 44 px de altura.
- Não há outras mudanças de comportamento: `changeStatus` e `removeItem` seguem como estão.

### Botão flutuante "Read receipt" (Q4)

- `ShoppingPage` renderiza `<a class="receipt-fab" href="#receipt-import">Read receipt</a>` (ícone de QR e texto) depois dos painéis. `.receipt-fab` é `display: none` no desktop e, no celular, `position: fixed; right: 1rem; bottom: calc(72px + env(safe-area-inset-bottom) + .75rem)`, `min-height: 48px`, botão primário.
- O `Panel` (`Visual.tsx`) já aceita `id`; o `ReceiptImport` passa `id="receipt-import"` e o título `<h2>Import receipt</h2>` ganha `tabIndex={-1}`. O clique no FAB chama `preventDefault`, faz `scrollIntoView({ block: 'start' })` no painel e foca o `h2`. "Take photo" é um `label` com `input type="file"`, não um botão, e por isso não recebe o foco. O teste verifica o `h2` focado e o painel em `toBeInViewport`. O `href` fica como fallback sem JavaScript. O `Panel` não muda.
- **Espaço do FAB:** a tela Shopping ganha, no celular, `padding-bottom` extra no conteúdo (`calc(72px + 48px + 1.5rem + env(safe-area-inset-bottom))`) para o FAB não cobrir o último conteúdo (FR-008). Não altera o hash da URL, para não colidir com a navegação por hash do shell.
- **Escondido na revisão:** `body:has(.receipt-review) .receipt-fab { display: none }` (o `.receipt-review` já existe na revisão da 017). O estado de falha (`.receipt-failure`) não precisa esconder o botão.
- A tela Shopping só existe com família, então o FAB nunca aparece sem família.
- A `.receipt-confirm` sticky da 017 muda, no celular, de `bottom: 0` para `bottom: calc(56px + env(safe-area-inset-bottom))`, para ficar acima da barra inferior (FR-008).

### Registro de compra e "Purchases" (Q5)

Em `PurchaseRegistration.tsx` e `PurchaseList.tsx`, só classes e CSS:

- Cada item da compra (o `div.form` por item) ganha a classe `purchase-item-card`: borda, raio, fundo e padding, em coluna. O botão "Remove item N" e "Add item" têm `min-height: 44px`. Os rótulos e textos ficam iguais. Quantidade e preço já usam `inputMode="decimal"`.
- `.form-actions` do formulário: botões em coluna cheia no celular (`flex-direction: column`), 44 px.
- "Purchases": o `ListItem` de cada compra vira cartão: `strong` da data em destaque (maior), `overflow-wrap: anywhere` em tudo, a lista de itens (`ul`) com `padding-left` menor e quebra de linha. Os identificadores exibidos hoje continuam (são parte do conteúdo atual).

### Sem rolagem horizontal (Q6)

- `.application-content`, `.panel` e `.list-item` já têm `min-width: 0`. Onde um teste de 360 px achar estouro (selects com opções longas, linhas de produto no catálogo, cartões de mercado), a correção é local: `min-width: 0`, `overflow-wrap: anywhere` e `max-width: 100%`. Sem redesenho das telas Family, Pantry, Markets e Products.
- `html, body { overflow-x: hidden }` NÃO é usado: esconderia o estouro em vez de corrigi-lo.

## Validação

- **Playwright com mocks, viewport 360 x 740**, arquivo novo `frontend/tests/mobile-experience.spec.ts` (`test.use({ viewport: { width: 360, height: 740 } })`), no padrão de mocks de `shopping-list-list.spec.ts`, `purchase-create.spec.ts` e `receipt-import.spec.ts`:
  - **US1:** barra inferior com os 4 destinos e sem família só Family; `aria-current` na área atual; alturas de pelo menos 44 px (`boundingBox`); troca de área leva ao topo; sem barra inferior a 1280 px (o shell da 006 permanece).
  - **US2:** cartões de item, status em um toque, "Completed" com texto, menu `More` abre e "Remove" remove, o botão "Remove" não é visível antes de abrir o menu, "Add to list" no topo; estados carregando, vazio e erro distintos.
  - **US3:** "Read receipt" visível acima da barra, leva e foca o painel do cupom; some com a revisão aberta e a confirmação fica acima da barra; registro de compra com dois itens em cartões; "Purchases" com cartões; quantidade e preço com `inputmode="decimal"`.
  - **Rolagem:** `scrollWidth <= innerWidth` em Family, Shopping (com lista, revisão do cupom e compras), Pantry e Markets.
  - **Alvos de 44 px** medidos nos controles de SC-002.
- **Regressão (SC-003):** a suíte existente passa, com duas reescritas necessárias porque o celular perde o botão "Navigation menu" e o subitem "Family members":
  - `store-list.spec.ts` (linhas 36-41): clica "Navigation menu" sem condição. Passa a navegar pelos links da barra inferior (ou por `openMarkets` do helper), mantendo a verificação de Markets ao topo e do retorno a Family.
  - `federated-auth.spec.ts` (linhas 122-139): exige o botão visível e testa o menu por teclado em 390 px. Passa a verificar a barra inferior (links visíveis e acessíveis por teclado, `aria-current`) e o acesso aos membros pela tela Family, mantendo o objetivo de navegação por teclado. O teste do menu colapsável acima de 720 px e abaixo da largura de desktop não existe mais no celular; fica coberto pela US1.
  - Atenção também a `shopping-list-status.spec.ts`, que clica nos botões da lista (a 1280 px nada muda).
- **Backend:** sem mudança e sem teste novo.

## Alternativas

- **Menu colapsável como único menu:** mantém o código atual, mas exige dois toques por troca e contraria o mock (Q1). Descartada.
- **`<details>` para o menu do item:** o conteúdo fechado não pode ser mostrado só no desktop por CSS, e o "Remove" sumiria dos testes atuais em 1280 px. Descartada em favor do botão `More` com estado.
- **Gesto de deslizar para apagar:** exige biblioteca ou eventos de toque e alternativa acessível (Q3). Descartada.
- **Biblioteca de UI (Tailwind, MUI):** dependência nova sem necessidade. Descartada.

## Riscos Técnicos

- **Barra fixa cobrindo conteúdo:** padding inferior no conteúdo e deslocamento da confirmação fixa; coberto pelos testes de US1-5 e US3-2.
- **`:has()`:** disponível nos navegadores atuais de celular. Sem suporte, o FAB apareceria durante a revisão e a confirmação ainda ficaria utilizável (o FAB fica acima da confirmação só em área livre). Aceito.
- **Testes existentes que dependem do menu:** o helper `openSection` cobre os dois casos, mas `store-list.spec.ts` e `federated-auth.spec.ts` não o usam e são reescritos (ver Validação).
