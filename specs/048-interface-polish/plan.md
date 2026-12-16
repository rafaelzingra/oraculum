# Implementation Plan: Interface Polish

**Branch**: `spec/048-interface-polish` | **Date**: 2026-12-16 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Ajustes visuais só no frontend: logo SVG, cabeçalho compacto, compras recolhidas nos mercados e ícones nas contas do calendário. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React.

**Primary Dependencies**: só as existentes.

**Storage**: nenhum.

**Testing**: Playwright com mocks; `tsc` e lint.

**Constraints**: 360 px sem rolagem horizontal; alvos de 44 px; dois temas e dois idiomas; sem mudança de API.

**Scale/Scope**: `Layouts.tsx`, `LanguageSwitch.tsx`, `OraculumLogo.tsx`, `IconButton.tsx`, `StorePage.tsx`, `BillReminderList.tsx`, `CalendarEventItem.tsx`, `App.css`, dicionários.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita o padrão recolhido da 045 e o estilo do botão de tema.
- **Segurança — PASS**: sem rota ou dado novo; confirmação de exclusão mantida.
- **Produto e escopo — PASS**: nada do fora de escopo.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: sem insumo externo; decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Cabeçalho (US1)
Logo, idioma e agrupamento.

### Etapa 2 — Mercados e calendário (US2, US3)
Compras recolhidas, ícones e cards menores.

### Etapa 3 — Fechamento
Testes, celular e gates.
