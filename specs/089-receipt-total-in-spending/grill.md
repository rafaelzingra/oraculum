# Grill: 089 - Receipt Total in Spending

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 017 (importação), 020 (gestão de compras), 031 (Painel), 032 e 070 (Análises) e 080 (revisão compacta) estão entregues e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos:** nenhum. O campo "Valor a pagar" da SEFAZ-SP só foi visto na página de exemplo dos testes (fictícia); o fallback da decisão do roadmap cobre o caso de não ser lido, então a entrega não depende dele. Confirmar na primeira nota real (K1).

## Perguntas

### Q1 - Como mostrar o desconto da nota?

- **A (recomendada):** o total pago é o "Valor a pagar" (já com desconto); o desconto não tem campo próprio. Quando os itens somam mais que o total, Análises mostra a linha final "Desconto da nota" negativa, e a revisão mostra "Desconto da nota: R$ Y".
- **B:** ler "Descontos" da página e gravar à parte. Novo campo e nova leitura sem ganho para o gasto.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q2 - Quando os itens somam mais que o valor pago, o que acontece com as categorias?

- **A (recomendada):** as categorias seguem com o valor dos itens e a linha "Desconto da nota" negativa fecha no total. Nada é rateado.
- **B:** ratear o desconto entre as categorias. Mexe em todo valor de categoria e produto, e inventa números.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q3 - O que acontece com o total quando a pessoa edita a compra depois?

- **A (recomendada):** o total da nota é mantido; só os itens mudam e a diferença ("Sem detalhe") é recalculada. O formulário mostra o total como informação.
- **B:** a edição zera o total e volta à soma dos itens. Perde o que a pessoa pagou por um ajuste de preço.
- **C:** campo editável do total. Nova tela e validação; fora do pedido.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B, C.

### Q4 - Onde fica o total e como compras antigas e manuais se comportam?

- **A (recomendada):** coluna `receipt_total` anulável em `purchase`. Nula (manual e antigas) = soma dos itens; nada é migrado nem recalculado.
- **B:** gravar o total em toda compra, preenchendo as antigas na migração. Mexe em dados existentes sem necessidade.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q5 - Quem calcula o total quando o valor não é lido?

- **A (recomendada):** o backend, no rascunho: `receiptTotal` sempre vem preenchido e `totalSource` diz `receipt` ou `items`. O front só devolve o valor na confirmação.
- **B:** o front calcula a soma. Duplica a regra de arredondamento e arrisca divergir do backend.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q6 - Como completar o total de nota já importada?

- **A (recomendada):** endpoint próprio `PUT .../purchases/by-access-key/{accessKey}/receipt-total`, só para compra sem total (409 se já tem); o rascunho traz `completable`. A importação nova de uma nota já importada continua criando outra compra, como hoje.
- **B:** a confirmação passa a atualizar a compra existente em vez de criar outra. Muda o comportamento da 017 e some a opção de reimportar.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q7 - O backend confia no total enviado na confirmação?

- **A (recomendada):** valida só formato e faixa (0 a 99.999.999,99, 2 casas) e exige `accessKey` junto. O dado é da própria família, sem efeito sobre outra.
- **B:** reler a SEFAZ na confirmação. Chamada externa extra, lenta e frágil.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q8 - E se a mesma chave de acesso tem mais de uma compra na família?

O índice `(family_id, access_key)` não é único e reimportar cria outra compra (Q6), então a chave pode repetir.

- **A (recomendada):** completar atinge a compra mais antiga sem `receipt_total` (por data da compra, desempate por id); 409 se todas já têm; `completable` vale pela mesma regra (existe ao menos uma sem total).
- **B:** exigir o id da compra no endpoint. Obriga o rascunho a listar compras e a tela a escolher; complexidade sem ganho.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

## Riscos

- **K1:** a marcação do "Valor a pagar" na página real pode diferir da de exemplo. Mitigação: o parser procura o rótulo "Valor a pagar" por texto, falha vira vazio e a importação cai no fallback; o PR registra que a primeira nota real deve ser conferida.
- **K2:** `total` vindo do backend passa a ser a fonte do gasto; teste de paridade garante que, sem `receiptTotal`, ele é igual à soma dos itens de antes.
- **K3:** a linha "Desconto da nota" pode surpreender; o rótulo e o sinal negativo a explicam, e o aviso fica na revisão.
