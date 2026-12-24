# Solutions: Feature 075 - Product Search Box

**Feature Branch**: `spec/075-product-search-box`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend: um componente, uma função pura e textos. Sem endpoint, banco, dependência ou serviço; contrato de API inalterado (adicionar à lista, trocar status, registrar, editar e importar compra seguem como hoje).

## Busca

`frontend/src/utils/productSearch.ts`:

```ts
type SearchOption = { value: string; name: string; category?: string; unit?: string; tag?: 'new' | 'in_list' | 'in_list_done' }
normalize(text: string): string            // NFD, sem marcas, minúsculas, espaços colapsados
buildIndex(options: SearchOption[]): IndexedOption[]   // normaliza o nome uma vez
searchProducts(index, query, limit = 8): { results: SearchOption[]; hasMore: boolean }
```

- Consulta vazia (ou só espaços) devolve vazio (D1).
- Combina se todas as palavras da consulta aparecem como prefixo de alguma palavra do nome ou como trecho do nome; "integral" acha "Leite integral" (Q4 define a ordem: começa com o texto, depois o resto, alfabético pt-BR).
- `hasMore` é verdadeiro quando há mais de 8 combinações.

## Componente

`frontend/src/components/ProductSearchBox.tsx` (Q3, Q5, Q6, Q7):

```tsx
<ProductSearchBox
  label={string}                 // rótulo visível da caixa
  options={SearchOption[]}       // produtos da tela (no cupom, inclui os novos)
  value={string}                 // value da opção escolhida, '' se nenhuma
  onSelect={(option: SearchOption) => void | boolean | Promise<void | boolean>}  // false mantém o texto (falha ao adicionar)
  onClear?={() => void}          // texto digitado apaga a escolha (registro e cupom)
  clearOnSelect?={boolean}       // lista de compras: limpa e mantém o foco
  disabled?={boolean}
  invalid?={boolean}             // aria-invalid
  extraAction?={ReactNode}       // ação fixa entre a caixa e os resultados (cupom: cadastrar produto)
  noResultAction?={ReactNode}    // atalho "Cadastrar em Produtos" (lista, registro e edição) ou nada
/>
```

- Estado interno: texto, índice ativo, abertura. O índice vem de `useMemo(buildIndex, [options])`; os resultados só são calculados enquanto a caixa está aberta e em foco.
- Marcação: `input role="combobox"` com `aria-expanded`, `aria-controls`, `aria-activedescendant`; abaixo, `ul role="listbox"` (sem nome próprio, ligado por `aria-controls`) com `li role="option"` (mín. 44 px) no fluxo da página; `role="status"` oculto visualmente com "N resultados" ou "Nenhum produto encontrado". Setas, Enter e Esc conforme a spec; perder o foco fecha; focar chama `scrollIntoView({ block: 'nearest' })`.
- Com `value` preenchido o texto da caixa é o nome da opção; ao digitar, chama `onClear` e passa a mostrar resultados.
- Item de aviso "digite mais para ver os outros" quando `hasMore`; com zero resultados mostra "Nenhum produto encontrado" e `noResultAction`.
- Estilos em `App.css` seguindo a lista da 058 e `docs/ui-guidelines.md`; tokens de cor dos dois temas.
- Textos em `i18n/{pt,en}` (`product_search.*`: resultados, nenhum encontrado, digite mais, já na lista, já na lista comprado, novo, atalho de cadastro). Paridade pt/en e `no-literal-text`.

## Telas

- **Lista de compras** (`ShoppingList`): troca o `<select>` e remove "Adicionar à lista" e "Cancelar" e `selectedProductId`. `options` = produtos, com `tag` conforme o item da lista (`necessary` -> `in_list`, `completed` -> `in_list_done`). `onSelect`: `in_list` fecha e limpa sem chamada; `in_list_done` chama `changeStatus(item, 'necessary')`; sem tag chama `addShoppingListItem` (mesma `runMutation`), `clearOnSelect` e foco volta à caixa; em falha o texto fica e a mensagem de erro aparece. Atalho sem resultado: link para Produtos na mesma aba (`noResultAction`).
- **Registro e edição de compra** (`PurchaseFormFields`): troca o `<select>` do item; `value` = `entry.productId`; `onSelect` faz `changeItem(index, { productId, unitChangedTo: undefined })`; `onClear` zera o `productId`. Opções com categoria e unidade. `PurchaseFormFields` passa `noResultAction` com link para Produtos em nova aba (`target="_blank"`, `rel="noopener"`), para não perder o `draft`; ao voltar o foco para a aba, `PurchaseRegistration` (dona do `draft` e dos produtos) escuta `visibilitychange` num `useEffect` com cleanup e, com `document.visibilityState === 'visible'`, chama `onCatalogChanged` para recarregar os produtos (Q8). Destino do link: `settingsRoute` com `#settings/products`. A validação de `draftToInput` não muda.
- **Cupom** (`ReceiptImport`): troca só o `<select>` de produto da linha (linhas não automáticas). `options` = produtos (`p:<id>`), produtos locais e automáticos (`n:<key>`, `tag: 'new'`); `onSelect` chama `selectProduct(line, value)`; `onClear` limpa o `productRef`. O botão de cadastrar produto passa a ficar logo abaixo da caixa (`extraAction`, antes dos resultados, para não mudar de lugar quando a lista abre ou fecha) e abre o mesmo formulário (`CREATE` de hoje); some a `<option>` `CREATE`. `invalid` mantém o `aria-invalid` de hoje.

## Testes

- Unitário de `productSearch`: acento, maiúscula, qualquer palavra, ordem, limite de 8 e `hasMore`, consulta vazia; desempenho: `searchProducts` com 1000 produtos abaixo de 50 ms por consulta (SC-001), medido aqui e não no Playwright.
- Playwright (360 e 1440 px, pt e en): digitar e achar com 1000 produtos; teclado (setas, Enter, Esc); em 360 px a caixa focada fica dentro da viewport (`scrollIntoView` ao focar); sem resultado no registro, o atalho abre Produtos em nova aba e o rascunho continua intacto; "já na lista" sem duplicar; item comprado volta para "Falta comprar"; falha mantém o texto; sem resultado e atalho; registro e edição escolhendo e trocando produto; cupom com 200 itens (no máximo um `role=listbox` no DOM), produto novo achado, cadastrar produto disponível, texto sem escolha dá o erro de hoje; sem rolagem horizontal; alvos de 44 px.
- Atualizar os testes existentes que usam `selectOption` de produto; paridade pt/en, `no-literal-text`, `tsc` e lint.
