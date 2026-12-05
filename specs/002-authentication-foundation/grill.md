# Grill: Feature 002 - Authentication Foundation

**Feature Branch**: `spec/002-authentication-foundation`

**Status**: Ready for Solutions

**Base da análise**: `spec.md` atual e governança em `docs/ai-handbook.md`, `docs/workflow.md`, `docs/project-constitution.md` e `docs/architecture-vision.md`.

## Decisões Confirmadas

- **Decision 001 - Critical**: A Feature 002 utiliza registro e login por email e senha como único meio de autenticação.
- **Decision 002 - Critical**: Credenciais devem ser persistidas com hash seguro e nunca em texto puro.
- **Decision 003 - Critical**: A autenticação bem-sucedida emite JWT com validade de 4 horas.
- **Decision 004 - Critical**: O JWT deve ser armazenado pela interface em cookie HttpOnly.
- **Decision 005 - Critical**: Não existe logout server-side stateful. O sistema DEVE fornecer uma operação técnica que expire o cookie JWT no navegador sem revogar ou invalidar JWTs emitidos.
- **Decision 006 - Critical**: Senhas válidas devem possuir no mínimo 8 caracteres, incluindo pelo menos uma letra maiúscula, um número e um símbolo.
- **Decision 007 - Critical**: Falhas de login não podem indicar se o email existe ou se a senha está incorreta.
- **Decision 008 - Important**: A feature não cria família, membros, perfis, papéis, refresh tokens, recuperação de senha ou integrações externas.

## 1. Ambiguidades Identificadas

- **A1 - Critical - Resolved by Decision 001**: O meio de autenticação está limitado a email e senha.
- **A2 - Critical - Resolved by Decision 002**: A forma de armazenamento das credenciais foi definida como hash seguro.
- **A3 - Critical - Resolved by Decision 003**: JWT emitido por login válido expira após 4 horas.
- **A4 - Critical - Resolved by Decision 004**: O cookie JWT deve usar a proteção HttpOnly.
- **A5 - Critical - Resolved by Decision 005**: O encerramento do acesso é local e não invalida tokens antigos no backend.
- **A6 - Critical - Resolved by Decision 006**: O conjunto mínimo de regras de senha está definido.
- **A7 - Important**: Quais operações concretas, além da rota protegida demonstrativa desta fundação, serão necessárias antes das features futuras não está determinado nesta feature.
- **A8 - Important**: O formato da resposta de registro e login pode ser detalhado em Solutions sem alterar os critérios de produto.
- **A9 - Important**: A forma exata de expor os erros de validação ao frontend pode ser definida na etapa de arquitetura e integração da API.

## 2. Perguntas e Status das Respostas

- **Q1 - Critical - Resolved by Decision 001**: Qual é o meio de autenticação desta feature? Email e senha.
- **Q2 - Critical - Resolved by Decision 002**: Como a senha será armazenada? Com hash seguro e nunca em texto puro.
- **Q3 - Critical - Resolved by Decision 003**: Qual é a validade do JWT? 4 horas.
- **Q4 - Critical - Resolved by Decision 004**: Onde o JWT será armazenado no cliente? Em cookie HttpOnly.
- **Q5 - Critical - Resolved by Decision 005**: Existe logout server-side stateful ou revogação de token? Não. O sistema DEVE fornecer uma operação técnica que expire o cookie no navegador sem revogar JWTs emitidos.
- **Q6 - Critical - Resolved by Decision 006**: Qual regra mínima valida uma senha? Pelo menos 8 caracteres, uma maiúscula, um número e um símbolo.
- **Q7 - Critical - Resolved by Decision 007**: A falha de login identifica o motivo específico? Não. Email inexistente e senha incorreta retornam resultado consistente.
- **Q8 - Important**: Como deve ser exposto o identificador do usuário para futuras integrações sem introduzir perfis ou papéis? Resta para Solutions definir o mínimo necessário ao JWT e às APIs protegidas sem antecipar relações futuras.

## 3. Premissas Ocultas

- **P1 - Critical**: A feature pressupõe que cookie HttpOnly pode ser aceito pelo frontend React, pelo backend Spring Boot e pelo ambiente local de Docker Compose.
- **P2 - Critical**: A feature pressupõe que o navegador expira o cookie JWT por instrução técnica do servidor, sem manter estado server-side ou revogar o token.
- **P3 - Important**: A spec pressupõe que uma rota protegida demonstrativa pode validar o JWT sem estar vinculada a família, perfil ou outro domínio futuro.
- **P4 - Important - Resolved**: O email será normalizado com `trim()` seguido de lowercase; espaços internos não serão removidos.
- **P5 - Important**: A feature não presume infraestrutura externa; autenticação é implementada dentro do backend e PostgreSQL existentes.

## 4. Dependências Não Explicitadas

- **D1 - Critical - Resolved by Feature 001**: Frontend, backend e PostgreSQL já devem estar disponíveis pelo ambiente local concluído.
- **D2 - Critical**: Configuração segura de cookie, incluindo atributos adequados ao ambiente local e à publicação futura, deve ser refinada em Solutions.
- **D3 - Critical**: Chaves e parâmetros necessários à emissão e validação do JWT não estão definidos na spec e devem ser definidos sem antecipar infraestrutura externa.
- **D4 - Important**: Contrato HTTP concreto de registro, login e acesso protegido precisa ser definido em Solutions.
- **D5 - Important**: A persistência específica do usuário pode reutilizar PostgreSQL, mas precisa de uma modelagem mínima em Solutions.

## 5. Riscos de Implementação

- **R1 - Critical - Resolved by Decision 002**: Hash inseguro ou armazenamento em texto puro seria incompatível com a feature.
- **R2 - Critical - Resolved by Decision 003 and Decision 005**: Sem duração e operação técnica de expiração definidas, poderiam surgir sessões indefinidas ou comportamento parecido com logout server-side. A duração de 4 horas limita o impacto de vazamento; a expiração remove apenas o cookie local.
- **R3 - Critical**: Configuração incorreta de cookie pode impedir o funcionamento local ou expor a credencial em ambientes incompatíveis.
- **R4 - Important - Resolved by Decision 007**: Respostas distintas para email inexistente e senha incorreta podem facilitar enumeração de contas.
- **R5 - Important**: Regras mínimas de senha novas ou não documentadas podem produzir expectativas divergentes no frontend e no backend.
- **R6 - Important**: Rotas protegidas sem identificação clara do mínimo necessário podem antecipar perfis, famílias ou papéis.

## 6. Itens Vagos ou Sujeitos a Interpretações Diferentes

- **V1 - Critical - Resolved by Decision 006**: Complexidade da senha está definida pela combinação de tamanho e classes de caracteres.
- **V2 - Critical - Resolved by Decision 003**: A expiração do JWT está definida em 4 horas.
- **V3 - Critical - Resolved by Decision 004 and Decision 005**: A credencial é armazenada em cookie HttpOnly e pode ser expirada por operação técnica; não existe revogação ou logout server-side stateful.
- **V4 - Important**: O nome e o formato da rota protegida demonstrativa não precisam ser definidos na especificação.
- **V5 - Important - Resolved**: O email será normalizado com `trim()` seguido de lowercase; a unicidade usa o valor normalizado.

## 7. Questões de Developer Experience

- **DX1 - Critical - Resolved**: A pessoa usuária encontra interface mínima para registro e login.
- **DX2 - Critical - Resolved**: As mensagens de credencial inválida são consistentes para não revelar se o email existe.
- **DX3 - Important**: O frontend precisa informar claramente que um JWT expirado ou descartado exige novo login.
- **DX4 - Important**: A interface deve indicar falhas de registro sem expor detalhes técnicos ou dados de persistência.
- **DX5 - Optional**: A experiência pode ser ampliada apenas em soluções futuras; esta feature não exige telas de perfil ou gestão de conta.

## Itens Postergáveis para Solutions

- **Critical**: D2-D3 devem definir configuração segura do cookie, emissão e validação do JWT sem criar logout server-side stateful.
- **Critical**: P1-P2 devem ser confirmadas pela solução de integração entre cookie HttpOnly, React e Spring Boot.
- **Important**: D4-D5 devem definir contrato HTTP mínimo e modelagem mínima de usuário.
- **Important**: A7-A9 devem ser refinadas sem expandir o domínio da feature.
- **Important**: DX3-DX4 devem definir estados observáveis de falha no frontend sem revelar dados sensíveis.

## Recommendation

**Ready for Solutions**

As decisões críticas de meio de autenticação, armazenamento seguro da senha, duração do JWT, cookie HttpOnly, descarte local sem revogação e política mínima de senha estão resolvidas. Os itens restantes são detalhes de integração, contrato HTTP e modelagem mínima e não alteram o escopo do produto. Esta recomendação indica prontidão para Solutions, não autorização para implementação antes da aprovação dos demais artefatos SDD.