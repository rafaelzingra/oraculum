# Solutions: Feature 011 - Product Catalog Foundation

**Feature Branch**: `spec/011-product-catalog-foundation`

**Status**: Draft

**Inputs**: `spec.md`, `grill.md` e questões Q1-Q5 resolvidas no Grill.

## Objetivo

Permitir o cadastro e a consulta de produtos da família atual com nome, categoria em texto e unidade de medida, sem introduzir edição, exclusão ou funcionalidades de compras e estoque.

## Decisões de Arquitetura

### 1. Identidade e isolamento

- Reutilizar o JWT em cookie HttpOnly e a identidade autenticada pelo mecanismo de segurança existente. Não criar outra sessão ou autenticação.
- Localizar a família pelo vínculo da conta autenticada, reutilizando a consulta existente. Usuário sem família não pode consultar nem cadastrar produtos e mantém o fluxo existente de criação de família.
- Restringir toda consulta e inserção à família identificada no backend. Não aceitar um identificador de família ou usuário fornecido pelo cliente como proprietário do produto.
- O contrato de criação aceita somente os campos de produto definidos nesta solução. Campos adicionais, inclusive identificadores de família ou usuário, são rejeitados sem criar produto; isso também impede uma tentativa de cadastro para outra família de ser silenciosamente interpretada como cadastro na família atual.
- Proteger explicitamente a nova rota na configuração de segurança existente, que nega rotas não listadas. Manter as demais rotas e permissões.

### 2. Produto e persistência

- Criar uma tabela de produtos no PostgreSQL com identificador UUID, referência obrigatória à família, nome, categoria e unidade. Usar chave primária e chave estrangeira para a família.
- Persistir a categoria como texto no produto, sem tabela, entidade ou catálogo independente. Não agrupar, deduplicar, selecionar categorias existentes ou normalizar seu texto além da remoção de espaços externos.
- Usar os valores `unidade`, `grama`, `quilograma`, `mililitro` e `litro` para a unidade, com validação no backend e restrição no banco. Não criar tabela de unidades nem conversões.
- Validar nome e categoria de 2 a 50 caracteres após remover espaços externos, preservando espaços internos e capitalização. Frontend e backend devem aplicar regras equivalentes; o backend é responsável pela validação definitiva.
- Não criar restrição de unicidade para nome, categoria, unidade ou sua combinação. Cada cadastro recebe identificador próprio, inclusive quando todos os dados informados são iguais.
- Evoluir `schema.sql` de forma idempotente para bancos novos e existentes, sem alterar dados familiares existentes ou introduzir ferramenta de migração. O banco também deve exigir campos obrigatórios e respeitar os limites de texto.
- Executar a criação em transação. Não retornar sucesso antes da confirmação da persistência; rejeições e falhas anteriores ao commit não podem deixar registro parcial.

### 3. Contrato mínimo da API

Adicionar rotas autenticadas sob `/families/me/products`, reutilizando o proxy `/families` existente:

- `POST /families/me/products`: recebe somente `{ "name": "...", "category": "...", "unit": "unidade" }` e retorna `201` com `id`, `name`, `category` e `unit` do produto confirmado.
- `GET /families/me/products`: retorna a lista dos produtos da família atual com os mesmos campos; uma família sem produtos recebe lista vazia.

- Nome ou categoria inválidos, unidade ausente ou não permitida, corpo inválido e campos adicionais são rejeitados sem persistência. A rejeição confirmada deve usar o formato reconhecível existente, com `code: "MUTATION_REJECTED"` e mensagem pública, inclusive quando a validação ocorrer antes do serviço.
- Uma conta sem família recebe resposta explícita de família ausente, distinta de lista vazia. A autenticação ausente ou inválida é rejeitada pelo mecanismo existente.
- Identificadores de família ou usuário enviados em parâmetros também não podem selecionar dados de outra família; rejeitar tentativas de informar esses identificadores sem divulgar dados externos.
- Falhas inesperadas e de infraestrutura não são convertidas em rejeições de negócio nem expõem detalhes internos. Uma resposta de sucesso só é emitida após o commit.
- A consulta retorna cada registro, inclusive produtos idênticos, sem `DISTINCT` ou deduplicação por seus atributos. Não são criadas rotas de edição, exclusão, categorias ou unidades.

### 4. Interface e resultados

- Reutilizar os componentes e layout existentes. Para uma família autenticada, apresentar formulário de nome, categoria e seleção das cinco unidades, ação de cadastro, cancelamento e lista com nome, categoria e unidade de cada registro.
- Exibir cada produto como item separado, usando seu identificador para manter sua identidade na interface, inclusive quando os três atributos forem iguais. Não acrescentar campos de produto, agrupamento por categoria ou funções de edição e exclusão.
- Distinguir carregamento, catálogo vazio, família ausente, dados inválidos e falha de consulta. Uma falha nunca é apresentada como lista vazia; preservar o acesso ao fluxo existente de criação de família.
- Reutilizar o tratamento de mutações existente para distinguir **sucesso confirmado**, **rejeição confirmada** e **resultado desconhecido**. Validar o corpo de sucesso, incluindo identificador e os dados normalizados solicitados, antes de confirmar criação.
- No sucesso confirmado, informar e apresentar o produto confirmado. Em rejeição confirmada, informar que não foi criado. Perda de resposta, timeout, resposta incompleta ou inválida e erro inesperado sem garantia de rollback são resultados desconhecidos.
- Após resultado desconhecido, informar a incerteza e consultar novamente o catálogo, sem repetir o cadastro. Se a consulta tiver sucesso, mostrar o estado observado sem afirmar que prova o resultado original; se falhar, informar que o estado permanece desconhecido. Quando a autenticação expirar, solicitar nova autenticação sem inferir o resultado.
- Uma resposta perdida pode preceder o commit; a consulta posterior não garante que a operação anterior terminou. Produtos idênticos não permitem inferir o resultado original pela presença ou ausência de um item.
- Impedir sobreposição de cadastro e consultas de atualização da lista na mesma interface: desabilitar o envio durante carregamento inicial, cadastro e eventual consulta de recuperação; impedir também o envio duplicado antes da atualização visual. Liberar os controles ao término, inclusive após erro, sem repetir automaticamente a operação. Uma falha de consulta continua identificada como falha, mesmo que a criação tenha sido confirmada.

### 5. Validação

- Seguir TDD: escrever os testes, observar as falhas correspondentes antes de implementar, confirmar o sucesso e refatorar mantendo os testes verdes.
- Testes unitários devem cobrir limites de nome e categoria, espaços externos, preservação de capitalização e espaços internos, unidades válidas e inválidas e regras equivalentes entre interface e backend.
- Testes de integração com PostgreSQL isolado devem validar inicialização em banco novo e existente, persistência, registros idênticos, famílias distintas, autenticação, ausência de família e tentativas com identificadores de outra família, inclusive campos adicionais no cadastro.
- Verificar rollback e ausência de cadastro parcial em falha anterior ao commit, sucesso somente após persistência e distinção entre rejeições reconhecíveis e erros inesperados.
- Playwright deve cobrir cadastro, cancelamento, consulta, catálogo vazio, erro de consulta, produtos idênticos, resultado desconhecido após resposta perdida, falha da recuperação e expiração da autenticação.
- Exercitar cadastro pendente, envio duplicado e consulta de recuperação atrasada para verificar que respostas não se sobreponham nem produzam estado visual desatualizado na mesma interface.
- Executar os quality gates aplicáveis do AI Handbook com ambientes e dados de teste isolados. Este documento não declara que os gates já foram executados.

## Questões do Grill Atendidas

- **Q1**: Somente cadastro e consulta; correção após cadastro, edição e exclusão permanecem fora do escopo.
- **Q2**: Categoria é texto do produto, sem entidade própria, catálogo, agrupamento, normalização adicional, deduplicação ou seleção de categorias existentes.
- **Q3**: Somente as cinco unidades definidas pela Spec; embalagens e agrupamentos não são unidades desta feature.
- **Q4**: Produtos idênticos são registros distintos e todos aparecem na consulta, sem deduplicação; a interface usa o identificador para manter cada item separado.
- **Q5**: Nome e categoria mantêm os limites de 2 a 50 caracteres após remoção dos espaços externos.

## Fora do Escopo

- Correção após cadastro, edição ou exclusão de produtos.
- Catálogo próprio de categorias, gestão de unidades, embalagens ou conversões.
- Lista de compras, mercados, compras, preços, estoque, OCR e integrações externas.
- Código de barras, marcas, fotos, importação, compartilhamento de catálogo ou recomendações.
