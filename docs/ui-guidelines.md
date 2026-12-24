# Oraculum UI Guidelines

Diretrizes de interface para todas as features com tela. A referência visual normativa é `specs/006-frontend-design-foundation/Designer.png` (shell, componentes e cores, implementados na Feature 006). As telas de referência por módulo estão em `docs/ui/mocks/` e são citadas no campo "Interface" de cada feature do Product Vision. Os mocks de módulo são de desktop. Para o celular, a referência é `docs/ui/mocks/mobile_shopping_list.png` e `docs/ui/mocks/mobile_dashboard.png` (360 px, fonte em `docs/ui/mocks/mobile.html`), e eles prevalecem sobre os de desktop no que for do celular.

Os dados exibidos nos mocks (nomes, valores, produtos, receitas) são exemplos visuais, não requisitos. Um elemento presente no mock não cria funcionalidade: só entra o que a feature define.

## Uso principal

O app é usado principalmente no celular, inclusive dentro do mercado. Toda tela deve funcionar a partir de 360 px de largura sem rolagem horizontal, além do desktop.

## Shell

- Desktop: sidebar persistente, barra superior e conteúdo em seções, com a mesma regra de poucos cartões do celular (Feature 006).
- Celular: a sidebar vira navegação colapsável ou barra inferior com os destinos principais (ver menu abaixo); a barra superior mantém só identidade e ações essenciais.
- A barra inferior do celular rola para os lados quando os destinos não cabem com largura confortável; nunca espreme os itens, e o destino atual fica à vista (Feature 061).
- Sem busca global no cabeçalho (Feature 045). Menu, no celular e no computador: Painel, Compras, Despensa, Calendário, Análises, Receitas e Configurações, que reúne Família, Produtos, Mercados e Infraestrutura em abas (Features 067 e 069). O logo leva à home (Dashboard). Preferências da pessoa (idioma, tema) ficam no cabeçalho ou no menu do avatar.
- O sino de notificações fica visual até a Feature 047.

## Padrões no celular

- Menos cartões (pedido do Rafael e da esposa, 2026-12-18, Features 057 e 058): listas e tabelas viram linhas simples, separadas no máximo por uma linha fina, sem um cartão por item. Cada linha mostra só o essencial (o nome e, na ponta, a ação principal); o resto fica no toque, no deslizar ou no menu. Cartão só agrupa uma seção da página ou um resumo (como os cartões de resumo do Dashboard), nunca dentro de outro cartão. Vale para tela nova e para tela que uma feature alterar; telas existentes não são refeitas só por esta regra.
- Lista de compras (Feature 058): cada item é uma linha só com o nome do produto e o check de comprado na ponta, sem categoria, unidade ou emoji; fixar e remover ficam no deslizar ou no menu.
- Cartões de resumo do Dashboard em grade de 2 por 2 no celular, compactos, ocupando no máximo cerca de metade da tela (Feature 058).
- Abas, filtros e trocas de mês ficam numa linha só: rolam para os lados quando não cabem, com o item atual à vista, sem quebrar em duas linhas nem espremer (Features 069 a 071).
- Ações de um item (ex.: "Acabou", "Ainda tenho") abrem numa janela pequena por cima da tela, com o nome e os botões, nunca num quadro no fim da lista (Feature 072).
- Avisos (componente `Message`: carregando, informação, sucesso, alerta, erro) não ficam em cartão: são linhas de texto em fonte menor, com um marcador colorido pelo tipo na frente, sem fundo nem borda (Feature 058). Erro mantém `role="alert"`; o texto do aviso diz o tipo, a cor não é o único sinal.
- Lista de compras usável com uma mão: alvo de toque de pelo menos 44 px, marcar item com um toque, adicionar item sem sair da tela.
- Ação principal da tela em botão flutuante no canto inferior direito, acima da barra inferior (ex.: "Ler cupom", "Registrar compra").
- Apagar item de lista por gesto (deslizar) ou menu, sem lixeira em cada linha. Item marcado fica riscado e vai para o grupo recolhido "Completed (N)" no fim da lista.
- Lista que pode passar de 20 itens usa o controle de páginas único (`Pagination`, 20 por página) e busca por nome quando a pessoa precisa achar um item. No celular, ele fica numa linha só, com setas de 44 px nas pontas (Feature 073).
- Formulários em uma coluna, teclado numérico para quantidade e preço.
- Cupom entra pela leitura do QR Code da NFC-e com a câmera do celular, pelo próprio navegador. Foto e OCR do cupom estão fora de escopo (Product Vision).

## Padrões no computador

Pedido do Rafael (2026-12-23, Features 061 e 062). Toda tela nova ou alterada é conferida em 360, 768 e 1440 px.

- O conteúdo principal da tela usa a largura disponível e é o maior elemento; listas de apoio ficam menores, ao lado ou embaixo. Sem coluna vazia.
- Com mouse, toda ação tem um controle visível. Deslizar é atalho só do toque, nunca o único caminho nem um que a pessoa precise adivinhar.
- Botões e campos têm largura proporcional ao conteúdo; largura cheia só no celular.

## Contraste

- Texto e ícones que transmitem informação têm contraste de pelo menos 4,5:1 com o fundo (WCAG AA). Texto grande (24 px, ou 19 px em negrito) pode ter 3:1.
- As cores de status (sucesso, aviso, erro) e a secundária não passam como texto sobre branco. Elas ficam em bolinhas, ícones grandes e fundos; o texto usa o tom escuro (`--color-success-ink`, `--color-warning-ink`, `--color-error-ink`, `--color-primary-dark`).
- Status nunca é indicado só por cor: sempre há texto junto.

## Estilo visual

A partir da Feature 053, o estilo é o "casinha aconchegante" (referência: `docs/ui/mocks/aconchegante-celular.png` e `docs/ui/mocks/aconchegante-desktop.png`).

- Fundo creme; os poucos cartões (seções e resumos, ver "Padrões no celular") são brancos ou pastel (lilás, menta, pêssego, amarelo), com cantos bem arredondados e sombra leve. A cor principal continua roxa.
- Fonte arredondada e pesos fortes nos títulos e números; números importantes grandes, com uma linha curta embaixo.
- Emojis como ícones (menu, cartões, títulos de seção, categorias); o logo é o do protótipo: 🔮 e "Oraculum" em negrito na fonte do app (escolha do Rafael, 2026-12-17, no lugar do logo da 048). Bonequinhos dos membros são pessoas, nunca bichos. Botões do cabeçalho (tema, sino) usam emoji, em botão branco arredondado com sombra leve. Emoji nunca é a única informação: sempre há texto junto.
- Pessoas aparecem como bonequinhos em círculo colorido, com o nome embaixo quando houver espaço.
- Pouco texto: sem subtítulo que repete o título, frases curtas e com tom de conversa ("Vem aí ✨", "Tudo pronto! 🎉"). Mensagens de dados da família não mudam.
- Barra inferior do celular flutuante e arredondada, com o destino atual destacado.
- As regras de contraste, tema e idioma acima continuam valendo.

## Tema

Tema claro por padrão, com opção de escuro (Feature 046). Depois dela, toda cor nova de tela usa os tokens do tema, nunca cor fixa, e o contraste acima vale nos dois temas.

## Idioma

A interface é em português por padrão, com opção de inglês (Feature 044). Até a 044 ser concluída, texto novo de tela segue o padrão das telas existentes. Depois dela, todo texto novo de tela, inclusive mensagem de erro exibida e vinda do backend, entra nos dois idiomas no mesmo PR; texto fixo no código, fora das traduções, não passa na revisão. Dados digitados ou importados pela família não são traduzidos.

## Estados

Toda tela define estado vazio, carregando e erro, distintos entre si. Erro nunca aparece como lista vazia.

Tela nunca mostra ID técnico, nem em `aria-label`; registros de mesmo nome se diferenciam por dado que a pessoa entende.

## Seção "Interface" na spec

Specs com tela têm uma seção curta "Interface" com:

- Tela de referência (mock) ou "sem mock".
- Ações principais.
- Estados (vazio, carregando, erro) relevantes.
- Comportamento no celular.

Detalhes visuais (cores, espaçamentos, componentes) não são repetidos na spec: valem este documento e a Feature 006.
