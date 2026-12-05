# Grill: Feature 003 - Family Foundation

**Feature Branch**: `spec/003-family-foundation`

**Status**: Ready for Solutions

**Base da análise**: `spec.md` atual e governança em `docs/ai-handbook.md`, `docs/project-constitution.md`, `docs/architecture-vision.md` e `docs/product-vision.md`.

## Decisões Confirmadas

- **Decision 001 - Critical**: A Feature 003 cria e consulta somente a primeira família associada ao usuário autenticado.
- **Decision 002 - Critical**: Uma conta pode estar associada a no máximo uma família nesta feature.
- **Decision 003 - Critical**: A criação exige o usuário autenticado pela identidade já criada na Feature 002.
- **Decision 004 - Critical**: O nome da família deve ter de 2 a 50 caracteres, sem considerar espaços externos antes da validação.
- **Decision 005 - Important**: O nome da família não precisa ser único; famílias são distintas pelo identificador técnico.
- **Decision 006 - Critical**: Não serão criados membros, convites, responsáveis, administradores, papéis ou compartilhamento nesta feature.
- **Decision 007 - Critical**: Não haverá edição, exclusão, troca ou associação a múltiplas famílias nesta feature.
- **Decision 008 - Critical**: Tentativas concorrentes pela mesma conta não podem criar duas famílias ou vínculos ambíguos.

## 1. Ambiguidades Identificadas

- **A1 - Critical - Resolved by Decision 001**: “Primeira família” significa uma única família atual por conta nesta fundação.
- **A2 - Critical - Resolved by Decision 002**: Não existe suporte a múltiplas famílias nesta feature.
- **A3 - Critical - Resolved by Decision 003**: Criação e consulta exigem o usuário autenticado da Feature 002.
- **A4 - Critical - Resolved by Decision 004**: A regra mínima de nome está definida como 2 a 50 caracteres.
- **A5 - Important - Resolved by Decision 005**: Dois nomes iguais são permitidos em famílias diferentes.
- **A6 - Critical - Resolved by Decision 006**: A feature não introduz membros, convites ou papéis.
- **A7 - Important**: O contrato HTTP concreto e os nomes dos endpoints precisam ser definidos em Solutions.
- **A8 - Important**: Os detalhes da modelagem relacional entre usuário, família e associação precisam ser definidos em Solutions sem antecipar membros.
- **A9 - Important**: A mensagem pública para usuário sem família pode ser definida em Solutions ou manter uma resposta explícita de inexistência sem dados internos.

## 2. Perguntas e Status das Respostas

- **Q1 - Critical - Resolved by Decision 003**: Quem pode criar ou consultar família? Somente pessoa autenticada pela Feature 002.
- **Q2 - Critical - Resolved by Decision 001 and Decision 002**: Uma conta pode criar várias famílias nesta feature? Não.
- **Q3 - Critical - Resolved by Decision 004**: Qual é o limite do nome da família? De 2 a 50 caracteres.
- **Q4 - Important - Resolved by Decision 005**: O nome da família precisa ser único? Não. O identificador técnico distingue famílias.
- **Q5 - Critical - Resolved by Decision 006 and Decision 007**: A feature inclui membros ou troca/gestão de família? Não.
- **Q6 - Critical - Resolved by Decision 008**: Como lidar com criação simultânea pela mesma conta? Deve existir somente uma família e um vínculo ativo.
- **Q7 - Important**: Qual contrato HTTP será usado para criação e consulta? Será resolvido em Solutions; não altera o escopo atual.
- **Q8 - Important**: Qual representação mínima da associação deve ser persistida? Será resolvida em Solutions sem criar entidade de membro.

## 3. Premissas Ocultas

- **P1 - Critical**: A Feature 002 fornece uma identidade autenticada válida que pode ser usada pela criação e consulta da família.
- **P2 - Critical**: A implementação pode persistir uma associação única entre usuário e família sem considerar usuários adicionais.
- **P3 - Important**: A interface mínima precisará distinguir família criada, família inexistente e usuário não autenticado.
- **P4 - Important - Resolved by Solutions**: O nome da família será normalizado removendo somente espaços externos por `trim()`; capitalização e espaços internos serão preservados.
- **P5 - Important**: A exclusão ou troca de família não é necessária nesta fundação.

## 4. Dependências Não Explicitadas

- **D1 - Critical - Resolved by Feature 002**: JWT válido e identidade mínima do usuário autenticado.
- **D2 - Critical**: Restrição de banco que garante no máximo uma família ativa por usuário e impede associações duplicadas.
- **D3 - Critical**: Transação que cria família e associação sem confirmar um vínculo parcial em caso de falha.
- **D4 - Important**: Contrato HTTP mínimo de criação e consulta.
- **D5 - Important**: Modelagem mínima que representa família e associação sem criar membro ou papel.

## 5. Riscos de Implementação

- **R1 - Critical - Resolved by Decision 008**: Criação concorrente pode gerar duas famílias ou vínculos duplicados.
- **R2 - Critical - Resolved by Decision 004**: Regras divergentes de nome podem produzir resultados incompatíveis entre frontend e backend.
- **R3 - Critical**: Falha parcial entre criação da família e associação pode deixar a família sem dono ou o usuário sem vínculo consistente.
- **R4 - Important - Resolved by Decision 005**: Restringir o nome como único poderia criar uma barreira não solicitada e conflito entre famílias independentes.
- **R5 - Important - Resolved by Decision 006**: Introduzir membros ou papéis nesta etapa anteciparia a Feature 004 e violaria a fundação pequena.
- **R6 - Important**: Uma API que retorna dados externos demais pode expor detalhes internos da conta ou da associação.

## 6. Itens Vagos ou Sujeitos a Interpretações Diferentes

- **V1 - Critical - Resolved by Decision 004**: “Nome válido” está definido como 2 a 50 caracteres.
- **V2 - Critical - Resolved by Decision 001 and Decision 002**: Uma conta cria somente uma família nesta feature.
- **V3 - Important - Resolved by Decision 005**: Nomes podem se repetir entre famílias.
- **V4 - Important - Resolved by Solutions**: Normalização é limitada a `trim()` externo; o texto não é convertido para lowercase e espaços internos são preservados.
- **V5 - Important**: O formato exato da resposta para usuário sem família não foi definido, mas deve informar a inexistência sem detalhes técnicos.

## 7. Questões de Developer Experience

- **DX1 - Critical - Resolved**: O usuário precisa de uma interface mínima para criar e consultar sua família.
- **DX2 - Critical - Resolved**: Uma pessoa não autenticada não pode usar as operações familiares.
- **DX3 - Important**: A interface deve distinguir claramente família criada, família inexistente e falha de validação do nome.
- **DX4 - Important**: A consulta da família deve ser simples e não exigir nenhuma configuração de membros nesta etapa.
- **DX5 - Optional**: A interface pode evoluir para múltiplas famílias apenas em features futuras.

## Itens Postergáveis para Solutions

- **Critical**: D2-D3 devem definir restrição única e operação transacional para família e associação.
- **Critical**: P1-P2 devem ser confirmadas pela solução de integração com JWT da Feature 002.
- **Important**: A7-A9, D4-D5 e P3-P4 devem detalhar contrato HTTP, modelagem mínima e estados observáveis sem ampliar o domínio.
- **Important**: V4-V5 e DX3-DX4 devem definir normalização básica e mensagens públicas sem antecipar membros ou perfis.

## Recommendation

**Ready for Solutions**

O núcleo da feature está definido: somente uma família por usuário, autenticação obrigatória, nome de 2 a 50 caracteres, nome não único e persistência de família e associação sem membros ou papéis. Os itens restantes são detalhes de contrato HTTP, restrição de banco, transação e modelagem mínima, que não bloqueiam Solutions.