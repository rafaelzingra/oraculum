# Implementation Plan: Family Invitation

**Branch**: `spec/018-family-invitation` | **Date**: 2026-12-12 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md) e [ADR-002](../../docs/adr/ADR-002-serverless-low-cost-hosting.md).

## Summary

Convite por link para o segundo usuário da família: gerar, abrir, aceitar e invalidar, preservando o convite no Google Login e mostrando quem tem acesso, conforme [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21 e Spring Boot no backend; TypeScript e React no frontend.

**Primary Dependencies**: só as existentes. Token com `SecureRandom` e SHA-256 da JDK ([Solutions, Valor do convite](solutions.md#valor-do-convite-e-armazenamento-k2-k6)).

**Storage**: PostgreSQL; tabela `family_invitation` em `schema.sql` ([Solutions, Persistência](solutions.md#persistência)).

**Testing**: unitários e de integração no backend com PostgreSQL; Playwright com mocks e com backend real. Execução local completa por `scripts/dev/test.mjs`.

**Target Platform**: aplicação web no celular e no desktop; produção conforme ADR-002.

**Constraints**: endpoints sob `/families` (ADR-002); fluxo OAuth da 005 inalterado ([Solutions, Google Login](solutions.md#google-login-sem-perder-o-convite-k4)).

**Scale/Scope**: até 2 usuários por família e um convite ativo por família.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reutiliza `user_family`, `lockFamily`, o padrão de controllers e de `mutation.ts`, e o `startFederatedLogin` da 005. Não há dependência nova nem mudança nas features existentes (isolamento verificado, Solutions K5).
- **Segurança — PASS**: só o hash do token fica no banco, o token não vai em URL de servidor nem em log, há uma resposta única para convite inválido e a aceitação é atômica e serializada.
- **Produto e escopo — PASS**: segue a Spec com Q1 a Q7, sem email, papéis nem saída de usuário.
- **Custo — PASS**: sem serviço novo.
- **Governança — PASS**: esta branch só tem documentos. A implementação acontece em `feat/018-family-invitation`, depois do merge da spec, com um commit por task.

## Estratégia de Execução

### Etapa 1 — Backend da geração e da consulta (US1)

Tabela e índice parcial, geração com o limite de 2 e a invalidação do anterior, consulta do convite ativo e lista de usuários. Esta etapa fixa o modelo e o lock que as etapas seguintes reutilizam.

### Etapa 2 — Backend da aceitação (US2)

`lookup` público e `accept` com a sequência de travas do Solutions. A concorrência é testada aqui com duas transações reais contra o PostgreSQL, não com mock.

### Etapa 3 — Backend da invalidação (US3)

`DELETE` idempotente. É pequeno e fica separado porque a US3 é P2 e pode ser entregue por último.

### Etapa 4 — Frontend da família (US1, US3)

Painéis "People with access" e de convite na `FamilyPage`: gerar, copiar ou compartilhar, estado ativo depois de recarregar, invalidar e limite atingido.

### Etapa 5 — Frontend do convite (US2)

Captura do `#invite=`, convite pendente no `sessionStorage`, tela do convite antes do login e da família, retorno do Google Login e aceitação com recuperação de resultado desconhecido.

### Etapa 6 — Validação e entrega

Playwright por US e um E2E com backend real e dois usuários. Validação manual do Rafael com Google real, sem bloquear task. Gates locais e PR para a `develop`.

## Ordem de Integração

1. Etapa 1 antes de tudo: as outras dependem da tabela e do lock.
2. Etapas 2 e 3 depois da 1, em sequência, porque alteram o mesmo serviço.
3. A etapa 4 pode começar depois da 1, em paralelo à 2. A etapa 5 depende da 2.
4. O E2E com backend real fica por último: precisa da etapa 1, da 2 e da 5.

## Riscos Técnicos

- **Concorrência na aceitação (K3):** a ordem das travas no Solutions evita deadlock porque todos os fluxos travam a família antes de mexer no convite. O teste de integração com duas threads e uma barreira confirma: só uma aceitação entra.
- **Retorno do Google Login (K4):** o E2E simula o retorno com `?federatedSuccess=true` e o `sessionStorage` preenchido. O fluxo real com Google é manual.
- **WebView de aplicativos de mensagem:** não dá para automatizar. Fica na validação manual do Rafael no celular, abrindo o link pelo WhatsApp.
- **Contagem de usuários e limite:** verificada nos dois pontos (gerar e aceitar) dentro do lock. Um teste cobre o convite gerado com 1 usuário e aceito depois que a família chegou a 2.
- **Consequência visível do hash do token:** se a revisão preferir reexibir o link, muda só o armazenamento e a resposta de `GET .../active` (Solutions, Alternativas). As etapas continuam as mesmas.

## Quality Gates

A feature altera frontend e backend, então o CI roda todos os gates do handbook:

- Frontend Build, ESLint e auditoria de dependências.
- Backend Build, Checkstyle, Spotless, Unit Tests e Integration Tests.
- Playwright.

O merge é bloqueado por processo se algum gate falhar. Self-approval é proibido: a revisão é feita por um revisor independente.

## Project Structure

```text
backend/src/main/java/com/oraculum/backend/
├── family/                    # convite: repositório, serviço e controller (etapas 1 a 3)
└── auth/SecurityConfig.java   # lookup público; demais rotas autenticadas
backend/src/main/resources/schema.sql
backend/src/test/java/.../family/   # unitários e integração do convite

frontend/src/
├── pages/FamilyPage.tsx       # painéis de acesso e de convite (etapa 4)
├── components/                # tela do convite (etapa 5)
├── services/invitation.ts
├── types/invitation.ts
└── App.tsx                    # captura do #invite= e convite pendente
frontend/tests/
└── family-invitation*.spec.ts

specs/018-family-invitation/
├── spec.md
├── grill.md
├── solutions.md
├── plan.md
└── tasks.md
```

**Structure Decision**: o convite fica no pacote `family`, porque altera o vínculo usuário-família e reutiliza o `lockFamily` de lá.
