# Solutions: Feature 080 - Compact Receipt Review

**Feature Branch**: `spec/080-compact-receipt-review`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend (`ReceiptImport.tsx`, CSS, `i18n/{pt,en}/receipt.ts`): marcação, estado de tela e textos. Sem endpoint, banco ou dependência; contrato de API inalterado (leitura, `ReceiptDraft` e confirmação como na 035). O estado de linhas, `selected`, `autoProducts` e a montagem do payload não mudam.

## Estado novo

- `openId: string | null`: id do item aberto (Q1). Abrir outro troca; tocar no aberto fecha.
- `rank: Map<number, 0 | 1>` (o id da linha é numérico, o índice no rascunho): 0 pendente, 1 pronto. Recalculado (Q2) ao fechar item, aplicar lote, remover item, confirmar com erro (ver `jump`) e ao entrar na revisão; não ao digitar nem ao aplicar produto parecido (os botões ficam no painel aberto; recalcula ao fechar).
- `bulkOpen: boolean`, começa `false` (Q4).
- Ordem exibida: `visibleLines` ordenadas por `rank` (estável) antes de `usePagination`. O número do item (`n`) continua o índice no cupom (`indexById`), não a posição exibida.

## Pendência

Função pura `pendingReason(line, ctx)` em `services/receipt.ts`, devolvendo a chave do motivo ou `null` (Q2), na ordem: sem produto (`receipt.reason_no_product`), quantidade ou preço inválido/vazio (`receipt.reason_values`), dados do produto novo inválidos: nome inválido ou repetido, categoria ou unidade inválida (`receipt.reason_name`, texto "Dados do produto novo inválidos"), unidade sem equivalência (`receipt.reason_unit`), produto novo em "Outros" (`receipt.reason_category`). Usa as mesmas funções de validação já usadas no `aria-invalid` e na confirmação (`normalizePurchaseDecimal`, `equivalentUnit`, `unitOf`, a checagem de nome).

Bloqueiam a confirmação, como hoje: os três primeiros motivos. Só destaque, sem bloqueio: `reason_unit` e `reason_category`. `reason_name` e `reason_category` valem só na linha dona do grupo (`ownsAuto`: primeira linha do grupo, como em `confirm()`); nas demais linhas do mesmo grupo a função não devolve esses motivos e elas contam como prontas no resumo. `localProducts` não entra em `reason_category` (a categoria foi escolhida pela pessoa). A função devolve também `blocking: boolean` para o `jump` e para os testes. O motivo calculado ao vivo aparece na linha; só a posição segue o `rank`.

## Divergências aceitas na implementação

- O `jump` guarda o id da linha (`jump.current = { id }`), não o índice; a página sai da posição na lista ordenada.
- `reason_name` cobre também categoria ou unidade inválida do produto novo, pois a confirmação já bloqueava esses casos.
- O resumo usa chaves plurais por parte (`receipt.summary_items_*`, `summary_ready_*`, `summary_new_*`) dentro de `receipt.summary`.
- `receipt.reference` ("Cupom: …") continua no topo do painel aberto.
- O painel só existe com o item aberto: o texto digitado na busca de produto e não escolhido se perde ao fechar.
- Rótulo visível do preço é "Preço unitário" (`receipt.field_price`), como na spec (US2.2).
- A linha fechada deixa a meta (descrição, selo, motivo) quebrar linha, para nada ficar cortado.
- Com data ou mercado inválido o `jump` foca o campo do topo mesmo havendo item inválido.
- A caixa "Selecionar item N" só aparece com o bloco de lote aberto e o indicador "filtrando" só com o filtro "só em Outros" ligado.

## Linha

`<div className="receipt-line">` com um `<button type="button" className="receipt-row" aria-expanded aria-label="Item {n}: {nome}, {motivo ou pronto}">` (alvo mínimo 44 px) e, quando `openId === line.id`, o painel de campos logo abaixo, na mesma `div` (não fora, para o foco e o scroll ficarem junto).

- Linha 1: `ProductThumb` (se houver), nome (Q7, até duas linhas, sem estourar) e, à direita, "{quantidade} {unidade}" e o preço, `font-variant-numeric: tabular-nums`.
- Linha 2: descrição do cupom em `.75rem` quando difere do nome; selo de origem (`receipt-badge`) como hoje; motivo em texto com `receipt-badge` de atenção (cor e texto).
- Item pronto sem motivo mostra "Pronto" em texto discreto.
- Abrir faz `scrollIntoView({ block: 'nearest' })` na linha.

## Painel do item

Mesmos controles e a mesma ordem de hoje (checkbox "Criar novo produto", formulário de produto novo, busca de produto, formulário manual, aviso de unidade, quantidade, preço, remover), com:

- Rótulos visíveis curtos: `receipt.field_product`, `receipt.field_quantity`, `receipt.field_price`, `receipt.field_name`, `receipt.field_category`, `receipt.field_unit` (Q6). `CategorySelect` e `ProductSearchBox` não aceitam `aria-label` hoje: ganham prop opcional `ariaLabel`, sem mudar os outros usos. Cada controle recebe `aria-label` com a chave atual ("Item do cupom {n}: quantidade" etc.), que contém o texto visível.
- O botão de dentro da busca (`extraAction`) usa `receipt.create_with_other` = "Criar com outros dados" (Q5); o checkbox mantém `receipt.create_product`. A chave `receipt.create_product_option` sai.
- `jump` (foco após erro), nesta sequência: (1) fecha o item aberto; (2) calcula de forma síncrona e pura, a partir de `lines` (não do estado `rank`, ainda desatualizado), a ordem sobre a lista completa, pois `confirm()` limpa filtro e busca antes, e acha o primeiro item com motivo `blocking`; atualiza `rank` com essa mesma ordem; (3) define a página dele (o `index` é a posição nessa lista completa, não o índice no cupom) e `openId`; (4) o foco vai num efeito posterior, depois de o painel estar no DOM. Se o erro for de data ou mercado (`index` null), foca o campo do topo e não abre item.
- Só `reason_unit` e `reason_category` são destaque sem bloqueio; os demais motivos continuam a barreira de hoje.

## Resumo

Frase no topo da revisão, `receipt.summary`: "{items} itens · {ready} prontos · {new} produtos novos · {total}" (singulares com `_one`). Total = soma de `quantidade × preço` dos itens com os dois valores válidos, em `formatMoneyPrecise`; conta sempre o cupom inteiro (`lines`), não a lista filtrada nem a página; O texto visível atualiza a cada mudança de campo (como o motivo, US2.4); só o anúncio é limitado: um nó `role="status"` `aria-live="polite"` separado recebe a frase com debounce de 1 s, para não anunciar a cada tecla. `receipt.new_products_one/_other` e o `<p className="receipt-summary">` do rodapé saem (Q3).

## Lote

Botão `receipt.bulk_toggle` = "Mudar em lote" (en "Change in bulk") com `aria-expanded` e `aria-controls`; o bloco `receipt-bulk` atual só renderiza quando aberto. Dentro nada muda. Fechado, o botão mostra o estado do bloco: "Mudar em lote · 3 selecionados · filtrando" (partes só quando valem), pois a seleção item a item e o filtro "só em Outros" / "mostrando X de Y" ficam no bloco (Grill Q4). O botão só aparece quando há `autoProducts`, como o bloco hoje. A busca (`receipt.search`) continua acima da lista.

## Testes

- Playwright em 360 × 740 com 14 itens fechados e 2 pendências: pendentes primeiro com motivo; `boundingBox().height` da região da lista (container das linhas, sem busca, resumo e lote) ≤ 1.400 px; primeira pendência sem rolar; sem rolagem horizontal (também em 768 e 1440 px, dois temas e idiomas).
- Um item aberto por vez; Enter e Espaço abrem; abrir outro fecha; fechar reordena; digitar não reordena.
- Resumo: valores e singular; texto atualiza ao digitar, sem reordenar; o nó `aria-live` muda só após o debounce. Lote recolhido por padrão e funcional ao abrir.
- "Criar novo produto" uma vez por item; rótulos curtos visíveis e nome acessível com o número.
- Confirmação com campo inválido abre o primeiro item inválido e foca o campo; casos com o inválido na 2ª página de uma lista reordenada, com filtro ativo, com item aberto e outro inválido que muda de posição ao fechar, com nome de produto novo repetido e com data/mercado inválido (foco no topo).
- `jump` com filtro ativo ao confirmar, com filtro limpo e com item inválido que abre na página certa; mantém o teste da 2ª página reordenada. Grupo de 2 linhas com nome de produto novo repetido: `jump` abre a linha dona e foca o nome; a outra linha conta como pronta.
- `CategorySelect` e `ProductSearchBox` com `ariaLabel` (nome acessível com o número) e sem mudança nos outros usos.
- Indicador do botão de lote com filtro ligado e bloco fechado; resumo inalterado com filtro ativo.
- Produto parecido aplicado no painel aberto não reordena até fechar o item.
- 200 itens, parte deles em "Outros" e com unidade sem equivalência (pendências sem bloqueio), confirmados sem abrir nenhum item: "Confirmar compra" fica habilitado e o payload é idêntico ao de antes (comparar com o spec existente).
- `pendingReason`: teste unitário por motivo. Paridade pt/en, `no-literal-text`, `tsc` e lint.
- Ajustar, sem enfraquecer, os specs com `Item do cupom`/`receipt-line` (`receipt-*`, `long-lists`, `product-icons`, `product-search-*`, `purchase-management-integration`): abrir o item antes de usar os campos.
