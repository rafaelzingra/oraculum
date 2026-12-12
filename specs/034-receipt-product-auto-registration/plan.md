# Implementation Plan: Receipt Product Auto-Registration

**Branch**: `spec/034-receipt-product-auto-registration` | **Date**: 2026-12-12 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Na revisão do cupom (017), os itens sem associação vêm marcados para cadastro automático, com nome, unidade e categoria sugeridos e até 3 produtos parecidos. Tudo no frontend: um módulo puro de sugestões e mudanças no `ReceiptImport`, conforme o [Solutions](solutions.md).

## Technical Context

**Language/Version**: TypeScript e React no frontend. O backend (Java 21 e Spring Boot) não muda.

**Primary Dependencies**: só as existentes.

**Storage**: sem mudança. Nenhuma tabela, coluna ou linha do `schema.sql` nova.

**Testing**: Playwright sem navegador para os unitários do módulo de sugestões; Playwright com mocks e com backend real para a tela.

**Target Platform**: aplicação web no celular e no desktop.

**Constraints**: contrato da 017 sem mudança ([Solutions, Onde roda](solutions.md#onde-roda-frontend-sem-mudança-de-contrato)); sem busca aproximada nem extensão no PostgreSQL (guardrail da 034).

**Scale/Scope**: centenas de produtos por família e dezenas de linhas por cupom.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reutiliza a confirmação atômica da 017, o `CategorySelect` da 019 e a regra `withProduct` de unidade. Sem endpoint, tabela, tela ou dependência nova.
- **Segurança — PASS**: os parecidos só usam a lista de produtos da família, que já vem filtrada pela sessão. A gravação continua passando pelo `PurchaseService`, com as validações e o isolamento da 017.
- **Produto e escopo — PASS**: segue a Spec com Q1 a Q6. Sem base externa, XML, mercado + código interno, mescla de duplicados ou busca aproximada.
- **Custo — PASS**: nada roda fora do navegador.
- **Governança — PASS**: esta branch só tem documentos. A implementação acontece em `feat/034-receipt-product-auto-registration`, depois do merge da spec, com um commit por task.

## Estratégia de Execução

### Etapa 1 — Módulo de sugestões (US1, US2)

`receiptSuggestions.ts` com nome sugerido, palavras que contam, parecidos, categoria e dicionário, mais os unitários. Vem primeiro porque a tela só consome essas funções, e os unitários fixam as regras de Q1 a Q4 antes de mexer na revisão.

### Etapa 2 — Marcação automática na revisão (US1)

Grupos por descrição, produto automático por grupo, campos no cartão, validação antes de confirmar, resumo de produtos a criar e o nome sugerido também na criação manual. Inclui o ajuste dos testes da 017 que esperam itens sem produto, que quebram nesta etapa.

### Etapa 3 — Parecidos na tela (US2)

Botões "Use" com os parecidos, incluindo os produtos novos de outras linhas (Q5), e a categoria vinda do parecido.

### Etapa 4 — Desmarcar e marcar de novo (US3)

Caixa "Create new product", com as regras de grupo e de produto novo compartilhado do [Solutions, Estado da revisão](solutions.md#estado-da-revisão).

### Etapa 5 — Validação com backend real e entrega

Playwright com backend real, gates locais, screenshots de celular e PR para a `develop`.

## Ordem de Integração

1. A etapa 1 vem antes de tudo.
2. As etapas 2, 3 e 4 mexem no mesmo componente e seguem em sequência.
3. A etapa 5 depende das três.

## Riscos Técnicos

- **Testes da 017 que esperam itens sem produto:** ajustados na etapa 2, sem mudar o que verificam. A suíte Playwright completa roda nessa etapa, não só os testes novos.
- **Estado da revisão com grupos e produtos novos compartilhados:** cada regra do Solutions tem um cenário Playwright próprio nas etapas 2 a 4.
- **Dicionário com acerto errado:** coberto pela confirmação da categoria à vista (Q6) e pela edição da 019. Os unitários fixam o empate sem sugestão.

## Quality Gates

A feature altera só o frontend. O CI por área roda os gates de frontend do handbook:

- Frontend Build, ESLint e auditoria de dependências.
- Playwright.

O merge é bloqueado por processo se algum gate falhar. Self-approval é proibido: a revisão é feita por um revisor independente.

## Project Structure

```text
frontend/src/
├── services/receiptSuggestions.ts      # nome, palavras, parecidos, categoria e dicionário (etapa 1)
└── components/ReceiptImport.tsx        # marcação, parecidos e desmarcar (etapas 2 a 4)
frontend/tests/
├── receipt-suggestions.spec.ts         # unitários, sem navegador (etapa 1)
├── receipt-auto-registration.spec.ts   # tela com mocks (etapas 2 a 4)
├── receipt-import.spec.ts              # ajuste dos testes da 017 (etapa 2)
└── receipt-import-integration.spec.ts  # backend real (etapa 5)

specs/034-receipt-product-auto-registration/
├── spec.md
├── grill.md
├── solutions.md
├── plan.md
└── tasks.md
```
