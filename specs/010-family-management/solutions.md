# Solutions: Feature 010 - Family Management

**Feature Branch**: `spec/010-family-management`

**Status**: Draft

**Inputs**: `spec.md`, `grill.md` e questões Q1-Q5 resolvidas no Grill.

## Objetivo

Ampliar a administração da família atual com edição dos nomes da família e dos membros e designação opcional de responsável principal, preservando autenticação, isolamento e operações existentes.

## Decisões de Arquitetura

### 1. Identidade e isolamento

- Reutilizar o JWT existente e identificar a conta autenticada pelo mecanismo de segurança atual.
- Incluir `DELETE /families/me/primary-responsible` entre as rotas autenticadas: a configuração atual nega rotas não listadas. Manter a proteção das demais rotas existentes e novas.
- Localizar a família pelo vínculo da conta; nenhum identificador de família ou usuário enviado pelo cliente determina o acesso.
- Todas as consultas e alterações de membros devem incluir a família atual. Membro inexistente e membro de outra família recebem a mesma resposta pública, sem revelar dados externos.
- Usuário sem autenticação válida ou sem família não administra família ou membros. O fluxo existente de criação de família permanece disponível para a conta sem família.
- Responsável e responsável principal são dados do membro, não contas, papéis ou permissões.

### 2. Nomes e preservação dos dados

- Reutilizar as regras existentes das Features 003 e 004: remover apenas espaços externos, validar de 2 a 50 caracteres e preservar capitalização e espaços internos.
- Permitir nomes repetidos. As alterações identificam o registro pela família autenticada e, para membros, pelo identificador do membro.
- Atualizar apenas o nome solicitado; edição de membro preserva sua identidade, família, responsabilidade e designação principal.
- Cancelar a edição não envia alteração. Rejeições por nome inválido não modificam os dados.

### 3. Responsável principal e dados existentes

- Adicionar ao membro um indicador persistido de principal, inicialmente falso. O indicador não altera a responsabilidade existente.
- Um principal deve ser membro responsável da própria família; pode não haver principal e os demais membros podem continuar responsáveis.
- Ao selecionar outro principal, remover a designação anterior e marcar o novo sem desmarcar nenhum responsável. Remover apenas a designação mantém o membro responsável.
- Desmarcar a responsabilidade do principal ou removê-lo elimina a designação na mesma operação.
- Evoluir o esquema existente de forma idempotente para bancos novos e já inicializados: adicionar o indicador com valor padrão falso, sem escolher principal para famílias existentes.
- Aplicar restrição para impedir principal não responsável e índice único parcial por família para impedir mais de um principal. Como o indicador pertence ao registro do membro, um membro removido não deixa referência principal remanescente.
- A atualização do esquema deve preservar os dados existentes e poder ser executada novamente na inicialização; usar o mecanismo de `schema.sql` já configurado, sem introduzir ferramenta de migração.

### 4. Concorrência e atomicidade

- Seleção ou substituição de principal, remoção da designação, alteração de responsabilidade e remoção de membro devem executar em transações.
- Cada uma dessas operações deve primeiro bloquear a linha da família atual no PostgreSQL e manter o bloqueio até o fim da transação. Após o bloqueio, validar o membro e sua responsabilidade dentro da família antes de alterar dados.
- Na seleção, validar o destino antes de remover a designação anterior; depois limpar o principal anterior e marcar o novo na mesma transação. Uma rejeição ou falha reverte a operação inteira.
- Desmarcação de responsabilidade deve limpar o indicador principal na mesma alteração; remoção exclui o registro do membro na mesma transação. Outras operações da família seguem a mesma ordem de bloqueio.
- As restrições do banco complementam o bloqueio: mesmo em concorrência, não podem existir dois principais ou um principal não responsável. Erros de persistência não podem ser convertidos em sucesso.
- Edições de nome alteram somente a coluna de nome, sem sobrescrever responsabilidade ou principal com estado lido anteriormente.
- As demais operações de persistência exibidas na interface, inclusive criação de família e membro, também devem ter fronteira transacional que reverta a operação integralmente em falhas anteriores ao commit; a resposta de sucesso deve ocorrer após o commit.

### 5. Contratos da API

Reutilizar os endpoints existentes de criação e consulta de família e de criação, listagem, alteração de responsabilidade e remoção de membro. Em particular, `PATCH /families/me/members/{memberId}` continua aceitando `{ "responsible": true }` ou `{ "responsible": false }`, sem exigir novos campos.

Adicionar operações protegidas:

- `PATCH /families/me`: recebe `{ "name": "..." }` e retorna a família atual com identificador e nome.
- `PATCH /families/me/members/{memberId}/name`: recebe `{ "name": "..." }` e retorna o membro atualizado.
- `PUT /families/me/members/{memberId}/primary`: seleciona um membro responsável como principal e retorna a lista atualizada de membros.
- `DELETE /families/me/primary-responsible`: remove a designação principal, se houver, e retorna a lista atualizada de membros; não altera a responsabilidade.

As respostas de membro passam a incluir `id`, `name`, `responsible` e `primary`. A listagem apresenta `primary` para todos os membros, inclusive `false` quando não há principal. Os campos anteriores e as operações existentes permanecem disponíveis; o cliente deve atualizar a lista inteira após seleção ou remoção da designação, pois mais de um item pode ter seu indicador alterado.

- Nome inválido, identificador inválido ou membro não responsável são rejeitados sem alteração.
- Membro inexistente ou de outra família é rejeitado sem distinção pública; usuário sem família e usuário não autenticado seguem os estados públicos apropriados aos contratos existentes.
- Para as operações de persistência existentes e novas, respostas de rejeição confirmada devem ser reconhecíveis, distinguíveis de erro inesperado e enviadas somente quando a operação não foi efetivada. Adaptar os tratamentos existentes que convertam falhas inesperadas em rejeição de negócio; falhas inesperadas ou de infraestrutura não devem ser apresentadas como falha comprovada.
- Respostas de sucesso só são enviadas após a confirmação da transação; falhas de persistência devem ser expostas como erro, sem detalhes internos.

### 6. Interface e identificação dos membros

- Reutilizar o layout, campos, botões e mensagens da Feature 006. Oferecer edição e cancelamento para os nomes e controles explícitos de seleção, substituição e remoção do principal.
- Exibir o principal ou sua ausência, além dos estados existentes de família inexistente, lista vazia, carregamento, validação e falha de consulta.
- Associar cada controle ao identificador do membro e manter o alvo durante a edição ou remoção, sem depender de nome ou posição na lista.
- Quando nomes se repetirem, apresentar o identificador completo dos registros homônimos junto aos nomes e nos rótulos acessíveis das ações. Isso distingue registros, mas não permite inferir a identidade real de pessoas com dados iguais.
- Preservar os controles existentes de criação, consulta, responsabilidade e remoção, inclusive para membros que não são principais.

### 7. Resultado confirmado e desconhecido

- Para as operações de persistência apresentadas pela interface, distinguir três resultados: **sucesso confirmado**, **falha confirmada** e **resultado desconhecido**.
- Sucesso confirmado exige resposta de sucesso válida do contrato após a persistência; falha confirmada exige resposta reconhecível cujo contrato assegure que a operação não foi efetivada. Somente esses resultados permitem mensagens conclusivas.
- Perda de conexão, timeout, resposta de sucesso inválida ou incompleta e erro inesperado sem garantia de não efetivação são resultados desconhecidos. Não assumir que um erro de transporte ou uma resposta genérica de infraestrutura implica rollback.
- Ao ocorrer resultado desconhecido, informar a incerteza e consultar novamente os dados afetados. Se a consulta tiver sucesso, mostrar o estado observado como estado atual, sem declarar que ele prova o resultado da operação original; se falhar, manter a indicação de estado desconhecido.
- Uma consulta representa o estado no momento em que é realizada: a operação original ainda pode estar em processamento ou outra alteração pode ocorrer. Não repetir automaticamente uma mutação desconhecida nem apresentar lista vazia, família inexistente ou sucesso como substituto de falha de consulta.
- Se a autenticação tiver expirado, comunicar a necessidade de autenticação sem afirmar o resultado da operação anterior; a ausência de acesso não confirma falha de persistência.

### 8. Validação

- Seguir TDD: escrever testes, observar falha, implementar a menor solução e refatorar com os testes verdes.
- Testes unitários e de integração devem cobrir limites e normalização dos nomes, preservação dos dados, nomes repetidos, autenticação e isolamento entre famílias.
- Validar inicialização e reinicialização do esquema em banco existente com responsáveis, sem atribuição automática de principal e sem perda de dados.
- Validar seleção, substituição, remoção de designação, desmarcação e exclusão do principal, incluindo concorrência real entre operações e verificação dos invariantes no banco.
- Validar rollback sem alterações parciais e os três resultados da interface, incluindo resposta perdida após persistência e falha na consulta posterior, sem inferir o resultado original.
- Validar que as novas rotas exigem autenticação e que falhas inesperadas dos fluxos existentes não são classificadas como rejeições confirmadas.
- Playwright deve cobrir os fluxos de edição, responsável principal e preservação dos fluxos existentes, incluindo membros homônimos e estados de resultado relevante.
- A futura implementação deve executar os quality gates aplicáveis do AI Handbook; este documento não declara que esses gates já foram executados.

## Questões do Grill Atendidas

- **Q1**: Principal opcional, único por família, previamente responsável e sem permissões.
- **Q2**: Dados existentes recebem indicador falso, sem escolha automática.
- **Q3**: Edição de nome preserva identidade, família, responsabilidade e eventual designação principal.
- **Q4**: A interface distingue os três resultados e reconcilia o estado sem inferir o resultado original.
- **Q5**: Transações, bloqueio da família e restrições mantêm os invariantes também sob concorrência.

## Fora do Escopo

- Contas, credenciais, convites, papéis ou permissões para membros.
- Múltiplas famílias, troca ou exclusão de família.
- Data de nascimento, observações, calendário ou integrações externas.
- Novos serviços, ferramentas de migração ou arquitetura diferente da existente.
