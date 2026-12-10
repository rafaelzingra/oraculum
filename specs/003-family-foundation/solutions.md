# Solutions: Feature 003 - Family Foundation

**Feature Branch**: `spec/003-family-foundation`

**Status**: Draft

**Inputs**: `spec.md`, `grill.md` e Decisions 001-008 registradas no Grill.

## Objetivo

Definir a solução mínima para permitir que o usuário autenticado da Feature 002 crie sua primeira família, seja associado a ela e consulte o vínculo, sem introduzir membros, papéis, convites ou múltiplas famílias.

## Decisões de Arquitetura

### 1. Identidade do usuário

- O backend reutilizará o JWT existente da Feature 002 como fonte da identidade autenticada.
- O identificador do usuário será obtido do JWT já validado pelo filtro de segurança atual.
- Nenhuma sessão server-side adicional será criada para esta feature.
- A criação e a consulta serão protegidas pela autenticação existente.
- Um JWT ausente, inválido ou expirado continuará impedindo o acesso aos endpoints familiares.

### 2. Modelagem mínima

- Será criada uma entidade persistida `Family` com:
  - Identificador técnico.
  - Nome da família.
  - Data de criação.
- Será criada uma associação mínima `UserFamily` com:
  - Identificador técnico opcional ou composto pela combinação de usuário e família.
  - Identificador do usuário.
  - Identificador da família.
  - Data de associação.
- A associação não representará membro, responsável, administrador ou papel.
- Nesta feature, o usuário associado à família não recebe propriedades adicionais além do vínculo mínimo.
- A tabela de associação terá restrição única em `user_id` para garantir no máximo uma família por usuário.
- Os nomes das famílias não terão restrição única no banco.

### 3. Regra do nome

- O nome deverá ter de 2 a 50 caracteres após remover espaços externos.
- O nome será normalizado somente removendo espaços externos por `trim()`. O texto não será convertido para lowercase e espaços internos não serão removidos.
- Espacos internos não serão removidos.
- O nome não será tratado como identificador único.
- O identificador técnico distingue famílias com nomes iguais.
- O nome vazio, composto apenas por espaços ou fora dos limites será rejeitado antes da persistência.

### 4. Persistência e transação

- O PostgreSQL existente da Feature 002 armazenará famílias e associações.
- A criação da família e da associação será executada em uma única transação.
- A transação reverterá completamente a criação em caso de falha ao inserir família ou associação.
- A verificação inicial de existência não substitui a restrição única no banco.
- Uma tentativa concorrente pela mesma conta deverá resultar em somente uma família criada e somente um vínculo persistido.
- Em conflito de unicidade, o backend responderá sem confirmar uma segunda família.

### 5. Contrato mínimo da API

- **POST /families**: cria a primeira família do usuário autenticado.
- **GET /families/me**: consulta a família associada ao usuário autenticado.
- Ambos os endpoints exigirão JWT válido entregue pelo mecanismo existente da Feature 002.
- Nenhum endpoint criará membros, convites, papéis ou compartilhará família.
- Nenhum endpoint permitirá editar, excluir, trocar ou consultar várias famílias.

#### Resposta de criação

- Entrada mínima: nome da família.
- Sucesso: identifica a família criada e o vínculo associado.
- Nome inválido: rejeita sem persistir família ou vínculo.
- Usuário já associado: rejeita sem alterar a família existente.
- Usuário não autenticado: rejeita por autenticação.
- Falha de banco: não confirma criação ou associação.

#### Resposta de consulta

- Usuário autenticado com família: retorna identificador e nome da família.
- Usuário autenticado sem família: retorna uma resposta explícita de inexistência.
- Usuário não autenticado: rejeita por autenticação.
- Não serão expostos detalhes internos de tabelas, relações ou dependências.

### 6. Interface mínima

- O frontend disponibilizará um formulário mínimo para informar o nome da família.
- Após autenticação válida, a interface consultará a família atual do usuário.
- O estado da interface distinguirá:
  - Família criada e associada.
  - Usuário sem família.
  - Nome inválido.
  - Usuário não autenticado.
  - Falha temporária da API.
- Não haverá telas para membros, convites, responsáveis, papéis ou múltiplas famílias.
- O frontend reutilizará o proxy `/families` já configurado no Vite ou uma rota equivalente definida sem introduzir novo serviço externo.
- O frontend não calculará regras de associação; receberá o estado definido pela API.

### 7. Segurança

- Todas as operações familiares dependerão do mecanismo JWT existente.
- O backend obterá o identificador do usuário diretamente da identidade autenticada, não de dados enviados pelo cliente.
- O usuário não poderá criar ou consultar família usando o identificador de outra pessoa.
- Mensagens públicas não revelarão dados internos do banco.
- A API não aceitará campos de proprietário, membro ou papel nesta feature.

### 8. Fluxo da solução

1. O usuário autentica pela Feature 002.
2. A interface consulta `GET /families/me`.
3. Se não existir família, a interface apresenta a criação mínima.
4. O usuário informa o nome da família.
5. O backend valida autenticação e nome.
6. O backend inicia uma transação.
7. O backend cria a família e a associação entre a família e o identificador autenticado.
8. O banco garante que o usuário não possua outra associação ativa.
9. A transação é confirmada somente após a família e o vínculo serem persistidos.
10. Consultas futuras retornam a família associada ao usuário autenticado.

## Decisões do Grill Atendidas

- **Decision 001**: Somente a primeira família atual do usuário será criada e consultada.
- **Decision 002**: Uma conta terá no máximo uma família nesta feature.
- **Decision 003**: O usuário será identificado pelo JWT existente da Feature 002.
- **Decision 004**: O nome terá de 2 a 50 caracteres após remover espaços externos.
- **Decision 005**: O nome não precisa ser único.
- **Decision 006**: Não haverá membros, convites, responsáveis ou papéis.
- **Decision 007**: Não haverá edição, exclusão, troca ou múltiplas famílias.
- **Decision 008**: Banco e transação impedem criação concorrente duplicada.
- **A7-A9, D4-D5 e DX3-DX4**: Contrato, modelagem e estados públicos foram limitados à criação e consulta da primeira família.

## Riscos Aceitos

- Cada conta terá somente uma família nesta etapa.
- Não haverá modelo de membro, autorização por papel ou compartilhamento.
- O nome da família poderá se repetir entre famílias diferentes.
- Falhas após criar a família, mas antes do vínculo, serão revertidas pela transação.
- Não haverá edição ou exclusão de família nesta feature.
- A interface dependerá da identidade já emitida pela Feature 002.

## Estrutura Esperada

A solução poderá ser organizada sem criar módulos prematuros:

- Backend: entidades mínima de família e associação, repository mínimo, serviço transacional e controller protegido pelo JWT existente.
- Frontend: serviço mínimo de família e interface para criar e consultar a primeira família.
- Banco: tabela de família e tabela de associação com restrição única por usuário.
- Compose: reutilização dos três serviços existentes, sem novos containers ou integrações externas.

## Fora do Escopo

- Membros da família.
- Convites.
- Responsável ou administrador.
- Papéis e permissões.
- Múltiplas famílias por usuário.
- Troca ou edição de família.
- Exclusão de família.
- Compartilhamento público.
- Calendário, compras, despensa ou inteligência.
- Integrações Google ou Microsoft.
- Gestão de conta da Feature 002.
