# Solutions: Feature 035 - Receipt Bulk Registration

**Feature Branch**: `spec/035-receipt-bulk-registration`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q7).

## Objetivo

Preencher unidade e categoria de todo produto novo do cupom e permitir corrigi-las em lote, só no frontend (`services/receipt.ts`, `services/receiptSuggestions.ts` intocado, `ReceiptImport.tsx` e `App.css`). Sem backend, schema, dependência ou contrato novo: o `POST /families/me/purchases` da 017/034 já recebe `newProducts` com categoria e unidade válidas. Não há contrato de API nesta feature.

## Decisões Técnicas

### Unidade (Q1, Q2)

`equivalentUnit` em `services/receipt.ts` passa a ser total: devolve sempre uma `ProductUnit`. Tabela, depois de `trim().toUpperCase()`:

| Unidade | Códigos |
|---|---|
| unidade | UN, UND, UNID, PC, PCT, CX, FD, DZ e qualquer outro |
| quilograma | KG, KGS |
| grama | G, GR |
| litro | L, LT, LTS |
| mililitro | ML |

Efeitos, todos pela mesma função, sem segunda regra:

- `newAuto` (`unit: equivalentUnit(line.unit)`) nunca fica vazio.
- `withProduct` compara `equivalentUnit(line.unit) === unit`, então o código desconhecido com produto em "unidade" mantém quantidade e preço (FR-002).
- O aviso `noEquivalence` da 017 só aparece quando a unidade do produto difere da inferida.
- **Efeito na 017 manual (Grill Q1):** vale também para produto existente e criação manual; código desconhecido com produto em "unidade" copia quantidade e preço e não mostra o aviso. Coberto por teste.
- Sem conversão: `DZ` e `CX` viram "unidade" com a quantidade do cupom.

### Categoria (Q3)

Em `newAuto`, `category: suggested ?? 'other'`, com `suggestedCategory` continuando `null` quando não há sugestão. O selo "Suggested category" só aparece com sugestão (034). Novo selo "Category not identified" (`receipt-badge`) quando `suggestedCategory === null && category === 'other'`. `validAuto` e a validação ao confirmar ficam como estão (categoria vazia só acontece se a pessoa escolher "Select a category"). `receiptSuggestions.ts` não muda: `suggestCategory` continua devolvendo `null`, e `other` de parecido continua ignorado.

### Estado de lote e filtro (Q4 a Q7)

O `ReceiptImport` ganha, sem tocar nas regras de grupo da 034:

- `selected: Set<string>` de chaves de produto automático (`auto-<n>`), `onlyOther: boolean`.
- **Visibilidade:** uma linha é escondida quando `onlyOther` está ligado e o grupo dela não tem produto automático em `other`. Linhas escondidas continuam em `lines` e na confirmação. O texto "Showing M of N items" conta linhas.
- **Seleção:** a caixa "Select item N" aparece no cartão da primeira linha do grupo com produto automático (mesmo lugar dos campos da 034). "Select all shown" seleciona os automáticos visíveis; "Clear selection" esvazia. `selected` é limpo ao mudar `onlyOther`, ao aplicar, e quando o produto automático some (`dropAutos`).
- **Aplicar:** `applyBulk(category, unit)` percorre `selected` e chama a lógica de `updateAuto` uma vez para o conjunto (um `setAutoProducts` e um `setLines`), de modo que a troca de unidade recalcula quantidade e preço pela `withProduct` de todas as linhas dos grupos afetados. Conta as linhas (não os produtos) que ficaram com quantidade ou preço vazios por causa da troca e mostra "N lines need quantity and price." (K1). Contadores: "N selected" e "Apply to N selected items" contam produtos novos (grupos); "Showing M of N items" e a mensagem acima contam linhas. O destaque ao confirmar é a validação `attempted` da 017, sem código novo.
- **Barra de lote** (`div.receipt-bulk`, dentro de `form.receipt-review`, antes das linhas, só com pelo menos um produto automático): "Show only items in Other" (caixa), "Select all shown", "Clear selection", "N selected", `CategorySelect` "Bulk category" (a opção vazia fica como "Select a category"), `select` "Bulk unit" (opção vazia "Select a unit"), botão "Apply to N selected items", desabilitado sem seleção ou sem categoria nem unidade escolhida. Depois de aplicar, os selects voltam ao vazio.
- Filtro ligado sem linhas visíveis: "No items in Other."

### Interface

Textos em inglês. A barra de lote é um bloco `receipt-inline-form` em coluna, não fixo. Controles com 44 px e `overflow-wrap: anywhere`. A confirmação fixa (021) continua no rodapé. Sem mudança de DOM acima de 720 px além da barra de lote.

## Validação

- **Unitários** (`frontend/tests/receipt-units.spec.ts`, Playwright sem `page`, padrão da 034): `equivalentUnit` para cada código da tabela, minúsculas e espaços, código desconhecido e vazio.
- **Playwright com mocks** (360 px), `frontend/tests/receipt-bulk-registration.spec.ts`, no padrão de `receipt-auto-registration.spec.ts`:
  - **US1:** itens com PCT, CX, LT e código desconhecido vêm em "unidade"/"litro" com quantidade e preço; descrição não identificada vem em "Other" com "Category not identified"; descrição identificada mantém "Suggested category"; cupom de 200 itens confirmado sem tocar nos itens e corpo enviado com `newProducts` válidos (SC-001, FR-008).
  - **US2:** lote de categoria para 3 itens selecionados; lote de unidade que esvazia quantidade e preço e informa a contagem; grupo de mesma descrição aplicado uma vez; "Apply" desabilitado sem seleção ou sem valor; "Select all shown" e "Clear selection".
  - **US3:** filtro mostra só "Other" com "Showing M of N items", itens corrigidos saem da vista, itens escondidos seguem na compra enviada, seleção limpa ao mudar o filtro, "No items in Other.".
  - Lote de unidade diferente da do cupom e depois "Confirm purchase": quantidade e preço vazios ficam `aria-invalid` e aparece "Review the highlighted fields before confirming.".
  - Fluxo manual: código desconhecido com produto existente em "unidade" copia quantidade e preço e não mostra o aviso de unidade.
  - Sem rolagem horizontal e alvos de 44 px na barra de lote.
  - **Ajuste dos testes da 017/034** que esperam unidade ou categoria vazia (`receipt-import.spec.ts`, `receipt-auto-registration.spec.ts`), sem mudar o que verificam (K4).
- **Backend real** (`receipt-import-integration.spec.ts`): importar um cupom com unidade desconhecida e descrição não identificada, confirmar sem editar e ver no catálogo produtos em "unidade" e "Other".
- **Backend:** sem mudança de código nem teste.

## Alternativas

- **Fallback só nos produtos automáticos:** duas regras de unidade e quantidade vazia no fallback. Descartada (Grill Q1).
- **Backend inferindo unidade e categoria:** mudaria o contrato do rascunho sem ganho; a 034 já decidiu calcular no navegador. Descartada.
- **Virtualizar a lista de 200 cartões:** complexidade sem necessidade; o filtro e o lote resolvem o uso. Descartada.

## Riscos Técnicos

- **Testes antigos:** os que esperam campo vazio quebram (K4). Ajustados na task do fallback.
- **Estado de seleção desatualizado:** chaves de grupos desmarcados ou removidos. Mitigado limpando `selected` em `dropAutos` e filtrando por chaves existentes ao aplicar.
- **Quantidade esvaziada em lote (K1):** informada na tela e destacada ao confirmar.
