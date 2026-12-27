# Solutions: Feature 080 - Compact Receipt Review

**Feature Branch**: `spec/080-compact-receipt-review`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend (`ReceiptImport.tsx`, CSS, `i18n/{pt,en}/receipt.ts`): marcação, estado de tela e textos. Sem endpoint, banco ou dependência; contrato de API inalterado (leitura, `ReceiptDraft` e confirmação como na 035). O estado de linhas, `selected`, `autoProducts` e a montagem do payload não mudam.

## Estado novo

- `openId: string | null`: id do item aberto (Q1). Abrir outro troca; tocar no aberto fecha.
- `rank: Map<string, 0 | 1>`: 0 pendente, 1 pronto. Recalculado (Q2) ao fechar item, aplicar lote, aplicar parecido, remover item e ao entrar na revisão; não ao digitar.
- `bulkOpen: boolean`, começa `false` (Q4).
- Ordem exibida: `visibleLines` ordenadas por `rank` (estável) antes de `usePagination`. O número do item (`n`) continua o índice no cupom (`indexById`), não a posição exibida.

## Pendência

Função pura `pendingReason(line, ctx)` em `services/receipt.ts`, devolvendo a chave do motivo ou `null` (Q2), na ordem: sem produto (`receipt.reason_no_product`), quantidade ou preço inválido/vazio (`receipt.reason_values`), unidade sem equivalência (`receipt.reason_unit`), produto novo em "Outros" (`receipt.reason_category`). Usa as mesmas funções de validação já usadas no `aria-invalid` (`normalizePurchaseDecimal`, `equivalentUnit`, `unitOf`). O motivo calculado ao vivo aparece na linha; só a posição segue o `rank`.

## Linha

`<div className="receipt-line">` com um `<button type="button" className="receipt-row" aria-expanded aria-label="Item {n}: {nome}, {motivo ou pronto}">` (alvo mínimo 44 px) e, quando `openId === line.id`, o painel de campos logo abaixo, na mesma `div` (não fora, para o foco e o scroll ficarem junto).

- Linha 1: `ProductThumb` (se houver), nome (Q7, até duas linhas, sem estourar) e, à direita, "{quantidade} {unidade}" e o preço, `font-variant-numeric: tabular-nums`.
- Linha 2: descrição do cupom em `.75rem` quando difere do nome; selo de origem (`receipt-badge`) como hoje; motivo em texto com `receipt-badge` de atenção (cor e texto).
- Item pronto sem motivo mostra "Pronto" em texto discreto.
- Abrir faz `scrollIntoView({ block: 'nearest' })` na linha.

## Painel do item

Mesmos controles e a mesma ordem de hoje (checkbox "Criar novo produto", formulário de produto novo, busca de produto, formulário manual, aviso de unidade, quantidade, preço, remover), com:

- Rótulos visíveis curtos: `receipt.field_product`, `receipt.field_quantity`, `receipt.field_price`, `receipt.field_name`, `receipt.field_category`, `receipt.field_unit` (Q6). Cada controle recebe `aria-label` com a chave atual ("Item do cupom {n}: quantidade" etc.), que contém o texto visível.
- O botão de dentro da busca (`extraAction`) usa `receipt.create_with_other` = "Criar com outros dados" (Q5); o checkbox mantém `receipt.create_product`. A chave `receipt.create_product_option` sai.
- `jump` (foco após erro): "primeiro inválido" segue a ordem exibida (ordenada por `rank` e filtrada pela busca e pelo "só em Outros"). Se o item estiver em outra página, a paginação vai para a página dele; o `index` do salto é a posição na lista ordenada e filtrada, não o índice no cupom. `openId` recebe o id desse item e o foco só é dado num efeito posterior, depois de o painel estar no DOM.
- Pendência é só destaque e ordem: nunca desabilita nem bloqueia "Confirmar compra"; a única barreira continua a validação de campo inválido de hoje.

## Resumo

Frase no topo da revisão, `receipt.summary`: "{items} itens · {ready} prontos · {new} produtos novos · {total}" (singulares com `_one`). Total = soma de `quantidade × preço` dos itens com os dois valores válidos, em `formatMoneyPrecise`; O texto visível atualiza a cada mudança de campo (como o motivo, US2.4); só o anúncio é limitado: um nó `role="status"` `aria-live="polite"` separado recebe a frase com debounce de 1 s, para não anunciar a cada tecla. `receipt.new_products_one/_other` e o `<p className="receipt-summary">` do rodapé saem (Q3).

## Lote

Botão `receipt.bulk_toggle` = "Mudar em lote" (en "Change in bulk") com `aria-expanded` e `aria-controls`; o bloco `receipt-bulk` atual só renderiza quando aberto. Dentro nada muda. O botão só aparece quando há `autoProducts`, como o bloco hoje. A busca (`receipt.search`) continua acima da lista.

## Testes

- Playwright em 360 × 740 com 14 itens fechados e 2 pendências: pendentes primeiro com motivo; `boundingBox().height` da região da lista (container das linhas, sem busca, resumo e lote) ≤ 1.400 px; primeira pendência sem rolar; sem rolagem horizontal (também em 768 e 1440 px, dois temas e idiomas).
- Um item aberto por vez; Enter e Espaço abrem; abrir outro fecha; fechar reordena; digitar não reordena.
- Resumo: valores e singular; texto atualiza ao digitar, sem reordenar; o nó `aria-live` muda só após o debounce. Lote recolhido por padrão e funcional ao abrir.
- "Criar novo produto" uma vez por item; rótulos curtos visíveis e nome acessível com o número.
- Confirmação com campo inválido abre o primeiro item inválido e foca o campo; casos com o inválido na 2ª página de uma lista reordenada e com filtro ativo.
- 200 itens, parte deles em "Outros" (pendentes), confirmados sem abrir nenhum item: "Confirmar compra" fica habilitado e o payload é idêntico ao de antes (comparar com o spec existente).
- `pendingReason`: teste unitário por motivo. Paridade pt/en, `no-literal-text`, `tsc` e lint.
- Ajustar, sem enfraquecer, os specs com `Item do cupom`/`receipt-line` (`receipt-*`, `long-lists`, `product-icons`, `product-search-*`, `purchase-management-integration`): abrir o item antes de usar os campos.
