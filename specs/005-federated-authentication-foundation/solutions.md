# Solutions: Feature 005 - Federated Authentication Foundation

**Feature Branch**: `spec/005-federated-authentication-foundation`

**Status**: Draft

**Inputs**: `spec.md`, `grill.md` e Decisions 001-014 registradas no Grill.

## Objetivo

Definir como Microsoft Login e Google Login iniciam Authorization Code Flow com OIDC, associam ou criam contas no Oraculum e emitam o JWT/cookie HttpOnly já existente, sem persistir tokens ou dados sociais desnecessários.

## Decisões de Arquitetura

### 1. Identidade federada

- A identidade será identificada exclusivamente pelo par `(provider, provider_subject)`.
- `provider` será `microsoft` ou `google`.
- `provider_subject` será a claim `subject`/`sub` validada do token OIDC.
- Email nunca será usado como chave primária da identidade federada.
- Uma combinação `(provider, provider_subject)` terá somente uma conta ativa.
- Uma conta poderá possuir várias identidades federadas de provedores diferentes.

### 2. Claims necessárias

- `provider`: definido pelo backend conforme o redirect iniciado.
- `subject`: claim `sub` do token ID validado.
- `email`: claim externa usada como apoio à criação e associação.
- `email_verified`: usada quando disponibilizada pelo provedor.

Claims sociais, fotos, access tokens, refresh tokens e perfil completo não serão persistidos ou usados para associação.

### 3. Confiança do email

- A associação automática por email será permitida somente quando:
  - o provedor fornecer `email` válido;
  - o provedor fornecer `email_verified` como `true`, quando a claim estiver disponível;
  - o email normalizado corresponder a uma conta local existente elegível.
- Quando `email_verified` não estiver disponível, o backend não deverá usá-lo para associação automática à conta existente.
- O primeiro login federado sem conta elegível criará automaticamente uma conta local mínima com o email confirmado fornecido pelo provedor.
- Se o provedor não fornecer email elegível para criação, a autenticação será concluída somente com resposta pública explícita de falta de dados elegíveis, sem criar conta parcial.

### 4. Registro e associação

- Ao concluir o callback válido, o backend busca `(provider, provider_subject)`:
  - Se encontrar e estiver associado a uma conta ativa, autentica essa conta.
  - Se não encontrar e existir uma conta elegível pelo email confirmado, cria o vínculo federado nessa conta.
  - Se não encontrar identidade nem conta elegível, cria uma conta nova e associa o vínculo na mesma transação.
- Uma identidade já associada a outra conta será rejeitada sem alterar nenhuma conta.
- O vínculo não remove, substitui ou invalida senha local existente.
- Operações concorrentes sobre a mesma identidade serão protegidas por restrição única no banco.

### 5. Modelagem mínima

- Será criada uma tabela `federated_identity` com:
  - `provider VARCHAR`.
  - `provider_subject VARCHAR`.
  - `account_id UUID` referenciando `app_user.id`.
  - `created_at TIMESTAMP WITH TIME ZONE`.
- Restrição única composta em `(provider, provider_subject)`.
- Índice ou restrição sobre `account_id` não será único, pois uma conta pode possuir vários provedores.
- Nenhum campo de email, token, refresh token, foto ou perfil social será necessário nesta tabela.
- O campo `password_hash` existente continuará representando credencial local opcional em contas federadas novas.

### 6. Authorization Code Flow com OIDC

- Microsoft e Google usarão authorization code flow, com redirecionamento ao provedor e callback controlado pelo backend.
- O frontend iniciará o fluxo chamando endpoints protegidos somente pelo mecanismo necessário para iniciar autenticação.
- Antes do redirect, o backend criará um `state` aleatório e um `nonce` aleatório.
- `state` e `nonce` serão associados a uma troca temporária controlada pelo servidor ou por armazenamento seguro equivalente.
- O redirect incluirá `client_id`, `redirect_uri`, `scope` mínimo, `state` e `nonce`.
- O callback receberá `code` e `state`.
- Callback negado, cancelado, com `state` inválido, code ausente ou código já utilizado será rejeitado.
- O backend trocará o code por tokens no endpoint oficial do provedor usando client secret no backend.
- O backend validará assinatura, issuer, audience, expiration e nonce do ID token.
- Somente após todas as validações o backend localizará/criará conta e vínculo.

### 7. Configuração

- As configurações serão variáveis de ambiente:
  - `MICROSOFT_OIDC_CLIENT_ID`
  - `MICROSOFT_OIDC_CLIENT_SECRET`
  - `MICROSOFT_OIDC_REDIRECT_URI`
  - `GOOGLE_OIDC_CLIENT_ID`
  - `GOOGLE_OIDC_CLIENT_SECRET`
  - `GOOGLE_OIDC_REDIRECT_URI`
- Issuers e endpoints oficiais podem ser configurados pelo backend ou validados pelas bibliotecas de OIDC.
- Secrets não aparecerão no frontend, no repositório ou em respostas públicas.
- Valores locais de desenvolvimento serão mantidos fora do código versionado.

### 8. Contrato mínimo da API

- **GET /auth/federated/{provider}/start**: inicia OIDC e redireciona ao provedor.
- **GET /auth/federated/{provider}/callback**: recebe `code` e `state`, valida o callback e autentica ou associa.
- Os provedores permitidos serão somente `microsoft` e `google`.
- Nenhum endpoint aceitará `provider_subject`, `email` ou `accountId` fornecidos pelo frontend para burlar identidade ou vínculo.
- O frontend não receberá access token, refresh token, client secret ou conteúdo interno de claims além do mínimo necessário à interface.

#### Resposta de sucesso

- O backend completa a transação de conta/vínculo.
- O backend gera o JWT local existente.
- O backend grava o cookie HttpOnly já utilizado pela Feature 002.
- O usuário retorna autenticado ao Oraculum.

#### Resposta de falha

- Callback negado ou cancelado: rejeita sem criar conta, vínculo ou cookie autenticado.
- State/nonce inválido: rejeita sem conta ou vínculo.
- Token OIDC inválido, expirado ou issuer/audience incompatível: rejeita.
- Email não elegível para associação ou criação: rejeita sem conta parcial.
- Identidade já associada a outra conta: rejeita sem alterar vínculos.
- Falha de banco: rollback completo da conta e vínculo, sem emitir cookie.

### 9. Persistência transacional

- Criação de conta e vínculo federado ocorrerá em uma única transação.
- Quando o vínculo já existir, a autenticação localizará a conta existente sem criar duplicidade.
- Quando o email confirmado localizar conta local elegível, o vínculo será inserido na transação atual.
- Falha no vínculo único impedirá criação ambígua ou duplicada.
- O JWT será emitido somente após commit ou resultado consistente da transação.
- Nenhuma transação criada por callback deve deixar usuário sem vínculo ou vínculo sem conta.

### 10. Interface mínima

- A tela de autenticação exibirá login local existente e botões separados para Microsoft e Google.
- Os botões iniciarão `GET /auth/federated/{provider}/start`.
- Após o callback, a interface apresentará estado autenticado ou uma mensagem pública de falha.
- Estados públicos mínimos:
  - autenticação federada iniciada;
  - autenticação concluída;
  - callback cancelado ou negado;
  - provedor não suportado;
  - identidade já associada a outra conta;
  - dados federados insuficientes;
  - falha temporária do serviço.
- A interface não armazenará token externo, refresh token ou claims completas.

### 11. Segurança

- Client secrets serão usados apenas no backend.
- Cookies externos não substituem nem modificam o cookie JWT local.
- O JWT local será emitido pelo mesmo `JwtService` da Feature 002.
- Identidade externa será validada antes de consulta ou criação de conta por email.
- Emails não confirmados não serão associados automaticamente a contas locais existentes.
- Respostas públicas não revelarão se um email existe em uma conta.
- Nenhum campo de MFA, recuperação, papel ou vínculo avançado será introduzido.

### 12. Fluxo completo

1. Usuário seleciona Microsoft ou Google na interface.
2. Frontend chama o endpoint de start do provedor.
3. Backend gera state e nonce e redireciona ao provedor.
4. Usuário autentica e concede consentimento no provedor.
5. Provedor redireciona code e state ao callback backend.
6. Backend valida state e tenta trocar code por tokens.
7. Backend valida assinatura, issuer, audience, expiration e nonce.
8. Backend identifica `(provider, provider_subject)` pelas claims validadas.
9. Backend encontra vínculo existente, associa a conta elegível por email confirmado ou cria conta nova.
10. Backend persiste conta/vínculo em transação conforme a regra.
11. Backend gera JWT local existente.
12. Backend grava cookie HttpOnly.
13. Usuário retorna autenticado ao Oraculum.

## Decisões do Grill Atendidas

- **Decision 001-002**: Microsoft/Google e reutilização do JWT/cookie existente.
- **Decision 003-004**: Identidade por `(provider, provider_subject)` e unicidade por identidade.
- **Decision 005-006**: Callback inválido não cria sessão/vínculo e identidade usada por outra conta é rejeitada.
- **Decision 007**: Credenciais locais são preservadas.
- **Decision 008**: MFA, recovery, outros provedores, desvinculação completa e refresh token ficam fora.
- **Decision 009**: Primeiro login elegível cria conta automaticamente.
- **Decision 010-011**: Email confirmado associa provedor à conta elegível e uma conta pode ter vários provedores.
- **Decision 012-014**: OIDC Authorization Code Flow, claims mínimas e persistência mínima definidos.

## Riscos Aceitos

- Contas federadas novas podem não possuir senha local definida.
- Associação por email dependerá de `email_verified=true` quando disponível.
- Aplicativos externos precisam ser registrados manualmente antes da execução local ou remota.
- State/nonce temporários exigirão armazenamento seguro controlado pelo backend.
- A gestão completa de desvinculação fica fora desta feature.
- Nenhum refresh token externo será persistido ou gerenciado.

## Estrutura Esperada

A solução poderá ser organizada sem criar módulos prematuros:

- Backend: módulo mínimo de autenticação federada, tabela `federated_identity`, service transacional, controller de start/callback e integração OIDC por biblioteca ou cliente HTTP.
- Frontend: botões Microsoft/Google e estados mínimos de autenticação.
- Banco: tabela `federated_identity` com restrição única composta e referência à conta.
- Configuração: variáveis de ambiente por provedor; secrets fora do repositório.
- Compose: reutilização dos serviços existentes, sem novos containers obrigatórios.

## Fora do Escopo

- Apple, GitHub ou outros provedores.
- MFA ou recuperação de senha.
- Gestão completa de desvinculação federada.
- Refresh tokens externos.
- Revogação server-side de JWT local.
- Perfis sociais completos.
- Sincronização contínua de dados externos.
- Integrações além da autenticação federada.
