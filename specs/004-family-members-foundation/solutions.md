# Solutions: Feature 004 - Family Members Foundation

**Feature Branch**: `spec/004-family-members-foundation`

**Status**: Draft

**Inputs**: `spec.md`, `grill.md` e Decisions 001-008 registradas no Grill.

## Objetivo

Definir a solução mínima para permitir que o usuário autenticado da Feature 002 gerencie os membros da família associada pela Feature 003, sem criar contas autenticadas, convites, roles ou permissões.

## Decisões de Arquitetura

### 1. Identidade e isolamento

- O backend reutilizará o JWT existente da Feature 002 como fonte da identidade autenticada.
- O identificador do usuário será obtido do `Authentication` já validado pelo filtro de segurança.
- A família atual será localizada pela associação `user_family` da Feature 003.
- Todas as operações de membros obterão a família pelo usuário autenticado, nunca por `family_id` enviado pelo cliente.
- Um JWT ausente, inválido ou expirado impedirá o acesso aos endpoints de membros.
- Um membro só poderá ser consultado, alterado ou removido se estiver associado à família atual do usuário autenticado.

### 2. Modelagem mínima

- Será criada uma entidade persistida `FamilyMember` com:
  - Identificador técnico UUID.
  - Identificador da família.
  - Nome do membro.
  - Responsável booleano.
  - Data de criação.
- O membro não terá usuário, email, senha, convite, role ou propriedade de conta.
- O relacionamento será persistido diretamente por `family_member.family_id` com referência a `family.id`.
- O nome não será único no banco. O identificador técnico distingue membros com nomes iguais.
- Nenhum campo de perfil completo ou relacionamento familiar será criado nesta feature.

### 3. Nome do membro

- O nome deverá ter de 2 a 50 caracteres após remover espaços externos.
- O nome será normalizado somente removendo espaços externos por `trim()`.
- Capitalização e espaços internos serão preservados.
- Nome vazio, composto apenas por espaços, ausente, com menos de 2 caracteres ou com mais de 50 caracteres será rejeitado.
- Nomes iguais serão permitidos dentro da mesma família; o identificador técnico distingue os membros.

### 4. Responsabilidade

- `responsible` será um booleano persistido no membro e terá valor padrão `false` na criação.
- A responsabilidade não concede permissões nem representa role administrativo.
- Mais de um membro pode ser responsável na mesma família.
- Marcar responsável define `responsible = true`.
- Desmarcar responsável define `responsible = false`.
- Remover o membro remove também o estado de responsabilidade persistido junto dele.

### 5. Persistência

- PostgreSQL armazenará os membros da família.
- `family_member.family_id` referenciará `family.id`.
- A exclusão ou mudança de família não ocorrerá nesta feature.
- Operações sobre o membro deverão validar no banco ou no repository que `member.family_id` corresponde à família localizada pelo usuário autenticado.
- Falhas de insert, update ou delete não confirmarão sucesso inexistente.
- Remoção será direta: o registro do membro será excluído, sem histórico ou soft delete.

### 6. Contrato mínimo da API

Os endpoints serão protegidos pelo mecanismo JWT existente:

- **POST /families/me/members**: adiciona membro à família atual.
- **GET /families/me/members**: lista membros da família atual.
- **PATCH /families/me/members/{memberId}**: altera o estado mínimo do membro.
- **DELETE /families/me/members/{memberId}**: remove o membro da família atual.

Nenhum endpoint aceitará `familyId`, `userId`, `role`, `permission` ou dados de conta de membro.

#### Resposta de criação

- Entrada mínima: `name`.
- Sucesso: identifica o membro criado e retorna `id`, `name` e `responsible`.
- Nome inválido: rejeita sem persistir membro.
- Usuário sem família: rejeita sem alterar dados.
- Usuário não autenticado: rejeita por autenticação.

#### Resposta de consulta

- Família com membros: retorna uma lista pública mínima.
- Família sem membros: retorna uma lista vazia explícita.
- Usuário sem família: rejeita por ausência de família associada.
- Usuário não autenticado: rejeita por autenticação.

#### Resposta de atualização

- Entrada mínima: `responsible` booleano.
- Sucesso: retorna `id`, `name` e `responsible` atualizados.
- Membro inexistente ou de outra família: rejeita sem alterar dados.
- Valor ausente ou não booleano: rejeita sem alterar dados.

#### Resposta de remoção

- Sucesso: remove diretamente o membro da família atual.
- Membro inexistente ou de outra família: rejeita sem alteração.
- Usuário sem família ou não autenticado: rejeita.

### 7. Interface mínima

- A interface consultará `GET /families/me/members` após autenticação válida.
- A interface permitirá informar o nome e adicionar membro.
- A interface exibirá os membros da família em uma lista mínima.
- Cada membro exibirá um controle binário para responsável e uma ação explícita de remoção.
- Estados observáveis:
  - Família inexistente.
  - Lista vazia.
  - Lista com membros.
  - Nome inválido.
  - Usuário não autenticado.
  - Membro inexistente ou de outra família.
  - Falha temporária da API.
- O frontend não calculará isolamento de família, unicidade ou responsabilidade; receberá o estado da API.
- O frontend reutilizará o proxy existente do Vite e não introduzirá serviço externo.

### 8. Segurança

- Todas as operações dependerão do JWT existente da Feature 002.
- O backend localizará a família pelo identificador do usuário autenticado.
- O backend nunca confiará em `familyId`, `userId` ou proprietário enviado pelo cliente.
- Atualização e remoção deverão confirmar que o membro pertence à família atual antes da alteração.
- Mensagens públicas não revelarão detalhes internos de tabelas ou dependências.
- Nenhum endpoint aceitará convite, credencial, login, role ou permissão de membro.

### 9. Fluxo da solução

1. O usuário autentica pela Feature 002.
2. A interface consulta a família atual pela Feature 003.
3. Se não houver família, a interface não permite operações de membros.
4. A interface consulta `GET /families/me/members`.
5. O backend obtém o usuário do JWT e localiza sua família.
6. Operações de criação, consulta, atualização e remoção usam essa família como limite.
7. Nome é normalizado por `trim()` e validado antes da persistência.
8. O responsável é persistido como booleano `responsible`.
9. Atualização e remoção são rejeitadas se o membro não pertencer à família atual.
10. O banco confirma somente a alteração efetivamente persistida.

## Decisões do Grill Atendidas

- **Decision 001**: Operações serão limitadas aos membros da família atual.
- **Decision 002**: JWT autenticado identifica o usuário que pode operar sua família.
- **Decision 003**: Membros não terão conta autenticada.
- **Decision 004**: Dados mínimos serão `name` e `responsible` além do identificador técnico.
- **Decision 005**: Responsável é booleano de informação mínima, não autorização.
- **Decision 006**: Convites, login de membro e múltiplas famílias ficam fora.
- **Decision 007**: Remoção será direta.
- **Decision 008**: Isolamento será assegurado pela família localizada no JWT e pelas operações condicionadas ao `family_id`.
- **A8-A12**: Nome, repetição, responsáveis, contrato e modelagem foram definidos nesta solução.

## Riscos Aceitos

- Mais de um membro pode ser responsável.
- Nomes de membros podem se repetir na mesma família.
- Remoção não mantém histórico ou soft delete.
- Não haverá perfil completo, convite ou conta individual.
- Não haverá papel ou autorização derivada do estado responsável.
- A Feature 003 continua sendo o ponto de origem da família atual.

## Estrutura Esperada

A solução poderá ser organizada sem criar módulos prematuros:

- Backend: entidade `FamilyMember`, DTO mínimo, repository mínimo, service e controller protegido pelo JWT existente.
- Frontend: tipos e serviço mínimos de membros e interface integrada à família atual.
- Banco: tabela `family_member` com referência obrigatória à família.
- Compose: reutilização dos três serviços existentes, sem novos containers.

## Fora do Escopo

- Contas de login para membros.
- Convites por email ou link.
- Perfil completo de membro.
- Role ou autorização por responsável.
- Múltiplas famílias por usuário.
- Troca ou edição da família.
- Compartilhamento público.
- Integrações externas.
- Calendário, compras, despensa ou inteligência.
