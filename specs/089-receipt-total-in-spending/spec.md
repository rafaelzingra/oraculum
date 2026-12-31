# Spec: 089 - Receipt Total in Spending

**Branch:** `spec/089-receipt-total-in-spending` · **Data:** 2026-12-30 · **Origem:** Feature 089 da visão do produto

## Contexto e limites

Hoje o total de uma compra é sempre a soma dos itens gravados (020). Na revisão da nota (017, 080) a pessoa pode remover um item para ele não entrar no catálogo; o valor some do gasto do mês, do mercado e de Análises (031, 032, 070). A nota também pode ter desconto, que a soma dos itens ignora. Esta feature guarda o valor total pago da nota com a compra e faz o gasto usar esse valor. Backend, front-end e uma coluna nova.

**Fora de escopo:** escolher na importação se o valor da nota conta; gasto por produto de item removido; formas de pagamento e impostos; mudar o total da compra manual (continua a soma dos itens).

**Decisões:** as do roadmap (o total pago conta sempre, em toda nota; sem leitura do valor, vale a soma de todos os itens da nota, inclusive os removidos). O [Grill](grill.md) resolveu o resto.

## Histórias

### US1 - Gasto pelo total da nota (P1)

Como pessoa da família, quero que o gasto use o valor que paguei na nota, para o mês e o mercado não perderem o que removi na revisão.

1. **Dado** uma nota com valor a pagar R$ 100,00 e itens que somam R$ 80,00 depois de remover um, **quando** confirmo, **então** a compra vale R$ 100,00 no Painel, em Análises (total do mês, comparação, valor por compra, mercado) e no histórico.
2. **Dado** essa compra, **quando** vejo Análises, **então** as categorias somam R$ 80,00 e uma última linha "Não detalhado" mostra R$ 20,00, fechando em R$ 100,00.
3. **Dado** uma nota com desconto, em que os itens somam mais que o valor a pagar, **então** a compra vale o valor a pagar e a última linha das categorias é "Desconto da nota", com valor negativo.
4. **Dado** uma compra manual ou anterior a esta feature, **então** nada muda: o total é a soma dos itens e não há linha "Não detalhado" por causa dela.

### US2 - Total na revisão da nota (P1)

Como pessoa da família, quero ver o total da nota e quanto ficou sem detalhe enquanto reviso, para saber o efeito de remover um item.

1. **Dado** a revisão com o total lido, **então** aparece "Total da nota: R$ X" e, se a soma dos itens atuais for menor, "Sem detalhe: R$ Y"; se for maior, "Desconto da nota: R$ Y".
2. **Dado** que removo ou edito um item, **então** "Sem detalhe" atualiza na hora, sem mudar o total da nota.
3. **Dado** uma nota cujo valor não pôde ser lido, **então** o total mostrado é a soma de todos os itens da nota, com o rótulo "Total (soma dos itens da nota)".
4. **Dado** um item removido, **então** ele continua fora do catálogo, da despensa e das sugestões (não há mudança nisso).

### US3 - Completar uma nota já importada (P2)

Como pessoa da família, quero ler de novo uma nota que já importei antes desta feature, para completar o total daquela compra sem duplicá-la.

1. **Dado** uma nota já importada, cuja compra não tem o total da nota, **quando** leio o QR de novo, **então** a revisão mostra o aviso de que ela já foi importada e o botão "Guardar total da nota" com o valor lido.
2. **Dado** esse botão, **quando** toco, **então** a compra existente passa a ter o total, nenhuma compra nova é criada e a tela confirma.
3. **Dado** uma nota já importada cuja compra já tem o total, **então** o botão não aparece (o aviso de hoje continua).

### Casos de borda

- Editar uma compra importada (020): o total da nota é mantido; só os itens mudam, e "Sem detalhe" é recalculado. O formulário de edição mostra o total da nota como informação, sem campo editável.
- Apagar a compra apaga o total junto; reimportar a nota grava de novo.
- Diferença de centavos por arredondamento de itens aparece como "Não detalhado" ou "Desconto da nota" de R$ 0,01; não é escondida.
- Mês sem nenhuma diferença: a linha não aparece.

## Regras

- **R1:** compra tem `receiptTotal` opcional (2 casas, de 0,00 a 99.999.999,99). Total da compra = `receiptTotal` se existir; senão a soma dos itens (cada item arredondado a 2 casas, HALF_UP, como na 020).
- **R2:** sem detalhe da compra = total da compra menos a soma dos itens (pode ser negativo; é zero sem `receiptTotal`).
- **R3:** gasto do mês, comparação entre meses, média dos meses, barras dos seis meses, valor por compra e gasto por mercado, no Painel e em Análises, usam o total da compra. Categorias, produtos e "acima do habitual" continuam só dos itens.
- **R4:** Análises soma o sem detalhe do mês numa linha final das categorias: "Não detalhado" se a soma for positiva, "Desconto da nota" se negativa, nenhuma se zero. As categorias mais essa linha somam o total do mês.
- **R5:** o valor lido é o "Valor a pagar" da página da SEFAZ-SP. Se não puder ser lido, a importação segue com a soma de todos os itens da nota, inclusive os removidos, e a revisão indica isso. A leitura do valor nunca invalida a página.
- **R6:** completar o total de nota já importada só vale para compra sem `receiptTotal`; nunca sobrescreve. Com a mesma chave em mais de uma compra da família, completa a mais antiga sem total (data da compra, depois id); se todas já têm, recusa.
- **R7:** a regra vale para toda nota importada; não há escolha por nota.

## Interface

- **Referência:** `analises-celular.png` e `analises-computador.png` (linha "Não detalhado" no fim das categorias); revisão da nota sem protótipo novo.
- **Ações principais:** ver total e "Sem detalhe" na revisão; "Guardar total da nota" para nota já importada.
- **Vazio, carregando e erro:** sem a linha quando a diferença é zero; falha ao guardar o total mostra mensagem de erro na revisão e permite tentar de novo.
- **No celular:** 360 px, o total da nota fica junto do resumo da revisão (080), sem rolagem lateral. O PR traz prints em 360 px e 1440 px da revisão e de Análises, com e sem itens removidos.

## Como saber que ficou certo

- **C1:** importar nota com valor a pagar e um item removido: Painel, Análises e mercado mostram o total da nota; categorias + "Não detalhado" = total do mês.
- **C2:** nota com desconto: total = valor a pagar; linha "Desconto da nota" negativa.
- **C3:** página sem o valor: total gravado = soma de todos os itens da nota e a revisão avisa.
- **C4:** compra manual e compra antiga: números idênticos aos de antes.
- **C5:** reler nota já importada sem total: completa a mesma compra (contagem de compras igual); com total, não oferece; com duas compras da mesma chave, completa só a mais antiga sem total, a segunda chamada completa a outra e a terceira é recusada; entre famílias, nunca acha a compra de outra.
- **C6:** editar a compra importada mantém `receiptTotal`.
- **C7:** item removido segue fora de catálogo, despensa e sugestões.
- **C8:** `tsc`, lint, Checkstyle e suítes verdes; paridade pt/en.
