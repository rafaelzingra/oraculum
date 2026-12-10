# Solutions: Feature 015 - Pantry Foundation

**Feature Branch**: `spec/015-pantry-foundation`

**Inputs**: [spec.md](spec.md) e [grill.md](grill.md).

## Objetivo

Registrar entradas manuais de produtos da família e consultar seu histórico e o total exato das quantidades recebidas, sem representar o resultado como estoque físico atual.

## Decisões Técnicas

### Persistência e isolamento familiar

- Reutilizar a autenticação JWT em cookie HttpOnly e resolver a família pela conta autenticada, conforme os padrões das Features 013 e 014. Não aceitar `familyId` ou proprietário enviados pelo cliente.
- Evoluir `backend/src/main/resources/schema.sql` de forma idempotente, sem alterar estruturas ou dados existentes. Criar uma tabela de entradas com identificador UUID, família, produto, quantidade e instante de registro gerado pelo sistema.
- Cada POST cria uma nova entrada; não deduplicar entradas por produto, quantidade ou data. Não persistir um total agregado separado: calcular a soma das entradas no momento da consulta, evitando sincronização entre contador e histórico.
- Cada criação é atômica; confirmar sucesso somente após persistência da entrada.
- Usar chave estrangeira composta por família e produto, além da referência à família, para impedir que uma entrada associe produto de outra família. Restringir consultas à família resolvida no backend.
- Criar índice para consultas por família e produto, ordenadas pelo instante de registro e identificador. Não criar relações com compras, lista de compras ou despensa além das entradas desta feature.

### Quantidades e respostas

- Validar cada entrada segundo os limites, precisão e formato definidos para quantidade na Spec e Feature 014. Validar no frontend e novamente no backend antes da persistência; usar representação decimal exata, sem ponto flutuante nem arredondamento.
- Persistir cada quantidade na unidade cadastrada para o produto. A soma deve ser calculada com aritmética decimal exata e serializada como string decimal com três casas. O limite máximo aplica-se a cada entrada; não impor um limite de negócio adicional à soma acumulada.
- Usar o instante de criação atribuído pelo sistema para a data do histórico. Não aceitar data, horário ou família informados pelo cliente.

### Contrato

- `POST /families/me/pantry/entries`: recebe exclusivamente `productId` e `quantity`. Após validar família, produto e valor, cria uma entrada e retorna `201` com sua identidade, produto, quantidade e instante de registro confirmados. Campos extras e parâmetros não previstos são rejeitados conforme o padrão de mutação existente.
- `GET /families/me/pantry`: retorna os produtos com entradas da família, agrupados por identidade do produto. Para cada produto, inclui identidade, nome, categoria, unidade, total exato das quantidades recebidas registradas e a lista de entradas individuais com identidade, quantidade e data. Uma família sem entradas recebe lista vazia.
- As entradas do histórico devem ser ordenadas pelo instante de registro, com identificador como desempate estável. Não deduplicar entradas repetidas nem produtos homônimos.
- Referência de produto inexistente ou pertencente a outra família recebe a mesma rejeição pública genérica. Autenticação inválida e família ausente seguem os estados existentes; falhas inesperadas não expõem detalhes internos.

### Interface e estados

- Adicionar uma página Pantry à navegação autenticada, reutilizando layout, componentes e serviço de produtos existentes. A seleção apresenta nome, identificador, categoria e unidade para distinguir homônimos.
- A página contém o formulário de entrada, a lista agrupada por produto com rótulo explícito de “total recebido registrado” e o histórico individual. Não rotular nem descrever a soma como quantidade atualmente disponível ou estoque físico.
- Tratar carregamento, catálogo vazio, despensa vazia, consulta indisponível, autenticação expirada e família ausente como estados distintos. Falha de consulta nunca equivale a lista vazia.
- Cancelar apenas limpa o formulário antes do envio; uma entrada só aparece como confirmada após resposta válida de criação. Após resposta desconhecida, consultar novamente sem repetir automaticamente o POST e não presumir que entradas semelhantes provem o resultado original.
- Registrar uma entrada não chama operações de compras, lista de compras, consumo, saída ou ajuste.

## Validação

- Testar validação de quantidade no limite e fora dele, escalas inválidas, casas decimais excedentes e preservação de valores fracionários; validar separadamente cada entrada e somas acumuladas maiores que o limite de uma entrada.
- Com PostgreSQL isolado, testar esquema novo e existente, inicialização idempotente, vínculo familiar do produto, agregação decimal exata e persistência de entradas repetidas.
- Testar autenticação, ausência de família e isolamento de leitura e gravação entre famílias; produto ausente e produto alheio devem ter rejeições públicas indistinguíveis.
- Em Playwright, cobrir entrada, cancelamento, produtos homônimos, total agrupado, histórico de entradas repetidas, vazio versus falha e recuperação de resposta desconhecida sem reenvio automático.
- Confirmar que compras e lista de compras permanecem inalteradas e que nenhum movimento além de entrada é criado.

## Alternativas

- Persistir também um total mutável por produto foi rejeitado: ele duplica informação derivável do histórico e pode divergir em gravações concorrentes.
- Deduplicar entradas iguais foi rejeitado: cada recebimento deve permanecer identificável e consultável separadamente.
- Criar automaticamente entradas a partir de compras foi rejeitado por estar fora do escopo da Spec.
- Aplicar à soma o limite máximo de uma única entrada foi rejeitado: o limite da Feature 014 valida cada quantidade informada; a soma histórica usa precisão decimal sem um novo limite de produto.
