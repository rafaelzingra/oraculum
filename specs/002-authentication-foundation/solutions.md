# Solutions: Feature 002 - Authentication Foundation

**Feature Branch**: `spec/002-authentication-foundation`

**Status**: Draft

**Inputs**: `spec.md`, `grill.md` e Decisions 001-008 registradas no Grill.

## Objetivo

Definir a solução mínima de autenticação para permitir registro, login, emissão e validação de JWT, persistência de usuários e acesso a rotas protegidas, sem introduzir logout server-side stateful, família, perfis, papéis ou integrações externas.

## Decisões de Arquitetura

### 1. Contrato de autenticação

- O frontend e o backend formarão uma API simples baseada em HTTP sobre os componentes já definidos pela arquitetura inicial.
- O registro exigirá email e senha.
- O login exigirá email e senha.
- Os usuários não receberão identidade de família, perfil ou papel nesta feature.
- O backend será responsável por validar os dados, persistir o usuário e emitir o JWT.
- O frontend será responsável pelos formulários mínimos e pela experiência de solicitar a expiração do cookie JWT.

### 2. Persistência mínima de usuário

- A entidade persistida será limitada aos dados necessários à autenticação:
  - Identificador único.
  - Email normalizado e único.
  - Hash da senha.
  - Data de criação.
- O email será normalizado antes da validação e da persistência: aplicar `trim()` ao valor recebido e converter o resultado para lowercase, sem remover espaços internos.
- O banco existente no PostgreSQL da Feature 001 armazenará os usuários.
- O email terá restrição única no banco para impedir registros duplicados mesmo diante de requisições concorrentes.
- Nenhum campo de família, perfil, papel, status de conta, verificação de email ou recuperação de senha será criado.

### 3. Hash seguro de senha

- A senha será comparada e validada pelo backend usando um algoritmo de hash adequado a senhas, com salt gerado pelo algoritmo.
- A senha original não será persistida, registrada em logs ou incluída no JWT.
- A regra mínima da spec será aplicada no registro:
  - Pelo menos 8 caracteres.
  - Pelo menos uma letra maiúscula.
  - Pelo menos um número.
  - Pelo menos um símbolo.
- Os erros de validação informarão que a senha não atende à política sem revelar dados técnicos da persistência.

### 4. Emissão e validação de JWT

- Após credenciais válidas, o backend emitirá um JWT com validade de 4 horas.
- O JWT conterá somente o identificador mínimo necessário do usuário e dados temporais exigidos pelo formato do token.
- O JWT não conterá senha, hash de senha, email desnecessariamente quando não puder ser evitado, família, perfil ou papel.
- O backend deverá validar assinatura, emissor ou audience aplicável, estrutura, expiração e identificador do usuário em requisições protegidas.
- JWT ausente, malformado, inválido ou expirado será rejeitado pela API protegida.
- Não haverá refresh token nesta feature. Ao expirar naturalmente ou ter o cookie expirado pela operação técnica, o usuário deverá efetuar login novamente.

### 5. Cookie HttpOnly

- O login bem-sucedido enviará o JWT ao navegador em cookie HttpOnly.
- O cookie será usado pelo navegador nas requisições subsequentes à API pelo mesmo ambiente local.
- O cookie não poderá ser lido pelo JavaScript da aplicação.
- O atributo `Secure` será utilizado em ambientes HTTPS. No ambiente HTTP local, a configuração poderá refletir essa restrição sem tornar a credencial persistente em localStorage.
- O cookie deverá ser limitado ao path necessário à API e à origem do ambiente.
- A configuração de `SameSite` será restritiva o suficiente para o acesso entre frontend e backend no ambiente local.
- Como o frontend e o backend estarão separados fisicamente no ambiente de desenvolvimento, o uso do proxy existente do Vite manterá as chamadas como requests da mesma origem local do navegador.
- Não existirá logout server-side stateful.
- O sistema DEVE fornecer uma operação técnica responsável por instruir o navegador a expirar o cookie JWT.
- Expirar o cookie não revogará nem invalidará JWTs já emitidos.

### 6. Rotas protegidas

- Todas as rotas protegidas desta feature verificarão o JWT antes de executar a operação.
- A ausência ou invalidez do JWT retornará resposta de não autorizado sem detalhes internos ou dados sensíveis.
- Uma rota protegida demonstrativa poderá confirmar a identidade mínima autenticada, sem consultar família, perfil ou outro domínio futuro.
- O backend não criará autorização por função ou papel nesta feature.
- O mesmo mecanismo de validação deverá poder ser reutilizado pelas features futuras sem introduzir abstração antecipada além da proteção necessária.

### 7. Contrato mínimo de API

- `POST /auth/register`: recebe email e senha; rejeita dados inválidos e email duplicado; confirma apenas a criação da conta.
- `POST /auth/login`: recebe email e senha; retorna falha coerente para credenciais incorretas e entrega o JWT em cookie HttpOnly em caso válido.
- `GET /auth/me`: exige JWT válido recebido pelo cookie e confirma a identidade mínima autenticada.
- `POST /auth/expire-cookie`: executada por uma operação do backend que DEVE instruir o navegador a expirar o cookie, sem manter estado server-side.
- Emails não registrados e senhas incorretas produzirão uma resposta de login equivalente, evitando distinguir entre os dois casos.
- Erros de validação serão separados de erros internos de persistência sem revelar detalhes técnicos ao usuário.

### 8. Frontend mínimo

- O frontend incluirá somente telas ou componentes mínimos para registro e login.
- Após login válido, o navegador armazenará o JWT no cookie HttpOnly configurado pelo backend.
- A interface apresentará estado autenticado ou não autenticado conforme a possibilidade de acessar uma rota protegida.
- A ação técnica fará o navegador expirar o cookie da interface atual e fará com que novas operações protegidas sejam rejeitadas por ausência de credencial.
- Não serão criadas telas de perfil, papéis, recuperação de senha, MFA ou integrações externas.
- Não será usado localStorage ou outro armazenamento JavaScript para o JWT nesta feature.

### 9. Segurança operacional mínima

- A configuração JWT dependerá de segredo ou chave mantida fora do código-fonte versionado.
- O ambiente local poderá obter essa configuração das variáveis já administradas pelo Compose.
- Logs não registrarão senhas, JWT, cookies completos ou dados sensíveis da credencial.
- Mensagens públicas não indicarão se o email existe durante o login.
- Não haverá limitação de tentativas de login nesta feature, pois não foi solicitado e não será antecipado sem necessidade comprovada.

## Fluxo da Solução

1. O usuário informa email e senha válidos segundo a política definida.
2. O backend normaliza o email, valida os dados e impede duplicidade.
3. Em registro válido, o backend gera o hash seguro da senha e persiste usuário e email no PostgreSQL.
4. O usuário informa email e senha no login.
5. O backend aplica a mesma normalização ao email, encontra a conta e compara a senha com o hash seguro.
6. Em credenciais válidas, o backend emite JWT válido por 4 horas e o entrega em cookie HttpOnly.
7. O frontend usa o cookie nas requisições posteriores à API.
8. O backend valida o JWT antes de permitir uma rota protegida.
9. Ao expirar o cookie pela operação técnica, a interface deixa de apresentar estado autenticado e novas rotas protegidas são rejeitadas por ausência de JWT.

## Decisões do Grill Atendidas

- **Decision 001**: Email e senha são os únicos meios de autenticação desta feature.
- **Decision 002**: Senhas serão armazenadas somente como hash seguro.
- **Decision 003**: JWT terá validade de 4 horas.
- **Decision 004**: JWT será entregue em cookie HttpOnly e não em localStorage.
- **Decision 005**: Não haverá logout server-side stateful. O sistema DEVE fornecer operação técnica para expirar o cookie sem revogar ou invalidar JWTs emitidos.
- **Decision 006**: Senhas seguirão a política mínima de 8 caracteres, maiúscula, número e símbolo.
- **Decision 007**: Login falho terá resposta coerente para email inexistente ou senha incorreta.
- **Decision 008**: Famílias, perfis, papéis e integrações externas ficam fora desta feature.
- **A7-A9 e DX3-DX4**: Contratos, estados de interface e respostas mínimas foram limitados à operação de autenticação e à rota protegida demonstrativa.

## Riscos Aceitos

- JWT não será revogado ao expirar o cookie; um token copiado antes da expiração continua válido até expirar.
- A validade de 4 horas define uma janela limitada de uso sem refresh token.
- Não haverá limitação de tentativas de login nesta feature.
- O cookie HttpOnly aumenta segurança contra leitura por JavaScript, mas não elimina riscos de outras vulnerabilidades da aplicação.
- A feature não fornece recuperação de conta ou reset de senha.

## Estrutura Esperada

A solução poderá ser organizada sem criar módulos prematuros:

- Backend: configuração mínima de segurança, persistência de usuário, serviço de autenticação e filtro ou componente de validação JWT.
- Frontend: telas mínimas de registro e login, estado de autenticação derivado da API protegida e ação que solicita a expiração técnica do cookie JWT.
- Banco: tabela mínima de usuário com restrição única de email.
- Compose: reutilização das variáveis e configurações necessárias ao backend, sem novos serviços além dos já definidos pela Feature 001.

## Fora do Escopo

- Logout server-side stateful.
- Revogação ou invalidação de token.
- Refresh tokens.
- Recuperação de senha.
- MFA.
- Google Login ou Outlook Login.
- Perfis e papéis.
- Famílias e membros.
- Calendários.
- Compras e despensa.
- IA, receitas ou insights.
- Auditoria de autenticação.
- Bloqueio ou suspensão de conta.
- Integração com AWS ou Terraform nesta etapa.
