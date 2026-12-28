# Solutions: 082 - Settings Cleanup

## Decisão

Ajustes só no front-end: as três abas passam a listas de linhas tocáveis, e as ações e formulários vão para `CalendarDayDialog` (057/072), sem componente de janela novo. Descartado criar janela própria (duplica foco, Esc e histórico) e manter formulários na página (empurram a lista).

## Contrato de API

Sem mudança. Os mesmos endpoints de família, membros, produtos, mercados e compras; a data da última compra sai das compras já carregadas.

## Dados

Sem mudança.

## Segurança

Sem dado novo, rota nova ou permissão nova. Sem dependência nova. Remover membro, mercado e produto seguem pedindo confirmação, agora dentro da janela.

## Componentes

- **Família (`FamilyPage.tsx`, `App.css`):** remove o selo `session-state`. A ordem passa a ser família, membros e acesso, com "Adicionar membro" (botão) abrindo `CalendarDayDialog expanded` com nome e gênero. Cada membro é uma `ListItem` com um botão que ocupa a linha (min 44 px): `avatarFor(member.id, member.gender)` em `avatar-face`, nome desambiguado e papel. Tocar abre a janela do membro (estado `openMember`), com título pelo nome e: editar (troca o conteúdo pelo formulário de nome, nascimento e gênero), `BinaryControl` de responsável, "Tornar principal" (se responsável e não principal), "Remover principal" (se principal) e "Remover" com a confirmação da 078 dentro da janela. Os handlers vindos de props não mudam. A janela fecha após remover ou salvar com sucesso e fica aberta com `Message` em caso de erro.
- **Produtos (`ProductCatalog.tsx`):** o `ProductActions` (quadro) é trocado por `CalendarDayDialog compact` (`expanded` quando `editing`), com o mesmo conteúdo (categoria e unidade, editar, excluir com confirmação, aviso). Se nenhum outro componente usa `ProductActions`, ele e o `.product-actions` do CSS saem.
- **Mercados (`StorePage.tsx`):** o formulário fixo vira botão "Adicionar mercado" que abre a janela `expanded`; os blocos `recent-market` e histórico saem, com seus estados (`mostRecentStores`, `historyByStore`). A lista é de linhas com nome e `store.last_purchase` ("Última compra em {date}" ou `store.no_purchases`). Tocar abre a janela do mercado com editar, excluir (confirmação dentro) e as compras do mercado em `PagedList` + `MarketPurchase`, com erro e "Tentar de novo" (`purchaseError`) dentro dela. A busca de compras continua carregada na aba.
- **CSS:** `.member-actions` e `.member-card` saem; nova `.settings-row` (botão de linha, `min-height: 44px`, `min-width: 0`, quebra de texto) usada nas três abas; `.member-actions .button { min-height: 38px }` removido.
- **i18n (`pt`/`en` de `family.ts` e `shopping.ts`):** novas `family.add_member_open`, `store.add_open`, `store.last_purchase`, `store.no_purchases`; `store.cancel_form` vira "Cancelar"/"Cancel"; saem `family.session_state`, `store.recent_*`, `store.history_*` sem uso e `family.primary_is`/`family.no_primary` se não restarem em uso.

## Testes

- **Família:** sem selo; lista antes de formulário; linha com bonequinho, nome e papel; janela com as quatro ações; confirmar e manter a remoção dentro dela; "Adicionar membro" cria e fecha; erro mantém a janela. Testes que clicam em "Editar"/"Remover" da lista passam a abrir a janela antes.
- **Produtos:** janela pequena com nome no título; editar, excluir e Esc; sem `.product-actions`.
- **Mercados:** linha com data da última compra e "Sem compras"; sem os dois blocos; janela com ações e compras paginadas; erro de compras com "Tentar de novo"; texto "Cancelar".
- **Playwright (360 e 1440 px):** alvo de toque >= 44 px nas três abas; altura da aba Mercados com 14 compras < 2 viewports em 360 px (sem os 2.900 px).
