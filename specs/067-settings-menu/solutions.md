# Solutions: Feature 067 - Settings Menu

**Feature Branch**: `spec/067-settings-menu`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend (React e CSS). Sem rota de API, migration ou dependência. Nenhum contrato de API muda: as três telas seguem chamando as mesmas rotas, e a proteção da administração continua no backend (052).

## Endereços

- `ViewName` troca `'family' | 'markets' | 'admin'` por `'settings'`. Novo tipo `SettingsTab = 'family' | 'markets' | 'infrastructure'`.
- `viewFromHash(hash)`: `#settings`, `#settings/<aba>` e os aliases `#family`, `#markets`, `#administracao` devolvem `'settings'`. Nova função pura `settingsTabFromHash(hash)` (em `Layouts.tsx` ou `services/settingsRoute.ts`) devolve a aba: `#settings` e `#family` para `family`; `#markets` para `markets`; `#administracao` para `infrastructure`; aba desconhecida em `#settings/x` para `family`.
- Troca de endereço antigo (Q2): ao renderizar Configurações com um alias, `history.replaceState` troca o hash pelo canônico, sem `hashchange` novo.
- Aba indisponível (Q3, Q4): `markets` sem família e `infrastructure` sem admin resolvem para `family`, também trocando o hash por `replaceState`. O efeito de `App.tsx` que manda o não admin para `#dashboard` é removido (a regra agora vive na resolução da aba).
- Pontos presos a `family`: em `App.tsx`, os `setActiveView('family')` (dismissInvite, handleJoined, handleExpire, handleCreateFamily) passam a `'settings'` e, para criação e convite, também `navigateHash('#settings/family')`. Em `Layouts.tsx`, `currentSection` cai em `'settings'` quando `activeSection === 'dashboard' && !hasFamily`, e `homeView` sem família é `'settings'` com `homeHash = '#settings/family'`.
- Carregamento: a resolução de aba recebe `hasFamily`, `isAdmin`, `familyLoading` e `familyLoadError`. O carregamento vale só para `markets`: enquanto `familyLoading` ou `familyLoadError`, a resolução de `markets` não roda nem reescreve o hash, e a `FamilyPage` mostra o carregamento ou o erro; só depois que `familyLoading` termina sem erro vale a regra de `markets` sem família (recarregar em `#settings/markets` continua em Mercados quando há família). `infrastructure` depende só de `user.admin`, não da família: admin abre Infraestrutura mesmo com `familyLoading` ou `familyLoadError`; não admin cai em Família (hash trocado) também durante o carregamento, sem requisição à API de administração.
- Hash fora de Configurações (ex.: `#dashboard` sem família): a aba é `family`, sem trocar o hash; só hash de Configurações é reescrito por `replaceState`.
- `services/invitation.ts` (linha do `replaceState` para `#family`) passa a `#settings/family`. Home sem família: `#settings/family` (em vez de `#family`).

## Menu

- `Layouts.tsx`: remove os links de Família, Mercados e Admin e acrescenta Configurações (`⚙️`, chave `nav.settings`) por último, sempre disponível (com ou sem família). Ordem: Painel, Compras, Despensa, Calendário, Análises, Receitas, Configurações; o estado de "indisponível" sem família continua como está para os outros destinos. `aria-current` em Configurações para qualquer aba. O `nav.admin` e o emoji `admin` e `family`/`market` de menu deixam de ser usados no menu (a chave `nav.admin` pode ser removida se nada mais a usa; `nav.family` e `nav.markets` viram os nomes das abas).
- Barra do rodapé, sinal de continuação e destino atual à vista: como na [061](../061-calendar-on-web-and-mobile-menu/solutions.md#menu-do-rodapé-us3), sem mudança de CSS além do que a contagem exigir. Com Configurações em pt ("Configurações") o rótulo não cabia nos 72 px a 11 px; a barra do celular passou a `padding: .35rem 0` e `letter-spacing: -.03em` nos links, sem mudar largura nem fonte.

## Configurações

- Nova `pages/SettingsPage.tsx` recebe `tab`, `hasFamily`, `isAdmin` e as mesmas props de `FamilyPage` (repassadas sem mudança), e renderiza o `h1` "Configurações", a lista de abas e o painel da aba:
  - `family`: `FamilyPage`, `markets`: `StorePage` (com `key={family.id}`), `infrastructure`: `AdminPage`.
- `App.tsx`: os ramos `admin`, `markets` e o `FamilyPage` final viram um ramo `settings`. O ramo final (fallback sem família) continua existindo para views que exigem família, mostrando a aba Família dentro de Configurações.
- Títulos (K2): `FamilyPage`, `StorePage` e `AdminPage` mantêm o texto, mas o `h1` vira `h2` quando renderizados dentro das abas (prop `headingLevel` opcional, padrão `1`).
- `AdminPage` só monta quando a aba resolvida é `infrastructure` e `user.admin === true`; caso contrário não renderiza e nenhuma requisição à API de administração sai.
- Abas, padrão ARIA: `div[role="tablist"][aria-label]` com `button[role="tab"]` (`aria-selected`, `aria-controls`, `id`, `tabIndex` 0 só na aba ativa) e `div[role="tabpanel"][aria-labelledby]`. Clique, Home e End mudam a aba com `navigateHash` (empilham); setas esquerda e direita (com volta ao fim e ao início) usam `replaceState` mais atualização do estado, sem empilhar (Q5). Todas movem o foco, com ativação automática. Abas ausentes (Mercados sem família, Infraestrutura sem admin) não são renderizadas.
- CSS: abas em `display: flex`, cada uma `flex: 1 1 0`, `min-height: 44px`, texto com `overflow-wrap: anywhere` e quebra de linha permitida, para caberem em 360 px com os nomes em pt e en; aba ativa com sublinhado e `aria-selected` no estilo da 053; sem cores novas além dos tokens e dos dois temas. Fonte das abas em `.875rem` e `padding` lateral de `.15rem`, para "Infraestrutura" não quebrar no meio da palavra a 360 px.

## Textos

Chaves novas em pt e en: `nav.settings` (Configurações / Settings), `settings.title`, `settings.tabs_label` (Seções das configurações / Settings sections) e `settings.tab_infrastructure` (Infraestrutura / Infrastructure). `nav.family` e `nav.markets` são reaproveitadas como nomes das abas.

## Testes

- Unitário: `viewFromHash` e `settingsTabFromHash` (novos endereços, aliases, aba desconhecida), resolução de aba por família, admin, carregamento e erro de carga (`AdminPage` não monta para não admin), ordem dos destinos do menu.
- Playwright: menu com os sete destinos na ordem, em 1440 e 360 px, com e sem admin; Configurações abre em Família; cada aba troca o endereço e sobrevive a recarregar; voltar retorna à aba anterior; aliases abrem a aba e trocam o hash; não admin em `#administracao` cai em Família e a aba não aparece; sem família, só Família (mais Infraestrutura para admin) e `#settings/markets` vira Família; criar família e aceitar convite terminam em `#settings/family`; não admin em `#settings/infrastructure` e `#administracao` sem requisição à API de administração; recarregar em `#settings/markets` com resposta atrasada de `/families/current` continua em Mercados, e com erro de carga o hash é mantido; admin em `#settings/infrastructure` abre Infraestrutura com a família carregando ou com erro, e não admin cai em Família com zero requisições de administração durante o carregamento; setas não empilham histórico e clique empilha; teclado (setas, Home, End); sem rolagem horizontal da página em 360 px nas três abas; ajuste dos specs existentes que usam o menu antigo, `#family`, `#markets` e `#administracao` (K1).
- Paridade pt/en, `no-literal-text`, contraste nos dois temas, `tsc` e lint.
