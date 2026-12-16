# Implementation Plan: Dark Theme

**Branch**: `spec/046-dark-theme` | **Date**: 2026-12-16 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Mudança só de frontend: tokens de cor com sobrescrita escura, cores fixas migradas para tokens, botão de tema ao lado do sino e escolha no `localStorage`. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript, React e CSS.

**Primary Dependencies**: só as existentes.

**Storage**: `localStorage` do navegador; sem migration.

**Testing**: Playwright com mocks e teste de contraste dos tokens.

**Constraints**: sem mudança de API; contraste de 4,5:1 nos dois temas; 360 px sem rolagem horizontal; textos nos dois idiomas.

**Scale/Scope**: `tokens.css`, `index.css`, `App.css`, `index.html`, `main.tsx`, `Layouts.tsx`, novo `src/theme/`, dicionários.

## Constitution Check

- **Simplicidade e reutilização — PASS**: atributo no `<html>` e tokens que já existem, padrão do `I18nProvider`.
- **Segurança — PASS**: sem dado novo no servidor; script inicial compatível com os security headers.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: sem insumo externo; decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Tokens e cores (US3)
Tokens do escuro e migração das cores fixas, sem mudar o claro.

### Etapa 2 — Tema e botão (US1, US2)
Provedor, script inicial e botão.

### Etapa 3 — Fechamento
Testes, varredura de telas, celular e gates.
