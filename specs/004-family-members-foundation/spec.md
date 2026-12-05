# Feature Specification: Family Members Foundation

**Feature Branch**: `spec/004-family-members-foundation`

**Created**: 2026-12-05

**Status**: Draft

**Input**: Gerenciar os membros da família criada pela Feature 003, relacionar os membros à família atual e identificar membros responsáveis.

## Contexto

As Features 001 e 002 disponibilizaram ambiente local e identidade autenticada. A Feature 003 criou a família persistida e sua associação com o usuário autenticado.

A Feature 004 amplia essa fundação com pessoas que pertencem à família, sem antecipar convites, contas autenticadas para membros ou autorização por papéis.

## Objetivo

Permitir que uma pessoa usuária autenticada gerencie os membros da família associada à sua conta e identifique quais membros são responsáveis.

## Escopo

- Adicionar membros à família atual.
- Consultar os membros da família atual.
- Identificar responsáveis dentro da família.
- Remover membros da família atual.
- Impedir operações sobre membros de outra família.
- Exigir autenticação para todas as operações de membros.
- Disponibilizar uma interface mínima para gerenciar os membros da família.

## Histórias de Usuário e Testes

### História de Usuário 1 - Adicionar membro (Prioridade: P1)

Como pessoa usuária autenticada com família, quero adicionar um membro à família atual para representar uma pessoa da unidade doméstica.

**Motivo da prioridade**: Sem membros persistidos, a família não representa as pessoas que dela fazem parte.

**Teste independente**: Autenticar uma conta com família, adicionar um membro válido e confirmar que ele aparece associado à família atual.

**Cenários de Aceitação**:

1. **Dado** uma pessoa autenticada com família, **Quando** ela informar dados válidos de um novo membro, **Então** o membro será criado e associado à família atual.
2. **Dado** uma pessoa autenticada sem família, **Quando** ela tentar adicionar um membro, **Então** a operação será rejeitada.
3. **Dado** uma pessoa não autenticada, **Quando** ela tentar adicionar um membro, **Então** a operação será rejeitada por ausência de autenticação.

### História de Usuário 2 - Consultar membros (Prioridade: P1)

Como pessoa usuária autenticada, quero consultar os membros da família atual para conhecer as pessoas cadastradas nela.

**Motivo da prioridade**: Os membros precisam ser recuperáveis pela interface e pelas features futuras.

**Teste independente**: Adicionar membros e consultar a lista da família atual confirmando que somente os membros associados aparecem.

**Cenários de Aceitação**:

1. **Dado** uma pessoa autenticada com membros na família atual, **Quando** ela consultar os membros, **Então** receberá somente os membros dessa família.
2. **Dado** uma pessoa autenticada com família sem membros, **Quando** ela consultar os membros, **Então** receberá uma indicação explícita de lista vazia.
3. **Dado** uma pessoa não autenticada, **Quando** ela tentar consultar membros, **Então** a operação será rejeitada por ausência de autenticação.

### História de Usuário 3 - Identificar responsáveis (Prioridade: P1)

Como pessoa usuária autenticada, quero marcar ou desmarcar responsáveis da família atual para representar pessoas responsáveis pela organização da unidade doméstica.

**Motivo da prioridade**: A responsabilidade precisa ser persistida como informação mínima do membro sem criar roles ou permissões.

**Teste independente**: Marcar um membro como responsável e confirmar que o estado persiste após reiniciar os serviços.

**Cenários de Aceitação**:

1. **Dado** uma pessoa autenticada com membro da família, **Quando** ela marcar o membro como responsável, **Então** o estado será persistido.
2. **Dado** uma pessoa autenticada com membro responsável, **Quando** ela desmarcar a responsabilidade, **Então** o membro continuará associado à família sem o estado responsável.
3. **Dado** uma pessoa autenticada, **Quando** ela tentar alterar membro de outra família, **Então** a operação será rejeitada.

### História de Usuário 4 - Remover membro (Prioridade: P2)

Como pessoa usuária autenticada, quero remover um membro da família atual para manter a lista correspondente à unidade doméstica.

**Motivo da prioridade**: Cadastro mínimo precisa permitir correção removendo membros incorretos ou que não pertençam mais à família atual.

**Teste independente**: Remover um membro da família atual e confirmar que ele deixa de aparecer na consulta.

**Cenários de Aceitação**:

1. **Dado** uma pessoa autenticada com membro da família, **Quando** ela solicitar a remoção, **Então** o membro será removido da família atual.
2. **Dado** uma pessoa autenticada, **Quando** ela tentar remover membro de outra família, **Então** a operação será rejeitada.
3. **Dado** uma pessoa não autenticada, **Quando** ela tentar remover membro, **Então** a operação será rejeitada por ausência de autenticação.

## Casos de Borda

- Dados obrigatórios ausentes ou compostos apenas por espaços devem ser rejeitados.
- Um membro não pode ser associado a outra família nesta feature.
- Uma conta não pode alterar membro associado à família de outra conta.
- Pessoa não autenticada não pode adicionar, consultar, alterar ou remover membros.
- Pessoa autenticada sem família não pode gerenciar membros.
- Dados persistidos devem permanecer após reiniciar backend e banco que preservam o volume.
- Falha de persistência não pode confirmar que membro foi criado, alterado ou removido.

## Requisitos Funcionais

- **FR-001**: O sistema DEVE exigir autenticação para todas as operações de membros.
- **FR-002**: O sistema DEVE exigir que o usuário autenticado possua uma família.
- **FR-003**: O sistema DEVE permitir adicionar um membro à família atual.
- **FR-004**: O sistema DEVE associar o membro à família do usuário autenticado.
- **FR-005**: O sistema DEVE permitir consultar os membros da família atual.
- **FR-006**: O sistema DEVE permitir marcar ou desmarcar um membro como responsável.
- **FR-007**: O sistema DEVE permitir remover um membro da família atual.
- **FR-008**: O sistema DEVE impedir operação sobre membro associado a outra família.
- **FR-009**: O sistema NÃO DEVE criar conta autenticada para cada membro nesta feature.
- **FR-010**: O sistema NÃO DEVE implementar convites, login de membro ou autorização por papéis.

## Regras de Negócio

- **RN-001**: Um membro pertence à família atual nesta feature.
- **RN-002**: O usuário autenticado só pode operar membros da própria família.
- **RN-003**: Responsável é uma propriedade mínima do membro, não uma role ou autorização de acesso.
- **RN-004**: Falha de persistência não confirma alteração inexistente.
- **RN-005**: Membros não recebem credenciais ou contas nesta feature.

## Entidades Principais

- **Member**: Pessoa representada dentro da família, com dados mínimos e estado de responsabilidade.
- **Family**: Unidade existente criada pela Feature 003 à qual os membros pertencem.

## Critérios de Aceitação

- **CA-001**: Uma pessoa autenticada adiciona membro à sua família.
- **CA-002**: A família atual apresenta seus membros persistidos.
- **CA-003**: Um membro pode ser marcado ou desmarcado como responsável.
- **CA-004**: Um membro pode ser removido da família atual.
- **CA-005**: Nenhuma operação altera membro de outra família.
- **CA-006**: Pessoa sem família não gerencia membros.
- **CA-007**: Pessoa não autenticada não gerencia membros.
- **CA-008**: Nenhum membro recebe conta, convite ou papel nesta feature.

## Requisitos Não Funcionais

- **RNF-001**: A associação membro-família DEVE ser persistida consistentemente no PostgreSQL.
- **RNF-002**: Operações familiares DEVE reusar a autenticação JWT existente.
- **RNF-003**: Respostas públicas NÃO DEVEM expor detalhes internos de banco ou dependência técnica.
- **RNF-004**: Falhas de persistência NÃO DEVEM confirmar criação, alteração ou remoção inexistente.

## Critérios de Sucesso

- **SC-001**: Uma pessoa autenticada com família adiciona e consulta membros.
- **SC-002**: Responsabilidade mínima permanece persistida após reinício dos serviços que preservam dados.
- **SC-003**: Remoção altera somente membros da família atual.
- **SC-004**: Usuário sem família ou sem JWT não executa operações de membros.
- **SC-005**: Nenhum fluxo de convite, conta de membro ou papel é criado.

## Fora do Escopo

- Convites por email ou link.
- Contas autenticadas individuais para membros.
- Perfis completos de membro.
- Roles administrativas ou permissões por membro.
- Múltiplas famílias por usuário.
- Troca de família.
- Integrações externas.

## Premissas

- A Feature 003 já fornece família persistida e associação única por usuário.
- A Feature 002 fornece identidade JWT válida.
- Dados mínimos do membro, limites do nome e formato da responsabilidade serão definidos nas fases seguintes.
