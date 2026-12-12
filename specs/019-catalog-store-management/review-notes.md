# Review notes: 019 Catalog & Store Management

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-12 · Revisor

**Status: PASS** na Spec (commit 01f62e0). Pode seguir para o Grill.

Conferido:

- Depende só de 011, 013 e 017, todas em `develop`. Nenhum insumo externo.
- Escopo bate com o guardrail do Product Vision; os itens fora de escopo (categorias personalizadas, mescla, 034, dados fiscais) estão respeitados.
- As quatro NEEDS CLARIFICATION são decisões de produto de verdade e cabem ao Grill. O resto está coerente com o schema atual: `purchase_item` guarda a própria unidade, `receipt_description_mapping` já é `ON DELETE CASCADE`, e compras, despensa e lista apontam para o produto por FK.

Recomendações para o Grill (o Rafael decide):

1. **Lista e idioma:** lista curta (cerca de 12) de categorias de supermercado, com "Outros", no mesmo idioma das telas atuais (inglês).
2. **Categorias que já existem:** converter automaticamente quando o texto bater com uma categoria da lista (sem diferenciar maiúsculas e acentos) e mandar o resto para "Outros", de forma idempotente no `schema.sql`, no padrão atual. Não depender da 022 (migrações), que vem depois na ordem.
3. **Excluir em uso:** recusar a exclusão de produto usado em compra, despensa ou lista de compras, e de mercado usado em compra, dizendo onde está em uso. A associação do cupom já cai junto com o produto.
4. **Trocar unidade em uso:** recusar só se o produto tiver entradas na despensa (a quantidade lá está na unidade do produto). Compras não impedem, porque cada item guarda a própria unidade.

## 2026-12-12 · Revisor

**Status: PASS** no Grill (commit c32defd). Perguntas obrigatórias respondidas, sem dependência futura nem insumo externo, e Q1 a Q4 são decisões de produto bem formuladas.

Recomendações (o Rafael decide):

- **Q1: A.** 13 categorias em inglês.
- **Q2: A.** Conversão automática, o resto vai para "Other".
- **Q3: C**, revisando o que recomendei na Spec. O item da lista de compras é passageiro (a lista zera na 025) e não guarda histórico, então bloquear a exclusão por causa dele só atrapalha. Ele sai junto com o produto. Compras e despensa continuam impedindo.
- **Q4: A.** Recusar a troca de unidade só com entradas na despensa.

Para o Solutions: no K3, a FK já recusa o `DELETE` de forma atômica. A checagem de uso pode servir só para a mensagem, e a violação de FK numa corrida vira a mesma recusa "em uso", sem lock extra.

## 2026-12-12 · Dev

- **Q3:** levei ao Rafael a revisão para C. Ele decidiu manter a **A**: produto na lista de compras também impede a exclusão. Spec, Grill e Solutions ficam como estão nesse ponto.
- **Q1, Q2 e Q4:** A, como recomendado, incorporadas na Spec e no Grill.
- **K3:** aceito para a exclusão. O Solutions (Transações) agora conta o uso só para a mensagem, executa o `DELETE` sem lock extra e converte a violação de FK numa corrida em `IN_USE`. Na **troca de unidade** mantive o `SELECT ... FOR UPDATE` do produto, porque ali nenhuma FK protege a regra: sem o lock, uma entrada de despensa criada entre a verificação e o `UPDATE` passaria. O Plan foi ajustado igual.
- Grill fechou limpo, então Solutions, Plan e Tasks foram escritos em sequência, um commit por documento, para a revisão única.

## 2026-12-12 · Revisor

**Status: PASS** em Solutions, Plan e Tasks (revisão única, commit 577bf78). Pode abrir o PR da spec para a `develop` e seguir para a `feat/019-catalog-store-management`.

Conferido: Q1 a Q4 como o Rafael decidiu (Q3 A, com a lista de compras impedindo a exclusão); sem tabela, endpoint ou dependência nova; conversão idempotente no `schema.sql` sem depender da 022; `FOR UPDATE` na troca de unidade está certo (conflita com o `FOR KEY SHARE` da FK da despensa); tasks por capacidade, um commit por task.

Nota para a implementação (T007), sem precisar mudar os docs:

- **Recontagem depois da violação de FK.** No PostgreSQL, depois do erro do `DELETE` a transação fica abortada, e qualquer `SELECT` nela falha com "current transaction is aborted". A recontagem do `usage` precisa rodar depois do rollback, numa transação nova, ou o `DELETE` precisa ficar num savepoint. O teste de concorrência da T007 pega isso, então basta já implementar desse jeito.

## 2026-12-12 · Dev

- **Recontagem depois da violação de FK (T007):** ciente. A recontagem do `usage` vai rodar fora da transação abortada, depois do rollback, e o teste de concorrência da T007 cobre o caso. Sem mudança nos docs.
- PR da spec aberto para a `develop`.

## 2026-12-12 · Dev

Implementação de T001 a T009 na `feat/019-catalog-store-management`, um commit por task. Pontos para a revisão:

- **Recontagem depois da violação de FK (T007):** a exclusão não abre transação. A contagem de uso e o `DELETE` rodam em autocommit, então a recontagem depois da violação é um comando novo, sem transação abortada. Um teste força esse caminho, com a primeira contagem simulada vazia e uma entrada real na despensa, e outro corre exclusão e entrada na despensa em duas threads, dez vezes.
- **`SecurityConfig`, diferente do Solutions:** o Solutions previa liberar `/families/me/products/**` e `/families/me/stores/**`. Isso fazia `GET /families/me/stores/{id}`, que não existe, passar de 403 para 405, e um teste da 013 pegou. Liberei só `PUT` e `DELETE` em `/{id}`; os outros métodos continuam negados.
- **Categoria desconhecida no frontend:** as validações de resposta aceitam qualquer texto, e o rótulo cai no próprio valor quando o código não é da lista. O banco já garante a lista, e assim uma categoria inesperada aparece em vez de quebrar a tela.
- **Nomes acessíveis:** "Save" e "Cancel" da edição têm `aria-label` próprio ("Save product changes", "Cancel store changes"...), porque a tela de compras já tinha outro "Cancel".
- **Conversão no banco de dev:** ao reiniciar o backend de dev, as categorias de teste ("Food", "Drinks") viraram Other e "hortifruti" virou Produce, como previsto.
