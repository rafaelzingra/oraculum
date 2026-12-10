# Feature Specification: Family Foundation

**Feature Branch**: `spec/003-family-foundation`

**Created**: 2026-12-05

**Status**: Draft

**Input**: Criar o conceito de família, associar o usuário autenticado a uma família e permitir a criação da primeira família, como próxima feature após a fundação de autenticação.

## Contexto

A Feature 001 disponibilizou o ambiente local e a Feature 002 criou uma identidade autenticada persistida por email e senha. Os módulos futuros de calendário, compras, despensa e inteligência dependerão de uma unidade de organização que agrupe dados familiares.

A Feature 003 estabelece essa unidade mínima sem antecipar gestão de membros, convites ou autorização por papéis.

## Clarificações

### Session 2026-12-05

- Q: Qual deve ser o limite mínimo e máximo do nome da família? → A: 2 a 50 caracteres.
- Q: O nome da família pode ser igual ao nome de outra família? → A: Pode se repetir; famílias distintas são identificadas pelo identificador técnico.

## Objetivo

Permitir que uma pessoa usuária autenticada crie sua primeira família, seja associada a ela e consulte o vínculo existente.

## Escopo

- Criar uma família com nome.
- Exigir autenticação do usuário que cria a família.
- Associar o usuário autenticado à família criada.
- Persistir a família e sua associação com o usuário.
- Impedir que o mesmo usuário crie uma segunda família nesta feature.
- Permitir consultar a família associada ao usuário autenticado.
- Interface mínima para criação e consulta da família.

## Histórias de Usuário e Testes

### História de Usuário 1 - Criar a primeira família (Prioridade: P1)

Como pessoa usuária autenticada, quero criar uma família informando seu nome para estabelecer a unidade doméstica que organizará os dados futuros.

**Motivo da prioridade**: Sem uma família persistida e associada ao usuário, os módulos familiares não têm uma entidade mínima sobre a qual operar.

**Teste independente**: Efetuar login com uma conta sem família, informar um nome válido e confirmar que a família é criada e associada à conta.

**Cenários de Aceitação**:

1. **Dado** uma pessoa usuária autenticada sem família, **Quando** ela informar um nome válido e solicitar a criação, **Então** uma família será criada e associada ao usuário autenticado.
2. **Dado** uma pessoa usuária autenticada, **Quando** ela tentar criar uma família sem informar um nome válido, **Então** a operação será rejeitada e nenhuma família será criada.
3. **Dado** uma pessoa não autenticada, **Quando** ela tentar criar uma família, **Então** a operação será rejeitada por ausência de autenticação.

### História de Usuário 2 - Consultar a família atual (Prioridade: P1)

Como pessoa usuária autenticada, quero consultar a família associada à minha conta para confirmar a unidade doméstica existente.

**Motivo da prioridade**: A associação criada precisa ser recuperável pelas próximas experiências da aplicação.

**Teste independente**: Criar uma família e consultar o vínculo pela interface ou pela API, confirmando que a família pertence à conta autenticada.

**Cenários de Aceitação**:

1. **Dado** uma pessoa autenticada associada a uma família, **Quando** ela consultar sua família atual, **Então** o sistema apresentará o identificador e o nome da família.
2. **Dado** uma pessoa autenticada sem família, **Quando** ela consultar sua família atual, **Então** o sistema informará que ainda não existe uma família associada.
3. **Dado** uma pessoa não autenticada, **Quando** ela tentar consultar uma família, **Então** a operação será rejeitada por ausência de autenticação.

### História de Usuário 3 - Impedir segunda família na fundação (Prioridade: P2)

Como pessoa usuária já associada a uma família, quero que uma nova criação seja impedida para evitar que esta fundação crie relações ambíguas enquanto a gestão de múltiplas famílias não existe.

**Motivo da prioridade**: Esta feature cria uma única família por usuário, mantendo o domínio pequeno até que regras futuras sejam especificadas.

**Teste independente**: Criar uma família para uma conta e tentar criar uma segunda família com o mesmo usuário, confirmando que a segunda operação é rejeitada.

**Cenários de Aceitação**:

1. **Dado** uma pessoa autenticada já associada a uma família, **Quando** ela tentar criar outra família, **Então** o sistema rejeitará a operação sem alterar a família existente.
2. **Dado** uma tentativa concorrente de criação pela mesma conta, **Quando** duas famílias forem solicitadas simultaneamente, **Então** somente uma família será criada e associada ao usuário.

### Casos de Borda

- Nome vazio, composto apenas por espaços, ausente, com menos de 2 caracteres ou com mais de 50 caracteres deve ser rejeitado.
- Uma pessoa autenticada não pode criar duas famílias nesta feature.
- Uma tentativa concorrente não pode criar vínculos duplicados para o mesmo usuário.
- Uma pessoa não autenticada não pode criar ou consultar famílias.
- Uma conta pode consultar sua família após reiniciar backend e banco.
- Falha de persistência não pode confirmar que a família foi criada.

## Requisitos Funcionais

- **FR-001**: O sistema DEVE exigir autenticação para criar uma família.
- **FR-002**: O sistema DEVE exigir um nome com 2 a 50 caracteres para criar uma família.
- **FR-003**: O sistema DEVE criar e persistir uma família para o usuário autenticado.
- **FR-004**: O sistema DEVE associar a família criada ao usuário que a solicitou.
- **FR-005**: O sistema DEVE impedir que o mesmo usuário crie mais de uma família nesta feature.
- **FR-006**: O sistema DEVE rejeitar criação concorrente duplicada pela mesma conta sem criar vínculos ambíguos.
- **FR-007**: O sistema DEVE permitir que o usuário autenticado consulte a família associada à conta.
- **FR-008**: O sistema DEVE informar quando o usuário autenticado ainda não possui família.
- **FR-009**: O sistema DEVE rejeitar consulta ou criação de família por pessoa não autenticada.
- **FR-010**: O sistema DEVE persistir família e associação no PostgreSQL.
- **FR-011**: O sistema NÃO DEVE implementar gestão de membros nesta feature.

## Regras de Negócio

- **RN-001**: Uma família possui identificador e nome.
- **RN-002**: O usuário autenticado que cria uma família fica associado a ela.
- **RN-003**: Nesta feature, uma conta pode estar associada a no máximo uma família.
- **RN-004**: Nome com menos de 2 caracteres, mais de 50 caracteres, vazio ou composto apenas por espaços não é válido.
- **RN-005**: A operação de criação exige autenticação via identidade existente da Feature 002.
- **RN-006**: Família criada não pode ser compartilhada com outra conta nesta feature.
- **RN-007**: O nome da família não precisa ser único; cada família é distinta pelo identificador técnico.

## Entidades Principais

- **Família**: Unidade doméstica persistida que possui identificador e nome.
- **Associação Usuário-Família**: Vínculo mínimo que relaciona o usuário autenticado à família criada.

## Critérios de Aceitação

- **CA-001**: Uma pessoa autenticada cria uma família informando um nome válido.
- **CA-002**: A família criada permanece associada ao usuário após reiniciar backend e banco que preservam o volume.
- **CA-003**: Uma pessoa não autenticada não consegue criar ou consultar família.
- **CA-004**: Uma pessoa autenticada sem família recebe indicação clara de que não possui família.
- **CA-005**: Uma pessoa já associada não consegue criar uma segunda família.
- **CA-006**: Tentativas concorrentes pela mesma conta não produzem duas famílias ou dois vínculos ativos.
- **CA-007**: A aplicação não exige nem oferece cadastro de membros nesta feature.
- **CA-008**: Nenhuma funcionalidade fora da fundação de família é incluída.

## Requisitos Não Funcionais

- **RNF-001**: Associação entre usuário e família DEVE ser persistida de forma consistente no PostgreSQL.
- **RNF-002**: Falhas de persistência NÃO DEVEM confirmar criação ou associação inexistente.
- **RNF-003**: Operações familiares DEVEM reutilizar a autenticação JWT existente da Feature 002.
- **RNF-004**: A resposta pública NÃO DEVE expor detalhes internos de banco ou dependência técnica.

## Critérios de Sucesso

- **SC-001**: Uma pessoa autenticada cria sua primeira família em uma execução local do produto.
- **SC-002**: A família criada é recuperável pela conta autenticada após reinício dos serviços locais que preservam dados.
- **SC-003**: Uma conta não consegue criar ou consultar família sem autenticação válida.
- **SC-004**: Uma conta não cria mais de uma família nesta feature.
- **SC-005**: Nenhuma tela ou API de membros, convites, papéis ou compartilhamento é criada nesta feature.

## Fora do Escopo

- Cadastro ou remoção de membros da família.
- Convites para entrar em uma família.
- Identificação de responsável, administrador ou outros papéis.
- Múltiplas famílias por usuário.
- Troca entre famílias.
- Edição ou exclusão da família.
- Compartilhamento público.
- Associação de dados de calendário, compras ou despensa.
- Integrações externas.
- Google Login ou Microsoft Login nesta feature.

## Premissas

- A autenticação da Feature 002 já está disponível e identifica o usuário por JWT.
- O usuário que cria a família é o único associado nesta fundação.
- Cada conta possui no máximo uma família nesta feature.
- Nome da família é uma informação mínima necessária para identificar a unidade criada.
- Detalhes de layout e contrato HTTP serão definidos na fase de Solutions.
