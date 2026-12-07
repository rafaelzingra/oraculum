# Implementation Plan: Product Catalog Foundation

**Branch**: `spec/011-product-catalog-foundation` | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

**Input**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Planejar o cadastro e a consulta de produtos da família autenticada, com categoria em texto e uma das cinco unidades definidas. A implementação futura reutilizará autenticação, vínculo familiar, PostgreSQL, componentes e tratamento de mutações existentes, preservando registros idênticos e estados explícitos de erro e resultado desconhecido.

## Technical Context

**Language/Version**: Java 21 no backend; TypeScript e React no frontend.

**Primary Dependencies**: Spring Boot, Spring Security, Spring JDBC, React e Vite já adotados.

**Storage**: PostgreSQL existente; nova tabela de produtos vinculados à família, criada de forma idempotente por `schema.sql`.

**Testing**: TDD com testes unitários, integração em PostgreSQL isolado e Playwright, incluindo recuperação de resultado desconhecido e concorrência da interface.

**Target Platform**: Aplicação web local no Windows com Docker Compose; sem nova infraestrutura.

**Project Type**: Frontend web e backend REST no mesmo repositório.

**Performance Goals**: Não há meta numérica de desempenho definida para esta fundação.

**Constraints**: JWT em cookie HttpOnly; família como limite de segurança; nome e categoria com 2 a 50 caracteres após remoção de espaços externos; cinco unidades fixas; duplicatas permitidas; sem edição ou exclusão.

**Scale/Scope**: Cadastro e consulta dos produtos da família atual, sem catálogo separado de categorias ou unidades e sem funcionalidades de outras features.

## Constitution Check

*Avaliação prévia contra AI Handbook, Project Constitution, Workflow, Product Vision, ADR-001, Architecture Vision, Spec, Grill e Solutions.*

- **Simplicidade e reutilização — PASS**: usar serviços, segurança, componentes e inicialização de banco existentes, sem novo serviço ou ferramenta.
- **Alinhamento de produto — PASS**: cadastro de produtos, categorias e unidades pertencem à Feature 011; compras, preços e estoque permanecem fora.
- **Arquitetura e segurança — PASS**: manter stack oficial, JWT e cookie HttpOnly; obter a família pela conta autenticada e restringir os dados a ela.
- **Integridade e compatibilidade — PASS**: permitir produtos idênticos, preservar os dados e fluxos existentes e não tratar falhas como sucesso.
- **Qualidade — PASS**: planejar TDD, testes unitários, integração, Playwright e quality gates aplicáveis.
- **Governança — PASS**: esta branch contém somente documentos; a implementação começa após aprovação e merge da especificação, em `feat/*`.

## Research Summary (Phase 0)

As decisões de produto estão na Spec e no Grill; as escolhas técnicas estão em Solutions. Não há questão de produto pendente para este plano.

- **Categoria como texto e unidades fixas**: atende à fundação sem criar catálogos ou entidades adicionais; agrupamento, seleção de categorias existentes e conversões foram excluídos.
- **Família derivada da identidade**: reutilizar o vínculo existente evita confiar em proprietário enviado pelo cliente. Campos adicionais no cadastro são rejeitados para não aceitar silenciosamente uma tentativa de cadastro em outra família.
- **Produtos idênticos**: identificadores próprios permitem persistir e apresentar todos os registros sem exigir nomes únicos ou deduplicar resultados.
- **Resultado desconhecido**: reutilizar o tratamento de mutações existente e consultar o estado novamente sem presumir que a consulta prove o resultado original.
- **Concorrência na interface**: impedir envio duplicado e sobreposição entre cadastro e atualização da lista na mesma interface evita respostas locais fora de ordem; não pressupor exclusividade entre clientes diferentes.
- **Inicialização existente**: acrescentar a tabela ao `schema.sql` idempotente preserva dados existentes sem introduzir ferramenta de migração.
- **Comprimento de texto**: contar pontos de código Unicode como caracteres em frontend, backend e banco, sem normalização Unicode adicional. Não limitar prematuramente a entrada pela contagem de unidades UTF-16 do atributo HTML `maxLength`.

## Phase 1 Design

### Data Model

- **Produto**: UUID próprio; `family_id` obrigatório com chave estrangeira para `family`; nome e categoria obrigatórios de 2 a 50 caracteres; unidade obrigatória restrita a `unidade`, `grama`, `quilograma`, `mililitro` ou `litro`.
- Nome e categoria são validados após remoção de espaços externos; capitalização e espaços internos são preservados. Os mesmos exemplos de espaços externos e caracteres Unicode devem produzir o mesmo resultado no frontend e no backend.
- A categoria é texto do produto, não uma entidade ou tabela própria. Unidade é um valor limitado, não uma quantidade nem uma tabela separada.
- Não criar unicidade para os atributos do produto. Registros idênticos têm UUIDs diferentes e permanecem associados à família de origem.
- A criação da tabela deve funcionar em banco novo e existente, ser repetível na inicialização e preservar os dados anteriores. As restrições do banco devem exigir os campos, seus limites e os valores de unidade permitidos.

### Interface Contract

Ambas as operações usam a identidade autenticada e a família atual. Proteger explicitamente a rota em `SecurityConfig`, que atualmente nega rotas não listadas.

| Operação | Entrada | Resultado de sucesso |
|----------|---------|----------------------|
| `POST /families/me/products` | `{ "name": "...", "category": "...", "unit": "unidade" }` | `201` com `id`, `name`, `category` e `unit` do produto persistido |
| `GET /families/me/products` | Sem identificador de família ou usuário | Lista de produtos da família atual; lista vazia quando não houver produtos |

- No cadastro, rejeitar corpo inválido, campos ausentes ou adicionais, nomes ou categorias inválidos e unidades fora da lista sem criar produto. A rejeição confirmada deve ter status compatível com `mutate` e corpo com `code: "MUTATION_REJECTED"` e mensagem pública `error`, inclusive quando a falha ocorrer antes do serviço.
- Rejeitar identificadores de família ou usuário fornecidos no corpo ou em parâmetros; não aceitar ou divulgar dados de outra família. A família é resolvida no backend pelo vínculo autenticado.
- Sem autenticação válida, rejeitar pelo mecanismo de segurança existente. Conta sem família recebe resposta explícita, distinta de catálogo vazio.
- Falhas inesperadas e de infraestrutura não são classificadas como rejeições confirmadas nem expõem detalhes internos. Resposta de sucesso é enviada após commit.
- Retornar todos os produtos da família, inclusive registros com os três atributos iguais; nunca deduplicar por nome, categoria ou unidade.
- A interface valida o corpo de sucesso, inclusive identificador e dados solicitados normalizados; resposta perdida, inválida ou sem garantia de rollback é resultado desconhecido.

### Execution Strategy

1. **Preparação**: após aprovação e merge dos documentos e criação da branch `feat/*`, preparar PostgreSQL de teste isolado e dependências existentes, sem alterar dados locais da pessoa usuária.
2. **Red — esquema e backend**: escrever testes antes da implementação para banco novo e existente, reinicialização, restrições, limites de nome e categoria, unidades, persistência, duplicatas, autenticação, família ausente e isolamento. Testar corpo inválido ou com campos adicionais, identificadores em parâmetros, rejeição reconhecível e rollback após inserção antes do commit.
3. **Green — esquema e backend**: criar a tabela idempotente e implementar acesso JDBC, serviço transacional, rotas e proteção explícita. Reexecutar os testes e confirmar persistência, isolamento e ausência de alterações parciais.
4. **Red — interface**: escrever testes para cadastro e cancelamento, consulta vazia ou com erro, unidades, produtos idênticos, sucesso e rejeição confirmados, resultado desconhecido, resposta incompleta, expiração da autenticação e falha da recuperação. Testar requisições atrasadas, envio duplicado e consulta de recuperação pendente.
5. **Green — interface**: reutilizar componentes e tratamento de mutações, validar respostas, apresentar todos os registros e coordenar cadastro e consultas na mesma interface. Após resultado desconhecido, consultar novamente sem repetir ou inferir o resultado original; preservar o erro quando a consulta falhar.
6. **Refactor e regressão**: simplificar mantendo testes verdes; verificar que autenticação, família e membros continuam funcionando. Executar cenários integrados e gates, registrando sucesso, falha ou não execução. A lista detalhada de tarefas será gerada na próxima etapa.

Em cada ciclo, criar os testes antes do comportamento correspondente e observar uma falha relacionada ao requisito. Caso ainda faltem tipos ou assinaturas para compilar os testes, preparar somente o mínimo necessário para executá-los e confirmar o Red comportamental antes de implementar o comportamento.

### Quickstart Validation

Após a implementação, usar ambiente e banco de teste isolados; não executar testes destrutivos sobre volumes existentes. Com Docker, escolher projeto, portas e volumes exclusivos e verificar disponibilidade conforme [desenvolvimento local](../../docs/local-development.md). Os comandos de gates estão na seção abaixo.

1. Iniciar frontend, backend e PostgreSQL de teste e confirmar a saúde dos serviços.
2. Autenticar duas contas com famílias distintas. Cadastrar na primeira produtos com dados iguais e consultar o catálogo: ambos devem aparecer; a segunda família não deve acessá-los.
3. Verificar limites de 1, 2, 50 e 51 caracteres, espaços externos e internos, capitalização, caracteres Unicode, as cinco unidades, unidade inválida e cancelamento.
4. Tentar cadastrar sem autenticação, sem família e com identificadores de outra família no corpo ou em parâmetros. Confirmar rejeição sem criação nem exposição de dados.
5. Reiniciar a aplicação sobre banco de teste existente; confirmar produtos e dados familiares preservados e reinicialização idempotente do esquema.
6. Simular resposta perdida após persistência e falha de consulta posterior. Confirmar estado desconhecido, nenhuma repetição automática e ausência de falsa confirmação; testar também expiração da autenticação.
7. Retardar uma operação de cadastro e a recuperação, tentar novo envio e confirmar que os controles não permitem sobreposição na mesma interface. Executar testes automatizados e gates aplicáveis.

## Project Structure

```text
backend/
├── src/main/java/com/oraculum/backend/
│   ├── auth/SecurityConfig.java
│   ├── family/
│   └── product/                 # domínio e operações do catálogo
├── src/main/resources/schema.sql
└── src/test/java/com/oraculum/backend/product/
frontend/
├── src/App.tsx
├── src/components/
├── src/services/                # serviços existentes e catálogo
├── src/types/
└── tests/                       # cenários Playwright do catálogo
specs/011-product-catalog-foundation/
├── spec.md
├── grill.md
├── solutions.md
└── plan.md
```

**Structure Decision**: Adicionar apenas o domínio de produto necessário, reutilizando autenticação, família, componentes e tratamento de mutações existentes. A estrutura detalhada dos arquivos e a ordem executável serão definidas em `tasks.md`.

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

Executar comandos `npm` em `frontend` e Maven em `backend`, no ambiente de teste apropriado. Testes Java novos usam as tags `unit` ou `integration` dos perfis existentes. Se `target` estiver montado em volume, não remover dados do usuário para viabilizar `clean`; usar ambiente isolado apropriado. Nenhum gate foi executado por este plano.

## Constitution Re-check (Post-Design)

- **PASS**: o modelo e as rotas mantêm a família como boundary e não introduzem catálogos próprios ou funcionalidades futuras.
- **PASS**: a criação é transacional, duplicatas são preservadas e falhas ou resultados incertos não são apresentados como sucesso.
- **PASS**: testes antecedem cada comportamento e os gates são previstos sem declarar execução antecipada.
- **PASS**: pesquisa, modelo, contrato e roteiro estão resumidos neste plano para respeitar a restrição do Handbook aos artefatos do fluxo oficial.

## Complexity Tracking

Nenhuma violação da constituição identificada. A validação de campos adicionais e a coordenação de operações na interface são necessárias para preservar o isolamento e os resultados exigidos pela Spec e Solutions.
