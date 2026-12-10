# Solutions: Feature 016 - Market History

**Feature Branch**: `spec/016-market-history`

**Inputs**: [spec.md](spec.md) e [grill.md](grill.md).

## Objetivo

Exibir o histórico das compras da família por estabelecimento e identificar os estabelecimentos associados à data de compra mais recente, reutilizando os registros existentes das Features 013 e 014.

## Decisões Técnicas

### Dados e boundary familiar

- Reutilizar os serviços e consultas existentes de estabelecimentos e compras: `GET /families/me/stores` e `GET /families/me/purchases`, conforme os contratos das [Solutions da Feature 013](../013-store-foundation/solutions.md) e [Solutions da Feature 014](../014-purchase-registration/solutions.md).
- Não criar endpoint, tabela, cópia de compra ou dado agregado persistido. O histórico e o estabelecimento mais recente são derivados das respostas atuais de leitura.
- Reutilizar autenticação JWT em cookie HttpOnly e as consultas que resolvem a família pela sessão. Não aceitar família de destino nem usar parâmetros do cliente para ampliar o escopo.
- Associar compras a estabelecimentos pela identificação própria, nunca pelo nome. Preservar compras e itens repetidos; não deduplicar registros com conteúdos iguais.

### Agrupamento, ordenação e último estabelecimento

- Agrupar as compras por `store.id`, preservando a identidade e o nome retornados pela consulta de estabelecimentos e pela compra. Exibir todos os estabelecimentos da família, inclusive os que ainda não têm compras.
- Em cada estabelecimento, apresentar as compras por data de compra decrescente e os itens conforme registrados. Compras e itens de mesma data permanecem separados; não inferir horário nem ordem cronológica dentro do mesmo dia.
- Calcular a data mais recente como a maior data de compra entre as compras da família. Apresentar os estabelecimentos distintos associados a compras nessa data como empatados, sem escolher um por desempate técnico.
- Comparar datas como datas de calendário, sem conversão de fuso ou horário. Incluir datas futuras aceitas pela Feature 014 como valores registrados e identificá-las apenas como data da compra.
- Apresentar os dados de quantidade, unidade e preço unitário registrados nos itens sem recalcular valores. Não calcular gastos acumulados, frequência por período, variação de preços ou tendências analíticas.

### Interface e estados

- Integrar a consulta do histórico à área Markets existente, preservando o cadastro e a listagem de estabelecimentos da Feature 013.
- Permitir consultar o histórico de cada estabelecimento e apresentar o resumo do estabelecimento ou estabelecimentos associados à data mais recente.
- Usar o identificador completo para distinguir estabelecimentos homônimos e compras com dados iguais.
- Carregar estabelecimentos e compras pelas consultas existentes. Se qualquer consulta necessária falhar, apresentar indisponibilidade em vez de declarar que não há histórico.
- Distinguir carregamento, família sem compras, estabelecimento sem compras, falha de consulta, família ausente e autenticação expirada conforme os estados existentes.
- Tratar a tela como somente leitura: não enviar mutações de compra, estabelecimento, lista de compras ou despensa.

## Validação

- Seguir Red → Green → Refactor, criando testes antes da implementação.
- Cobrir agrupamento por identificação do estabelecimento, homônimos, compras e itens repetidos, ordenação por data e estabelecimentos empatados na maior data.
- Cobrir datas futuras válidas, estabelecimentos sem compras, família sem compras e falhas independentes nas consultas de estabelecimentos e compras.
- Validar o boundary familiar, incluindo consulta sem autenticação, conta sem família e compras de outra família não visíveis.
- Em Playwright, validar histórico por estabelecimento, resumo do mercado mais recente, estados vazios e indisponíveis e ausência de requisições de escrita.
- Executar os quality gates aplicáveis do AI Handbook: Frontend Build, Backend Build, Unit Tests, Integration Tests, Playwright, ESLint, Checkstyle e Spotless.

## Alternativas

- Criar uma tabela ou endpoint específico para histórico foi rejeitado: os registros necessários já existem nas consultas familiares das Features 013 e 014, e a visão é derivável sem persistência duplicada.
- Agrupar pelo nome do estabelecimento foi rejeitado porque nomes iguais representam estabelecimentos distintos.
- Escolher arbitrariamente um estabelecimento quando datas máximas empatam foi rejeitado porque os dados de compra não registram horário.
- Calcular totais gastos, frequência, comparações ou tendências nesta tela foi rejeitado por pertencer a outras features do roadmap e exceder o escopo da Spec.
