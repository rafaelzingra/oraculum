# Solutions: Feature 079 - Shopping List First

**Feature Branch**: `spec/079-shopping-list-first`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend: marcação, estado local, textos e CSS. Sem endpoint, banco ou dependência; contrato de API inalterado (manter, manter todas e remover sugestão chamam o mesmo de hoje).

## Sugestões recolhidas (`ShoppingList.tsx`, `renderSuggestions`)

- Estado `suggestionsOpen: boolean | null`, iniciado em `null`. Quando a lista termina de carregar com sucesso (resposta do servidor ou cópia guardada da 077, o que vier primeiro), vira `items.length === 0` (Q2); em `loadError` vira `false`. Depois de definido, só o toque muda: nem a resposta do servidor que substitui a cópia guardada, nem sugestões que chegam depois da lista o alteram. Não é persistido (Q1).
- Cabeçalho: `<h3>` com um `Button` de largura total e mín. 44 px: texto `shopping.suggested_count` ("Sugeridos ({count})"), `aria-expanded`, `aria-controls="suggestions-list"`, seta que gira por CSS (Q4).
- Área aberta (`id="suggestions-list"`, `hidden` quando recolhida): dica (Q6), "Adicionar todas" (só com 2 ou mais) e a lista de hoje, com os mesmos handlers (`keepSuggestion`, `keepAllSuggestions`, `removeSuggestion`).
- Erro de sugestões, offline e lista sem sugestões: como hoje; sem sugestões a linha não aparece.
- Ordem na tela não muda: campo, notícia offline, sugestões, progresso, itens.

## Textos (`i18n/{pt,en}/shopping.ts`, Q3)

| Chave | pt | en |
| --- | --- | --- |
| `shopping.suggested_count` | Sugeridos ({count}) | Suggested ({count}) |
| `shopping.suggestion_add` | Adicionar | Add |
| `shopping.suggestion_add_aria` | Adicionar {name} à lista | Add {name} to the list |
| `shopping.suggestion_add_all` | Adicionar todas | Add all |
| `shopping.suggestion_add_all_aria` | Adicionar todas as sugestões à lista | Add all suggestions to the list |
| `shopping.suggestion_dismiss` | Dispensar | Dismiss |
| `shopping.suggestion_dismiss_aria` | Dispensar {name} das sugestões | Dismiss {name} from the suggestions |

Saem (pt e en), por ficarem sem uso: `shopping.keep`, `shopping.keep_aria`, `shopping.keep_all`, `shopping.keep_all_aria`, `shopping.suggested` e `shopping.remove_suggestion_aria`. Ficam `shopping.keep_shopping` e `shopping.remove` (usadas em outros lugares). Manter paridade pt/en e `no-literal-text`.

## Botão flutuante (`ShoppingPage.tsx`, Q5)

Renderizar o `<a className="button button--primary receipt-fab">` só quando `!offline && (section === 'menu' || section === 'history')`. O CSS de `.receipt-fab` e o `padding-bottom` por `:has(.receipt-fab)` ficam como estão (o espaço some sozinho onde o botão não existe). Só `ShoppingMenu.tsx` e o botão flutuante apontam para `#shopping-list/receipt`: da Lista e da Compra manual, "Ler cupom" fica a dois toques (voltar, depois "Ler cupom").

## Estilos (`App.css`)

Classes `suggestions-toggle` (largura total, 44 px, seta com `transform`), e ajuste de `.suggestions` para a área recolhida não deixar margem. Tokens dos dois temas; sem rolagem horizontal em 360 px.

## Testes

- Playwright (360 x 640 e 1440 px, pt e en): com 7 sugestões e 15 itens, o campo, o progresso e o primeiro item aparecem sem rolar; linha "Sugeridos (7)" recolhida e `aria-expanded` muda ao tocar; lista vazia com sugestões abre sozinha; voltar à tela recolhe; adicionar e dispensar mantêm aberto e o contador cai; "Adicionar todas" esvazia e some a linha; botões com os novos nomes; sem botão flutuante na Lista e na Compra manual (`.receipt-fab` com `toHaveCount(0)`), com ele no menu e no Histórico, onde a checagem de sobreposição de hoje continua; lista com `loadError` e sem itens mantém as sugestões recolhidas; lista guardada (077) vazia abre as sugestões e a resposta do servidor depois não as altera; sem rolagem horizontal; offline desliga os botões.
- Ajustar os testes existentes: `long-lists.spec.ts` (~l.166), `shopping-menu.spec.ts` (~l.141) e `interface-review.spec.ts` (~l.158), que checam o botão flutuante na Lista ou na Compra manual e/ou os textos "Manter" e "Remover" das sugestões; paridade pt/en, `no-literal-text`, `tsc` e lint.
