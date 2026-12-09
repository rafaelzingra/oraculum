# Solutions: Feature 014 - Purchase Registration

**Feature Branch**: `spec/014-purchase-registration`

**Inputs**: [spec.md](spec.md) e [grill.md](grill.md).

## Objetivo

Registrar e consultar compras manuais da família autenticada, mantendo os limites funcionais e resultados definidos na Spec.

## Decisões Técnicas

### Identidade, segurança e persistência

- Reutilizar JWT em cookie HttpOnly, resolução de família pela conta autenticada e Spring JDBC. Proteger explicitamente somente `/families/me/purchases` na configuração de segurança existente.
- Evoluir `backend/src/main/resources/schema.sql` de modo idempotente para bancos novos e existentes, sem alterar dados. Criar `purchase` com UUID, família, data e estabelecimento; criar `purchase_item` com UUID, família, compra, produto, unidade registrada, quantidade e preço unitário. Não adicionar unicidade por conteúdo.
- Usar chaves estrangeiras compostas por família para estabelecimento, compra e produto; criar os índices únicos compostos necessários, reutilizando o índice existente de produto. Acrescentar restrições de obrigatoriedade, data, unidade e faixas decimais. Cada item deve pertencer à mesma família da compra e das referências.
- Resolver e validar todas as referências na família atual. Qualquer estabelecimento ou produto inexistente ou alheio, inclusive em combinação, gera a mesma rejeição pública, sem consultar ou retornar sua existência em outra família. Rejeitar campos extras e parâmetros não previstos, inclusive família e usuário de destino.
- Criar compra e todos os itens em uma transação. Não confirmar sucesso antes do commit; falha antes do commit reverte o conjunto. Não modificar catálogo, estabelecimento, lista de compras ou despensa.

### Valores e contrato

- Usar data `YYYY-MM-DD`, ano `0001` a `9999`, com validação estrita de calendário, sem horário nem conversão de fuso.
- Transportar quantidade e preço unitário como strings decimais com ponto e dígitos ASCII, sem sinal ou expoente; aceitar apenas as precisões e limites da Spec. O frontend converte a entrada com vírgula para esse formato sem conversão por ponto flutuante. No backend, validar a string antes de usar `BigDecimal`; armazenar em PostgreSQL como `NUMERIC(9,3)` e `NUMERIC(8,2)`, respectivamente. Respostas usam strings em escala fixa de três e duas casas, preservando valor exato.
- `POST /families/me/purchases`: recebe exclusivamente `date`, `storeId` e `items`, cada item contendo exclusivamente `productId`, `quantity` e `unitPrice`. Os IDs são UUIDs; a lista deve ter ao menos um item. Devolver `201` após commit com a compra confirmada no formato de consulta.
- `GET /families/me/purchases`: retorna lista das compras da família, cada uma com `id`, `date`, `store` (`id`, `name`) e `items` com `product` (`id`, `name`, `category`, `unit`), `quantity` e `unitPrice`. A unidade retornada é a registrada no item. Uma família sem compras recebe lista vazia. Os itens repetidos e compras iguais são retornados separadamente.
- Rejeições de validação, referências indisponíveis e corpo inválido usam resposta pública `400` com `code: "MUTATION_REJECTED"` e mensagem genérica para referências indisponíveis; referências alheias e inexistentes recebem status, código e corpo idênticos. Não expor detalhes internos em falhas inesperadas. Autenticação inválida e família ausente seguem os estados existentes.
- Validar antes da inserção, inclusive precisão excedente: a escala fixa do banco não substitui a validação, pois pode arredondar. Erros inesperados ou respostas sem garantia de rollback não são convertidos em rejeição confirmada.

### Interface e resultados

- Reutilizar componentes, layout, serviços de catálogo e estabelecimento e tratamento de mutação existentes. Integrar registro e consulta de compras à página Shopping, sem misturá-los com alteração automática da lista ou do catálogo.
- Selecionar produto e estabelecimento exibindo IDs completos, conforme a Spec; informar unidade do produto e permitir adicionar ou remover linhas antes da confirmação. Apresentar data, estabelecimento e cada item das compras confirmadas, incluindo as identificações.
- Tratar carregamento, listas vazias, falhas de consulta, família ausente e expiração de sessão separadamente. Ao faltar produto ou estabelecimento, indicar qual cadastro é necessário; falha de carregamento não equivale a vazio.
- Confirmar sucesso apenas com status `201`, UUID válido e resposta completa correspondente à data, estabelecimento e multiconjunto de itens enviados, comparando quantidades e preços por valor decimal exato e respeitando a multiplicidade. Resposta ausente, inválida, incompleta ou divergente é desconhecida.
- Após resultado desconhecido, consultar compras sem reenviar e sem inferir se a operação anterior terminou; se falhar, informar que permanece desconhecido e solicitar autenticação quando aplicável. Permitir novo envio manual com aviso de possível duplicação.
- Impedir novos envios durante carregamento inicial, gravação e recuperação; proteger contra duplo clique e respostas antigas sobrescrevendo estados mais recentes. Ao fim, liberar controles sem repetir a operação automaticamente.

### Validação

- Cobrir limites de data, quantidade e preço, formato de entrada, multiplicidade de itens, valores decimais exatos e correspondência da confirmação, incluindo escalas equivalentes e resposta incompleta.
- Em PostgreSQL isolado, testar esquema novo e existente, preservação dos dados, restrições de família, autenticação, ausência de família, referências inexistentes e alheias com respostas iguais, transação e rollback sem itens parciais.
- Cobrir em Playwright registro com múltiplos itens e homônimos, cancelamento, consulta, vazio versus falha, ausência de dependências, rejeição, resultado desconhecido, reconsulta, aviso de reenvio, expiração e prevenção de duplo envio. Verificar que lista de compras permanece inalterada e não há movimentação de despensa.
- Seguir Red → Green → Refactor: criar testes para cada comportamento antes de sua implementação e executar os quality gates aplicáveis.

## Alternativas

- Registrar compras separadas por item foi rejeitado: a Spec exige uma compra com um ou mais itens.
- Representar preço e quantidade como `number` binário foi rejeitado para preservar valores decimais exatos.
- Deduplicar por conteúdo ou repetir automaticamente uma tentativa foi rejeitado: compras iguais podem ser legítimas e uma resposta perdida não prova o resultado.
- Adicionar mecanismo de idempotência, histórico, totalização ou integração com despensa foi descartado por não ser necessário para a fundação definida.
