# Implementation Plan: Family Management

**Branch**: `spec/010-family-management` | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

**Input**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Planejar a edição dos nomes da família e dos membros e a identificação opcional de um responsável principal. A implementação futura reutilizará autenticação, família, membros, interface e PostgreSQL existentes, preservando operações anteriores, isolamento por família e resultado explícito de cada alteração.

## Technical Context

**Language/Version**: Java 21 no backend; TypeScript e React no frontend.

**Primary Dependencies**: Spring Boot, Spring Security, Spring JDBC, React e Vite já adotados.

**Storage**: PostgreSQL existente; evolução idempotente de `family_member` com indicador de principal, restrição de responsabilidade e índice único parcial por família.

**Testing**: TDD com testes unitários, integração com PostgreSQL e Playwright. Os testes de concorrência devem utilizar operações e transações reais e independentes.

**Target Platform**: Aplicação web local no Windows com Docker Compose; não há mudança de infraestrutura.

**Project Type**: Frontend web e backend REST no mesmo repositório.

**Performance Goals**: Não há meta numérica de desempenho; o bloqueio por família deve ser limitado à duração das transações necessárias.

**Constraints**: JWT e cookie HttpOnly existentes; família como limite de segurança; nomes de 2 a 50 caracteres após `trim()`; nomes repetidos permitidos; no máximo um principal, que deve ser membro responsável existente da mesma família.

**Scale/Scope**: Uma família por conta, edição de nomes, administração de membros e designação principal; sem contas de membros, papéis, convites, múltiplas famílias, novos serviços ou integração externa.

## Constitution Check

*Avaliação prévia do plano contra AI Handbook, Project Constitution, Workflow, Product Vision, ADR-001, Architecture Vision, Spec, Grill e Solutions.*

- **Simplicidade e reutilização — PASS**: evoluir os módulos e serviços existentes, sem ferramenta adicional ou abstração antecipada.
- **Alinhamento de produto — PASS**: edição de família e administração de membros pertencem à Feature 010; recursos futuros permanecem fora.
- **Arquitetura e segurança — PASS**: preservar stack oficial, JWT e cookie HttpOnly; resolver a família pela conta autenticada e restringir operações a ela.
- **Persistência e concorrência — PASS**: restrições do banco e transações serializadas por família mantêm os invariantes sem atribuir principal automaticamente.
- **Compatibilidade — PASS**: manter criação e consulta de família e adição, listagem, responsabilidade e remoção de membros.
- **Qualidade — PASS**: planejar TDD, testes unitários, integração, Playwright e quality gates aplicáveis.
- **Governança — PASS**: esta branch contém somente documentos; implementação começa após aprovação e merge da especificação, em `feat/*`.

## Research Summary (Phase 0)

As decisões necessárias para este plano estão registradas na Spec, no Grill e na Solutions; não há questão de produto pendente para esta etapa.

- **Principal como indicador do membro**: evita referência a um membro removido; restrição de responsabilidade e índice parcial limitam o estado permitido. Uma designação em tabela separada acrescentaria relacionamentos desnecessários.
- **Bloqueio da família em transação**: coordena seleção, desmarcação e remoção sem depender apenas de verificações prévias sujeitas a corrida. A restrição única continua sendo proteção adicional.
- **Atualização separada de nome de membro**: preserva o contrato existente de alteração de responsabilidade e evita que a edição sobrescreva outros campos.
- **Resultado desconhecido**: uma consulta posterior apresenta uma observação do estado atual, não prova o resultado de uma requisição cuja resposta se perdeu.
- **Inicialização existente**: evoluir `schema.sql` de modo repetível, preservando dados e dispensando nova ferramenta de migração.
- **Homônimos**: o identificador técnico completo distingue os registros na interface quando seus nomes se repetem, sem criar dados pessoais adicionais.

## Phase 1 Design

### Data Model

- **Family**: mantém identificador, nome e vínculo com a conta; apenas o nome é editável.
- **FamilyMember**: mantém identificador, família, nome, responsabilidade e data de criação; recebe indicador booleano de principal, não nulo e inicialmente falso.
- `primary` só pode ser verdadeiro quando `responsible` for verdadeiro; um índice único parcial impede dois principais na mesma família. A exclusão do membro elimina seu indicador.
- O upgrade de um banco existente preserva registros e responsáveis, não designa principal e continua seguro ao executar a inicialização novamente.
- Não há associação de conta, papel ou permissão ao membro.

### Interface Contract

Reutilizar os contratos existentes, inclusive `PATCH /families/me/members/{memberId}` com `{ "responsible": true }` ou `{ "responsible": false }`.

| Operação | Entrada | Resultado de sucesso |
|----------|---------|----------------------|
| `PATCH /families/me` | Nome | Família atual com identificador e nome |
| `PATCH /families/me/members/{memberId}/name` | Nome | Membro atualizado |
| `PUT /families/me/members/{memberId}/primary` | Identificador na rota | Lista atualizada de membros |
| `DELETE /families/me/primary-responsible` | Sem corpo | Lista atualizada de membros |

- Respostas de membro incluem `id`, `name`, `responsible` e `primary`; preservar os campos existentes.
- Novos e antigos fluxos de persistência devem diferenciar rejeições confirmadas, reconhecíveis e sem efetivação, de falhas inesperadas cujo resultado não pode ser comprovado. A implementação deve preservar a compatibilidade das respostas existentes ao acrescentar a identificação necessária.
- Rejeitar membro inexistente ou de outra família sem distingui-los publicamente. Não aceitar família ou usuário do cliente como fonte de autorização.
- Garantir autenticação para a nova rota de remoção do principal, ainda não abrangida pelas regras explícitas de segurança existentes.
- Após sucesso na seleção ou remoção do principal, substituir a lista apresentada pela lista retornada; não atualizar somente o membro selecionado.

### Execution Strategy

1. **Preparação**: após merge dos documentos e criação da branch `feat/*`, identificar os testes existentes e preparar banco de teste isolado com PostgreSQL. Não alterar dados locais da pessoa usuária.
2. **Red — esquema e domínio**: escrever testes para banco novo e existente, segunda inicialização, preservação de dados e restrições; escrever testes de nomes, preservação de campos, autorização e isolamento. Confirmar falhas antes das respectivas alterações.
3. **Green — esquema e edição**: evoluir o esquema idempotente e implementar edição de nomes por família autenticada, preservando o contrato anterior de responsabilidade.
4. **Red/Green — principal, concorrência e atomicidade**: antes da implementação correspondente, testar seleção, substituição e remoção do principal, seleções concorrentes entre si e concorrência de seleção com desmarcação e remoção. Usar transações independentes e sincronização controlada; verificar no banco os três invariantes e a preservação dos demais responsáveis. Implementar as rotas protegidas e transações com bloqueio da família antes de validar ou alterar membros, e rollback integral em falha.
5. **Red/Green — resultado das mutações**: testar sucesso confirmado, rejeição confirmada, erro inesperado, perda da resposta após persistência e falha da nova consulta. Ajustar as fronteiras transacionais e os tratamentos existentes para não classificar erro inesperado como rejeição de negócio comprovada.
6. **Red/Green — interface**: testar e implementar edição e cancelamento, estados do principal, ações em homônimos com identificadores acessíveis e consulta após resultado desconhecido. Não repetir automaticamente a mutação nem inferir seu resultado pela consulta.
7. **Refactor e regressão**: simplificar preservando testes verdes; validar fluxos existentes, documentação diretamente afetada e quality gates aplicáveis. A lista executável detalhada será definida em `tasks.md`, na próxima etapa.

Cada ciclo Red/Green deve preceder o código que satisfaz seus próprios testes; as etapas descrevem dependências e não autorizam implementação na branch de especificação.

### Quickstart Validation

Após a implementação, em ambiente de teste isolado:

1. Iniciar os serviços pelo Compose existente e verificar a disponibilidade do frontend e do backend.
2. Com uma família existente e membros responsáveis, aplicar a atualização e reiniciar a inicialização do esquema. Confirmar dados preservados e ausência de principal automático.
3. Editar nome da família e de um membro principal; consultar novamente e confirmar nome, identidade, associação, responsabilidade e designação. Verificar cancelamento e limites inválidos.
4. Criar membros homônimos, confirmar que os identificadores os distinguem e operar somente o registro escolhido.
5. Selecionar e substituir principal entre dois responsáveis; remover a designação, desmarcar ou remover o principal e verificar os estados resultantes.
6. Executar os testes de concorrência real, isolamento entre famílias, autenticação e rollback. Confirmar que erros e respostas perdidas não produzem sucesso indevido.
7. Executar Playwright, builds, testes e validadores exigidos pela CI. Registrar cada resultado, inclusive falha ou não execução; não aguardar CI remota.

## Project Structure

```text
backend/
├── src/main/java/com/oraculum/backend/
│   ├── auth/SecurityConfig.java
│   ├── family/
│   └── member/
├── src/main/resources/schema.sql
└── src/test/java/com/oraculum/backend/
    ├── family/
    └── member/
frontend/
├── src/App.tsx
├── src/components/
├── src/services/
├── src/types/
└── tests/
specs/010-family-management/
├── spec.md
├── grill.md
├── solutions.md
└── plan.md
```

**Structure Decision**: Evoluir os módulos `family` e `member`, o esquema e os serviços de frontend existentes. Os testes específicos de família poderão ser adicionados no diretório de testes correspondente; não criar módulos ou infraestrutura novos.

## Validation and Quality Gates

- **Frontend Build**: `npm run build`.
- **Backend Build**: `.\mvnw.cmd -B -DskipTests package`.
- **Unit Tests**: `.\mvnw.cmd -B -Punit-tests clean test`.
- **Integration Tests**: `.\mvnw.cmd -B -Pintegration-tests clean test`, com PostgreSQL de teste disponível.
- **Playwright**: `npm run test:e2e`, com backend e banco de teste disponíveis.
- **ESLint**: `npm run lint:eslint`; executar também `npm run lint` conforme a CI existente.
- **Checkstyle**: `.\mvnw.cmd -B checkstyle:check`.
- **Spotless**: `.\mvnw.cmd -B spotless:check`.
- **Dependabot**: manter habilitado e verificar a regra de merge para alertas aplicáveis, sem tratar consulta indisponível como resultado vazio.

Os comandos `npm` são executados em `frontend`; os comandos Maven, em `backend`. Os resultados serão registrados na implementação; nenhum gate foi executado por este plano.

## Constitution Re-check (Post-Design)

- **PASS**: o plano preserva a arquitetura e o boundary Family, sem novas permissões, contas de membro ou múltiplas famílias.
- **PASS**: atualização de esquema, compatibilidade e concorrência seguem a Solutions; falhas e incerteza não são apresentadas como sucesso.
- **PASS**: testes antecedem cada implementação e os gates são previstos sem declarar execução antecipada.
- **PASS**: pesquisa, modelo, contrato e roteiro estão resumidos neste plano para respeitar a restrição do Handbook aos artefatos do fluxo oficial.

## Complexity Tracking

Nenhuma violação da constituição identificada. O bloqueio por família e as restrições de banco são necessários para os invariantes concorrentes exigidos pela Spec.
