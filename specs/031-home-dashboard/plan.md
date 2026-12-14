# Implementation Plan: Home Dashboard

**Branch**: `spec/031-home-dashboard` | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Tela inicial `#dashboard` com quatro cartões e o bloco "Next events", derivados das APIs de Calendar, lista, despensa e compras, só no frontend. Detalhes e fontes no [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React (frontend); nada no backend.

**Primary Dependencies**: só as existentes; reaproveita `buildInsights` e os serviços de calendário, lista, despensa e compras.

**Storage**: nenhum.

**Testing**: Playwright com mocks e testes unitários do utilitário de datas e das contagens.

**Constraints**: sem endpoint novo, sem personalização, sem widgets sem feature de origem; a 360 px sem rolagem horizontal.

**Scale/Scope**: uma família; quatro leituras na abertura.

## Constitution Check

- **Simplicidade e reutilização — PASS**: só frontend, reaproveitando serviços e o cálculo do Insights.
- **Segurança — PASS**: nenhuma superfície nova; filtro por família já nas APIs.
- **Produto e escopo — PASS**: segue Spec e Grill; sem personalização, sem "Sugestões para hoje".
- **Custo — PASS**: sem serviço novo nem rota extra além das quatro já existentes.
- **Governança — PASS**: sem insumos externos.

## Estratégia de Execução

### Etapa 1 — Dados e utilitários (US1)
Serviço que junta as quatro leituras, derivações e rótulos de data.

### Etapa 2 — Tela e navegação (US1, US2)
`DashboardPage`, hash `#dashboard`, tela inicial e menu, links dos cartões.

### Etapa 3 — Fechamento
Celular de 360 px, ajuste dos testes existentes e gates.

## Riscos

[Grill](grill.md) K1 a K3 e [Solutions, Riscos Técnicos](solutions.md#riscos-técnicos).
