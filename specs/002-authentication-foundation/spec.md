# Feature Specification: Authentication Foundation

**Feature Branch**: `spec/002-authentication-foundation`

**Created**: 2026-12-05

**Status**: Draft

**Input**: Construir a fundação de autenticação necessária aos módulos futuros do Oraculum, incluindo registro de usuário, login, autenticação JWT, rotas protegidas e persistência de usuários. A operação de encerrar o acesso apenas expira o cookie JWT no navegador, não revoga tokens nem mantém estado de sessão no servidor.

## Contexto

O Oraculum já possui um ambiente local funcional e está estruturado como uma aplicação web com frontend React, backend Spring Boot e PostgreSQL. Os módulos futuros precisarão identificar o usuário autenticado e proteger APIs relacionadas aos dados pessoais.

Antes da implementação de famílias, calendários, compras, despensa e assistência inteligente, o produto precisa de uma identidade mínima persistida e de uma forma consistente de autenticar requisições.

## Clarificações

### Session 2026-12-05

- Q: Qual política mínima de senha deve ser usada no registro? → A: Mínimo de 8 caracteres com pelo menos uma letra maiúscula, um número e um símbolo.
- Q: Onde a interface deve armazenar o JWT até o usuário encerrar o acesso? → A: Em cookie HttpOnly.
- Q: Qual deve ser a duração padrão do JWT emitido pelo login? → A: 4 horas.
- Não existe logout server-side stateful.
- O sistema DEVE fornecer uma operação técnica responsável por expirar o cookie JWT armazenado pelo navegador.
- Essa operação não revoga nem invalida JWTs emitidos.

## Objetivo

Permitir que uma pessoa crie uma conta, autentique credenciais válidas, receba um JWT e acesse somente rotas protegidas enquanto possuir um token válido.

## Escopo

- Registro de usuário por email e senha.
- Autenticação de credenciais por email e senha.
- Emissão de JWT após login bem-sucedido.
- Validação de JWT em rotas protegidas.
- Persistência dos usuários no PostgreSQL.
- Operação técnica para expirar o cookie JWT armazenado no navegador.
- Interface mínima para registro e login, com ação que solicita a expiração do cookie.

## Histórias de Usuário e Testes

### História de Usuário 1 - Registrar uma conta (Prioridade: P1)

Como pessoa usuária, quero criar uma conta com email e senha para obter uma identidade persistida no Oraculum.

**Motivo da prioridade**: Sem uma conta persistida, não existe uma base mínima para autenticar pessoas ou relacionar dados futuros.

**Teste independente**: Informar um email ainda não registrado e uma senha válida, concluir o registro e verificar que a conta pode ser utilizada em um login subsequente.

**Cenários de Aceitação**:

1. **Dado** um email ainda não registrado e uma senha válida, **Quando** a pessoa usuária concluir o registro, **Então** uma conta será criada e persistida.
2. **Dado** um email já registrado, **Quando** outra tentativa de registro usar o mesmo email, **Então** o sistema rejeitará o registro sem criar uma conta duplicada.
3. **Dado** um email ou uma senha inválida segundo as regras da feature, **Quando** a pessoa usuária tentar registrar uma conta, **Então** o sistema informará que os dados não são válidos e não criará uma conta.

### História de Usuário 2 - Fazer login (Prioridade: P1)

Como pessoa usuária registrada, quero informar email e senha para receber uma credencial JWT válida.

**Motivo da prioridade**: O login transforma uma conta persistida em uma identidade utilizável pelas rotas protegidas.

**Teste independente**: Registrar uma conta, efetuar login com as credenciais corretas e verificar que o sistema fornece um JWT utilizável.

**Cenários de Aceitação**:

1. **Dado** uma conta registrada e suas credenciais corretas, **Quando** a pessoa usuária fizer login, **Então** o sistema autenticará a pessoa e fornecerá um JWT válido.
2. **Dado** um email não registrado ou uma senha incorreta, **Quando** a pessoa usuária tentar fazer login, **Então** o sistema rejeitará a tentativa sem fornecer um JWT.
3. **Dado** uma tentativa de login inválida, **Quando** o resultado for apresentado, **Então** o sistema não divulgará se o email existe ou não.

### História de Usuário 3 - Acessar rotas protegidas (Prioridade: P1)

Como pessoa usuária autenticada, quero acessar rotas protegidas apenas quando meu JWT estiver presente e válido.

**Motivo da prioridade**: Rotas protegidas estabelecem o vínculo entre identidade e acesso à API antes dos próximos módulos serem construídos.

**Teste independente**: Consultar uma rota protegida sem token, com token inválido e com token válido, verificando os três resultados distintos.

**Cenários de Aceitação**:

1. **Dado** um JWT válido, **Quando** a pessoa usuária consultar uma rota protegida, **Então** o backend permitirá o acesso à operação protegida.
2. **Dado** que não existe JWT na requisição, **Quando** a pessoa usuária consultar uma rota protegida, **Então** o backend rejeitará o acesso.
3. **Dado** um JWT inválido ou expirado, **Quando** a pessoa usuária consultar uma rota protegida, **Então** o backend rejeitará o acesso.

### História de Usuário 4 - Expirar o cookie JWT (Prioridade: P2)

Como pessoa usuária autenticada, quero solicitar que o cookie JWT seja expirado no navegador para encerrar o acesso autenticado na sessão atual da interface.

**Motivo da prioridade**: Um cookie HttpOnly não pode ser removido diretamente por JavaScript. Uma resposta do backend precisa instruir o navegador a expirar o cookie, sem criar sessão server-side ou revogar o token.

**Teste independente**: Fazer login, solicitar a expiração do cookie pela ação disponível na interface e verificar que o navegador deixa de enviá-lo, impedindo acesso protegido subsequente pela interface.

**Cenários de Aceitação**:

1. **Dado** uma pessoa usuária com cookie JWT válido, **Quando** ela solicitar a expiração do cookie, **Então** o sistema responderá instruindo o navegador a expirar o cookie.
2. **Dado** que o cookie foi expirado pelo navegador, **Quando** a pessoa usuária consultar uma rota protegida pela interface, **Então** o acesso será rejeitado por ausência de credencial.
3. **Dado** que o cookie foi expirado, **Quando** a pessoa usuária efetuar um novo login válido, **Então** um novo JWT poderá ser fornecido em um novo cookie.
4. **Dado** um JWT emitido antes da expiração do cookie, **Quando** esse JWT for apresentado diretamente e ainda estiver válido, **Então** o sistema não o considerará revogado por essa operação.

### Casos de Borda

- Registro com email duplicado deve ser rejeitado sem alterar a conta existente.
- O email deve ser normalizado aplicando `trim()` ao valor recebido e convertendo o resultado para lowercase, sem remover espaços internos.
- Login não deve revelar se um email está registrado ou não.
- Requisições protegidas sem token, com token malformado, inválido ou expirado devem ser rejeitadas.
- A expiração do cookie remove a credencial somente da próxima interação do navegador com o domínio; não invalida tokens antigos já emitidos no backend.
- Falha de persistência durante o registro deve impedir a confirmação de criação da conta.

## Requisitos Funcionais

- **FR-001**: O sistema DEVE permitir o registro de uma pessoa usuária usando email e senha.
- **FR-002**: O sistema DEVE impedir o registro de mais de uma conta para o mesmo email.
- **FR-003**: O sistema DEVE persistir os dados mínimos necessários à conta no PostgreSQL.
- **FR-004**: O sistema DEVE autenticar login válido por email e senha.
- **FR-005**: O sistema DEVE rejeitar login com email não registrado ou senha incorreta sem indicar qual parte está incorreta.
- **FR-006**: O sistema DEVE emitir um JWT após login bem-sucedido.
- **FR-007**: O sistema DEVE validar JWT em todas as rotas protegidas da feature.
- **FR-008**: O sistema DEVE rejeitar requisições protegidas sem JWT válido.
- **FR-009**: A interface DEVE permitir registrar uma conta e efetuar login.
- **FR-010**: A interface DEVE armazenar o JWT recebido após login válido em cookie HttpOnly.
- **FR-011**: O sistema DEVE fornecer uma operação técnica responsável por instruir o navegador a expirar o cookie JWT.
- **FR-012**: Não existe logout server-side stateful, e a operação técnica NÃO DEVE revogar ou invalidar JWTs emitidos.

## Regras de Negócio

- **RN-001**: Cada conta possui um único email registrado.
- **RN-002**: Uma credencial válida é composta por email registrado e senha correspondente.
- **RN-003**: JWT expirado, inválido ou ausente não autoriza acesso a rotas protegidas.
- **RN-003.1**: Um JWT emitido por login válido expira após 4 horas.
- **RN-004**: Expirar o cookie JWT encerra apenas o acesso autenticado na interface atual e não revoga o JWT emitido.
- **RN-005**: A feature não cria perfis, papéis, famílias ou relacionamentos entre pessoas usuárias.

## Entidades Principais

- **Usuário**: Identidade persistida mínima necessária à autenticação, representada por um identificador técnico, email e credencial protegida.
- **JWT**: Credencial temporária emitida após login válido e usada para autenticar requisições protegidas.

## Critérios de Aceitação

- **CA-001**: Uma pessoa consegue criar uma conta com email e senha ainda não registrados.
- **CA-002**: O sistema impede duas contas com o mesmo email.
- **CA-003**: Após reiniciar o backend e o banco, uma conta criada continua disponível para login.
- **CA-004**: Credenciais válidas produzem um JWT utilizável em rotas protegidas.
- **CA-005**: Credenciais inválidas não produzem token.
- **CA-006**: Requisições protegidas sem token são rejeitadas.
- **CA-007**: Requisições protegidas com token inválido ou expirado são rejeitadas.
- **CA-008**: Requisições protegidas com token válido são permitidas.
- **CA-009**: Expirar o cookie JWT faz o navegador deixar de enviá-lo e impede o acesso protegido subsequente por essa interface sem invalidar o token no servidor.
- **CA-010**: Nenhuma funcionalidade fora da fundação de autenticação é incluída nesta feature.

## Requisitos Não Funcionais

- **RNF-001**: Credenciais DEVEM ser armazenadas com hash seguro e nunca em texto puro.
- **RNF-002**: O JWT não DEVE expor senha ou outros dados sensíveis da pessoa usuária.
- **RNF-003**: O sistema DEVE tratar falhas de persistência sem confirmar a criação de uma conta inexistente.
- **RNF-004**: Mensagens de falha de login DEVE ser coerentes para email não registrado e senha incorreta.
- **RNF-005**: A implementação DEVE reutilizar PostgreSQL já disponibilizado pela Feature 001.
- **RNF-006**: Senhas DEVEM possuir no mínimo 8 caracteres, incluindo pelo menos uma letra maiúscula, um número e um símbolo.

## Critérios de Sucesso

- **SC-001**: Uma pessoa consegue concluir registro e login em uma execução local do produto.
- **SC-002**: A conta permanece disponível após reinício dos serviços locais que preservam o volume do PostgreSQL.
- **SC-003**: Todas as rotas protegidas desta feature são inacessíveis sem um JWT válido.
- **SC-004**: A interface deixa de apresentar estado autenticado imediatamente após o navegador expirar o cookie JWT.
- **SC-005**: Nenhuma operação de revogação, família, perfil, papel ou integração externa é criada nesta feature.

## Fora do Escopo

- Logout server-side stateful.
- Revogação ou invalidação server-side de token.
- Famílias e membros.
- Calendários.
- Compras e listas de compras.
- Despensa e controle de estoque.
- IA, assistentes inteligentes ou receitas.
- Google Login.
- Outlook Login.
- Recuperação de senha.
- MFA.
- Perfis.
- Papéis e controle baseado em permissões.
- Convites.
- Refresh tokens.
- Bloqueio de conta.
- Auditoria de login.
- Organização de dados por família ou perfil.

## Premissas

- Email e senha são os meios mínimos de autenticação desta feature.
- O ambiente local da Feature 001 permanece disponível para executar frontend, backend e PostgreSQL.
- A interface pode armazenar o JWT em cookie HttpOnly até que o cookie expire naturalmente ou seja expirado pelo backend.
- O backend DEVE oferecer uma operação técnica para expirar o cookie JWT sem revogar ou invalidar os JWTs emitidos.
- Senhas são válidas somente com pelo menos 8 caracteres, uma letra maiúscula, um número e um símbolo.
