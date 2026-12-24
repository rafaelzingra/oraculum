# Solutions: Feature 068 - Compact Pantry

**Feature Branch**: `spec/068-compact-pantry`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend: CSS e marcação. Sem endpoint, banco, dependência ou serviço novo; contrato de API inalterado.

## Cartão

`ProductCard` (compartilhado por Despensa e Produtos, Q1) mantém as props e o `<button>` (`aria-label`, `aria-haspopup`, `aria-expanded`, `aria-controls`, `id`). Muda a marcação interna e o CSS:

- Linha horizontal: `ProductThumb` pequeno à esquerda (Q4); à direita um bloco com `.product-card-name` (até duas linhas, `line-clamp: 2`, `overflow-wrap: anywhere`) e, abaixo, o `badge` (status da despensa) em uma linha.
- `.product-card`: `display: flex`, `align-items: center`, `gap`, texto alinhado à esquerda, `min-height: 44px`, sem `aspect-ratio`; borda, fundo, foco e estado aberto (`aria-expanded`) como hoje. Remover `.product-card .product-thumb--large` e o tamanho `large` se ficar sem uso.
- Altura (medida em 360 × 740, T005): ícone de 40 px mais padding de .4rem dá cartões de 55 px (acima dos 44 px); o 1º, com nome longo em duas linhas, tem 68 px. Com gap de .5rem, 4 linhas somam 257 px. O limite de baixo é o topo da barra inferior fixa (`.sidebar`, 674 px), não a viewport. Para os 8 cartões caberem (terminam em 632 px), os botões de filtro usam `padding-inline: .6rem` e ficam numa linha só (com o padding padrão o terceiro quebrava e empurrava a grade 52 px). Em Produtos, a grade começa mais abaixo (título, "Add product", busca): 6 cartões inteiros ficam acima do botão flutuante "Read receipt"; a meta de 8 vale para a Despensa (FR-003).
- `.product-grid`: duas colunas (`repeat(2, minmax(0, 1fr))`) e, de 640 px para cima, `repeat(auto-fill, minmax(200px, 1fr))` (Q3); `gap` menor que o atual (.5rem).

## Topo da Despensa

- Remover `.pantry-counters`, `.pantry-counter` e as chaves `pantry.summary` e `pantry.products` (pt e en).
- Os botões de filtro mostram o texto e o número: "Todos 12", "Acabando 4", "Em falta 4" (`all` = total da despensa; `running_low` e `out_of_stock` = contagem por status, como os contadores de hoje). O número vai no mesmo nó de texto do botão, e o nome acessível é o próprio texto. `aria-pressed`, ordem e comportamento dos filtros não mudam.
- Linha "Mostrando X de Y", busca, mensagem de estimativa e paginação ficam (Q5).

## Testes

- Playwright (celular 360 × 740, 20 produtos simulados): pelo menos 8 cartões inteiros dentro da viewport sem rolar; sem rolagem horizontal em 360, 768 e 1440 px.
- Playwright: cartão com nome longo não estoura nem passa de duas linhas; Enter e Espaço abrem as ações; foco volta ao cartão ao fechar; filtros mostram os números e atualizam após "acabou", remover e desfazer.
- Ajustar, sem enfraquecer, todos os specs que usam os contadores ou os nomes dos filtros (Grep por `Pantry summary`, `pantry-counter`, `name: 'All'|'Running low'|'Out of stock'`): `pantry-estimated.spec.ts:87` (`getByLabel('Pantry summary')`), `long-lists.spec.ts:244`, `product-grid.spec.ts:148` e `:151` (nomes com `exact: true` passam a incluir o número, ex. regex) e `pantry-cleanup.spec.ts:82` (`.pantry-counter`, passa a ler o número do botão). Cobrir a tela Produtos no mesmo formato.
- Paridade pt/en e `no-literal-text`; `tsc` e lint.
