# Implementation Plan: Receipt Import

**Branch**: `spec/017-receipt-import` | **Date**: 2026-12-12 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md) e [ADR-002](../../docs/adr/ADR-002-serverless-low-cost-hosting.md).

## Summary

Planejar a importação de compra pelo QR da NFC-e de SP: leitura do QR no navegador, rascunho no backend a partir da consulta à SEFAZ-SP e confirmação pelo registro de compra da Feature 014, conforme [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21 e Spring Boot no backend; TypeScript e React no frontend.

**Primary Dependencies**: as existentes, mais Jsoup (backend) e `zxing-wasm` (frontend) ([Solutions](solutions.md)).

**Storage**: PostgreSQL; coluna `purchase.access_key` e tabela `receipt_description_mapping` ([Solutions, Persistência](solutions.md#persistência)).

**Testing**: unitários e de integração no backend com PostgreSQL; Playwright. Os testes podem vir antes ou depois do código, mas toda US da Spec termina com testes automatizados.

**Target Platform**: aplicação web no celular e no desktop; produção conforme ADR-002 (Lambda, CloudFront, Neon).

**Constraints**: limite de 6 MB por requisição da Lambda; Lambda sem VPC; orçamento da consulta à SEFAZ ([Solutions, Consulta à SEFAZ](solutions.md#consulta-à-sefaz-k1-k3)); teto de custo da ADR-002.

**Scale/Scope**: uma família, um cupom por operação.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reutilizar endpoint, serviço e telas da 014 e a validação de cadastro da 011 e da 013. Há só um endpoint novo, que não grava nada, e duas dependências justificadas em Solutions.
- **Segurança — PASS**: família resolvida pela sessão; allowlist com validação a cada redirecionamento; override da allowlist só no perfil de teste (etapa 3).
- **Produto e escopo — PASS**: segue a Spec com as decisões Q1 a Q6 do Grill, sem OCR nem outros estados.
- **Custo — PASS**: sem serviço pago.
- **Governança — PASS**: esta branch só tem documentos. A implementação acontece em `feat/017-receipt-import`, depois do merge da spec.

## Estratégia de Execução

### Etapa 1 — Pré-requisitos

1. Depois do merge da spec, criar `feat/017-receipt-import` a partir da `develop`.
2. Definir a allowlist de hosts e os formatos de QR aceitos a partir da documentação pública da SEFAZ-SP e de um QR real fornecido pelo Rafael. Gerar as fixtures do parser a partir de uma página real salva do navegador pelo Rafael e anonimizada (sem CPF, sem nome do consumidor e com a chave trocada por uma sintética com DV válido).
3. Se a 022 (migrations) já estiver concluída, a persistência entra como migration; senão, como `schema.sql` idempotente ([Solutions, Persistência](solutions.md#persistência)).

### Etapa 2 — Backend: persistência e validação do QR

1. Adicionar a coluna e a tabela, com testes de schema novo e existente, preservando dados.
2. Validar o QR e a chave de acesso com os formatos definidos na etapa 1, com testes unitários.

### Etapa 3 — Backend: consulta e interpretação

1. Política de hosts: a allowlist de produção é uma constante no código principal. A substituição para apontar a um stub local existe só em `src/test` (configuração de teste ativada pelo perfil de teste) e não vai no pacote da Lambda. Um teste garante que, sem o perfil de teste, URL `http://localhost` e host fora da allowlist são rejeitados.
2. Cliente HTTP com redirecionamentos manuais, bloqueio de endereços privados, timeouts e limite de resposta, testado contra o `HttpServer` do JDK.
3. `SefazSpReceiptParser` com as fixtures da etapa 1, cobrindo o caso tudo ou nada e a garantia de que dados do consumidor não são lidos.
4. Endpoint de rascunho (`POST /families/me/receipt-imports`), com `suggestedProduct` e `alreadyImported` por família, testado em integração.

### Etapa 4 — Backend: extensão da confirmação da 014

1. Campos opcionais no `POST /families/me/purchases` ([Solutions, Confirmação](solutions.md#confirmação-extensão-do-registro-da-feature-014)), com o registro manual inalterado. Os testes existentes da 014 continuam passando sem mudança.
2. Associação de descrição: o `PurchaseService` normaliza as descrições dos itens e as deduplica antes de gravar, num mapa por descrição normalizada em que vale a última linha da compra. Só então faz um único `INSERT ... ON CONFLICT (family_id, normalized_description) DO UPDATE`. Isso evita o erro do PostgreSQL quando o mesmo `INSERT ... ON CONFLICT` tenta alterar a mesma linha duas vezes.
3. Teste de integração: uma compra com duas linhas de mesma descrição após a normalização (variando maiúsculas e espaços), associadas a produtos A e B. O resultado esperado é compra com dois itens, uma única associação apontando para B e nenhum erro.
4. Produtos e estabelecimentos novos criados na transação, reutilizando a validação de `ProductService` e `StoreService`. Teste de rollback total: item inválido resulta em nenhuma compra, cadastro ou associação.

### Etapa 5 — Frontend

1. Leitura do QR (câmera e galeria, `zxing-wasm` carregado sob demanda e `.wasm` servido pela própria origem) e o estado "QR não lido".
2. Chamada do rascunho e as três falhas com "Registrar manualmente".
3. Tela de revisão com equivalência de unidade, valores do cupom como referência, validação da 014 para casas decimais, aviso de cupom já importado e criação local de produto e estabelecimento.
4. Confirmação com o tratamento de mutação e o "Resultado do Registro" da 014.

### Etapa 6 — Validação e entrega

1. Playwright com viewport de celular, conforme [Solutions, Validação](solutions.md#validação).
2. Rodar localmente todos os quality gates (abaixo) e registrar os resultados reais no PR.
3. Abrir o PR para a `develop` seguindo o template do handbook e atualizar o status da 017 no Product Vision. O CI remoto não é aguardado.

## Ordem de Integração

```text
Spec mergeada ─► Etapa 1 ─► 2 ─► 3 ─► 4 ─► 5 ─► 6
```

O backend fica completo e testado (etapas 2 a 4) antes do frontend, que consome contratos já estáveis. O registro manual da 014 continua funcionando em todas as etapas.

## Riscos Técnicos

- **SEFAZ bloquear a consulta a partir da AWS ou exigir captcha**: vira falha de consulta com registro manual (Spec US2); o ajuste é decidido depois, com uso real ([Grill](grill.md), K7).
- **Layout da página mudar até a entrega**: as fixtures são renovadas a partir de uma nova página salva, e o parser fica isolado numa classe.
- **Override da allowlist vazar para produção**: só existe em `src/test`, com teste garantindo que não está ativo fora do perfil de teste.
- **Upsert de descrições repetidas**: deduplicação no serviço e teste dedicado (etapa 4).
- **Regressão na 014 com a extensão do contrato**: os testes da 014 rodam sem alteração, e os campos novos são opcionais.
- **Latência somada (cold start, despertar do Neon e SEFAZ)**: acima do orçamento de 10 s, a consulta cai na falha de consulta com registro manual; observada no uso real.
- **Dependências novas (Jsoup, `zxing-wasm`)**: passam pela auditoria de CVE do CI e pelo Dependabot.

## Quality Gates

A feature altera frontend e backend, então o CI roda todos os gates do handbook:

- Frontend Build, ESLint e auditoria de dependências.
- Backend Build, Checkstyle, Spotless, Unit Tests e Integration Tests.
- Playwright.

O merge é bloqueado por processo se algum gate falhar ou se houver vulnerabilidade crítica, ou alta sem aprovação. Self-approval é proibido: a revisão é feita por um revisor independente.

## Project Structure

```text
backend/src/main/java/com/oraculum/backend/
├── purchase/                  # extensão de PurchaseService, Controller e DTOs (etapa 4)
└── receipt/                   # validação do QR, cliente SEFAZ, parser, endpoint de rascunho (etapas 2 e 3)
backend/src/main/resources/schema.sql   # ou migration, se a 022 existir
backend/src/test/
├── java/.../receipt/          # unitários, integração, override da allowlist (só teste)
└── resources/receipt/         # fixtures anonimizadas da etapa 1

frontend/src/
├── pages/                     # tela de compras: ações e revisão
├── services/receipt.ts        # leitura do QR e chamada do rascunho
└── types/receipt.ts
frontend/tests/
├── fixtures/                  # imagens com QR gerado
└── receipt-import*.spec.ts

specs/017-receipt-import/
├── spec.md
├── grill.md
├── solutions.md
├── plan.md
└── tasks.md
```

**Structure Decision**: um pacote `receipt` no backend para o que é exclusivo da importação; a confirmação continua no pacote `purchase` da 014.
