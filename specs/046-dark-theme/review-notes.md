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
