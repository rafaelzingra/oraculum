# Implementation Plan: Shopping List Foundation

**Branch**: `spec/012-shopping-list-foundation` | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

**Input**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Planejar uma lista compartilhada por família para adicionar produtos existentes do catálogo, consultar seus estados necessário/concluído, alterar status e remover itens. A implementação futura reutilizará autenticação, vínculo familiar, catálogo, PostgreSQL, componentes e tratamento de mutações existentes, sem registrar compras ou movimentar a despensa.

## Technical Context

**Language/Version**: Java 21 no backend; TypeScript e React no frontend.

**Primary Dependencies**: Spring Boot, Spring Security, Spring JDBC, React e Vite já adotados.

**Storage**: PostgreSQL existente; nova tabela de itens de lista vinculada à família e ao produto, criada de forma idempotente por `schema.sql`.

**Testing**: Testes unitários, integração com PostgreSQL isolado e Playwright, cobrindo isolamento, duplicidade, estados, concorrência e resultados incertos.

**Target Platform**: Aplicação web local no Windows com Docker Compose; sem nova infraestrutura.

**Project Type**: Frontend web e backend REST no mesmo repositório.

**Performance Goals**: Não há meta numérica de desempenho definida para esta fundação.

**Constraints**: JWT em cookie HttpOnly; família como limite de segurança; uma única lista compartilhada; produtos existentes do catálogo da mesma família; estados necessário e concluído; sem quantidade, preço, mercado, compra ou movimentação de despensa.

**Scale/Scope**: Adicionar, consultar, alterar status e remover itens da lista da família atual; sem múltiplas listas ou funcionalidades de features posteriores.

## Constitution Check

*Avaliação prévia contra AI Handbook, Project Constitution, Workflow, Product Vision, ADR-001, Architecture Vision, Spec, Grill e Solutions.*

- **Simplicidade e reutilização — PASS**: utilizar mecanismos de segurança, família, catálogo, componentes e tratamento de mutações já existentes; sem serviço ou ferramenta adicional.
- **Alinhamento de produto — PASS**: implementar a fundação de lista de compras da Feature 012; compras realizadas, preços e despensa permanecem fora.
- **Arquitetura e segurança — PASS**: manter stack oficial, JWT e cookie HttpOnly; derivar a família da conta autenticada e restringir os dados a ela.
- **Integridade e compatibilidade — PASS**: vincular item ao produto da mesma família, impedir duplicatas e preservar os fluxos existentes.
- **Qualidade — PASS**: planejar testes automatizados adequados, integração, Playwright e quality gates aplicáveis.
- **Governança — PASS**: esta branch contém somente documentos; a implementação começa após aprovação e merge da especificação, em `feat/*`.

## Research Summary

As decisões de produto estão na Spec e no Grill; as escolhas técnicas estão em Solutions. Não há questão de produto pendente para este plano.

- **Família e autenticação**: reutilizar a identidade autenticada e resolver a família no backend, sem confiar em identificadores enviados pela pessoa cliente.
- **Associação ao catálogo**: aceitar apenas produto existente na família atual. Produtos de outras famílias ou inexistentes são rejeitados sem divulgação.
- **Identidade e duplicidade**: manter identidade própria do item e unicidade por família e produto, de modo que mudança de status atualize o mesmo registro e inclusão concorrente não duplique.
- **Persistência**: evoluir `schema.sql` de modo idempotente e transacional, sem ferramenta de migração ou alteração de dados existentes.
- **Resultados incertos**: distinguir sucesso, rejeição e resultado desconhecido; consultar novamente sem repetir automaticamente a mutação e sem considerar a consulta prova do resultado original.
- **Escopo**: concluir ou remover item não cria compra nem altera produto ou despensa.

## Phase 1 Design

### Data Model

- **Item da lista**: UUID próprio; referência obrigatória à família e ao produto do catálogo; status obrigatório `necessary` ou `completed`.
- A família possui uma única lista implícita, formada pelos itens associados à família. Não há entidade independente de lista.
- Deve existir no máximo um item para cada par família-produto. Alterar o status atualiza o mesmo item; uma segunda inclusão não cria outro.
- A família do item e a família do produto devem corresponder. Validar a associação no backend e reforçá-la na persistência.
- Remoção elimina somente o item da lista. Não altera o produto, registra histórico ou movimenta a despensa.
- A inicialização do esquema deve ser idempotente em bancos novos e existentes e preservar os dados atuais.

### Interface Contract

As operações usam a identidade autenticada e a família atual. Proteger explicitamente as rotas na configuração de segurança existente, que nega rotas não listadas.

| Operação | Entrada | Resultado |
|----------|---------|-----------|
| `GET /families/me/shopping-list` | Sem identificador de família | Itens da família atual com `id`, `productId`, dados mínimos do produto e `status`; lista vazia quando não houver itens |
| `POST /families/me/shopping-list/items` | `{ "productId": "..." }` | Item persistido com status `necessary` |
| `PATCH /families/me/shopping-list/items/{itemId}/status` | `{ "status": "necessary" }` ou `{ "status": "completed" }` | Item atualizado |
| `DELETE /families/me/shopping-list/items/{itemId}` | Sem corpo | Item removido ou confirmação reconhecível |

- Rejeitar campos adicionais e identificadores de família ou usuário enviados pelo cliente.
- Rejeitar produto inexistente, de outra família ou corpo inválido sem alterar a lista.
- Item inexistente e item de outra família devem ter resposta pública indistinta, sem revelar dados externos.
- Rejeições devem usar o formato reconhecível existente para mutações. Falhas inesperadas e de infraestrutura não podem ser convertidas em rejeições de negócio nem expor detalhes internos.
- Respostas de sucesso só são emitidas após o commit. A interface valida o corpo da resposta antes de confirmar uma alteração.
- Falha de consulta não pode ser apresentada como lista vazia. Após resultado desconhecido, consultar novamente sem repetir a operação e apresentar somente o estado observado.

### Execution Strategy

1. **Preparação**: após aprovação e merge dos documentos e criação da branch `feat/*`, preparar PostgreSQL de teste isolado e dependências existentes, sem alterar dados locais.
2. **Backend e esquema**: implementar a tabela e as operações transacionais de consulta, inclusão, alteração de status e remoção, com proteção explícita das rotas e validação de família/produto. Cobrir banco novo e existente, autenticação, isolamento, duplicidade, rollback e concorrência.
3. **Frontend**: implementar consulta e estados de lista vazia/erro, seleção de produto, inclusão, alteração de status e remoção reutilizando padrões existentes. Preservar identidade dos registros e evitar envio duplicado ou respostas atrasadas que sobrescrevam estado recente.
4. **Validação integrada**: testar os fluxos completos e estados confirmados/desconhecidos; verificar que conclusão e remoção não produzem compra nem alteração na despensa.
5. **Regressão e qualidade**: confirmar que autenticação, família e catálogo continuam funcionando; executar os quality gates aplicáveis e registrar sucesso, falha ou não execução. A decomposição executável será definida em `tasks.md`.

## Quickstart Validation

Após a implementação, usar ambiente e banco de teste isolados; não executar testes destrutivos sobre volumes existentes. Com Docker, escolher projeto, portas e volumes exclusivos e verificar disponibilidade conforme [desenvolvimento local](../../docs/local-development.md). Os comandos de gates estão na seção abaixo.

1. Iniciar frontend, backend e PostgreSQL de teste e confirmar a saúde dos serviços.
2. Autenticar duas contas com famílias distintas e garantir que cada uma possua produtos de catálogo. Adicionar um produto à primeira lista e confirmar que a segunda família não o consulta nem altera.
3. Confirmar inclusão, cancelamento antes da confirmação, consulta vazia e consulta com itens.
4. Alternar um item entre necessário e concluído, removê-lo e consultar novamente. Confirmar unicidade, status final e que catálogo e despensa não foram modificados.
5. Tentar operações sem autenticação, sem família, com produto de outra família, com item de outra família e com dados inválidos. Confirmar rejeição sem divulgação nem alteração.
6. Simular resposta perdida e falha da consulta de recuperação. Confirmar resultado desconhecido, nenhuma repetição automática e nenhuma apresentação de falha como lista vazia; testar também expiração da autenticação.
7. Retardar operações para verificar que respostas fora de ordem não substituam estado mais recente. Executar os testes automatizados e gates aplicáveis.

## Project Structure

```text
backend/
├── src/main/java/com/oraculum/backend/
│   ├── auth/SecurityConfig.java
│   ├── family/
│   ├── product/
│   └── shoppinglist/             # domínio e operações da lista de compras
├── src/main/resources/schema.sql
└── src/test/java/com/oraculum/backend/shoppinglist/
frontend/
├── src/components/
│   └── ShoppingList.tsx          # interface da lista
├── src/services/
│   └── shoppingList.ts           # operações da lista
├── src/types/
│   └── shoppingList.ts           # contratos da interface
└── tests/
    └── shopping-list*.spec.ts    # cenários Playwright
specs/012-shopping-list-foundation/
├── spec.md
├── grill.md
├── solutions.md
└── plan.md
```

**Structure Decision**: Adicionar apenas o domínio da lista e seus tipos, serviços, componentes e testes correspondentes, reutilizando autenticação, família, catálogo e componentes existentes. A estrutura detalhada dos arquivos e a ordem executável serão definidas em `tasks.md`.

## Validation and Quality Gates

- **Frontend Build**: `npm run build`.
- **Backend Build**: `.\mvnw.cmd -B -DskipTests package`.
- **Unit Tests**: `.\mvnw.cmd -B -Punit-tests clean test`.
- **Integration Tests**: `.\mvnw.cmd -B -Pintegration-tests clean test`, com PostgreSQL de teste isolado.
- **Playwright**: `npm run test:e2e`, com frontend, backend e banco de teste disponíveis.
- **ESLint**: `npm run lint:eslint`; executar também `npm run lint` conforme a CI existente.
- **Checkstyle**: `.\mvnw.cmd -B checkstyle:check`.
- **Spotless**: `.\mvnw.cmd -B spotless:check`.
- **Dependabot**: verificar alertas e a regra de merge para severidades aplicáveis; indisponibilidade não equivale a zero alertas.

Executar comandos `npm` em `frontend` e Maven em `backend`, no ambiente de teste apropriado. Testes Java usam as tags `unit` ou `integration` dos perfis existentes. Se `target` estiver montado em volume, não remover dados do usuário para viabilizar `clean`; usar ambiente isolado apropriado. Nenhum gate foi executado por este plano.

## Constitution Re-check (Post-Design)

- **PASS**: o modelo e as rotas mantêm a família como boundary e vinculam itens a produtos do catálogo familiar.
- **PASS**: estados da lista não antecipam registro de compra, estoque ou outras features.
- **PASS**: testes automatizados, Playwright e gates estão previstos sem declarar execução antecipada.
- **PASS**: pesquisa, modelo, contrato e roteiro estão resumidos neste plano para respeitar a restrição do Handbook aos artefatos do fluxo oficial.

## Complexity Tracking

Nenhuma violação da constituição identificada. A restrição única por família e produto, a associação familiar validada e a reconciliação de resultados são necessárias para cumprir a Spec e Solutions.
