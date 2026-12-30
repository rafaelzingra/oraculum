# Spec: 088 - Quick Product by Name

**Branch:** `spec/088-quick-product-by-name` · **Data:** 2026-12-30 · **Origem:** Feature 088 da visão do produto

## Contexto e limites

Hoje, para pôr na lista algo que não está no catálogo, a pessoa vai a Produtos e informa nome, categoria e unidade. Na busca da lista (075) o sem resultado só oferece o link "Cadastrar produto". O objetivo é um toque: digitou o nome, tocou "Adicionar «nome»", o item está na lista. O sistema escolhe categoria e unidade, e a primeira nota importada com o produto acerta as duas.

**Fora de escopo:** criar produto sem sinal (077); tirar categoria e unidade da tela de Produtos; busca com erro de digitação; IA paga.

**Decisões:** as do roadmap (dicionário da 034, depois IA gratuita da 037, depois "Outros"; unidade "unidade"; produto entra na lista sem esperar a IA; a nota importada troca os valores provisórios; o que foi editado à mão nunca é trocado; nome existente, sem diferenciar acento nem maiúscula, reaproveita o produto). Do Grill: o atalho também aparece no registro e na edição de compra (Q1); aparece sempre que não há produto com o nome exato (Q2); precisa de sinal (Q3); o marcador provisório vale para o produto inteiro (Q4).

## Histórias

### US1 - Adicionar à lista só com o nome (P1)

Como quem está no mercado, quero criar o produto digitando só o nome, para não sair da lista de compras.

1. **Dado** que digitei "Pão de queijo" e nenhum produto tem esse nome, **quando** olho os resultados, **então** vejo "Adicionar «Pão de queijo»" depois dos resultados (ou sozinho, se não houver nenhum).
2. **Dado** a opção visível, **quando** toco nela, **então** o produto é criado, entra na lista como "necessário", a caixa limpa e o cursor fica nela. Nada é perguntado.
3. **Dado** que digitei "pao de QUEIJO" e já existe "Pão de queijo", **então** a opção não aparece e o produto existente é um dos resultados.
4. **Dado** que dois aparelhos criaram o mesmo nome ao mesmo tempo, **quando** o segundo toque chega, **então** usa o produto do primeiro, sem duplicar.
5. **Dado** que o catálogo está vazio, **quando** abro a lista, **então** a caixa de busca está ativa e a opção aparece ao digitar.

### US2 - Categoria e unidade sem perguntar (P1)

Como quem não quer escolher categoria nem unidade, quero que o sistema escolha e corrija sozinho.

1. **Dado** "Queijo coalho" (palavra no dicionário da 034), **quando** o produto é criado, **então** a categoria é "Laticínios, ovos e frios" e a unidade é "unidade".
2. **Dado** um nome fora do dicionário, **quando** o produto é criado, **então** entra na lista como "Outros" e, em seguida, a IA gratuita da 037 pode trocar para a categoria que achar; o item não espera por isso.
3. **Dado** que a IA falhou ou não soube, **então** a categoria segue "Outros", sem aviso.
4. **Dado** um produto criado assim e ainda nunca comprado por nota, **quando** escolho esse produto numa linha da revisão da nota, **então** a linha já adota a unidade da nota (kg, l...), com quantidade e preço preenchidos e sem aviso de unidade; ao confirmar a compra, a unidade e a categoria da nota substituem as provisórias.
5. **Dado** dois itens da mesma nota com unidades diferentes para o mesmo produto provisório, **quando** reviso, **então** o primeiro define a unidade e o segundo mostra o aviso de unidade de sempre, para a pessoa corrigir.
6. **Dado** que editei o produto em Produtos, **quando** importo uma nota com ele, **então** nada é trocado.

### US3 - Atalho ao registrar compra (P2)

Como quem registra uma compra à mão, quero o mesmo atalho na busca do item, para não abrir outra aba.

1. **Dado** o nome sem produto igual, **quando** toco "Adicionar «nome»" na busca de um item da compra, **então** o produto é criado (sem pôr na lista de compras) e fica escolhido naquele item.

### Casos de borda

- Nome com menos de 2 ou mais de 50 caracteres (depois de tirar espaços das pontas): a opção não aparece.
- Sem sinal ou com falha: a opção fica desligada com o aviso de que precisa de sinal; se a chamada falhar, o texto digitado fica na caixa e aparece mensagem com "Tentar de novo" pela mesma tela.
- Produto criado, mas a chamada de pôr na lista falhou: o produto fica no catálogo; tocar de novo reaproveita o produto e põe na lista.
- Produto já na lista ao reaproveitar: segue "já na lista", sem duplicar.
- Nota importada com produto provisório cuja descrição o dicionário não reconhece: só a unidade é trocada; a categoria fica como está.
- A chamada da IA chega depois de a pessoa ter editado o produto: não troca nada.

## Regras

- **R1:** o nome é comparado sem acento, sem diferenciar maiúscula e com espaços unidos (mesma chave da 036). Se já existe, o produto existente é usado; senão, é criado com o nome como digitado, sem espaços nas pontas.
- **R2:** categoria inicial: a do dicionário da 034, avaliado no navegador; sem palavra reconhecida, "Outros". Unidade inicial: "unidade".
- **R3:** produto criado pelo atalho nasce "provisório". Só o servidor guarda e decide isso; a pessoa não vê o marcador.
- **R4:** a IA só é consultada para produto provisório com categoria "Outros", uma única vez por produto (a tentativa fica registrada, com ou sem resposta), só com o nome do produto (nada de dados da família além disso, como na 037), e só troca a categoria se a resposta for válida e diferente de "Outros".
- **R5:** editar o produto em Produtos (nome, categoria ou unidade) deixa de ser provisório; nada mais troca seus campos.
- **R6:** na revisão da nota, produto provisório escolhido numa linha adota a unidade da linha (equivalência da 017), e assim quantidade e preço são preenchidos. Ao confirmar a compra, cada produto provisório ligado a itens recebe essa unidade e a categoria de `suggestCategory` (034) sobre a descrição do primeiro item ligado, se o dicionário reconhecer; sem reconhecimento, a categoria fica como está. Depois disso deixa de ser provisório. Compra manual não altera o produto.
- **R7:** nenhuma falha da IA ou do ajuste pós-nota impede criar produto, pôr na lista ou salvar a compra.
- **R8:** só entra dado da própria família.

## Interface

- **Referência:** sem protótipo; caixa de busca da 075, com `docs/regras-de-tela.md`.
- **Ações principais:** botão "Adicionar «nome»" no lugar do link de sem resultado, e depois dos resultados quando há resultados parciais. Mesma ação na busca do item de compra (registro e edição).
- **Vazio, carregando e erro:** enquanto cria, o botão fica desligado ("Adicionando..."); erro em mensagem curta com o texto mantido; sem sinal, desligado com a razão.
- **No celular:** botão com alvo de toque de pelo menos 44 px, sem rolagem lateral em 360 px; o PR traz prints da busca sem resultado e do item já na lista.

## Como saber que ficou certo

- **C1:** digitar um nome sem produto igual mostra a opção; com igual (acento e maiúscula ignorados), não mostra.
- **C2:** um toque cria o produto e o item aparece na lista sem outra pergunta; repetir não duplica nem o produto nem o item.
- **C3:** "Queijo coalho" nasce em laticínios; nome desconhecido nasce em "Outros" e a IA, quando responde, muda a categoria sem atrasar o item.
- **C4:** ao escolher o produto provisório numa linha em kg ou l, a linha vem com quantidade e preço e sem aviso; após confirmar, unidade e categoria (quando o dicionário reconhece a descrição) vêm da nota; dois itens com unidades diferentes mostram o aviso no segundo; produto editado à mão não muda.
- **C5:** a opção fica desligada sem sinal; a lista offline da 077 segue como antes.
- **C6:** o atalho também funciona no registro de compra, sem pôr na lista.
- **C7:** sem dependência nova e sem mudança na AWS.
