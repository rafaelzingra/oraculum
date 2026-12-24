# Implementation Plan: Settings Menu

**Branch**: `spec/067-settings-menu` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Família, Mercados e Administração saem do menu e viram abas de Configurações, com endereço próprio e aliases para os antigos. Só interface; detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React (frontend); CSS.

**Primary Dependencies**: nenhuma nova.

**Storage**: nenhum.

**Testing**: unitário e Playwright (1440 e 360 px, com e sem admin e família); `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem backend nem custo; API de administração segue recusando não admin (052); dois temas e idiomas; `docs/ui-guidelines.md`.

**Scale/Scope**: `Layouts.tsx`, `App.tsx`, `services/invitation.ts`, novo `pages/SettingsPage.tsx`, cabeçalhos de `FamilyPage`, `StorePage` e `AdminPage`, i18n, `App.css`, testes.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita as três telas sem mudar conteúdo.
- **Segurança — PASS**: esconder a aba é só interface; a proteção segue no backend.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Rotas e menu (US1)
`viewFromHash`, aliases, menu de sete destinos.

### Etapa 2 — Tela e abas (US2)
`SettingsPage`, abas acessíveis, regras de família e admin, CSS.

### Etapa 3 — Fechamento
Ajuste dos testes existentes, Playwright, prints e gates.
