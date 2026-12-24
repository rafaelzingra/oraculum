# Solutions: Feature 062 - Full Interface Review

**Feature Branch**: `spec/062-full-interface-review`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend (React e CSS). Sem rota de API, migration ou dependência; nenhum contrato muda.

## Levantamento

A tabela da Spec já foi levantada com um teste Playwright descartável (API simulada com `page.route`, build de produção, 360/768/1440 px, pt e en, cheio e vazio). A T001 o transforma em `tests/interface-review.spec.ts`, com as mesmas medidas como asserções (Testes), e anexa as capturas de antes de cada linha com problema e as conferências visuais (tema escuro, hierarquia, colunas vazias).

## Correções compartilhadas

- **Botões esticados** (causa medida): `.panel`, `.form`, `.panel-heading` e `.calendar-error` são `display: grid`, e o item de grade estica o botão filho até a largura da coluna. Em `@media (min-width: 721px)` entram só os seletores da tabela de botões esticados da Spec: `.dashboard-events > .dashboard-calendar-link`, `.calendar-error > .button`, `.panel-heading > .button`, `#register-purchase .form > .button` e `#register-purchase .form-actions > .button` (com `flex: 0 1 auto`), `.store-form .form-actions > .button` e os de Família (`.family-access .form-actions > .button`, "Convidar pessoa"; `#members .form > .button`, "Adicionar membro"). A regra global `.form-actions > *` (`flex: 1`) não muda, porque 13 arquivos a usam (Receitas de cupom, catálogo, lista de compras, convite e outros) e a medição os deu como "ok". Os dois formulários de Mercados em `StorePage.tsx` (adicionar, linha 236, e editar, linha 252) ganham a classe `store-form` (única mudança de marcação, sem efeito visual). `.profile-actions .button` (menu do avatar) fica como está, e `.completed-toggle` também: a linha inteira é o alvo de toque.
- **Cartões de resumo do Dashboard** (preventivo, D1): `.dashboard-cards .stat-note, .dashboard-cards .message-text` em `App.css` (bloco `max-width: 1023px`, feature 058) trocam `overflow-wrap: anywhere` por `break-word`, que só quebra a palavra se ela sozinha não couber. O limite de colunas (2 abaixo de 1024 px, 4 acima) não muda; se a medição com dados cheios a 768 px ainda mostrar palavra partida, o limite sobe com `minmax(0, 1fr)` por cartão mínimo, decidido pela medida da T001. O layout compacto da 065 em 1440 px não muda (o bloco é só abaixo de 1024 px).
- **Folga inferior, só a 360 px**: nenhuma tela escondeu conteúdo nas medidas; a regra existente do contêiner (barra mais botão flutuante) fica e ganha asserção de regressão. Só muda se a T001 achar caso.
- **Conteúdo principal e coluna vazia**: nenhuma linha falhou na medida; a conferência visual das capturas decide e qualquer correção vai no CSS da tela.

## Lista de compras (Q1, Q4)

Em `ShoppingList.tsx`, cada linha ganha um botão "⋯", sempre visível (Q1), na ponta, depois do check. `IconButton` só aceita `edit | close | trash`: ganha o ícone `more` (três pontos, `<path>` no mapa `paths`), com `title` e `aria-label` iguais ao rótulo, como já faz, e alvo de 44 px. O botão fica dentro de `.shopping-row-main` (sob o mesmo `onPointerDown` e `onPointerUp` do deslizar), tem `aria-expanded` e `aria-controls` do menu atual `item-menu-<id>`, e seu clique usa o guarda `followsSwipe()`, como o do nome. Ele alterna o mesmo `openMenuId` do clique no nome e do deslizar por toque, sem lógica nova de fixar e remover. Rótulo acessível novo em pt e en (`shopping.row_actions`, "Ações de <nome>"). Fixar e remover seguem iguais. A agenda do Calendário já tem controle visível com mouse (`usePointerFine`, 057) e não muda.

## Testes

- Playwright: a verificação de rolagem horizontal roda em 360, 768 e 1440 px (`for` sobre larguras) em todas as telas da Spec, no arquivo próprio `interface-review.spec.ts`, sem alterar `mobile-experience.spec.ts` (Q3), com convite, sino, menu do avatar e Dashboard com dados cheios (pendências, eventos e lista). Asserções de regressão: botão de rótulo curto com largura menor que rótulo mais 3rem de preenchimento a 768 e 1440 px nas telas da tabela (lista de seletores acima), exceto `.completed-toggle` e `.profile-actions`; nenhuma palavra de cartão do Dashboard dividida entre linhas a 768 px (`Range.getClientRects`); contêiner principal com pelo menos 60% da largura útil a 768 e 1440 px; último item acima da barra inferior e do botão flutuante de cupom a 360 px; rótulo de botão curto em uma linha (o "Adicionar à lista" tem `white-space: nowrap`). Deslizar da lista de compras: o "⋯" abre o menu com mouse (fixar e remover funcionam) e o deslizar por toque segue igual (teste com `pointerdown` e `pointerup` de toque: abre o menu, e o clique que segue o gesto não alterna o "⋯").
- Ajustar os specs existentes da lista de compras ao novo botão sem remover cobertura (K3).
- Paridade pt/en, `no-literal-text`, contraste nos dois temas, `tsc` e lint.

## Resultado do levantamento (T001, T004)

Medido por `tests/interface-review.spec.ts` (dados cheios: 25 produtos de nome longo, 22 itens na lista, 6 membros, pendências e eventos no Dashboard) nas três larguras, mais convite, sino e menu do avatar, e conferido nas capturas de antes e depois (`screenshots/antes` e `screenshots/depois`, com a lista também no tema escuro). Achados além da tabela da Spec, corrigidos na T004:

- **Compras, lista, 1440 px**: "Add to list" quebrava em duas linhas (`.form-actions > *` com `flex: 1` e a coluna `auto` do `.inline-form`). Corrigido com `white-space: nowrap` em `#shopping-list .form-actions > .button`; asserção de rótulo curto em uma linha em todas as telas.
- **Dashboard, erro de eventos, 768 e 1440 px**: "Try again" do painel "Next events" esticado (`.dashboard-events > .button`). Acrescentado ao bloco de 721 px, com tela de teste própria.

Com isso todas as linhas da tabela estão em "ok": B pelos seletores do bloco `min-width: 721px` de `App.css`; L pelo botão "⋯"; D1 (palavra partida nos cartões do Dashboard a 768 px) não se reproduziu com dados cheios e a troca preventiva para `overflow-wrap: break-word` ficou. Contêiner principal com pelo menos 60% da largura em 768 e 1440 px nas telas medidas; o último item fica acima da barra e do botão de cupom a 360 px; o tema escuro só troca cores (contraste em `theme-contrast.spec.ts`).
