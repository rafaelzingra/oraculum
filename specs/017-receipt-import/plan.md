# Implementation Plan: Receipt Import

**Branch**: `spec/017-receipt-import` | **Date**: 2026-12-12 | **Spec**: [spec.md](spec.md)

**Inputs**: [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md) e [ADR-002](../../docs/adr/ADR-002-serverless-low-cost-hosting.md).

## Summary

Planejar a importação de compra pelo QR da NFC-e de SP: primeiro provar que a consulta à SEFAZ-SP funciona a partir de uma Lambda e, só então, implementar leitura do QR no navegador, rascunho no backend e confirmação pelo registro de compra da Feature 014, conforme [Solutions](solutions.md).

## Technical Context

**Language/Version**: Java 21 e Spring Boot no backend; TypeScript e React no frontend.

**Primary Dependencies**: as existentes, mais Jsoup (backend) e `zxing-wasm` (frontend) ([Solutions](solutions.md)).

**Storage**: PostgreSQL; coluna `purchase.access_key` e tabela `receipt_description_mapping` ([Solutions, Persistência](solutions.md#persistência)).

**Testing**: unitários e de integração no backend com PostgreSQL; Playwright. Os testes podem vir antes ou depois do código, mas toda US da Spec termina com testes automatizados.

**Target Platform**: aplicação web no celular e no desktop; produção conforme ADR-002 (Lambda, CloudFront, Neon).

**Constraints**: limite de 6 MB por requisição da Lambda; Lambda sem VPC; orçamento da consulta à SEFAZ ([Solutions, Consulta à SEFAZ](solutions.md#consulta-à-sefaz-k1-k3)); teto de custo da ADR-002.

**Scale/Scope**: uma família, um cupom por operação.

## Constitution Check

- **Simplicidade e reutilização — PASS**: reutilizar endpoint, serviço e telas da 014 e a validação de cadastro da 011, da 013 e da 019. Há só um endpoint novo, que não grava nada, e duas dependências justificadas em Solutions.
- **Segurança — PASS**: família resolvida pela sessão; allowlist com validação a cada redirecionamento; override da allowlist só no perfil de teste (etapa 3).
- **Produto e escopo — PASS**: segue a Spec com as decisões Q1 a Q6 do Grill, sem OCR nem outros estados.
- **Custo — PASS**: sem serviço pago; a prova de viabilidade usa uma Lambda temporária, removida ao final.
- **Governança — PASS**: esta branch só tem documentos. A implementação acontece em `feat/017-receipt-import`, depois do merge da spec e das Features 019 e 021.

## Estratégia de Execução

### Etapa 0 — Prova de viabilidade da consulta à SEFAZ (antes de qualquer implementação)

Não depende da 019 nem da 021 e pode rodar assim que a spec for aprovada. O código é descartável, fica fora do repositório (não vai para `spec/*`) e nada dele é mergeado.

1. Juntar pelo menos 3 cupons reais e recentes de estabelecimentos diferentes, de preferência com QR nos formatos v2 e v3.
2. Publicar uma Lambda temporária em `sa-east-1`, sem VPC, runtime Java 21, que receba o texto do QR e faça a consulta com `java.net.http.HttpClient`, seguindo os redirecionamentos à mão, como em [Solutions](solutions.md#consulta-à-sefaz-k1-k3). Ela registra só, por salto, status, host, `Content-Type`, charset, tamanho e tempo.
3. Executar 3 vezes cada cupom, em horários diferentes. Para comparar, repetir uma vez de uma rede residencial.
4. Guardar, para as próximas etapas, a cadeia de hosts (para fechar a allowlist), os formatos de QR encontrados e uma cópia de cada página, anonimizada (sem CPF, sem nome do consumidor e com a chave trocada por uma sintética com DV válido), para as fixtures do parser.
5. Remover a Lambda e seus logs.

**Critério de saída**

- **Seguir** se todas as execuções a partir da Lambda retornarem `200 text/html` com emitente, data e itens legíveis, sem captcha nem página de desafio, dentro de 10 s.
- **Parar e voltar para decisão do Rafael** se aparecer captcha, página de desafio em JavaScript, `403` ou bloqueio que só aconteça a partir da AWS, ou timeouts repetidos. Registrar a evidência no [Grill](grill.md) como risco materializado e não seguir para a etapa 1. A solução alternativa é uma decisão de produto e de arquitetura, não do agente.
- O resultado é registrado no Grill num PR de docs, junto com a allowlist e os formatos confirmados.

### Etapa 1 — Pré-requisitos

1. Confirmar que a 019 e a 021 estão mergeadas na `develop`. Criar `feat/017-receipt-import` a partir dela.
2. Revisar o que a 019 entregou e alinhar com a 017: validação de produto com categorias padronizadas, a política de exclusão de produto (deve ser compatível com `ON DELETE CASCADE` da associação) e os componentes de celular da 021.
3. Se a 022 (migrations) já estiver concluída, a persistência entra como migration; senão, como `schema.sql` idempotente ([Solutions, Persistência](solutions.md#persistência)).

### Etapa 2 — Backend: persistência e validação do QR

1. Adicionar a coluna e a tabela, com testes de schema novo e existente, preservando dados.
2. Validar o QR e a chave de acesso com os formatos confirmados na etapa 0, com testes unitários.

### Etapa 3 — Backend: consulta e interpretação

1. Política de hosts: a allowlist de produção é uma constante no código principal. A substituição para apontar a um stub local existe só em `src/test` (configuração de teste ativada pelo perfil de teste) e não vai no pacote da Lambda. Um teste garante que, sem o perfil de teste, URL `http://localhost` e host fora da allowlist são rejeitados.
2. Cliente HTTP com redirecionamentos manuais, bloqueio de endereços privados, timeouts e limite de resposta, testado contra o `HttpServer` do JDK.
3. `SefazSpReceiptParser` com as fixtures da etapa 0, cobrindo o caso tudo ou nada e a garantia de que dados do consumidor não são lidos.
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
Spec aprovada ─► Etapa 0 (viabilidade) ─► [parar se bloqueado]
                                    │
019 + 021 mergeadas ────────────────┴─► Etapa 1 ─► 2 ─► 3 ─► 4 ─► 5 ─► 6
```

O backend fica completo e testado (etapas 2 a 4) antes do frontend, que consome contratos já estáveis. O registro manual da 014 continua funcionando em todas as etapas.

## Riscos Técnicos

- **SEFAZ bloquear a consulta a partir da AWS ou exigir captcha**: tratado pela etapa 0 e pelo critério de saída, antes de investir na implementação.
- **Layout da página mudar entre a etapa 0 e a entrega**: as fixtures são renovadas na etapa 3 se o layout tiver mudado, e o parser fica isolado numa classe.
- **Override da allowlist vazar para produção**: só existe em `src/test`, com teste garantindo que não está ativo fora do perfil de teste.
- **Upsert de descrições repetidas**: deduplicação no serviço e teste dedicado (etapa 4).
- **Regressão na 014 com a extensão do contrato**: os testes da 014 rodam sem alteração, e os campos novos são opcionais.
- **Divergência com o que a 019 e a 021 entregarem**: a etapa 1 revisa e alinha antes do código. Se a divergência mudar o produto, volta para o Grill.
- **Latência somada (cold start, despertar do Neon e SEFAZ)**: medida na etapa 0. Se passar do orçamento de 10 s, entra no registro da etapa 0 para decisão.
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
└── resources/receipt/         # fixtures anonimizadas da etapa 0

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
