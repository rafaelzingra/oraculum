# Grill: Feature 005 - Federated Authentication Foundation

**Feature Branch**: `spec/005-federated-authentication-foundation`

**Status**: Ready for Solutions

**Base da análise**: `spec.md`, governança atual em `docs/ai-handbook.md`, `docs/project-constitution.md`, `docs/architecture-vision.md`, `docs/adr/ADR-001-initial-architecture.md` e `docs/product-vision.md`.

## Decisões Confirmadas

- **Decision 001 - Critical**: A Feature 005 suporta somente Microsoft Login e Google Login.
- **Decision 002 - Critical**: A autenticação federada reutilizará o JWT e o cookie HttpOnly já emitidos pela Feature 002.
- **Decision 003 - Critical**: Uma identidade externa será identificada pela combinação do provedor e pelo identificador externo fornecido pelo provedor.
- **Decision 004 - Critical**: Uma identidade externa pode estar associada a no máximo uma conta ativa do Oraculum nesta feature.
- **Decision 005 - Critical**: Callback negado, cancelado, inválido ou com estado inválido não cria conta, vínculo ou sessão.
- **Decision 006 - Critical**: Uma identidade externa já associada a outra conta não poderá ser associada novamente à conta atual.
- **Decision 007 - Important**: Credenciais locais existentes não serão substituídas ou removidas pela associação federada.
- **Decision 008 - Critical**: Não haverá MFA, recuperação de senha, outros provedores, gestão completa de vínculos ou refresh token nesta feature.
- **Decision 009 - Critical**: Primeiro login federado sem conta local cria automaticamente uma conta nova no Oraculum.
- **Decision 010 - Critical**: Quando o provedor informar email já existente em conta local elegível, o sistema associa automaticamente o novo provedor à conta existente.
- **Decision 011 - Critical**: Uma conta pode possuir mais de um provedor federado; uma identidade externa continua vinculada a no máximo uma conta ativa.
- **Decision 012 - Critical**: O sistema utilizará Authorization Code Flow com OIDC para Microsoft e Google.
- **Decision 013 - Critical**: Claims necessárias para o fluxo são `provider`, `subject`, `email` e `email_verified` quando disponível.
- **Decision 014 - Critical**: Persistência mínima da identidade externa será `provider`, `provider_subject`, `account_id` e `created_at`; tokens e perfil social não serão persistidos.

## 1. Ambiguidades Identificadas

- **A1 - Critical - Resolved by Decision 001**: Nenhum outro provedor será suportado além de Microsoft e Google.
- **A2 - Critical - Resolved by Decision 002**: A sessão local continua sendo JWT em cookie HttpOnly.
- **A3 - Critical - Resolved by Decision 003**: A identidade externa não será identificada somente por email.
- **A4 - Critical - Resolved by Decision 004**: A unicidade impede vínculo da mesma identidade com duas contas.
- **A5 - Critical - Resolved by Decision 005**: Falha ou cancelamento no callback não confirma sucesso.
- **A6 - Critical - Resolved by Decision 006**: Associação já usada por outra conta será rejeitada.
- **A7 - Important - Resolved by Decision 007**: A senha local continua válida quando existir.
- **A8 - Critical - Resolved by Decision 009**: Primeiro login federado sem conta local cria conta automaticamente.
- **A9 - Critical - Resolved by Decision 010 and Decision 011**: Email existente associa automaticamente o provedor à conta elegível; uma conta pode acumular mais de um provedor federado.
- **A10 - Critical - Resolved by Decision 013**: A confiança do email será avaliada pelas claims externas, incluindo `email_verified` quando disponível.
- **A11 - Critical - Resolved by Decision 012**: Microsoft e Google usarão Authorization Code Flow com OIDC.
- **A12 - Critical - Resolved by Decision 012**: Callback, `state` e `nonce` serão validados pelo backend antes de criar sessão ou vínculo.
- **A13 - Important**: Gestão mínima de desvinculação não foi definida e permanece fora nesta fundação.
- **A14 - Important**: Interface mínima e estados observáveis precisam ser definidos em Solutions.

## 2. Perguntas e Status das Respostas

- **Q1 - Critical - Resolved by Decision 001**: Quais provedores são suportados? Microsoft e Google.
- **Q2 - Critical - Resolved by Decision 002**: Qual sessão será emitida após sucesso? JWT/cookie HttpOnly existente.
- **Q3 - Critical - Resolved by Decision 003**: Como distinguir identidades externas? Par provedor + identificador externo.
- **Q4 - Critical - Resolved by Decision 004**: Uma identidade pode pertencer a várias contas? Não.
- **Q5 - Critical - Resolved by Decision 005**: Callback negado cria sessão? Não.
- **Q6 - Critical - Resolved by Decision 006**: Identidade já vinculada pode ser associada a outra conta? Não.
- **Q7 - Important - Resolved by Decision 007**: Login federado remove senha local? Não.
- **Q8 - Critical - Resolved by Decision 009**: Primeiro login federado sem conta local cria automaticamente uma conta.
- **Q9 - Critical - Resolved by Decision 010 and Decision 011**: Email externo elegível liga automaticamente o provedor à conta existente, que pode acumular vários provedores.
- **Q10 - Critical - Resolved by Decision 012**: O fluxo será Authorization Code Flow com OIDC: backend gera `state` e `nonce`, redireciona ao provedor, recebe o code no callback, troca por tokens, valida issuer/audience/expiration/nonce e só então cria ou vincula conta e sessão.
- **Q11 - Critical - Resolved by Decision 013 and Decision 014**: Claims necessárias são `provider`, `subject`, `email` e `email_verified` quando disponível; persistência mínima é `provider`, `provider_subject`, `account_id` e `created_at`.
- **Q12 - Important**: Como desvincular provedores? Fora desta feature.
- **Q13 - Important**: Qual interface mínima será apresentada? Será definida em Solutions.

## 3. Premissas Ocultas

- **P1 - Critical**: Microsoft e Google oferecem identidades distintas pelo identificador externo estável.
- **P2 - Critical**: Email pode ser usado somente como auxílio de associação ou criação, não como chave primária da identidade externa.
- **P3 - Critical**: OAuth/OIDC deve usar autorização por redirect e callback controlado pelo backend.
- **P4 - Critical**: O estado OAuth/OIDC deve ser validado para impedir callback cruzado.
- **P5 - Important**: A interface deve apresentar opções federadas sem alterar o fluxo local existente.
- **P6 - Important**: Contas federadas novas não precisam de senha local nesta feature.
- **P7 - Important - Resolved by Decision 011**: Uma conta pode possuir identidades federadas de provedores diferentes.

## 4. Dependências Não Explicitadas

- **D1 - Critical - Resolved by Feature 002**: JWT/cookie HttpOnly e filtro de autenticação existentes.
- **D2 - Critical**: Aplicativos registrados no Microsoft Entra ID e Google Cloud.
- **D3 - Critical**: Client IDs, client secrets e redirect URIs configurados por ambiente.
- **D4 - Critical**: Validação de assinatura, issuer, audience, nonce, estado e token externo conforme protocolo.
- **D5 - Critical**: Modelagem de identidade federada no PostgreSQL.
- **D6 - Critical**: Regra segura de criação ou associação de conta por email.
- **D7 - Important**: Interface mínima de botões Microsoft e Google.
- **D8 - Important**: Mensagens públicas para consentimento negado, falha técnica e conflito de conta.

## 5. Riscos de Implementação

- **R1 - Critical**: Associar identidade por email não confirmado pode vincular contas diferentes.
- **R2 - Critical**: State, nonce ou callback não validados podem permitir ataques de redirecionamento e troca de contexto.
- **R3 - Critical**: Persistir apenas email externo pode criar duplicidade ou colisão entre provedores.
- **R4 - Critical**: Secret do provedor exposto ao frontend ou versionado pode comprometer autenticação.
- **R5 - Important**: Callback pode criar conta antes de confirmar sucesso completo da transação.
- **R6 - Important**: Mensagens públicas podem revelar se um email já possui conta.
- **R7 - Important**: Diferentes claims de email entre provedores podem produzir comportamento inconsistente.
- **R8 - Important**: Integração incompleta pode quebrar login local existente.

## 6. Itens Vagos ou Sujeitos a Interpretações Diferentes

- **V1 - Critical - Resolved by Decision 009**: Primeiro login federado sem conta elegível cria conta automaticamente.
- **V2 - Critical - Resolved by Decision 010 and Decision 011**: Email elegível associa automaticamente o provedor à conta local existente e permite múltiplos provedores por conta.
- **V3 - Critical - Resolved by Decision 013**: Email confirmado é representado por `email_verified=true` quando o provedor disponibiliza a claim.
- **V4 - Critical - Resolved by Decision 012**: Microsoft e Google usarão Authorization Code Flow com OIDC.
- **V5 - Important - Resolved by Decision 014**: Além de identificador e provedor, persistirá somente `account_id` e `created_at`; email e outras claims não precisam formar parte da tabela mínima.
- **V6 - Important**: Como desvincular provedores fica fora da feature.
- **V7 - Important**: Mensagens públicas não definidas na spec.

## 7. Questões de Developer Experience

- **DX1 - Critical - Resolved**: Interface deve preservar login local e adicionar opções federadas claramente separadas.
- **DX2 - Critical - Resolved**: Consentimento cancelado não deve alterar conta ou sessão.
- **DX3 - Important**: Usuário deve receber confirmação ou erro público compreensível após callback.
- **DX4 - Important**: Fluxo federado deve reutilizar a aplicação já autenticada do usuário quando aplicável.
- **DX5 - Optional**: Gerência de provedores pode aparecer em feature futura.

## Itens Postergáveis para Solutions

- **Critical**: D2-D6 devem definir registro externo, credenciais e modelagem após decisões de criação, associação, fluxo OIDC e persistência já resolvidas.
- **Important**: D7-D8, A14, DX1-DX4 e V5-V7 devem definir interface, estados públicos e claims mínimas.

## Recommendation

**Ready for Solutions**

O núcleo está definido: dois provedores externos, reutilização da sessão JWT, identidade composta por provedor e identificador externo e vinculação única por conta ativa. Os pontos restantes são criação/associação segura de conta, email confirmado, claims mínimas e contrato dos callbacks, que devem ser resolvidos na fase de Solutions sem antecipar MFA, outros provedores ou gestão avançada de vínculos.
