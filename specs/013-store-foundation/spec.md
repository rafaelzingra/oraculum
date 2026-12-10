# Feature Specification: Store Foundation

**Feature Branch**: `spec/013-store-foundation`

**Created**: 2026-12-08

**Status**: Draft

**Input**: Feature 013 do Product Vision: cadastro de mercados e estabelecimentos.

## Contexto e Limites

Esta feature estabelece um cadastro de mercados e outros estabelecimentos usados pela família atual. Uma pessoa autenticada poderá cadastrar estabelecimentos por nome e consultar os registros da própria família.

O cadastro identifica estabelecimentos, mas não representa compras, preços ou histórico. Essas capacidades pertencem a features posteriores.

### Decisões de Escopo

- Os objetivos de cadastro de mercados e estabelecimentos do Product Vision são atendidos por um único tipo de registro, sem classificação obrigatória.
- A fundação contempla cadastro e consulta. Edição e exclusão não fazem parte desta feature.
- O único dado informado é o nome, com 2 a 50 pontos de código Unicode após a remoção de espaços externos; espaços internos e capitalização são preservados. Espaços externos incluem caracteres Unicode White_Space e U+FEFF.
- É permitido cadastrar estabelecimentos com o mesmo nome como registros distintos. Cada registro possui uma identificação própria, exibida na consulta, e o nome não o identifica exclusivamente.
- Endereço, localização, identificação fiscal, contatos, filiais e redes não fazem parte desta fundação.
- Cadastro ou consulta de estabelecimentos não cria compras, preços, histórico ou movimentações de despensa.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cadastrar estabelecimentos da família (Priority: P1)

Como pessoa usuária autenticada, quero cadastrar um estabelecimento pelo nome para que minha família tenha seus estabelecimentos registrados.

**Why this priority**: O cadastro cria a base mínima de estabelecimentos da família.

**Independent Test**: Autenticar uma conta com família, cadastrar um estabelecimento e consultá-lo novamente, confirmando o nome e a associação à família.

**Acceptance Scenarios**:

1. **Given** uma pessoa autenticada com família, **When** ela informar um nome válido e confirmar o cadastro, **Then** o estabelecimento será criado para sua família e aparecerá na consulta.
2. **Given** um nome ausente, vazio, composto apenas por espaços ou fora do limite de 2 a 50 pontos de código Unicode após remoção de espaços externos, **When** a pessoa tentar cadastrar, **Then** o cadastro será rejeitado sem criar um estabelecimento.
3. **Given** um cadastro preenchido, **When** a pessoa cancelar antes de confirmar, **Then** nenhum estabelecimento será criado.
4. **Given** uma pessoa não autenticada ou uma conta sem família, **When** ela tentar cadastrar, **Then** a operação será rejeitada sem criar um estabelecimento.
5. **Given** uma pessoa autenticada, **When** ela tentar informar uma família de destino no cadastro, **Then** a operação será rejeitada sem criar registro nem revelar se a família indicada existe.
6. **Given** um estabelecimento já cadastrado, **When** a pessoa cadastrar outro com o mesmo nome, **Then** ambos serão mantidos como registros distintos.

### User Story 2 - Consultar estabelecimentos da família (Priority: P1)

Como pessoa usuária autenticada, quero consultar os estabelecimentos da minha família para identificar os registros disponíveis.

**Why this priority**: Os registros precisam ser recuperáveis e respeitar o limite de segurança da família.

**Independent Test**: Cadastrar estabelecimentos em duas famílias e consultar cada cadastro, verificando nomes, registros distintos e isolamento.

**Acceptance Scenarios**:

1. **Given** estabelecimentos cadastrados para a família atual, **When** a pessoa consultar o cadastro, **Then** verá o nome e a identificação própria de cada registro da sua família, inclusive registros com nomes iguais.
2. **Given** uma família sem estabelecimentos, **When** a pessoa consultar o cadastro, **Then** verá uma indicação explícita de cadastro vazio.
3. **Given** uma falha de consulta, **When** os estabelecimentos não puderem ser recuperados, **Then** a interface informará a falha sem apresentá-la como cadastro vazio.
4. **Given** duas famílias distintas, **When** uma pessoa consultar seus estabelecimentos, **Then** não verá registros da outra família.
5. **Given** uma pessoa não autenticada ou uma conta sem família, **When** ela tentar consultar os estabelecimentos, **Then** a operação será rejeitada sem divulgar registros.

### Resultado do Cadastro

1. **Given** um cadastro confirmado, **When** a interface receber confirmação válida, **Then** informará sucesso e apresentará o estabelecimento confirmado.
2. **Given** uma rejeição confirmada, **When** a interface receber confirmação da rejeição, **Then** informará que o estabelecimento não foi criado.
3. **Given** uma resposta ausente, interrompida, inválida ou sem garantia de sucesso ou rejeição, **When** o resultado do cadastro não puder ser confirmado, **Then** a interface informará que o resultado é desconhecido, sem afirmar que o estabelecimento foi ou não criado.
4. **Given** um resultado desconhecido, **When** a interface consultar novamente o cadastro, **Then** apresentará o estado observado sem presumir que ele comprove o resultado original e sem repetir automaticamente a operação.
5. **Given** um resultado desconhecido e uma nova consulta que falhe, **When** a interface apresentar a situação, **Then** informará que o estado atual permanece desconhecido; se a autenticação tiver expirado, solicitará nova autenticação.
6. **Given** um resultado desconhecido, **When** a pessoa decidir enviar outro cadastro manualmente, **Then** a interface permitirá a ação e informará que ela pode criar um registro adicional, pois um nome igual não comprova o resultado anterior.

### Edge Cases

- Nomes que se tornem vazios ou tenham menos de 2 ou mais de 50 pontos de código Unicode após a remoção de espaços externos são inválidos.
- Estabelecimentos com o mesmo nome, na mesma família ou em famílias diferentes, permanecem registros distintos e isolados.
- A existência de um nome igual após resultado desconhecido não prova que o cadastro anterior foi efetivado.
- Perda de resposta ou falha de consulta não deve ser apresentada como confirmação de sucesso ou rejeição.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE permitir que uma pessoa autenticada com família cadastre um mercado ou outro estabelecimento para a família atual.
- **FR-002**: O cadastro DEVE exigir nome com 2 a 50 pontos de código Unicode após remoção dos espaços externos definidos nas decisões de escopo, preservando espaços internos e capitalização.
- **FR-003**: O sistema DEVE rejeitar nome inválido sem criar registro parcial e permitir cancelar o cadastro antes da confirmação sem criar registro.
- **FR-004**: O sistema DEVE preservar o nome e permitir consultar os estabelecimentos da família atual em consultas posteriores.
- **FR-005**: O sistema DEVE permitir registros com nomes iguais e apresentar na consulta o nome e a identificação própria e estável de cada registro, sem deduplicação.
- **FR-006**: Consultas e cadastros DEVEM exigir autenticação e uma família associada; a família atual DEVE ser determinada pela sessão autenticada e cada estabelecimento DEVE pertencer a ela.
- **FR-007**: O sistema NÃO DEVE divulgar, consultar ou criar registros de outra família em resposta a uma solicitação da família atual; uma solicitação de cadastro que informe família de destino DEVE ser rejeitada sem revelar se ela existe.
- **FR-008**: A interface DEVE distinguir cadastro vazio de falha de consulta.
- **FR-009**: A interface DEVE distinguir sucesso confirmado, rejeição confirmada e resultado desconhecido, sem afirmar um resultado não comprovado.
- **FR-010**: Após resultado desconhecido, a interface DEVE consultar novamente o cadastro sem repetir automaticamente a operação e apresentar o estado observado sem inferir o resultado original; se a consulta falhar, DEVE informar que o estado permanece desconhecido.
- **FR-011**: Se a autenticação expirar durante a recuperação, a interface DEVE solicitar nova autenticação sem afirmar o resultado do cadastro anterior.
- **FR-012**: Esta feature NÃO DEVE implementar edição ou exclusão de estabelecimentos, cadastro de endereço ou outros dados além do nome, registro de compras, preços, histórico ou movimentação de despensa.
- **FR-013**: Após resultado desconhecido, um novo cadastro manual DEVE permanecer possível, com aviso de que pode criar um registro adicional.

### Key Entities

- **Estabelecimento**: Registro com identificação própria e estável, pertencente a uma família e descrito por um nome; pode representar um mercado ou outro estabelecimento.
- **Família**: Limite de acesso e propriedade dos estabelecimentos da pessoa autenticada.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Nos cenários de cadastro válido da User Story 1, 100% dos estabelecimentos e nomes confirmados são recuperados na consulta posterior da família.
- **SC-002**: Em 100% dos cenários de nome inválido ou cancelamento da User Story 1, nenhum estabelecimento é criado.
- **SC-003**: Nos cenários de nomes iguais das User Stories 1 e 2, 100% dos cadastros confirmados aparecem na consulta com identificação própria e estável.
- **SC-004**: Nas tentativas sem autenticação, sem família ou com família de destino das User Stories 1 e 2, 100% das operações são rejeitadas e não divulgam registros de outra família.
- **SC-005**: Nos cenários da seção Resultado do Cadastro, a interface apresenta o estado correspondente sem afirmar resultado não comprovado.
- **SC-006**: Nos cenários de resultado desconhecido da seção Resultado do Cadastro, não ocorre repetição automática; a interface consulta novamente o cadastro e apresenta o estado observado ou, se a consulta falhar, informa que o estado permanece desconhecido.
- **SC-007**: Nos cenários de consulta vazia e falha da User Story 2, a falha é distinguida de cadastro vazio.

## Assumptions

- As Features 002 e 003 de autenticação e família fornecem a conta autenticada e sua família atual.
- O nome é suficiente para esta fundação; nomes iguais não distinguem necessariamente locais físicos.
- O intervalo numérico de 2 a 50 é inspirado na Feature 011; a unidade em pontos de código Unicode é uma decisão desta spec.
- Registro de compras e associação de compras a estabelecimentos pertencem à Feature 014; histórico por mercado pertence à Feature 016.
