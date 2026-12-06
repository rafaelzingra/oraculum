# Feature Specification: Pull Request Quality Gates

**Feature Branch**: `spec/008-pull-request-quality-gates`

**Created**: 2026-12-06

**Status**: Draft

**Input**: Feature 008 do Product Vision: estabelecer bloqueios de merge para os quality gates.

## Contexto e Limites

A Feature 007 produz os resultados de build, testes e análises usados nesta especificação. Dependabot permanece habilitado para alertas de dependências, mas não produz um resultado obrigatório de segurança por revisão na CI atual.

O AI Handbook e o Product Vision ainda atribuem à Feature 008 o bloqueio de merge quando houver vulnerabilidade crítica ou vulnerabilidade alta não aprovada. A Feature 009 trata da manutenção e correção de vulnerabilidades, sem transferir esses bloqueios da Feature 008. A CI atual não fornece os resultados necessários para esses bloqueios; esta especificação cobre apenas os controles baseados nos resultados da Feature 007 e não introduz ferramentas de segurança. A responsabilidade restante não está atendida, impedindo declarar conformidade completa com a governança enquanto essa lacuna não for resolvida.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Impedir merge com validações incompletas (Priority: P1)

Como pessoa mantenedora, quero que um pull request só possa ser integrado quando as validações obrigatórias da revisão atual forem aprovadas, para evitar a integração de alterações que não passaram pelos controles do projeto.

**Why this priority**: Os resultados já são executados pela Feature 007, mas precisam efetivamente impedir o merge quando não atendem à governança.

**Independent Test**: Em pull requests de teste, variar o resultado de cada validação obrigatória e verificar a disponibilidade do merge para a revisão correspondente.

**Acceptance Scenarios**:

1. **Given** um pull request com todas as validações obrigatórias aprovadas para a revisão atual, **When** a pessoa mantenedora solicitar o merge, **Then** os controles de CI não impedirão a integração.
2. **Given** um pull request com qualquer validação obrigatória falha, ausente, pendente, cancelada ou não executada, **When** a pessoa tentar realizar o merge, **Then** o merge será bloqueado e o motivo ficará identificável.
3. **Given** um pull request atualizado após uma execução aprovada, **When** as validações da nova revisão ainda não estiverem aprovadas, **Then** o resultado da revisão anterior não permitirá o merge.
4. **Given** um pull request que altera somente documentação, **When** suas validações não estiverem todas aprovadas, **Then** o merge será bloqueado como em qualquer outro pull request.

### User Story 2 - Entender e manter os controles de merge (Priority: P2)

Como pessoa mantenedora, quero identificar os controles que impedem a integração e as condições necessárias para liberá-la, para corrigir o problema sem enfraquecer a política.

**Why this priority**: Controles confiáveis precisam ser compreensíveis e permanecer aplicáveis aos pull requests do repositório.

**Independent Test**: Consultar um pull request bloqueado e outro liberado, identificar os controles e confirmar que os bloqueios se aplicam às branches de destino dos pull requests.

**Acceptance Scenarios**:

1. **Given** um merge bloqueado por uma validação de CI, **When** a pessoa consultar os resultados disponíveis, **Then** poderá identificar a validação e seu estado.
2. **Given** que algum recurso ou permissão necessário não está disponível, **When** a configuração for validada, **Then** o impedimento será registrado e a feature não será declarada concluída.

### Edge Cases

- Uma validação fica pendente, é cancelada, ignorada ou não produz resultado: o merge permanece bloqueado.
- Uma nova revisão substitui resultados anteriores: a revisão atual deve ser reavaliada.
- O mecanismo de bloqueio não está disponível para o repositório: a limitação é explícita, sem declarar conformidade.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O repositório DEVE impedir o merge de todo pull request enquanto qualquer validação obrigatória da revisão atual não estiver aprovada, inclusive em alterações somente documentais.
- **FR-002**: As validações obrigatórias DEVEM incluir frontend build, backend build, testes unitários, testes de integração, Playwright, ESLint, Checkstyle e Spotless.
- **FR-003**: Falha, ausência, pendência, cancelamento e não execução de uma validação obrigatória NÃO DEVEM permitir o merge.
- **FR-004**: A atualização de um pull request DEVE exigir resultados aplicáveis à nova revisão; resultados anteriores NÃO DEVEM liberar a revisão atual.
- **FR-005**: Dependabot DEVE permanecer habilitado para alertas de dependências; sua habilitação isolada NÃO comprova que o merge está protegido.
- **FR-006**: O estado de cada validação impeditiva DEVE ser identificável para as pessoas desenvolvedoras e revisoras, sem divulgar credenciais ou dados sensíveis.
- **FR-007**: Os bloqueios DEVEM ser efetivos nas branches de destino dos pull requests, sem depender de uma decisão manual de ignorar o botão de merge.
- **FR-008**: Quando permissões, recursos ou limitações da plataforma impedirem a aplicação ou verificação dos controles exigidos, o impedimento DEVE ser registrado; a feature NÃO DEVE ser considerada concluída.
- **FR-009**: A feature DEVE preservar a execução e os resultados das validações existentes da Feature 007 e NÃO DEVE alterar regras de negócio da aplicação.

### Key Entities

- **Pull request e revisão**: alteração proposta e estado específico avaliado para integração.
- **Validação obrigatória**: resultado associado à revisão, cujo estado pode liberar ou impedir a integração.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em 100% dos cenários de aceitação com uma validação obrigatória falha, ausente, pendente, cancelada ou não executada, o merge é bloqueado.
- **SC-002**: Em 100% dos cenários de aceitação com todos os controles de CI satisfeitos, esses controles não impedem o merge.
- **SC-003**: Em 100% dos cenários de atualização de pull request, resultados não aplicáveis à revisão atual não liberam o merge.
- **SC-004**: Em 100% dos cenários de aceitação bloqueados por validações de CI, a pessoa revisora consegue identificar o controle impeditivo e sua revisão.

## Assumptions

- A Feature 007 fornece os resultados de CI; GitHub Actions e Dependabot são as ferramentas obrigatórias definidas pelo Product Vision.
- Os controles aplicam-se aos pull requests do repositório, inclusive aos exclusivamente documentais. A disponibilidade dos recursos e permissões necessários deve ser verificada antes da aceitação.
- Esta feature define e valida os bloqueios de merge relacionados aos resultados de CI. Correção contínua de vulnerabilidades e atualizações de segurança pertencem à Feature 009. Deploy, infraestrutura e novas funcionalidades de produto estão fora do escopo.
