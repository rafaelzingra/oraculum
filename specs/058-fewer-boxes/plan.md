# Implementation Plan: Fewer Boxes

**Branch**: `spec/058-fewer-boxes` | **Date**: 2026-12-21

**Input**: [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

## Summary

Frontend apenas, conforme o [Solutions](solutions.md). Ordem: prints de "antes", avisos, lista, grade, agenda, testes.

## Technical Context

React, TypeScript, CSS com os tokens da 046, textos da 044, Playwright com API simulada. Sem dependência nova.

## Constitution Check

Sem violação: nenhuma camada, serviço ou custo novo.

## Estratégia

1. Capturar os prints de "antes" (lista, "Registrar compra" e Dashboard) antes de mudar o CSS, com os mesmos dados de mock dos prints finais.
2. Avisos, lista, grade e agenda são independentes; um commit por task.
3. `services/dashboard.ts` e a `DashboardPage` mudam juntos; o cartão de eventos segue com `loadEvents`.

## Validação

- **Unidade**: `buildAgenda` (limites hoje+3, hoje+4 e hoje+30; virada de mês; conta que vence hoje; vários dias em andamento; sem duplicação) e `loadAgenda` (falha parcial, falha total, não conectado, reconectar, janela pedida).
- **Playwright (mocks, 360×740 e desktop, claro e escuro, pt e en)**: linha sem categoria, unidade e emoji; marcar e desmarcar; menu por toque no nome, deslizar, mouse, teclado e Esc; sugestões; opções só com o nome; avisos sem fundo e borda, com papel e cor por tipo; grade 2 por 2 e SC-001 e SC-002; "Hoje" presente e ausente; chips, vazios, paginação e erro; sem rolagem horizontal.
- **Regressão**: ajustar os specs que dependem do formato antigo (Grill K1), sem enfraquecer o comportamento verificado; contraste, paridade pt/en e `no-literal-text`; `tsc`, lint e Playwright verdes.

## Project Structure

```text
specs/058-fewer-boxes/        # docs e screenshots/
frontend/src/{App.css,components/ShoppingList.tsx,components/AgendaItem.tsx}
frontend/src/{pages/DashboardPage.tsx,services/dashboard.ts,i18n/}
frontend/tests/
```

## Riscos

Os do [Solutions](solutions.md#riscos-técnicos). O gesto em aparelho real não é exercitado pelos mocks; o teste usa eventos de ponteiro do tipo toque.
