# Grill: 088 - Quick Product by Name

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 034 (dicionário de categorias), 035, 037 (IA gratuita, `DescriptionNormalizer`), 075 (caixa de busca) e 077 (fila offline) estão entregues e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos:** nenhum novo. A chave do Gemini já existe (037); sem ela, a IA vira "sem sugestão" e o produto segue em "Outros".

## Perguntas

### Q1 - O atalho aparece também no registro de compra manual?

- **A (recomendada):** sim, só cria e escolhe o produto, sem pôr na lista. É o mesmo problema, o código é o mesmo e o roadmap sugeriu sim.
- **B:** só na lista de compras.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q2 - Quando a opção aparece?

- **A (recomendada):** sempre que nenhum produto tem o nome exato (chave sem acento nem maiúscula), mesmo com resultados parciais. Quem digita "Leite" e só há "Leite integral" precisa poder criar "Leite".
- **B:** só quando não há nenhum resultado. Impede criar nomes que são parte de outros.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q3 - E sem sinal?

- **A (recomendada):** desligado com o motivo. Criar produto fica fora da 077 e a IA e o catálogo precisam do servidor.
- **B:** criar na fila offline com produto local. Muda o contrato da fila, fora de escopo.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q4 - Como saber que a categoria e a unidade são provisórias?

- **A (recomendada):** uma coluna `provisional` no produto, ligada pelo atalho e desligada por edição manual ou pela nota. Um marcador só para os dois campos: qualquer edição à mão protege tudo, o que cumpre "nunca troca o que foi editado".
- **B:** marcador por campo. Mais exato, mais código, sem ganho real para o uso.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q5 - Onde roda o dicionário e como a IA entra sem atrasar o item?

- **A (recomendada):** o dicionário já está no navegador (034); o navegador envia a categoria. Depois de pôr na lista, se caiu em "Outros", o navegador chama um endpoint que consulta a IA no servidor e atualiza o produto; falha é ignorada.
- **B:** portar o dicionário para o Java e fazer tudo numa chamada. Duplica a fonte do dicionário.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q6 - Como a nota corrige os valores provisórios?

- **A (recomendada):** depois de salvar a compra, o navegador chama um endpoint "completar" por produto provisório ligado a itens, com a unidade da nota e a categoria sugerida. Falha não desfaz a compra; fica provisório para a próxima nota.
- **B:** mudar o contrato da compra para trazer unidade e categoria por item. Altera um contrato estável por pouco ganho.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q7 - Na revisão da nota, o produto provisório adota a unidade da linha?

- **A (recomendada):** sim, ao ser escolhido ele passa a ter a unidade da linha na revisão (a gravação ocorre ao confirmar). Sem isso, a linha em kg ou l chegaria sem quantidade e preço e com aviso, por causa do "unidade" provisório. Com duas linhas de unidades diferentes, vale a primeira e a outra mostra o aviso de sempre.
- **B:** manter a unidade provisória e pedir à pessoa que corrija. Contraria o objetivo de não perguntar.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q8 - De onde vem a categoria da nota e quantas vezes a IA é consultada?

- **A (recomendada):** a categoria da nota vem de `suggestCategory` (034) sobre a descrição do item; sem reconhecimento, não troca. A IA do `suggest-category` é consultada uma vez por produto provisório (tentativa registrada em `ai_tried`), limitando o uso da cota gratuita da 037.
- **B:** reaproveitar a resposta da IA da revisão da nota (037) e permitir novas consultas. Mais acerto, mais uso da cota e acoplamento.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

## Riscos

- **K1:** dois toques simultâneos criarem duplicata (não há índice único por nome). Mitigação: o `quick` trava a linha da família com `SELECT ... FOR UPDATE` e compara a chave antes de inserir. A garantia vale só entre chamadas `quick`: `POST /products` e a criação na importação da nota não travam e podem duplicar como hoje.
- **K2:** a IA trocar uma categoria que a pessoa acabou de editar. Mitigação: o `UPDATE` só vale com `provisional = true AND category = 'other'`.
- **K3:** unidade da nota trocar a unidade de produto que a pessoa gostou. Mitigação: só vale para provisório; a primeira nota é de propósito.
