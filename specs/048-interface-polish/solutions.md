# Solutions: Feature 048 - Interface Polish

**Feature Branch**: `spec/048-interface-polish`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q7).

## Objetivo

Ajustes só de frontend. Sem biblioteca nova.

## Contrato de API

Nenhum. Backend, banco e rotas não mudam.

## Decisões Técnicas

### Logo (`components/OraculumLogo.tsx`, `layout/Layouts.tsx`, `App.css`)

- Componente com `<svg role="img" aria-label="Oraculum">`: marca (casa com um círculo central, o "oráculo") e o nome "Oraculum" traçado em `path` (não `<text>`, pois a fonte varia entre aparelhos). Cores por `currentColor` e `var(--color-primary)`, `var(--color-primary-ink)`. Altura 28 px no celular e 32 px no desktop, largura proporcional (`viewBox` fixo).
- `Brand` em `Layouts.tsx` troca `<Icon name="home" /> Oraculum` pelo componente. Mantém `aria-label={t('nav.home_link')}` no link e a mesma estrutura (`a.brand` com `href` e `onNavigate`; `div.brand` sem link na tela pública).
- CSS: sem regra de `:hover` para `.brand` (remover qualquer fundo, cor ou sublinhado ao passar o mouse); manter `a.brand:focus-visible` (contorno) e `min-height: 44px` no celular.

### Cabeçalho (`LanguageSwitch.tsx`, `ThemeToggle.tsx`, `ProfileMenu`, `App.css`)

- `LanguageSwitch`: um `<button class="language-switch__button">` 44x44 com `language.toUpperCase()`; ao toque chama `chooseLanguage` com o outro idioma. `aria-label` novo `language.switch_to` com idioma atual e destino, nos dois dicionários. Mantém o aviso `language-switch__warning` (044). O grupo `role="group"` some, pois já não há dois botões.
- Testes afetados (Grep `language-switch`, `aria-pressed`, "PT"/"EN"): `frontend/tests/language-selection.spec.ts` (12 ocorrências, o principal), `dark-theme.spec.ts` (3) e `federated-auth.spec.ts` (1); conferir na implementação se `calendar-month`, `pantry-estimated`, `shopping-list-cycle` e `recipe-suggestions` usam o seletor ou só `aria-pressed` de outros controles.
- Estilo do botão igual ao `.theme-toggle` (borda, raio 8 px, fundo de superfície). `.language-switch` deixa de ter borda própria.
- `.topbar-actions`: `gap` único (.5rem) em desktop e celular; o resumo do avatar vira um círculo 44x44 de área de toque (círculo de 2 rem dentro), sem e-mail nem seta ao lado; o e-mail continua no menu aberto. O sino já tem 44 px.
- Na tela pública, `public-header` usa o mesmo botão de idioma.

### Mercados (`pages/StorePage.tsx`, `App.css`)

- Cada `purchase-entry` do histórico por mercado vira o padrão de `PurchaseList`: `button.purchase-summary` (`aria-expanded`, `aria-controls`, `aria-label` com `purchase.expand`/`purchase.collapse`) com data e total (`formatPurchaseTotal`), e `div.purchase-details` com os itens só quando aberta. Mecanismo: novo componente `MarketPurchase` (em `StorePage.tsx` ou arquivo próprio) com `useState` próprio para aberta/recolhida, renderizado pelo `render` do `PagedList` com `key={purchase.id}`. Ao trocar de página os itens da página anterior desmontam e os novos montam recolhidos, sem precisar de a página ser exposta pelo `PagedList`. `PurchaseList` não muda (nem extração compartilhada); só o markup e as classes do resumo são repetidos.
- Sem mudança nos blocos "Mercados" e "Mercado mais recente".

### Calendário (`components/BillReminderList.tsx`, `CalendarEventItem.tsx`, `App.css`)

- Novo `components/IconButton.tsx`: `<button>` 44x44 de área de toque, ícone de 18 px (SVG de lápis e de X), `aria-label` e `title` recebidos, variantes `neutral` e `danger` (cor de perigo no foco e hover). Sem borda cheia, fundo transparente, fundo suave no hover e contorno de foco.
- `BillReminderList`: no estado normal, o `Button` "Editar" e "Excluir" viram `IconButton` com os `aria-label` atuais (`bill.edit_aria`, `bill.delete_aria`). No estado de confirmação ficam os botões de texto atuais ("Excluir" e "Manter"). Textos `bill.edit_short` e `bill.delete` seguem usados na confirmação.
- Cards `.calendar-event`: só CSS. Padding vertical e `gap` menores que os valores atuais de `App.css` (medir antes e depois; a altura computada de um card de conta e de um de compromisso com o mesmo conteúdo DEVE ser menor que a de antes, e o padding menor). Fonte não é reduzida. Linha da conta em flex: texto à esquerda, ícones à direita, nome longo quebra linha.
- `CalendarEventItem.tsx` (compromisso) NÃO muda de código: o botão "Excluir" próprio, o `aria-label` `event.delete_aria`, a confirmação (`event.confirm_delete` e "Manter") e a área de 44 px ficam intactos; só o CSS do card muda.

## Validação

Playwright com mocks (`frontend/tests`), em 360 px e 1280 px, PT e EN, temas claro e escuro:

- Logo é imagem acessível, leva a `#dashboard`, e o estilo computado não muda com hover.
- Botão de idioma único troca PT e EN; o aviso `language-switch__warning` de falha ao salvar aparece nas duas telas (logada e pública), sem sair do viewport a 360 px.
- Troca de página da lista de compras de um mercado devolve as compras recolhidas (US2-3).
- Cards de conta e de compromisso têm altura e padding computados menores que os do baseline medido; "Excluir" do compromisso segue com confirmação e 44 px.
- Ordem e alinhamento dos quatro controles à direita; todos com 44 px; sem rolagem horizontal.
- Compra de mercado recolhida abre e fecha; volta recolhida na troca de página.
- Conta mostra lápis e X com nome acessível, X pede confirmação, confirmar exclui, manter cancela.
- Testes existentes dos botões PT/EN, histórico por mercado e contas ajustados.
