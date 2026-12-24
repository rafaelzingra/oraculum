# Implementation Plan: Insights Dashboard

**Branch**: `spec/070-insights-dashboard` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Análises vira painel visual: troca de mês numa linha, quatro cartões compactos, gráfico de 6 meses, categorias, mercados, produtos e acima do costume, com comparação pelos mesmos dias no mês em andamento. Detalhes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript, React e CSS (frontend). Sem backend.

**Primary Dependencies**: nenhuma nova.

**Storage**: nenhum; sem migration.

**Testing**: Playwright (360, 768, 1440 px, dois temas e idiomas), `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem custo nem serviço novo; 360 px; alvo de toque de 44 px; acessibilidade do gráfico.

**Scale/Scope**: `services/insights.ts`, `services/dashboard.ts` (`summarizeSpent`), `InsightsPage.tsx`, `App.css`, `i18n/{pt,en}/insights.ts` e os testes listados no Solutions.

## Constitution Check

- **Simplicidade e reutilização — PASS**: HTML e CSS, cálculo no serviço que o Painel já usa.
- **Segurança — PASS**: sem dado novo nem rota.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: decisões do Grill para revisão do Rafael.

## Estratégia de Execução

### Etapa 1 — Cálculos (US1, US2, US3)
Janela de comparação, média, seis meses, categorias, mercados e produtos em `insights.ts`; Painel passa a usar a mesma conta.

### Etapa 2 — Tela (US1, US2, US3)
Troca de mês, cartões, gráfico e listas.

### Etapa 3 — Fechamento
Testes, prints, ajuste dos specs antigos e gates.
