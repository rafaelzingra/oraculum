# Solutions: Feature 046 - Dark Theme

**Feature Branch**: `spec/046-dark-theme`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q6).

## Objetivo

Tema escuro só no frontend: tokens de cor com sobrescrita por `data-theme`, botão no cabeçalho e escolha no `localStorage`. Sem biblioteca nova.

## Contrato de API

Nenhuma rota nova ou alterada. A preferência não vai ao backend (Q1).

## Decisões Técnicas

### Tema e persistência (`src/theme/`, `index.html`, `main.tsx`)

- **Valores**: `'light' | 'dark'`, em `localStorage['oraculum.theme']`; qualquer outro valor ou ausência vale `light` (Q2). Leitura e gravação em `try/catch`: se o `localStorage` falhar, o tema vale só na sessão.
- **Aplicação**: atributo `data-theme` em `<html>` (`light` ou `dark`). `index.html` ganha um script inline síncrono no `<head>` que lê a chave e define o atributo antes da primeira pintura (Q5). Se o CSP de produção (security headers da 024) bloquear script inline, usar arquivo estático `theme-init.js` servido da mesma origem; verificar em `infra/` ao implementar.
- **Estado**: `ThemeProvider` (padrão do `I18nProvider`) com `theme` e `toggleTheme()`, inicializado do atributo já aplicado no `<html>`. Alternar muda o estado, o atributo e o `localStorage` na hora, sem navegar nem remontar telas, então formulários e listas são preservados. Envolve o app em `main.tsx`, também a tela de login (Q6).
- **Botão** `ThemeToggle` em `Layouts.tsx`, em `topbar-actions` entre o `LanguageSwitch` e o sino, com a classe própria `.theme-toggle` (44 px fixos) e SVG inline (`moon` no claro, `sun` no escuro). **Divergência do plano original**: não usa `Icon` nem `topbar-icon`, porque `topbar-icon` some no celular (`display: none` na barra inferior, em `App.css`) e o botão precisa aparecer e ter 44 px em qualquer largura. `aria-pressed={theme === 'dark'}` e nome acessível pelo estado: `theme.use_dark` ("Usar tema escuro") no claro e `theme.use_light` ("Usar tema claro") no escuro. O estado do `aria-pressed` e o nome mudam juntos, então o nome descreve a ação.

### Tokens e cores (`styles/tokens.css`, `index.css`, `App.css`)

- `:root` continua sendo o claro. `:root[data-theme="dark"]` sobrescreve os mesmos tokens e define `color-scheme: dark` (barras de rolagem e campos nativos). `:root` claro define `color-scheme: light`.
- **Tokens escuros** (ponto de partida, validar o contraste no teste): `--color-background #0f0f17`, `--color-surface #181824`, `--color-text #f3f4f6`, `--color-muted #a3a3b5`, `--color-border #33334a`, `--color-primary-soft #2a2050`, `--color-success-ink #6ee7b7`, `--color-warning-ink #fcd34d`, `--color-error-ink #fca5a5`. `--color-primary` e `--color-secondary` (bolinhas, ícones grandes, fundos) ficam como estão se passarem 3:1 sobre `--color-surface`.
- **Papéis duplos**: `--color-primary-dark` hoje é texto sobre claro e também fundo de botão/seleção com texto branco. No escuro esses papéis divergem: manter `--color-primary-dark` como fundo (texto `--color-on-primary: #fff`) e criar `--color-primary-ink` (texto, `#c4b5fd` no escuro, igual a `--color-primary-dark` no claro). Trocar os usos de texto em `App.css` para `--color-primary-ink`.
- **Cores fixas a virar tokens** (inventário de `App.css`, e conferir `index.css` e `.tsx` com Grep ao implementar): fundo do `.topbar` (`rgb(255 255 255 / 96%)` vira `--color-topbar-bg`); bordas `#ddd6fe`, `#d1d5db`, `#fecaca`, `#a7f3d0`, `#fde68a`; fundos `#ecfdf5`, `#fef2f2`, `#fffbeb`, `#f3f4f6`; `color: #fff` do item ativo, do dia selecionado e do idioma (`--color-on-primary`); `outline #8e61eb` do foco; sombras `rgb(17 24 39 / x%)` (`--shadow` e do `.member-card`). Tokens novos por status: `--color-success-bg`, `--color-success-border` e equivalentes de warning e error, mais `--color-primary-border` e `--color-input-border`, com valor claro igual ao atual (nenhuma mudança visual no claro).
- **Exceção de contraste no claro**: o tema claro mantém as cores atuais, sem mudança visual. Por isso `--color-secondary` (2,7:1) e `--color-input-border` (1,5:1) sobre `surface` ficam fora do teste de 3:1 no claro e são verificados só no escuro. Única mudança no claro: `--color-neutral` de `#6b7280` para `#666d7a` (imperceptível), para `neutral`/`neutral-bg` passar de 4,5:1 (era 4,39).
- Tokens `--color-accent` e outros com fallback (`var(--x, #hex)` do calendário) passam a ter definição nos dois temas, sem hex de fallback que escape do tema.
- **Fotos de produto** (041): sem filtro e sem escurecimento; seus contêineres usam tokens de superfície. Imagens decorativas e SVG inline usam `currentColor` ou tokens.
- Regra de revisão: nenhum hex ou `rgb()` novo fora de `tokens.css` (verificado por Grep nas tasks).

### Textos (044)

Chaves novas nos dois dicionários: `theme.use_dark`, `theme.use_light`. Sem outro texto.

## Validação

- **Unidade/script**: teste que lê os tokens dos dois temas de `tokens.css` e verifica contraste mínimo de 4,5:1 nos pares texto/fundo (`text`/`background`, `text`/`surface`, `muted`/`surface`, `*-ink`/`*-bg`, `primary-ink`/`surface`, `on-primary`/`primary-dark`) e 3:1 nos ícones e bordas de campo. Roda no Playwright ou no runner já usado pelo frontend, sem dependência nova.
- **Playwright** (celular e desktop, `en` e `pt`): primeiro acesso claro, inclusive com `colorScheme: 'dark'` no contexto; alternar com campo preenchido e rolagem preservados; recarga mantém a escolha e `data-theme` já presente antes do React (leitura logo após `domcontentloaded`); valor inválido vira claro; `localStorage` bloqueado não gera erro; `aria-pressed` e nome acessível; botão com pelo menos 44 px no celular; 360 px sem rolagem horizontal; login segue o tema guardado.
- **Varredura de telas no escuro**: para cada tela e estado principal, com respostas simuladas, verificar que nenhum elemento visível tem `background-color` com luminância clara fora das exceções (fotos de produto) e que o contraste calculado do texto visível passa de 4,5:1 nas amostras.
- Prints de celular de Dashboard e de uma tela com formulário nos dois temas para o PR. Backend inalterado; `tsc`, lint e Playwright verdes.
