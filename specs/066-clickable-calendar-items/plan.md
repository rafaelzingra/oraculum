# Implementation Plan: Clickable Calendar Items

**Branch**: `spec/066-clickable-calendar-items` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Compromisso e conta com as ações na própria linha, anotação da família em feriado e aniversário e "Vem aí" que abre a janela do dia com o item à vista. Detalhes e contrato no [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java e Spring Boot (backend), TypeScript e React (frontend).

**Primary Dependencies**: nenhuma nova.

**Storage**: PostgreSQL, uma tabela nova (`calendar_date_note`), com migration.

**Testing**: testes de backend, Playwright, unitário, `tsc`, lint, paridade pt/en e `no-literal-text`.

**Constraints**: sem custo nem serviço novo; 360 e 1440 px; dois temas e idiomas; `docs/ui-guidelines.md`.

**Scale/Scope**: pacote `calendar` do backend e os componentes do calendário.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reaproveita a estrutura de linha, o formulário e a exclusão de contas.
- **Segurança e família — PASS**: tudo por `family_id`, a data especial é validada no servidor, texto limitado a 500.
- **Produto e escopo — PASS**: segue Spec e Grill; nada do fora de escopo.
- **Custo — PASS**: uma tabela pequena, sem serviço novo.
- **Governança — PASS**: decisões do Grill para revisão do Rafael; aceite real fica com ele.

## Estratégia de Execução

### Etapa 1 — Linhas do dia (US1, US3)
Compromisso e conta com ações e confirmação na linha.

### Etapa 2 — Anotação (US2)
Migration, serviço e endpoint, depois a linha de feriado e aniversário.

### Etapa 3 — "Vem aí" (US4)
Botão de linha, foco por tipo e id, mudança de mês.

### Etapa 4 — Fechamento
Testes, prints e gates.
