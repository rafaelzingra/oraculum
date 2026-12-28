# Implementation Plan: Shopping List First

**Branch**: `spec/079-shopping-list-first` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

As sugestões viram uma linha recolhida com a quantidade, os botões ganham nomes que dizem o efeito e o botão flutuante "Ler cupom" sai da Lista e da Compra manual. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript, React e CSS (frontend). Sem backend.

**Primary Dependencies**: nenhuma nova.

**Storage**: nenhum; sem migration.

**Testing**: Playwright (360 e 1440 px, pt e en), `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem custo nem serviço novo; 360 px; dois temas e idiomas; alvo de toque de 44 px; modo sem sinal da 077 intacto.

**Scale/Scope**: `ShoppingList.tsx`, `ShoppingPage.tsx`, `App.css`, `i18n/{pt,en}/shopping.ts` e testes.

## Constitution Check

- **Simplicidade e reutilização — PASS**: mesmos handlers e dados; só apresentação.
- **Segurança — PASS**: sem dado novo nem rota.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do "Fora de escopo".
- **Custo — PASS**: sem serviço.
- **Governança — PASS**: decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Lista (US1, US2)
Sugestões recolhidas, novos textos e estilos.

### Etapa 2 — Botão flutuante (US3)
Restringir ao menu e ao Histórico.

### Etapa 3 — Fechamento
Testes, prints e gates.
