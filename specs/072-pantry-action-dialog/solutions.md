# Solutions: Feature 072 - Pantry Action Dialog

**Feature Branch**: `spec/072-pantry-action-dialog`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend: marcação e CSS. Sem endpoint, banco, dependência ou serviço novo; contrato de API inalterado (`adjustPantry`, `removeFromPantry` e `undoPantryRemoval` como hoje).

## Janela

- `CalendarDayDialog` ganha a propriedade opcional `compact` (Q1) que adiciona a classe `day-dialog--compact`; o resto (foco preso e devolvido, Esc, toque no fundo, "✕", "voltar", `body` sem rolagem) não muda. O rótulo do "✕" continua `calendar.close` ("Fechar").
- CSS (Q2): com `compact`, o backdrop recebe `day-dialog-backdrop--compact` e a janela `day-dialog--compact`. `.day-dialog-backdrop--compact` sobrescreve `align-items: flex-end` (`App.css:360`) com `center` e ganha `padding: 1rem`. `.day-dialog--compact` sobrescreve `width: 100%` por `max-width: 320px`, o raio só de cima por `var(--radius-card)` nos quatro cantos e o `padding` por `.8rem`. Como o `@media` de 640 px já define `align-items: center`, `max-width: 480px` e raio completo para `.day-dialog-backdrop`/`.day-dialog`, as regras `--compact` vêm depois dele no arquivo (mesma especificidade, ordem decide), para que o `max-width: 320px` valha nos dois pontos de corte. Não usa `scrollIntoView` nem mexe na rolagem da página.
- Toque no fundo (`onMouseDown` do backdrop): chama `event.preventDefault()` antes de fechar. Motivo: sem isso, o navegador move o foco para o `body` depois do `mousedown`, já com a janela fechada, e o `returnFocus` ao cartão se perdia (teste de fechar por fora). Efeito no Calendário: o mesmo toque no fundo agora também mantém o foco devolvido ao elemento de origem; nada mais muda (o alvo é só o próprio fundo, sem campo para focar), e os testes do Calendário seguem verdes.
- Na `PantryPage`, `ProductActions` sai da Despensa e entra `<CalendarDayDialog compact title={openItem.name} onClose={closePanel}>`, aberto quando `openItem` existe. O cartão mantém `aria-haspopup="dialog"` e `aria-expanded`; o `controls="pantry-actions"` que a `PantryPage` passa ao `ProductCard` sai, junto com o `aria-controls` (a janela não é irmã do cartão). O catálogo segue com `product-actions`.
- Corpo: `div.pantry-actions` (grade de duas colunas) com "Acabou" e "Ainda tenho" na variante primária e, abaixo, "Remover" em `secondary` ocupando a linha toda (Q5). `min-height: 44px`; mantêm-se as chaves e os `aria-label` atuais (`pantry.ran_out_aria` etc.). A mensagem de erro (`adjustError`/`removalError` do item) aparece acima dos botões, dentro da janela.
- Sem os `<span>` de categoria, unidade, última compra e selo de ajustado (Q7): remover as chaves `pantry.last_purchase` e `pantry.adjusted` e os imports sem uso (`categoryLabel`, `formatDate`) se ficarem órfãos.

## Comportamento

- `adjust` e `remove` fecham a janela no sucesso, só se a janela aberta ainda for a do item que agiu. Como as funções são `async`, não leem o `openId` da closure depois do `await`: fecham com `setOpenId((cur) => (cur?.id === item.productId ? null : cur))`. O erro só é gravado se a janela desse item ainda estiver aberta (checado por ref ou pelo mesmo `setOpenId` funcional); se a pessoa já fechou, o erro é descartado, e `closePanel` e a abertura também o limpam (Q6). No erro mantêm o estado de hoje e a janela fica aberta (FR-003). Botões `disabled` enquanto `adjusting !== null` (Q3); fechar é permitido durante a ação (Q4).
- `closePanel` limpa `adjustError` e `removalError` do item (Q6). O foco volta ao cartão por `returnFocus={() => document.getElementById(`pantry-card-${id}`)}`, não pelo elemento ativo na abertura (em Safari iOS o toque não foca o botão e o elemento ativo é o `body`); quando o produto saiu da lista (remover, filtro), o foco vai ao título da página, como já faz `remove` (042, FR-005).
- A janela fecha sozinha se `openItem` deixa de existir (regra existente de `panelKey`).

## Fora da Despensa

`ProductActions` e seu CSS (`.product-actions`) ficam, usados só pela tela Produtos. `.pantry-actions` continua, ajustado para a nova janela.

## Testes

- Playwright (360 × 740 e 1440 px): tocar no produto abre `dialog` com o nome como título e só os três botões (sem categoria, data nem selo); "Acabou" e "Ainda tenho" fecham e atualizam o status do cartão; "Remover" fecha e mostra o aviso com "Desfazer"; toque fora, "✕" e Esc fecham sem requisição; ação com erro mantém a janela com a mensagem e botões habilitados; a posição de rolagem da página (`scrollY`) é a mesma antes e depois; foco entra na janela e volta ao cartão (ou ao título da página); sem rolagem horizontal; altura da janela em 360 px de no máximo 200 px, com título de uma linha e sem erro, medida por `boundingBox().height`.
- Playwright, casos de Q3, Q4 e Q6: com a resposta atrasada, os botões ficam desabilitados e só uma requisição sai; fechar durante a ação fecha a janela, a ação termina, o cartão atualiza e a janela não reabre; após erro, fechar e reabrir mostra a janela sem a mensagem; ação que falha depois de a janela ser fechada: ao reabrir, não há mensagem; trocar o idioma com a janela aberta atualiza os textos; o "voltar" do celular (`page.goBack()`) fecha a janela sem mudar dados.
- `product-grid.spec.ts:166-167` afirma `aria-controls` e `id=pantry-actions` na Despensa: trocar por `aria-haspopup="dialog"` e `aria-expanded`; o equivalente do catálogo (`product-actions`) fica.
- Ajustar, sem enfraquecer, os specs que abrem o quadro da Despensa (Grep por `Actions for`, `Ran out`, `Still have`, `product-actions` em `frontend/tests`, entre eles `product-grid`, `compact-pantry`, `pantry-cleanup*`, `pantry-estimated*`, `shopping-list-*`, `fewer-boxes`, `mobile-experience` e `helpers.ts`). Os da tela Produtos não mudam.
- Paridade pt/en e `no-literal-text`; `tsc` e lint.
