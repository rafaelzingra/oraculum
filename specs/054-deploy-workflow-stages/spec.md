# Feature Specification: Deploy Workflow Stages

**Feature Branch**: `spec/054-deploy-workflow-stages`

**Created**: 2026-12-21

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 054 do Product Vision: deploy separado em infra e app, com etapas visíveis no GitHub Actions.

## Contexto e Limites

O deploy da 024 é um único job que sempre faz tudo. Publicar código exige rodar o `terraform apply` junto, e não dá para ver a etapa atual, a que falhou nem o tempo de cada uma sem abrir o log. Depende de 024.

Fora de escopo, como no Product Vision: mudar o que cada passo faz (recursos, segredos, OIDC, região), rollback automático, aprovação manual entre etapas, novos ambientes, notificações.

### Decisões de Escopo (Grill)

- O Deploy app lê os valores do estado do Terraform, sem nomes fixos (Q1).
- O Deploy infra gera o zip real do backend, usado só para criar a Lambda do zero (Q2).
- No Deploy app, o frontend só é publicado depois da Lambda (Q3).
- No merge, um disparador único garante a ordem infra, depois app (Q4).
- Configuração da Lambda alterada pelo Deploy infra passa a valer no mesmo run, sem publicar código novo (Q5).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Publicar o app sem mexer na infra (Priority: P1)

Como Rafael, quero publicar backend, frontend e banco sem rodar o `terraform apply`.

**Independent Test**: disparar o Deploy app na `main`, com a infra já criada.

**Acceptance Scenarios**:

1. **Given** a infra criada, **When** disparo o Deploy app, **Then** as migrations rodam, a Lambda ganha a versão nova e o alias se move, o frontend é publicado e as checagens da 023 passam, sem `terraform apply`.
2. **Given** a infra ainda não criada, **When** disparo o Deploy app, **Then** ele falha antes das migrations e diz para rodar o Deploy infra.
3. **Given** uma etapa que falha, **When** olho o run, **Then** ela aparece marcada e as seguintes não começam.

### User Story 2 - Aplicar só a infra (Priority: P1)

Como Rafael, quero aplicar a infra sem publicar código nem rodar migrations.

**Independent Test**: disparar o Deploy infra na `main`.

**Acceptance Scenarios**:

1. **Given** a `main`, **When** disparo o Deploy infra, **Then** ele checa a configuração, garante o bucket de estado e aplica a `infra/`, sem publicar código nem rodar migrations.
2. **Given** um secret ou parâmetro da Lambda alterado, **When** o Deploy infra termina e o código mais recente da função é o que está em produção, **Then** a produção usa a configuração nova com o mesmo código.
3. **Given** nenhuma mudança, **When** disparo o Deploy infra de novo, **Then** nada muda, inclusive a versão em produção.

### User Story 3 - Deploy automático só da área que mudou (Priority: P2)

Como Rafael, quero que o merge em `main` publique só o que mudou.

**Independent Test**: merges na `main` que mudam só uma área, as duas ou nenhuma.

**Acceptance Scenarios**:

1. **Given** um merge que muda só `infra/**`, **Then** roda só o Deploy infra.
2. **Given** um merge que muda só `backend/**` ou `frontend/**`, **Then** roda só o Deploy app.
3. **Given** um merge que muda as duas áreas, **Then** o app roda depois da infra, e não roda se a infra falhar.
4. **Given** um merge sem mudança nessas áreas, **Then** nada é publicado.
5. **Given** um deploy em andamento, **When** outro é disparado, **Then** ele espera; nunca há dois ao mesmo tempo.

### User Story 4 - Acompanhar pelo summary (Priority: P2)

Como Rafael, quero ver no grafo e no summary o andamento e o resultado de cada etapa.

**Independent Test**: abrir um run de cada workflow.

**Acceptance Scenarios**:

1. **Given** um run, **When** abro o grafo, **Then** cada etapa principal é um job com nome claro e duração própria.
2. **Given** etapas concluídas, **Then** o summary traz uma linha por etapa: bucket criado ou existente, recursos alterados no apply, migrations aplicadas, versão da Lambda, arquivos enviados.
3. **Given** um Deploy app concluído, **Then** o summary mantém URL, versão da Lambda e redirects do Google; o do Deploy infra mostra as variáveis do backup.

### Edge Cases

- Código mais recente da função diferente do que está em produção (rollback à mão ou publicação que falhou no meio): o Deploy infra não muda a produção; termina com sucesso e avisa no summary que a configuração está pendente até rodar o Deploy app.
- Infra criada do zero: Deploy infra e depois Deploy app; o app fica utilizável só ao fim do segundo.
- Deploy que aguardava na fila e é substituído por um mais novo aparece como cancelado; o que ele publicaria é disparado à mão.
- Deploy automático que falhou não é refeito pelo merge seguinte de outra área: reexecutar o run ou disparar o workflow.
- Mudança só nos workflows ou nos scripts de deploy não publica nada sozinha.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Existem dois workflows, Deploy infra e Deploy app, disparáveis à mão e separadamente, só a partir da `main`.
- **FR-002**: O Deploy infra não publica código novo nem roda migrations; o Deploy app não roda `terraform apply`.
- **FR-003**: O merge em `main` dispara conforme a área alterada, na ordem da US3.
- **FR-004**: Nunca há dois deploys ao mesmo tempo, e um deploy em andamento não é cancelado.
- **FR-005**: Cada etapa principal é um job nomeado, só começa se a anterior passou e escreve uma linha no summary.
- **FR-006**: O zip da Lambda é gerado uma única vez por run.
- **FR-007**: Segredos não são passados entre jobs nem aparecem em log, summary ou artifact; cada job usa a role `oraculum-github-deploy` por OIDC.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Pelo grafo e pelo summary, sem abrir log, o Rafael identifica a etapa que falhou, a duração de cada uma e o resultado.
- **SC-002**: Uma mudança só de código chega à produção sem `terraform apply`.
- **SC-003**: Depois do release para a `main`, um run de cada workflow termina verde e a produção passa nas checagens (aceite do Rafael).

## Assumptions

- Secrets, variáveis, role e estado do Terraform da 024 continuam os mesmos.
- Sem tela no app: não há seção Interface.
