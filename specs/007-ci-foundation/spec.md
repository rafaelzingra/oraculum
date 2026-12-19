# Feature Specification: CI Foundation

**Feature Branch**: `spec/007-ci-foundation`

**Created**: 2026-12-05

**Status**: Draft

**Revisão**: 2026-12-12, CI por área alterada (PR de enxugamento do CI e regra por área).

**Input**: Estabelecer integração contínua, execução automática de validações e padronização de builds, conforme a Feature 007 do Product Vision.

## Contexto e Limites

A aplicação já possui frontend, backend e testes, mas não possui uma fundação de integração contínua versionada para executar e apresentar suas validações de forma consistente. Esta feature estabelece essa fundação no GitHub Actions, conforme a arquitetura oficial.

A Feature 007 executa as validações e publica seus resultados, inclusive falhas, sem configurar a exigência desses resultados para o merge. A Feature 008 será responsável por configurar os checks obrigatórios, as políticas de proteção de branches e os bloqueios de merge, incluindo os critérios de vulnerabilidade previstos no Product Vision.

Esta revisão propõe validações reduzidas apenas para alterações exclusivamente documentais. Sua implementação e aceitação dependem de atualização prévia da governança de precedência superior, que ainda não prevê essa exceção; até então, a revisão permanece pendente.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Validar alterações automaticamente (Priority: P1)

Como pessoa desenvolvedora, quero que as validações do projeto sejam executadas automaticamente em pull requests para identificar falhas antes da integração.

**Why this priority**: A execução automática e reproduzível é a finalidade central da fundação de CI.

**Independent Test**: Abrir pull requests documental, de frontend, de backend e misto e verificar que somente as validações aplicáveis às áreas alteradas são iniciadas, identificadas e associadas à alteração.

**Acceptance Scenarios**:

1. **Given** um pull request que altera somente uma área da aplicação (frontend ou backend), com ou sem documentação, **When** a integração contínua executar, **Then** os gates dessa área serão executados para a revisão correspondente (o Playwright só no pull request para a `main`), conforme a tabela de Quality Gates do AI Handbook.
2. **Given** uma validação com falha, **When** a execução terminar, **Then** o resultado identificará a falha e não será apresentado como sucesso.
3. **Given** uma validação que não pôde ser executada, **When** a execução terminar, **Then** a ausência será identificável e não será apresentada como sucesso.
4. **Given** uma atualização da branch `develop`, **When** a integração contínua executar, **Then** a mesma classificação por área será aplicada às alterações recebidas e os gates resultantes terão resultados associados à revisão atualizada.
5. **Given** um pull request ou atualização de `develop` composto exclusivamente por documentação reconhecida, **When** a integração contínua executar, **Then** somente as validações documentais serão executadas, sem builds, testes de integração ou Playwright.
6. **Given** um pull request que altera frontend e backend juntos, CI, infraestrutura ou caminhos não reconhecidos, **When** a integração contínua executar, **Then** todos os quality gates serão executados.
7. **Given** que a classificação das alterações é incerta ou indisponível, **When** a integração contínua executar, **Then** todos os quality gates serão executados.

### User Story 2 - Consultar resultados e diagnosticar falhas (Priority: P1)

Como pessoa revisora, quero identificar o resultado de cada validação e consultar informações de diagnóstico para saber o que precisa ser corrigido.

**Why this priority**: Resultados separados e compreensíveis tornam a automação útil para quem desenvolve e revisa.

**Independent Test**: Consultar uma execução com uma validação bem-sucedida e outra com falha e identificar, em cada caso, a revisão, a validação e seu resultado.

**Acceptance Scenarios**:

1. **Given** uma execução concluída, **When** a pessoa consultar seus resultados, **Then** poderá distinguir as validações aprovadas das falhas ou não executadas.
2. **Given** uma falha de build, teste ou análise, **When** a pessoa consultar o diagnóstico disponível, **Then** poderá identificar a etapa afetada e a informação de erro.

### User Story 3 - Executar validações em ambiente isolado (Priority: P2)

Como pessoa mantenedora, quero que a integração contínua execute os fluxos existentes sem depender de dados ou credenciais pessoais para preservar segurança e permitir repetição.

**Why this priority**: O isolamento evita que a validação dependa de contas reais ou altere dados persistentes de desenvolvimento ou produção.

**Independent Test**: Executar a validação automatizada em um ambiente de teste isolado, sem credenciais pessoais de autenticação federada e sem acesso a dados de produção.

**Acceptance Scenarios**:

1. **Given** os testes de integração e de interface existentes, **When** forem executados na integração contínua, **Then** utilizarão dados e dependências próprios de teste, sem modificar dados de produção ou desenvolvimento.
2. **Given** fluxos que envolvem autenticação federada, **When** forem validados automaticamente, **Then** não dependerão de conta pessoal real nem exporão credenciais nos resultados.

### Edge Cases

- Uma dependência necessária está indisponível: a etapa afetada informa a falha ou indisponibilidade, sem sucesso aparente.
- Frontend, backend, banco de teste ou navegador não estão prontos para o cenário Playwright integrado: o cenário não é apresentado como aprovado.
- Uma execução é cancelada ou interrompida: seu estado permanece distinguível de uma execução aprovada.
- Um pull request é atualizado durante uma execução: os resultados identificam a revisão a que se referem.
- Uma alteração afeta apenas documentação reconhecida: executam-se somente as validações documentais aplicáveis.
- Uma alteração afeta uma única área e documentação: executam-se os gates da área, sem validação documental separada.
- Arquivos renomeados, removidos, não reconhecidos ou informações incompletas não podem ocultar alterações não documentais.
- Uma atualização do pull request muda seu escopo: a classificação e as validações correspondem à revisão atual.
- Falhas em etapas distintas permanecem identificáveis nos resultados disponíveis, mesmo quando uma etapa impede a execução de outra.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE iniciar a integração contínua para cada pull request aberto ou atualizado e executar as validações aplicáveis à revisão.
- **FR-001.1**: O sistema DEVE iniciar uma execução distinta para atualizações da branch `develop`, aplicando a mesma classificação por área de FR-001.2 às alterações recebidas.
- **FR-001.2**: O sistema DEVE executar somente os gates aplicáveis às áreas alteradas, conforme a tabela de Quality Gates do AI Handbook: documentação reconhecida executa apenas a validação documental; `frontend/**` executa Frontend Build, ESLint, auditoria de dependências e Playwright; `backend/**` executa Backend Build, Checkstyle, Spotless, testes unitários, testes de integração e Playwright. Documentação NÃO DEVE disparar Playwright nem testes de integração. O Playwright roda só no pull request para a `main`.
- **FR-001.3**: Alterações em frontend e backend juntos, CI, infraestrutura, caminhos não reconhecidos, links simbólicos, submódulos ou classificação incerta ou indisponível DEVEM executar todos os quality gates.
- **FR-001.4**: A classificação DEVE considerar todas as alterações da revisão, incluindo origem e destino de arquivos renomeados ou movidos, e ser refeita quando o PR for atualizado.
- **FR-002**: Quando a área correspondente for aplicável conforme FR-001.2 e FR-001.3, o sistema DEVE executar os builds de frontend e backend de forma padronizada.
- **FR-003**: Quando aplicáveis conforme FR-001.2 e FR-001.3, o sistema DEVE executar os testes unitários, testes de integração e cenários Playwright dos fluxos existentes.
- **FR-003.1**: Para os cenários Playwright integrados que utilizam os serviços reais, o ambiente de CI DEVE disponibilizar navegador, frontend, backend e banco de teste acessíveis e prontos antes da execução, sem substituir esses cenários por simulações.
- **FR-004**: O sistema DEVE executar ESLint junto ao build de frontend e Checkstyle e Spotless junto ao build de backend, sempre que a área correspondente for aplicável.
- **FR-005**: O sistema DEVE apresentar o estado e o resultado de cada validação, associados à revisão que a originou.
- **FR-006**: O sistema DEVE tornar disponíveis informações suficientes para identificar a etapa e a causa informada de uma falha.
- **FR-007**: Uma validação falha, ausente, interrompida ou não executada NÃO DEVE ser apresentada como aprovada.
- **FR-007.1**: Se qualquer validação obrigatória executada falhar, o resultado geral da execução DEVE indicar falha. Uma execução cancelada, interrompida ou com validação obrigatória ausente NÃO DEVE ser apresentada como aprovada.
- **FR-008**: Testes que necessitem de dados ou serviços DEVEM usar ambiente isolado e dados de teste, sem modificar dados de desenvolvimento ou produção.
- **FR-009**: A integração contínua NÃO DEVE exigir contas pessoais reais para validar autenticação federada nem expor credenciais nos resultados.
- **FR-010**: A fundação DEVE respeitar a arquitetura oficial, as regras de autenticação e o isolamento por Family existentes, sem alterar regras de negócio.
- **FR-011**: A feature NÃO DEVE configurar proteção de branches, exigir checks para merge ou alterar permissões de repositório; esses mecanismos são tratados na Feature 008.
- **FR-012**: A feature NÃO DEVE realizar deploy, provisionamento de infraestrutura ou publicação em ambientes.
- **FR-013**: Dependabot DEVE permanecer habilitado conforme o AI Handbook; esta feature não substitui sua configuração nem o trata como uma validação executada em cada pull request.

### Key Entities

- **Execução de CI**: execução associada a uma revisão e a um evento de alteração.
- **Validação**: build, teste ou análise com estado, resultado e diagnóstico associados.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em 100% dos pull requests usados na validação de aceitação, uma execução é iniciada para a revisão correspondente.
- **SC-002**: Em uma execução bem-sucedida, 100% dos gates aplicáveis às áreas alteradas (FR-001.2 a FR-004) possuem resultado aprovado e identificável, e os não aplicáveis aparecem como não aplicáveis.
- **SC-003**: Em testes de falha, interrupção e indisponibilidade, 100% das validações afetadas são identificadas sem resultado de aprovação.
- **SC-004**: Em uma execução completa de aceitação, nenhum dado ou credencial pessoal ou de produção é necessário para os testes.
- **SC-005**: Em uma atualização de `develop` usada na validação de aceitação, os gates aplicáveis às áreas alteradas são executados e seus resultados identificam a revisão correspondente.
- **SC-006**: Em 100% dos cenários de aceitação exclusivamente documentais, as validações documentais são identificáveis e builds, testes de integração e Playwright não são executados.
- **SC-007**: Em 100% dos cenários com frontend e backend juntos, CI, infraestrutura ou classificação incerta, todos os gates são executados.

## Assumptions

- O repositório e os recursos necessários à execução automatizada estão disponíveis para o projeto.
- A disponibilidade dos recursos de segurança no repositório privado deve ser verificada antes da implementação; eventual limitação não torna uma validação ausente aprovada.
- As validações aplicáveis e ferramentas exigidas precisam estar disponíveis; escolhas técnicas específicas são tratadas nas fases posteriores.
- O ambiente de teste poderá simular respostas externas quando necessário, sem substituir a validação dos fluxos locais existentes.
- A configuração obrigatória de bloqueio de merge será tratada separadamente na Feature 008. A exceção proposta para documentação depende de alinhamento prévio da governança.
