# Solutions: Feature 042 - Product Grid

**Feature Branch**: `spec/042-product-grid`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q7).

## Objetivo

Trocar a lista de linhas por grade de cartões no catálogo e na despensa, com as ações num painel aberto pelo toque. Só frontend.

## Contrato de API

Nenhuma mudança. Usa as respostas atuais de produtos e despensa (`name`, `category`, `unit`, `photoUrl`, `photoPending`, `status`, `lastPurchaseDate`, `adjusted`). Nenhum ID é exibido (039); IDs só em chaves de lista, `aria-controls` e estado interno.

## Decisões Técnicas

### Componentes (`frontend/src/components/`)

- **`ProductCard`**: `<button type="button" className="product-card">` (com `id` opcional, `product-card-<id>` no catálogo e `pantry-card-<id>` na despensa, só para devolver o foco ao cartão ao fechar o painel; não é texto visível) com `ProductThumb` em tamanho grande, nome e `badge` opcional (ReactNode, usado pelo status da despensa). Props: `id?`, `name`, `category`, `photoUrl`, `badge?`, `label`, `expanded`, `onSelect`. `aria-label={label}`, `aria-haspopup="dialog"`, `aria-expanded`.
- **`ProductThumb`**: ganha `size?: 'small' | 'large'` (padrão `small`, 40 px, usado por lista de compras e revisão do cupom; `large` ocupa a largura do cartão, `aspect-ratio: 1`, emoji grande). Sem mudar `alt=""` nem a queda para o ícone.
- **`ProductActions`**: `<section role="dialog" aria-label="Actions for <nome>">` com título (`h3`, foco ao abrir), `children` (detalhes e botões de cada tela) e botão "Close". Esc fecha e devolve o foco ao cartão (`onClose` recebe o foco do pai).

### Grade (CSS em `App.css`)

`.product-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: .75rem; list-style: none; margin: 0; padding: 0 }`; `.product-card { aspect-ratio: 1; min-height: 44px; ... }` com nome em até 2 linhas (`-webkit-line-clamp: 2`), `min-width: 0`. O cartão da despensa mostra o status com as classes `pantry-status--*` existentes. Remove os usos de `.has-thumb` do catálogo e da despensa e `.pantry-menu`/`.pantry-list` (código morto); `has-thumb` continua nas telas em linha. O painel é renderizado uma vez, logo abaixo da grade (fora da `ul`), com o cartão aberto marcado por `aria-expanded`; ao abrir, o painel rola para a vista (`scrollIntoView({ block: 'nearest' })`). Foco: Esc, "Close" e o toque no cartão aberto devolvem o foco ao cartão; ao fechar por troca de busca, filtro ou página o foco já está fora do painel (campo de busca, botão de filtro ou paginação, que o `usePagination` leva ao título), então nada se perde; ao remover da despensa o cartão some e o foco não é movido.

### Catálogo (`ProductCatalog.tsx`)

`<ul className="product-grid">` com um `<li>` por produto da página (`pagination.pageItems`), cada um com `ProductCard`. Estado novo `openId: string | null` no pai, junto de `editing`, `confirming`, `photoFor`, `itemNotice`. O painel de `openId` mostra categoria e unidade, "Edit", "Photo", "Delete" (mesmos rótulos, `aria-label` e regras de hoje) e, no lugar delas, o formulário de edição, a confirmação de exclusão ou o `ProductPhotoDialog`, conforme o estado. Excluir com sucesso, trocar de página, busca ou nova abertura fecham/trocam o painel (o estado guarda `{ id, key: `${query}|${page}` }` e é limpo no render quando a chave muda ou o produto sai de `pageItems`, como o menu da despensa). Criar produto, busca, paginação, `usePhotoSync` e `PhotoCredit` ficam como estão.

### Despensa (`PantryPage.tsx`)

`<ul className="product-grid">` com `ProductCard` e selo `statusLabel`. O painel de `openId` mostra categoria e unidade, "Last purchase DD/MM/AAAA", "Adjusted manually" e as ações "Ran out", "Still have" e "Remove" (mesmos `aria-label` de hoje). Remove `openMenu` e o menu "More". `remove` fecha o painel só quando a remoção dá certo (em falha o painel fica aberto com `removalError`); `adjust` mantém o painel aberto com o item atualizado; `adjustError`/`removalError` aparecem no painel. `openId` é limpo no render quando o produto não está em `pagination.pageItems` (mesma chave `${filter}|${query}|${page}` do menu atual). `version`, `pending`, `refreshPhotos` e o aviso "Removed X" / "Undo" da 040 não mudam.

### Testes (Playwright, `frontend/tests/`)

- Novo `product-grid.spec.ts`: 2 colunas (contadas pelas posições dos cartões) e sem rolagem horizontal a 360 px no catálogo e na despensa (SC-001), painel do catálogo fechando ao mudar busca ou página, painel da despensa fechando ao remover com sucesso e ficando aberto com o erro quando a remoção falha, colunas a 1024 px, status em texto no cartão (SC-004), paginação, busca e filtro (SC-003), abrir, trocar e fechar o painel (Esc, Close, troca de página), foco devolvido.
- Atualizar para abrir o painel antes de usar "Edit", "Photo", "Delete", "Ran out", "Still have", "Remove": `catalog-edit`, `catalog-integration`, `product-photo-dialog`, `product-photos`, `pantry-cleanup`, `pantry-cleanup-integration`, `mobile-experience` e os demais que a busca por esses rótulos apontar (K1, SC-002). `shopping-list-cycle` só muda se tocar nesses fluxos.

## Riscos Técnicos

[Grill](grill.md) K1 a K3. Não há risco de dados: nada é gravado de forma nova.

## Validação

`npm test`/Playwright do frontend com a suíte completa (SC-002), mais o novo `product-grid.spec.ts`. Backend inalterado; rodar a suíte só para confirmar que nada quebrou. Print de celular da grade do catálogo e da despensa no PR.
