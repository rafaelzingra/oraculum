# Solutions: Feature 012 - Shopping List Foundation

**Feature Branch**: `spec/012-shopping-list-foundation`

**Status**: Draft

**Inputs**: `spec.md`, `grill.md` e questões Q1-Q6 resolvidas no Grill.

## Objetivo

Permitir que uma família autenticada mantenha uma única lista compartilhada com produtos do catálogo próprio, controle os status necessário e concluído e remova itens sem criar compras ou movimentar a despensa.

## Decisões de Arquitetura

### 1. Identidade e isolamento

- Reutilizar o JWT em cookie HttpOnly e o mecanismo de segurança existente para identificar a conta autenticada.
- Localizar a família pelo vínculo da conta atual, reutilizando o mecanismo já adotado pelas Features 003 e posteriores.
- Não aceitar identificadores de família enviados pela pessoa cliente para determinar propriedade ou acesso.
- Toda consulta e mutação deve resolver primeiro a família atual e restringir produto, item e resultado a essa família.
- Uma conta sem família não pode consultar ou alterar a lista e mantém o fluxo existente de criação de família.
- Tentativas de usar produto ou item de outra família devem receber rejeição pública sem divulgar o registro externo.

### 2. Persistência da lista

- Criar uma tabela de itens da lista no PostgreSQL com identificador próprio, referência obrigatória à família e referência obrigatória ao produto da família.
- Persistir um status único por item com os valores `necessary` e `completed`, correspondentes aos estados necessário e concluído da interface.
- Não criar uma entidade separada de lista: uma família possui implicitamente uma única coleção formada pelos seus itens.
- Criar índices e uma restrição única que mantenham no máximo um item ativo para cada par família-produto.
- A chave estrangeira do produto deve garantir que o item referencie o catálogo da família. A consistência da família do produto deve ser validada no backend e complementada pela estrutura persistida.
- Remoção exclui apenas o item da lista. Não alterar o catálogo, criar histórico ou movimentar a despensa.
- Evoluir `schema.sql` de forma idempotente para bancos novos e existentes, sem alterar dados familiares ou criar uma ferramenta de migração.

### 3. Concorrência e atomicidade

- Adicionar um item deve validar o produto na família atual e executá-la em transação.
- A restrição única por família e produto evita duplicatas mesmo quando inclusões concorrentes atingem o mesmo produto.
- Uma inclusão concorrente rejeitada por duplicidade não deve alterar ou substituir o item existente.
- Alteração de status e remoção devem localizar o item pela identidade persistida e pela família atual na mesma transação.
- Uma operação que não encontrar o item ou encontrar um item de outra família deve manter o estado público existente sem retornar dados externos.
- Respostas de sucesso só devem ser emitidas após o commit. Falhas anteriores ao commit não podem deixar status ou registro parcialmente alterado.
- Atualizações simultâneas do mesmo item devem preservar um único status final válido. Ordenar a aplicação pela persistência e não depender da ordem dos resultados recebidos pela interface.

### 4. Contrato mínimo da API

Reutilizar as rotas de família já protegidas e adicionar operações autenticadas sob `/families/me/shopping-list`:

- `GET /families/me/shopping-list`: retorna os itens da família atual com `id`, `productId`, dados mínimos do produto e `status`.
- `POST /families/me/shopping-list/items`: recebe apenas `{ "productId": "..." }` e cria ou confirma o item necessário.
- `PATCH /families/me/shopping-list/items/{itemId}/status`: recebe `{ "status": "necessary" }` ou `{ "status": "completed" }` e retorna o item atualizado.
- `DELETE /families/me/shopping-list/items/{itemId}`: remove o item e retorna a lista atualizada ou uma confirmação reconhecível.

Os contratos devem reutilizar o formato público de erro já adotado pelo backend:

- Produto inexistente, produto de outra família e corpo inválido são rejeitados sem alteração.
- Item inexistente ou de outra família recebe uma resposta pública indistinta para o registro externo.
- Conta sem família e autenticação ausente ou inválida seguem os estados apropriados já existentes.
- Duplicidade confirmada não cria um novo item e não é apresentada como alteração parcial.
- Campos adicionais e identificadores de família enviados pela pessoa cliente são rejeitados.
- Falhas inesperadas e de infraestrutura não são convertidas em rejeições de negócio nem expõem detalhes internos.

### 5. Interface e identificação

- Reutilizar o layout e os componentes da Feature 006 e os padrões existentes de catálogo da Feature 011.
- Adicionar uma visualização da lista da família com seleção de produto, inclusão, alteração de status e remoção.
- Ao adicionar, oferecer somente produtos existentes no catálogo da família atual. Não permitir digitação livre de novos itens nesta feature.
- Identificar a ação pelo `itemId` persistido e não pelo nome ou pela posição do produto. Isso é necessário porque o catálogo permite nomes repetidos.
- Mostrar o nome e os dados mínimos necessários do produto junto ao status necessário ou concluído.
- Distinguir carregamento, lista vazia, família ausente, erro de consulta, dados inválidos e operações pendentes.
- Uma falha de consulta deve permanecer identificada como falha e nunca ser apresentada como lista vazia.
- Cancelar uma inclusão antes da confirmação não envia alteração.
- A inclusão pode ser desativada durante uma operação pendente para evitar sobreposição e envio duplicado.

### 6. Estados de resultado e recuperação

- A interface deve distinguir três resultados: sucesso confirmado, rejeição confirmada e resultado desconhecido.
- Sucesso confirmado exige persistência confirmada e resposta válida contendo o identificador e estado final esperado.
- Rejeição confirmada exige uma resposta reconhecível cuja semântica assegure que a operação não foi efetivada.
- Timeout, perda de conexão, resposta incompleta ou inválida e erro inesperado sem garantia de não efetivação são resultados desconhecidos.
- Após resultado desconhecido, informar a incerteza e consultar novamente a lista sem repetir automaticamente a operação anterior.
- Se a consulta tiver sucesso, apresentar o estado observado sem afirmar que prova o resultado da operação original.
- Se a consulta falhar, manter a indicação de estado desconhecido e não apresentá-la como lista vazia.
- Quando a autenticação expirar, solicitar nova autenticação sem inferir o resultado anterior.
- Respostas atrasadas não podem sobrescrever visualmente uma alteração posterior já confirmada. Atualizações da interface devem respeitar a operação ou consulta mais recente.

### 7. Validação

- Criar testes automatizados adequados ao comportamento implementado, cobrindo validação de produto, status, família, duplicidade e rejeição de identificadores externos.
- Testes de integração com PostgreSQL isolado devem validar banco novo e existente, isolamento entre famílias, unicidade família-produto, inclusão, alternância de status, remoção e rollback.
- Testes de integração devem verificar operações concorrentes da mesma família sem criar dois itens para o mesmo produto ou deixar estados inválidos.
- Playwright deve cobrir inclusão, cancelamento, consulta vazia, consulta com itens necessários e concluídos, remoção, falha de consulta, resultado desconhecido e expiração da autenticação.
- Os cenários do frontend devem verificar que nomes repetidos no catálogo não associam a ação ao produto errado e que respostas atrasadas não produzem estado visual incorreto.
- Executar os quality gates aplicáveis do AI Handbook em ambiente isolado. Este documento não declara que os gates já foram executados.

## Questões do Grill Atendidas

- **Q1**: Um produto possui no máximo um item na lista da família; alternância de status reutiliza o mesmo registro.
- **Q2**: Concluir muda somente o status da lista e não gera compra, despensa ou histórico.
- **Q3**: Quantidade não pertence à feature; a unidade continua como propriedade do produto de catálogo.
- **Q4**: Família atual deriva da autenticação e produto/item são validados dentro dessa família.
- **Q5**: Resultado desconhecido é reconciliado por consulta, sem repetição automática ou conclusão indevida.
- **Q6**: Lista vazia é estado distinto de falha de consulta.

## Fora do Escopo

- Quantidade adquirida, preço, mercado, data de compra e histórico de compras.
- Movimentação da despensa e integração com estoque.
- Registro manual de compra ou criação de compra a partir de item concluído.
- Catálogo, edição ou exclusão de produtos.
- Múltiplas listas, listas pessoais, compartilhamento público e reordenação.
- Integrações externas, receitas, assistentes e inteligência de consumo.
