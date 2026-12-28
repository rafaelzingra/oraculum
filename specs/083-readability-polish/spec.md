# Spec: 083 - Readability Polish

**Branch:** `spec/083-readability-polish` · **Data:** 2026-12-27 · **Origem:** Feature 083 da visão do produto

## Contexto e limites

A revisão de UX mediu defeitos pequenos de leitura: contraste abaixo de 4,5:1, letra aumentada que cobre ou corta elementos, fonte diferente nos campos de seleção, unidades por extenso nas compras, telas vazias sem próximo passo e a entrada que destaca o botão errado. Só front-end e textos; sem mudança de API, banco ou infra.

**Fora de escopo:** mudar cores, emojis ou o estilo da 053; remover o login local; mudar quem pode entrar; mudar as unidades gravadas; converter unidades.

**Decisões:** as do roadmap (contraste pela regra de `docs/regras-de-tela.md`; dias do mês vizinho mais discretos que os do mês atual, mas legíveis; a verificação de contraste da 046 passa a cobrir os casos). O [Grill](grill.md) resolveu o resto.

## Histórias

### US1 - Ler tudo sem esforço (P1)

Como pessoa da família, quero textos legíveis no claro e no escuro e com a letra aumentada, para usar o app sem forçar a vista.

1. **Dado** o tema claro ou escuro, **então** hora e vencimento na janela do dia e em Contas, o texto de exemplo dos campos de busca e os dias do mês vizinho no calendário têm contraste de pelo menos 4,5:1.
2. **Dado** o texto em 130%, **então** os botões do cabeçalho não cobrem "Oraculum" e os rótulos da barra inferior aparecem inteiros.
3. **Dado** o texto em 200%, **então** nenhuma tela rola para os lados.
4. **Dado** um campo de seleção, **então** ele usa a fonte do app.

### US2 - Unidades curtas (P1)

Como quem vê compras e catálogo, quero "2 g" e "3 kg", para ler rápido.

1. **Dado** compras, catálogo, cupom e rótulos de produto, **então** a unidade aparece como g, kg, ml, L ou un.
2. **Dado** os dados gravados, **então** nada muda: só o rótulo.

### US3 - Próximo passo nas telas vazias (P1)

1. **Dado** Análises, Histórico, Produtos ou a Lista sem dados, **então** a tela mostra uma frase e um botão para o próximo passo.

### US4 - Entrada pelo Google em primeiro (P1)

1. **Dado** a tela de entrada, **então** o título é "Entre no Oraculum", "Entrar com o Google" é o primeiro botão e o principal, e e-mail e senha continuam embaixo.

## Regras

- **R1:** contraste de texto e ícones que informam segue `docs/regras-de-tela.md` nos dois temas; a paleta e os pastéis não mudam. Corrige-se escolhendo o token de texto que já existe e passa, não a cor do fundo.
- **R2:** dias do mês vizinho ficam mais discretos que os do mês atual por tom de texto (não por opacidade) e ainda com 4,5:1.
- **R3:** com a fonte do navegador/texto em 130% e 200%, em 360 px, nada fica coberto, cortado nem exige rolagem lateral. Elementos que não cabem quebram de linha ou crescem em altura.
- **R4:** a unidade gravada (`unidade`, `grama`, `quilograma`, `mililitro`, `litro`) não muda; um único ponto de tradução devolve o rótulo curto, usado em todo lugar que mostra unidade. Unidade desconhecida aparece como veio.
- **R5:** cada tela vazia tem uma frase curta e um botão de ação que leva ao próximo passo; textos em pt e en. Mensagens de dados da família não mudam.
- **R6:** na entrada, o botão do Google é o primeiro e usa o estilo principal; o envio de e-mail e senha passa a secundário. Quem pode entrar não muda.

## Interface

- **Referência:** sem mock; mesmas telas, com ajustes de tom, quebra de linha e ordem dos botões.
- **Ações principais:** Google na entrada; em cada tela vazia, o botão do próximo passo (Análises e Histórico: "Ler cupom").
- **Vazio, carregando e erro:** só os vazios acima mudam.
- **No celular:** 360 px, nos dois temas. O PR traz prints de antes e depois da entrada, do calendário e do cabeçalho com texto em 130%.

## Como saber que ficou certo

- **C1:** teste de contraste cobre, nos dois temas, hora e vencimento sobre o lilás, texto de exemplo dos campos de busca e dia do mês vizinho (todos >= 4,5:1), medindo os estilos reais renderizados.
- **C2:** com texto em 130%, o nome "Oraculum" e os rótulos da barra inferior ficam visíveis inteiros; com 200%, `scrollWidth` não excede a largura em cada tela principal.
- **C3:** um `select` renderizado tem a mesma família de fonte do corpo.
- **C4:** compras, catálogo (lista, detalhe e selects), busca de produto, Análises e cupom mostram g, kg, ml, L, un.; unidade desconhecida aparece como veio; a API continua recebendo e devolvendo os valores gravados.
- **C5:** as quatro telas vazias mostram frase e botão, e o botão leva ao passo certo.
- **C6:** a entrada tem "Entre no Oraculum" e o Google como primeiro botão e principal; e-mail e senha seguem funcionando.
- **C7:** sem dependência nova, sem mudança em backend ou `infra/`.
