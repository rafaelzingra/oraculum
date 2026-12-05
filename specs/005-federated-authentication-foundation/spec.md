# Feature Specification: Federated Authentication Foundation

**Feature Branch**: `spec/005-federated-authentication-foundation`

**Created**: 2026-12-05

**Status**: Draft

**Input**: Adicionar login federado com Microsoft e Google, associar identidades externas a contas existentes e estabelecer a base para futuras integrações de autenticação.

## Contexto

As Features anteriores disponibilizaram ambiente local, identidade persistida por email e senha e uma fundação de família e membros. A autenticação atual usa JWT em cookie HttpOnly.

A Feature 005 amplia essa fundação permitindo que uma pessoa se autentique por provedores externos Microsoft e Google. A especificação não define detalhes técnicos de integração, vínculo ou interface enquanto essas decisões não forem resolvidas nas fases seguintes.

## Clarificações

### Session 2026-12-05

- Q: Quando o primeiro login federado não encontra conta local? → A: Cria automaticamente uma conta no Oraculum.
- Q: Quando o email federado já pertence a uma conta local elegível? → A: Associa automaticamente o novo provedor à conta existente.
- Q: Uma conta pode possuir mais de um provedor federado? → A: Sim. Uma conta pode acumular identidades externas de provedores diferentes.
- Q: Uma identidade externa pode pertencer a mais de uma conta? → A: Não. Cada combinação de provedor e identificador externo pertence a no máximo uma conta ativa.
- Q: Qual fluxo OAuth/OIDC será usado? → A: Authorization Code Flow com validação de `state`, `nonce`, issuer, audience e expiração antes de criar sessão ou vínculo.
- Q: Quais dados externos serão necessários ou persistidos? → A: Claims necessárias são `provider`, `subject`, `email` e `email_verified` quando disponível; persistência mínima é `provider`, `provider_subject`, `account_id` e `created_at`. Tokens e perfil social não são persistidos.

## Objetivo

Permitir autenticação federada por Microsoft e Google e associar cada identidade externa à conta do Oraculum correspondente, reutilizando a sessão local baseada em JWT já existente.

## Escopo

- Iniciar login pelo Microsoft.
- Iniciar login pelo Google.
- Receber autenticação federada pelo sistema.
- Criar ou associar uma conta do Oraculum a partir de uma identidade federada.
- Reutilizar o JWT e cookie HttpOnly existentes após autenticação federada válida.
- Interface mínima com opções Microsoft e Google.
- Impedir associação ambígua entre contas e provedores externos.

## Histórias de Usuário e Testes

### História de Usuário 1 - Entrar com Microsoft (Prioridade: P1)

Como pessoa usuária, quero entrar no Oraculum pelo Microsoft para autenticar sem informar senha local.

**Teste independente**: Iniciar o Microsoft Login, concluir autenticação válida e confirmar acesso autenticado ao Oraculum sem criar uma conta local duplicada.

**Cenários de Aceitação**:

1. **Dado** uma identidade Microsoft válida, **Quando** ela corresponder a uma conta existente elegível, **Então** o usuário será autenticado no Oraculum.
2. **Dado** uma identidade Microsoft válida sem conta existente elegível, **Quando** o usuário concluir o consentimento, **Então** uma conta poderá ser criada conforme regras definidas no Grill.
3. **Dado** uma identidade Microsoft inválida, ausente ou negada, **Quando** o usuário retornar ao sistema, **Então** a autenticação será rejeitada sem alterar contas.

### História de Usuário 2 - Entrar com Google (Prioridade: P1)

Como pessoa usuária, quero entrar no Oraculum pelo Google para autenticar sem informar senha local.

**Teste independente**: Iniciar o Google Login, concluir autenticação válida e confirmar acesso autenticado ao Oraculum sem criar conta duplicada.

**Cenários de Aceitação**:

1. **Dado** uma identidade Google válida, **Quando** ela corresponder a uma conta existente elegível, **Então** o usuário será autenticado no Oraculum.
2. **Dado** uma identidade Google válida sem conta existente elegível, **Quando** o usuário concluir o consentimento, **Então** uma conta poderá ser criada conforme regras definidas no Grill.
3. **Dado** uma identidade Google inválida, ausente ou negada, **Quando** o usuário retornar ao sistema, **Então** a autenticação será rejeitada sem alterar contas.

### História de Usuário 3 - Associar identidade federada (Prioridade: P1)

Como pessoa usuária já cadastrada, quero associar uma identidade federada à minha conta existente para entrar por provedor externo ou credenciais locais.

**Teste independente**: Fazer login com a conta local, associar uma identidade federada válida e confirmar que login futuro pelo provedor identifica a mesma conta.

**Cenários de Aceitação**:

1. **Dado** uma conta existente autenticada pela interface local, **Quando** uma identidade federada elegível for associada, **Então** o vínculo será persistido sem criar uma conta duplicada.
2. **Dado** uma identidade federada já associada a outra conta, **Quando** outra conta tentar associá-la, **Então** a associação será rejeitada.
3. **Dado** falha de persistência, **Quando** o vínculo for solicitado, **Então** nenhuma associação parcial será confirmada.

### História de Usuário 4 - Evitar duplicidade de conta (Prioridade: P1)

Como pessoa usuária, quero que uma identidade federada não produza contas duplicadas para a mesma pessoa.

**Teste independente**: Entrar pelo mesmo provedor mais de uma vez e confirmar que o identificador da conta permanece o mesmo.

**Cenários de Aceitação**:

1. **Dado** uma identidade externa já conhecida, **Quando** ela autenticar novamente, **Então** o sistema identificará a conta já associada.
2. **Dado** duas identidades externas correspondentes à mesma conta elegível, **Quando** forem associadas, **Então** somente o vínculo de cada identidade será criado sem substituir a conta existente.
3. **Dado** conflito de associação concorrente, **Quando** duas solicitações referirem a mesma identidade externa, **Então** somente um vínculo ativo será confirmado.

## Casos de Borda

- Provedor externo ausente, inválido ou não suportado deve ser rejeitado.
- Consentimento negado ou cancelado não pode criar conta nem vínculo.
- Email retornado pelo provedor pode exigir política de confirmação definida no Grill.
- Identidade externa já associada a outra conta não pode ser reutilizada.
- Associação concorrente não pode produzir vínculos duplicados.
- Falha no callback não pode confirmar sessão autenticada.
- Identidade federada não pode substituir ou apagar credenciais locais sem decisão explícita.
- Pessoa não autenticada não pode associar provedor à conta de outra pessoa.

## Requisitos Funcionais

- **FR-001**: O sistema DEVE suportar autenticação federada por Microsoft.
- **FR-002**: O sistema DEVE suportar autenticação federada por Google.
- **FR-003**: O sistema DEVE reutilizar o mecanismo JWT/cookie HttpOnly existente após autenticação federada válida.
- **FR-004**: O sistema DEVE associar uma identidade externa a uma conta do Oraculum conforme regras aprovadas.
- **FR-005**: O sistema DEVE impedir uma identidade externa de ser associada a mais de uma conta ativa.
- **FR-006**: O sistema DEVE impedir contas duplicadas causadas por reentradas no mesmo provedor.
- **FR-007**: O sistema DEVE rejeitar consentimento negado, callback inválido ou provedor não suportado.
- **FR-008**: O sistema NÃO DEVE alterar credenciais locais sem decisão explícita.
- **FR-009**: O sistema NÃO DEVE associar identidade externa à conta de outra pessoa.
- **FR-010**: O sistema NÃO DEVE antecipar gestão de recuperação, MFA ou outros provedores nesta feature.

## Regras de Negócio

- **RN-001**: Uma identidade externa deve ser identificada pela combinação de provedor e identificador externo.
- **RN-002**: Uma identidade externa deve pertencer a no máximo uma conta ativa nesta feature.

- **RN-002.1**: Uma conta pode acumular identidades externas de provedores diferentes.
- **RN-002.2**: Primeiro login federado sem conta elegível cria automaticamente uma conta Oraculum.
- **RN-002.3**: Email federado elegível associado a conta local existente cria automaticamente o vínculo com o provedor atual.
- **RN-003**: O JWT local permanece a representação de sessão após autenticação federada.
- **RN-004**: Conta local existente não pode ser substituída ou removida por associação federada.
- **RN-005**: Falha de callback ou persistência não confirma autenticação nem vínculo.

## Entidades Principais

- **Conta Oraculum**: Conta persistida existente da Feature 002.
- **Identidade Federada**: Vínculo mínimo entre conta, provedor e identificador externo.
- **Sessão JWT**: Cookie HttpOnly emitido pelo mecanismo já existente após autenticação válida.

## Critérios de Aceitação

- **CA-001**: Microsoft Login autentica ou cria/vincula conta conforme regras aprovadas.
- **CA-002**: Google Login autentica ou cria/vincula conta conforme regras aprovadas.
- **CA-003**: Reentrada pela mesma identidade não cria conta duplicada.
- **CA-004**: Uma identidade externa não pode ser associada a duas contas.
- **CA-005**: Callback negado ou inválido não cria sessão nem vínculo.
- **CA-006**: Conta local preservada não é substituída por vínculo externo.
- **CA-007**: Nenhum provedor externo além de Microsoft e Google é incluído.
- **CA-008**: Nenhum recurso fora da autenticação federada é incluído.

## Requisitos Não Funcionais

- **RNF-001**: O backend DEVE reutilizar a infraestrutura e o formato de autenticação já existentes.
- **RNF-002**: Tokens secretos de provedores NÃO DEVEM ser expostos ao frontend ou versionados em texto simples.
- **RNF-003**: Dados externos NÃO DEVEM ser persistidos além do necessário para associação segura.
- **RNF-004**: Respostas públicas NÃO DEVEM expor detalhes técnicos de OAuth/OIDC ou provedores.
- **RNF-005**: Falhas externas NÃO DEVEM quebrar autenticação local existente.

## Critérios de Sucesso

- **SC-001**: Uma pessoa entra pelo Microsoft e recebe a sessão JWT local válida.
- **SC-002**: Uma pessoa entra pelo Google e recebe a sessão JWT local válida.
- **SC-003**: Identidade federada retorna à mesma conta em entradas posteriores.
- **SC-004**: Identidade já associada não pode ser vinculada a outra conta.
- **SC-005**: Nenhuma credencial local é removida ou substituída por autenticação externa.

## Fora do Escopo

- Recuperação de senha.
- MFA.
- Apple Login, GitHub Login ou outros provedores.
- Gestão completa de vínculo e desvinculação de provedores.
- Perfis sociais completos ou sincronização contínua.
- Refresh token ou revogação server-side.
- Integrações além da autenticação federada.

## Premissas

- A Feature 002 já fornece conta local, JWT e cookie HttpOnly.
- Microsoft e Google são os únicos provedores desta feature.
- Detalhes de registro de aplicativo, redirect, email confirmado e vinculação serão definidos nas fases seguintes.
