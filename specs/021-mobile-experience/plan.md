# Implementation Plan: Mobile Experience

**Branch**: `spec/021-mobile-experience` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Navegação em barra inferior, lista de compras em cartões com menu por item, botão flutuante "Read receipt" e registro de compra em cartões, tudo a partir de 360 px sem rolagem horizontal. Só CSS e pequenos ajustes de marcação no frontend, conforme o [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript, React e CSS no frontend. O backend (Java 21 e Spring Boot) não muda.

**Primary Dependencies**: só as existentes.

**Storage**: sem mudança.

**Testing**: Playwright com mocks e viewport de 360 x 740; suíte existente como regressão.

**Target Platform**: navegador do celular e do desktop.

**Constraints**: um breakpoint (720 px); acima dele, nada muda; nomes acessíveis atuais preservados ([Solutions, Um DOM](solutions.md#um-dom-dois-layouts)).

**Scale/Scope**: quatro áreas do shell, a lista de compras e o registro de compra.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita o mesmo DOM, o `nav` e o breakpoint existentes. Sem biblioteca, rota ou componente de tela novo.
- **Segurança — PASS**: nenhuma mudança de autenticação, dados ou API.
- **Produto e escopo — PASS**: segue a Spec e as decisões Q1 a Q7. Sem ciclo da lista (025), edição de compra (020), PWA, offline ou push.
- **Custo — PASS**: nada novo na infraestrutura.
- **Governança — PASS**: esta branch só tem documentos. A implementação acontece em `feat/021-mobile-experience`, depois do merge da spec, com um commit por task.

## Estratégia de Execução

### Etapa 1 — Shell no celular (US1)

Barra inferior, barra superior enxuta, espaço inferior do conteúdo e deslocamento da confirmação fixa do cupom. Vem primeiro porque as outras etapas dependem do espaço que a barra ocupa.

### Etapa 2 — Lista de compras (US2)

Cartões, status em um toque, "Completed" com texto, menu `More` por item.

### Etapa 3 — Cupom e registro de compra (US3)

Botão flutuante, foco na entrada do cupom, cartões do formulário e de "Purchases".

### Etapa 4 — Rolagem horizontal e regressão

Correções locais de estouro encontradas pelo teste a 360 px nas quatro áreas e suíte completa.

## Riscos

Os riscos estão no [Grill](grill.md#riscos) e no [Solutions](solutions.md#riscos-técnicos).
