# Solutions: Feature 079 - Shopping List First

**Feature Branch**: `spec/079-shopping-list-first`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend: marcação, estado local, textos e CSS. Sem endpoint, banco ou dependência; contrato de API inalterado (manter, manter todas e remover sugestão chamam o mesmo de hoje).

## Sugestões recolhidas (`ShoppingList.tsx`, `renderSuggestions`)

- Estado `suggestionsOpen: boolean | null`, iniciado em `null`. Quando a lista termina de carregar, vira `items.length === 0` (Q2); depois só o toque muda. Não é persistido (Q1).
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

Remover as chaves `shopping.keep*`, `shopping.suggested` e `shopping.remove_suggestion_aria` se ficarem sem uso (K2); manter paridade pt/en e `no-literal-text`.

## Botão flutuante (`ShoppingPage.tsx`, Q5)

Renderizar o `<a className="button button--primary receipt-fab">` só quando `!offline && (section === 'menu' || section === 'history')`. O CSS de `.receipt-fab` e o `padding-bottom` por `:has(.receipt-fab)` ficam como estão (o espaço some sozinho onde o botão não existe). O menu e a navegação continuam levando a `#shopping-list/receipt`.

## Estilos (`App.css`)

Classes `suggestions-toggle` (largura total, 44 px, seta com `transform`), e ajuste de `.suggestions` para a área recolhida não deixar margem. Tokens dos dois temas; sem rolagem horizontal em 360 px.

## Testes

- Playwright (360 x 640 e 1440 px, pt e en): com 7 sugestões e 15 itens, o campo, o progresso e o primeiro item aparecem sem rolar; linha "Sugeridos (7)" recolhida e `aria-expanded` muda ao tocar; lista vazia com sugestões abre sozinha; voltar à tela recolhe; adicionar e dispensar mantêm aberto e o contador cai; "Adicionar todas" esvazia e some a linha; botões com os novos nomes; sem botão flutuante na Lista e na Compra manual, com ele no menu e no Histórico; nenhum controle coberto; sem rolagem horizontal; offline desliga os botões.
- Atualizar testes que usavam "Manter", "Manter todas", "Remover" das sugestões e o botão flutuante na Lista; paridade pt/en, `no-literal-text`, `tsc` e lint.
