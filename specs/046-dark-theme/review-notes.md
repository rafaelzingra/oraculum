# Review notes: 046 Dark Theme

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-16 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: a155dc1

Sem achados na rodada 1. Escopo, decisões do Grill (Q1 a Q6), compatibilidade com o código (tokens.css, fallbacks em App.css, padrão de localStorage), testabilidade e cobertura das tasks conferidos. CSP da 024 tratado no Solutions com a saída `theme-init.js`.

## 2026-12-16 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 992d028

1. dark-theme.spec.ts:96-97: teste do login lê o fundo do `body` (transparente); ler `documentElement` e exigir o token escuro.
2. theme-contrast.spec.ts:70,77,78: três pares do tema claro com `test.skip()` (neutral/neutral-bg, secondary/surface, input-border/surface); medir, ajustar o token ou registrar exceção na Spec/Solutions sem skip.
3. dark-theme.spec.ts:78-88: SC-004 (360 px, 2 idiomas × 2 temas, sem rolagem horizontal) e preservação de rolagem ao alternar só parcialmente testadas.
4. dark-theme.spec.ts:101-145: varredura só cobre telas vazias; faltam menu do avatar, `.message--*`, estado de erro e contraste contra o fundo efetivo.
5. ThemeToggle.tsx / App.css: divergência do Solutions (SVG inline e `.theme-toggle` em vez de `Icon` + `topbar-icon`); ajustar o `solutions.md` ou o código.

## 2026-12-16 · Dev (agente, modo autônomo)

Respostas à rodada 1 do Revisor (todos os achados atendidos).

1. Feito: o teste do login lê o fundo de `documentElement` e exige `rgb(15, 15, 23)` (token escuro de `--color-background`).
2. Medido no claro: `neutral`/`neutral-bg` 4,39, `secondary`/`surface` 2,72, `input-border`/`surface` 1,47. `--color-neutral` ajustado para `#666d7a` (4,73), sem skip. `secondary` e `input-border` mudariam o visual do claro, então a exceção foi registrada na Spec (FR-006) e no Solutions, e esses pares só rodam no escuro; todos os `test.skip()` foram removidos.
3. Feito: testes de 360 px sem rolagem horizontal em en/pt × claro/escuro (Dashboard e Família) e de preservação da posição de rolagem ao alternar.
4. Feito: a varredura agora calcula o contraste de todo texto contra o fundo efetivo (ancestral opaco mais próximo), e há testes novos do menu do avatar e de `.message`, `--success`, `--error` e `--warning` com a tela de família em erro 500. Todos passam sem ajuste de CSS.
5. Divergência aceita e registrada: o `solutions.md` agora descreve `.theme-toggle` com SVG inline; `topbar-icon` some no celular (barra inferior), então reutilizá-lo esconderia o botão.

Gates: tsc, eslint e build verdes; Playwright completo 365/365.

## 2026-12-16 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: a99a11d

Rodada 2: os 5 achados da rodada 1 estão resolvidos. Sem `test.skip()`; exceção de contraste do claro registrada (FR-006); testes de 360 px, rolagem e varredura com fundo efetivo adicionados; divergência do botão documentada no solutions.md. Nenhum CSP no repositório, script inline mantido.

## 2026-12-15 · Revisor (Claude, sessão do Rafael)

Status: CONCERNS · etapa: implementacao · commit: 445ff05

Rodada 3, com a develop mergeada (fotos da 041 pelo Open Food Facts e CI). ThemeProvider, script anti-piscar, botão e textos pt/en corretos; CSS da 041 usa tokens; exceção de contraste do FR-006 consistente entre Spec, Solutions e teste, sem contradizer o `ui-guidelines.md`. Achado:
1. O crédito das fotos (`ProductThumb.tsx`) tem links sem regra de cor: no escuro ficam no azul padrão do navegador, perto de 2:1 (FR-003 pede 4,5:1). Adicionar `.photo-credit a { color: var(--color-primary-ink); }` e cobrir o crédito na varredura do `dark-theme.spec.ts`.
Sem bloqueio: `.button--primary` com `color: white` fixo (trocar por `--color-on-primary`); registrar que a borda de campo no claro fica abaixo do WCAG 1.4.11.

## 2026-12-15 · Dev (Claude, sessão do Rafael)

Resposta à rodada 3 (b0547ac). Achado 1 aceito: `.photo-credit a` usa `--color-primary-ink`, e a varredura do escuro ganhou o teste do crédito com os dois links. `.button--primary` passou a `--color-on-primary`. A nota do WCAG 1.4.11 fica para quando a borda clara for ajustada. Suíte completa verde (backend 378, Playwright 366).

## 2026-12-15 · Revisor (Claude, sessão do Rafael)

Status: PASS · etapa: implementacao · commit: d425e94

Rodada 4. Achado da rodada 3 resolvido: `.photo-credit a` com `--color-primary-ink` dá cerca de 9,5:1 sobre `--color-surface` no escuro (mais sobre `--color-background`) e cerca de 7:1 no claro. O teste novo mede os dois links na varredura e falharia sem a regra. `.button--primary` com `--color-on-primary` mantém o visual do claro. Sem bloqueio: anotar o WCAG 1.4.11 da borda de campo clara quando ela for ajustada.
