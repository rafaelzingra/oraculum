# Solutions: Feature 045 - Header Cleanup

**Feature Branch**: `spec/045-header-cleanup`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q6).

## Objetivo

Limpeza só de frontend: tirar busca e Settings, ligar o logo à home, avatar com "Sair" e compras recolhidas. Sem biblioteca nova.

## Contrato de API

Nenhuma rota nova ou alterada. "Sair" usa `POST /auth/expire-cookie` existente (204, limpa o cookie de sessão), sem corpo e sem mudança de contrato.

## Decisões Técnicas

### Cabeçalho e menu (`layout/Layouts.tsx`, `App.css`)

- Remover o bloco `.topbar-search`, o `div.sidebar-footer` com Settings e os ícones `search` e `settings` do `Icon`. Remover as regras CSS correspondentes e ajustar o grid do cabeçalho no celular (sem a linha 2).
- **Logo**: `Brand` ganha a prop `href`; nos dois usos (menu lateral e `topbar-brand`) vira `<a>` com o mesmo tratamento dos links do menu: `preventDefault`, `navigateToView('dashboard', '#dashboard')`, ou `navigateToView('family', '#family')` quando `hasFamily` é falso (Q3). Na tela de login `Brand` segue sem link. O foco e a aparência do link seguem `ui-guidelines.md`, com alvo de 44 px no celular.
- **Alvo de toque**: no celular (até 768 px), o `summary` do avatar e o botão "Sair" têm altura e largura mínimas de 44 px (hoje 32 px); o avatar pode continuar menor visualmente, com a área de toque de 44 px.
- **Avatar**: `profile-menu` continua um `details`. O `summary` mostra só `.profile-avatar` com a inicial do e-mail (`email.trim().charAt(0).toUpperCase()`, ícone `user` se vazio) e o chevron; sem `.profile-email`; `aria-label` `nav.account_options` com o e-mail. O painel mostra o e-mail (texto, com quebra para e-mails longos) e o botão "Sair" (`nav.sign_out`). Um efeito fecha o `details` em clique fora, `Escape` e ao acionar "Sair" (Q6).
- **Sair**: `App.tsx` chama `signOut` (renomear `expireCookie` de `services/auth.ts`, mesma chamada ao `POST /auth/expire-cookie`), mantém o fluxo atual de limpar o estado e voltar ao login. O sucesso não mostra aviso: remover `auth.cookie_expired` e o aviso de sucesso (hoje o login mostra "Cookie expirado."). Só a falha mostra mensagem, com `auth.sign_out_failed` (substitui `auth.cookie_expire*`), e a sessão segue ativa.

### Compras recolhidas (`components/PurchaseList.tsx`)

- Estado local `openIds: Set<string>`, vazio no início e zerado só quando a página do `usePagination` muda (chave de reset; recarga remonta o componente). Nova identidade de `purchases` (compra criada, edição, exclusão) não zera, para não recolher compras abertas (US3 cenário 4); compra nova tem id novo e entra recolhida.
- "Aberta" é calculada na renderização: `openIds.has(id)` ou compra em edição ou em confirmação de exclusão. Esses estados não são copiados para `openIds`; ao terminar ou cancelar a ação, a compra volta ao que `openIds` diz.
- O resumo da compra (data, estabelecimento, total) vira um botão de largura total com `aria-expanded` e `aria-controls` do bloco de detalhes, alvo de 44 px. O bloco de detalhes (itens, ações Editar e Excluir, confirmação de exclusão) só é renderizado quando aberta. O aviso do item (ex.: "Compra atualizada.") fica fora do bloco, sempre visível sob o resumo, para não sumir se a compra for recolhida. Compra em edição ou em confirmação não recolhe pelo botão (botão desabilitado ou sem efeito).
- Contagem de itens sai do resumo recolhido; a chave `purchase.items_*` continua só onde ainda for usada.

### Textos (044)

- Remover `nav.settings`, `nav.search_unavailable`, `nav.search_placeholder`, `nav.expire_cookie`; adicionar `nav.sign_out`, `nav.home_link` (nome acessível do logo, "Ir para o início"), `purchase.expand`/`purchase.collapse` (nome acessível do resumo, com data e estabelecimento) nos dois dicionários. O teste de texto restante da 044 cobre o que faltar.

## Validação

- Playwright (celular e desktop): busca e Settings ausentes; logo leva a `#dashboard` e, sem família, a `#family`; avatar sem e-mail visível; menu com e-mail e "Sair"; "Sair" volta ao login sem nenhum aviso na tela de login; falha mostra aviso; `summary` do avatar e "Sair" com pelo menos 44 px no celular; compra aberta continua aberta após editar outra ou registrar nova, e recolhe ao mudar de página; Esc e clique fora fecham o menu; compras recolhidas, abrir e recolher, editar e excluir dentro; 360 px sem rolagem horizontal nos dois idiomas.
- Ajustar os testes existentes que usam "Expire cookie", a busca e os itens de compra sempre visíveis.
- Suíte do backend inalterada (sem mudança de backend); `tsc`, lint e Playwright verdes.
