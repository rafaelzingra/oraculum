# Features concluídas

Blocos das features já entregues, tirados do `docs/visao-do-produto.md` para que ele traga só o que falta fazer. São registro histórico, como as specs em `specs/`: não são reescritos, e evoluções entram em features novas que os referenciam. O status continua só na tabela "Status das Features" da visão do produto.

A 017 foi antecipada e implementada antes da Fase A. As features 001 a 016 estão descritas só nas suas specs.

### Feature 017 - Receipt Import

- **Problema:** digitar cada item da compra é lento.
- **Resultado esperado:** tirar foto do cupom no celular; o sistema lê o QR code da NFC-e, consulta a página pública da SEFAZ-SP e monta um rascunho da compra com data, estabelecimento e itens (descrição, quantidade, unidade, preço unitário); o usuário revisa e confirma. Descrições já associadas a produtos vêm preenchidas nas próximas vezes, e produtos e estabelecimentos novos podem ser criados no próprio fluxo.
- **Fora de escopo:** OCR do texto impresso, cupons de outros estados, consulta manual pela chave de acesso, PDF ou XML, vários cupons por operação, persistência da imagem ou da página consultada, dados do consumidor (CPF), serviços pagos.
- **Depende de:** 011, 013, 014 (cadastro de produto e estabelecimento no fluxo segue as regras da 011 e da 013; layout de celular segue `docs/regras-de-tela.md`).
- **Decisões tomadas:** cupons de São Paulo; desde 01/01/2026 o varejo de SP emite NFC-e (o CF-e SAT foi encerrado em 31/12/2025), e todo cupom traz QR code com link para a consulta pública. A leitura é pelo QR, sem custo. Se o QR não for lido ou a SEFAZ estiver indisponível, o usuário registra a compra manualmente (014). Nenhuma compra é criada sem confirmação.
- **Interface:** sem mock; ação de câmera a partir de `purchases.png`.
- **Especificação:** `specs/017-receipt-import` (QR da NFC-e). Riscos e decisões no Grill da feature.

### Feature 018 - Family Invitation

- **Problema:** só uma pessoa usa a família; a outra pessoa adulta da casa não vê os mesmos dados.
- **Resultado esperado:** o usuário gera um convite (link ou código) e outra pessoa, entrando com Google, passa a fazer parte da mesma família e vê os mesmos dados.
- **Fora de escopo:** envio de email, papéis e permissões diferentes entre usuários, troca entre várias famílias, saída ou remoção de usuário.
- **Depende de:** 003, 005.
- **Decisões tomadas:** os usuários entram com Google; um usuário pertence a uma única família.
- **Interface:** `family.png` (área de membros; convite é ação nova).

### Feature 019 - Catalog & Store Management

- **Problema:** produtos e mercados cadastrados errado não podem ser corrigidos, e a categoria em texto livre impede agrupar gastos.
- **Resultado esperado:** editar e excluir produtos e mercados; categoria escolhida de uma lista padronizada de categorias de supermercado.
- **Fora de escopo:** categorias personalizadas pelo usuário, mescla de produtos duplicados, cadastro automático de produtos a partir do cupom (034), endereço ou dados fiscais do mercado.
- **Depende de:** 011, 013.
- **Decisões tomadas:** nenhuma.
- **Interface:** sem mock; seguir `docs/regras-de-tela.md`.

### Feature 034 - Receipt Product Auto-Registration

- **Problema:** na primeira importação de um cupom (017), cada item precisa ser associado a um produto existente ou cadastrado à mão, um por vez; um cupom de 30 itens exige 30 cadastros ou associações. Um cadastro automático simples duplicaria o mesmo produto a cada mercado, porque a descrição é texto livre de cada varejista e a página pública da SEFAZ-SP mostra só o código interno do mercado, não o código de barras.
- **Resultado esperado:** ao revisar o rascunho do cupom, os itens sem produto associado vêm marcados para cadastro automático. O produto criado recebe só os campos do catálogo da 011: nome a partir da descrição, unidade pela equivalência da 017 (UN, KG, G, L, ML) e categoria sugerida da lista padronizada da 019, confirmada pela pessoa. Quantidade, peso e preço vão para o item da compra, como já acontece na 017. Antes de criar, o sistema sugere produtos da família com nome parecido, e a pessoa escolhe entre usar o existente ou criar um novo. Tudo é gravado numa única confirmação, junto com as associações de descrição da 017.
- **Fora de escopo:** base externa de produtos ou código de barras (Cosmos e similares), leitura do XML da NFC-e, associação pelo par mercado + código interno do item, mescla de produtos já duplicados, associação entre famílias, biblioteca de busca aproximada ou extensão nova no PostgreSQL, serviços pagos.
- **Depende de:** 017, 019.
- **Decisões tomadas:** categoria sugerida da lista padronizada da 019 e confirmada pela pessoa, sem categoria padrão provisória; itens sem associação vêm marcados para cadastro automático, com opção de desmarcar e associar a um produto existente; a sugestão de produtos parecidos entra nesta feature, por comparação simples das palavras do nome normalizado entre os produtos da família; a associação por mercado + código interno fica fora, porque a associação por descrição da 017 já resolve compras repetidas no mesmo mercado e o código não ajuda entre mercados.
- **Interface:** sem mock; tela de revisão do cupom da 017, seguindo `docs/regras-de-tela.md`.

### Feature 020 - Purchase Management

- **Problema:** compras registradas com erro não podem ser corrigidas e a lista de compras realizadas não mostra o total.
- **Resultado esperado:** editar e excluir compras e seus itens; ver total e quantidade de itens de cada compra (tela "Compras Realizadas" do mock).
- **Fora de escopo:** descontos, formas de pagamento, impostos.
- **Depende de:** 014.
- **Decisões tomadas:** total é derivado dos itens, sem persistência própria.
- **Interface:** `purchases.png`.

### Feature 021 - Mobile Experience

- **Problema:** o uso principal é no celular, inclusive dentro do mercado, e as telas foram pensadas para desktop.
- **Resultado esperado:** navegação, lista de compras e registro de compra usáveis no celular conforme `docs/regras-de-tela.md`.
- **Fora de escopo:** app nativo, uso offline, notificações push.
- **Depende de:** 006, 012, 014.
- **Decisões tomadas:** uso pelo navegador do celular.
- **Interface:** `shopping_list.png`, `purchases.png` adaptados ao celular.

### Feature 035 - Receipt Bulk Registration

- **Problema:** no teste real da 034, o cadastro automático ainda exige ação item a item: a unidade fica vazia sempre que o código do cupom não está na equivalência da 017 (UN, KG, G, L, ML), e a categoria fica vazia quando não é identificada, então cada linha precisa ser preenchida à mão antes de confirmar. Num cupom de 200 itens isso torna a importação inviável.
- **Resultado esperado:** um cupom com qualquer número de itens pode ser confirmado sem preencher nada linha a linha. Todo produto novo já vem com unidade e categoria preenchidas: a unidade inferida do código de unidade do próprio item da NFC-e (incluindo variações comuns como PC, PCT, CX, LT, FD, DZ) e a categoria sugerida, ou "Other" quando não identificada. A pessoa corrige só o que estiver errado e pode fazer isso em lote: selecionar vários itens e aplicar a mesma categoria ou unidade de uma vez, ou filtrar os itens que ficaram em "Other".
- **Fora de escopo:** conversão entre unidades (por exemplo, caixa com 12 unidades), base externa de produtos ou código de barras, aprendizado ou IA para categorizar, mudança na sugestão de produtos parecidos da 034, edição em lote fora da tela de revisão do cupom.
- **Depende de:** 017, 019, 034.
- **Decisões tomadas:** substitui a decisão da 034 de não ter categoria padrão: categoria não identificada vira "Other", sem bloquear a confirmação; código de unidade do cupom não reconhecido vira "unidade", sem bloquear a confirmação; nenhuma compra é criada sem a confirmação única da 034; a meta é confirmar um cupom de 200 itens sem ação obrigatória por item.
- **Interface:** sem mock; tela de revisão do cupom da 017/034, seguindo `docs/regras-de-tela.md`.

### Feature 036 - Receipt Product Matching

- **Problema:** o cupom só reconhece um produto pela descrição exata já associada antes (017). A mesma coisa aparece com descrições diferentes em cada mercado e em cada marca ("LEITE INTEG PIRAC 1L", "LT INTEGRAL ITALAC 1L"), então na primeira vez que cada descrição aparece o padrão da 034/035 é criar um produto novo, e a sugestão de parecidos passa despercebida num cupom de 200 itens. O catálogo fica com "Leite integral" duplicado, e despensa, sugestões e insights passam a contar o mesmo produto em pedaços.
- **Resultado esperado:** ao importar um cupom, itens que já existem no catálogo da família vêm ligados ao produto certo, mesmo vindos de outro mercado, de outra marca ou com outra descrição. O reconhecimento usa, nesta ordem: a descrição já associada (017); o código de barras (GTIN) do item, quando o código exibido no cupom for um GTIN válido; e a semelhança alta entre a descrição e o nome de um produto da família. Os itens ligados automaticamente aparecem identificados na revisão, e a pessoa pode trocar o produto antes de confirmar. Na confirmação, a descrição e o GTIN do item ficam associados ao produto escolhido, para as próximas compras. Nenhuma confirmação cria um produto com o mesmo nome de outro da família, nem dois produtos com o mesmo nome no mesmo cupom.
- **Fora de escopo:** base externa de produtos ou de códigos de barras (Cosmos e similares), leitura do XML da NFC-e, associação por código interno do mercado (código que não é GTIN válido), mescla de produtos já duplicados, mudança no cadastro manual do catálogo (011/019), associação entre famílias, IA ou aprendizado de máquina, biblioteca de busca aproximada ou extensão nova no PostgreSQL, serviços pagos.
- **Depende de:** 017, 034, 035.
- **Decisões tomadas:** o produto do app é genérico ("Leite integral") e reúne várias marcas, embalagens, descrições e GTINs; marca, tamanho e embalagem na descrição não impedem a ligação. O GTIN identifica a variante (uma marca e embalagem), não o produto, então vários GTINs podem apontar para o mesmo produto, e um GTIN nunca cria produto sozinho. A página pública da SEFAZ-SP mostra o código do produto informado pelo mercado: muitos mercados usam o próprio GTIN, outros usam código interno; só código com dígito verificador válido e fora do prefixo 2 (uso interno, como itens pesados) conta como GTIN, e sem GTIN o reconhecimento segue pela descrição e pela semelhança. A ligação automática por semelhança só acontece quando um único produto da família tem semelhança alta; com mais de um candidato ou semelhança baixa, o item segue como hoje (produto novo com sugestão de parecidos). Ligação errada se corrige na revisão do cupom, e nenhuma compra é criada sem a confirmação única da 034. As associações são por família.
- **Interface:** sem mock; tela de revisão do cupom da 017/034/035, seguindo `docs/regras-de-tela.md`.

### Feature 037 - Receipt Description Normalization

- **Problema:** a descrição do item na NFC-e é abreviada e traz marca e tamanho ("L TOSC SADIA", "QJO COALHO TIROLEZ KG"). O nome sugerido pela 034 repete esse texto, às vezes ilegível, e a 036 só reconhece o produto quando a descrição já foi ligada antes, tem GTIN ou se parece com o nome de um produto da família. Itens pesados, como linguiça e queijo, não trazem GTIN, e uma descrição abreviada quase nunca se parece com o nome genérico ("Linguiça toscana").
- **Resultado esperado:** ao importar um cupom, os itens que a 036 não reconheceu recebem, numa única consulta a um modelo de IA, um nome genérico sem marca, tamanho ou embalagem ("Linguiça toscana", "Queijo coalho") e uma categoria da lista padronizada da 019. Quando o nome genérico é o de um produto que já existe na família, o item vem ligado a esse produto, identificado como sugestão da IA, como a 036 faz com as outras ligações. A pessoa revisa e corrige na tela de revisão do cupom, inclusive em lote (035), antes da confirmação única. Se a IA não responder, demorar ou devolver algo inválido, ou se não houver chave configurada, a importação segue exatamente como antes, sem bloquear.
- **Fora de escopo:** renomear ou mesclar produtos já cadastrados, normalização fora da importação do cupom, consulta de código de barras em base externa (Cosmos e similares), conversa ou comando em texto livre com a IA, foto ou OCR do cupom, provedor de IA pago, aprendizado ou ajuste do modelo com os dados da família.
- **Depende de:** 017, 019, 034, 035, 036.
- **Decisões tomadas:** escolha do Rafael (2026-12-13): IA no momento da importação, pelo free tier do Gemini Flash (Google AI Studio), sem custo; provedor pago, consulta de EAN no Cosmos e normalização posterior por agente foram descartados. Só vão para a IA as descrições dos itens não reconhecidos pela 036 e os nomes e categorias dos produtos da família, nunca CPF, valores, estabelecimento ou dados de pessoas. O free tier permite ao Google usar as entradas, e o Rafael aceitou isso (2026-12-13), porque são só itens de compra. Uma chamada por cupom, com todos os itens não reconhecidos. Descrições já ligadas (017/036) não vão para a IA, então o uso cai à medida que o catálogo cresce. O resultado é sempre sugestão, nunca grava nada sem a confirmação única da 034, e não cria produto com nome repetido (036). A chave da API fica fora do código: variável de ambiente no desenvolvimento e SSM Parameter Store em produção (023). Isto não é um assistente em linguagem natural (Non Goals): não há conversa, só uma etapa automática do import revisada pela pessoa. Free tier: se o Google mudar ou encerrar o plano gratuito, a funcionalidade é desligada pela ausência da chave, sem afetar o import.
- **Interface:** sem mock; tela de revisão do cupom da 017/034/035/036, seguindo `docs/regras-de-tela.md`.

### Feature 038 - Shopping Menu

- **Problema:** a tela de Shopping junta tudo numa página só: catálogo de produtos, cadastro de produto, lista de compras, leitura do cupom, compra manual e histórico de compras. Ela ficou longa demais, e no celular é preciso rolar muito para achar a seção certa.
- **Resultado esperado:** ao entrar em Shopping, a pessoa vê um menu em grade de quadradinhos, um para cada seção: Lista de compras, Ler cupom, Produtos (lista e cadastro de produto), Compra manual e Histórico de compras. Um toque abre a seção na sua própria tela, com um caminho de volta ao menu. Cada tela tem endereço próprio, então o botão voltar do navegador e do celular volta ao menu, e um link pode abrir uma seção direto. O botão flutuante "Ler cupom" continua disponível.
- **Fora de escopo:** submenu em Família, Despensa, Mercados ou outras telas; mudança no conteúdo e nas regras de cada seção; paginação (039); fotos e grade de produtos (041 e 042).
- **Depende de:** 017, 019, 020, 021, 025.
- **Decisões tomadas:** escolha do Rafael (2026-12-14): só Shopping ganha submenu agora; Família, Despensa e Mercados ficam numa tela só. O cadastro de produto fica dentro de Produtos, como ação da lista, para não ter dois quadradinhos para o mesmo assunto.
- **Interface:** sem mock; grade de quadradinhos com ícone e nome, alvo de toque de 44 px, duas colunas a 360 px, seguindo `docs/regras-de-tela.md`.

### Feature 039 - Long Lists

- **Problema:** as listas cresceram com o uso real. A revisão de um cupom de 200 itens, o catálogo de produtos, a despensa e as compras realizadas obrigam a rolar muito a tela no celular para achar um item ou chegar ao fim. Além disso, várias telas mostram o ID técnico dos registros (mercado, produto, compra, membro, família), que não diz nada para a pessoa e ocupa espaço.
- **Resultado esperado:** toda lista que pode passar de uma tela mostra uma página de tamanho fixo por vez, com página anterior e próxima, a indicação "página X de Y" e o total de itens. Vale para a revisão do cupom, o catálogo, a despensa, as compras realizadas, os itens de uma compra, os mercados e as demais listas longas do app. Catálogo, despensa e revisão do cupom ganham busca por nome. Busca e filtros que já existem (status da despensa, "Other" do cupom) se combinam com a paginação e voltam para a primeira página quando mudam. A lista de compras não é paginada: os itens marcados ficam recolhidos num grupo "Comprados (N)" no fim, que abre com um toque. Nenhuma tela mostra ID técnico, nem em listas, seletores, títulos ou textos lidos por leitor de tela. As regras de listas longas e de não mostrar IDs entram em `docs/regras-de-tela.md` para as próximas telas.
- **Fora de escopo:** rolagem infinita, ordenação escolhida pela pessoa, paginação nas APIs, grade de produtos (042), fotos (041), mudança nas ações de cada lista.
- **Depende de:** 019, 020, 025, 026, 035, 038.
- **Decisões tomadas:** o volume de uma família cabe numa resposta da API, então a paginação é só na tela; paginar a API fica para quando o volume exigir. Na revisão do cupom, selecionar todos, aplicar em lote e confirmar valem para todos os itens do filtro atual, não só para a página visível, e nenhum item fica de fora da confirmação por estar em outra página. Todas as telas usam o mesmo controle de paginação e o mesmo tamanho de página. A lista de compras fica sem paginação porque é usada dentro do mercado, marcando item com um toque. Escolha do Rafael (2026-12-14): IDs não aparecem em nenhuma tela. Quando dois registros têm o mesmo nome (por exemplo, dois membros), a tela os diferencia por um dado que a pessoa entende, como data, mercado ou categoria. Os IDs continuam existindo nas APIs e nos endereços internos.
- **Interface:** sem mock; controles de página com alvo de toque de 44 px, seguindo `docs/regras-de-tela.md`.

### Feature 040 - Pantry Cleanup

- **Problema:** a despensa estimada (026) mostra todo produto já comprado. Um produto que acabou e que a família não pretende comprar de novo fica para sempre como "sem estoque", e importar cupons antigos enche a despensa de itens que já saíram da rotina. A despensa só cresce.
- **Resultado esperado:** a pessoa pode remover qualquer produto da despensa por gesto ou menu, com a opção de desfazer logo em seguida. Além disso, um produto sem estoque sai da despensa sozinho quando passa de três vezes o seu intervalo normal de recompra sem ser comprado (com o intervalo padrão de 30 dias da 026, isso dá 90 dias). Um produto removido, pela pessoa ou pela regra, volta para a despensa automaticamente se for comprado de novo, inclusive pelo cupom. Produto fora da despensa não entra nas sugestões da lista (027) nem conta como disponível nas receitas (033). O catálogo e o histórico de compras não mudam.
- **Fora de escopo:** excluir o produto do catálogo ou suas compras, tela de produtos removidos para restaurar, prazo configurável pela pessoa, regra baseada em número de compras.
- **Depende de:** 026, 027, 033.
- **Decisões tomadas:** a despensa é estimada a partir das compras (026), então remover não apaga nada: só esconde o produto até a próxima compra dele. A regra automática usa o intervalo de recompra do próprio produto, e não um número de compras da família, porque um produto comprado uma vez por mês não deve sumir depois de três idas semanais ao mercado. O múltiplo de três vezes o intervalo é fixo nesta feature.
- **Interface:** `pantry.png`; remover por gesto ou menu, conforme `docs/regras-de-tela.md`.

### Feature 041 - Product Photos

- **Problema:** as telas de produtos são só texto, e achar um produto de relance no catálogo, na despensa ou na lista de compras é lento.
- **Resultado esperado:** cada produto aparece com uma foto ilustrativa, buscada pelo nome genérico do produto ("Linguiça toscana", "Papel higiênico") num banco gratuito de fotos, ou com um ícone da categoria do produto (lista padronizada da 019) quando não há foto. A busca acontece sozinha quando um produto é criado, por qualquer caminho (cadastro manual, cupom, normalização da 037), e uma vez para os produtos que já existem, sem atrasar o cadastro nem a importação; enquanto a foto não chega, aparece o ícone. A pessoa pode trocar a foto por outra das opções da mesma busca, ou remover a foto e voltar ao ícone; a escolha dela não é refeita automaticamente. Renomear o produto não troca a foto escolhida. A imagem aparece em miniatura no catálogo, na despensa, na lista de compras e na revisão do cupom.
- **Fora de escopo:** URL de imagem pedida a um modelo de IA (incluindo a chamada da 037), busca pelo código de barras, foto enviada ou tirada pela pessoa, cópia de imagens além da miniatura escolhida, outros bancos de imagem além do escolhido, dados nutricionais, grade de produtos (042), serviços pagos.
- **Depende de:** 019, 037.
- **Decisões tomadas:** escolha do Rafael (2026-12-14): o produto do app é genérico (036), então uma foto genérica do nome serve, e a busca pelo código de barras foi descartada porque raramente acharia a foto. A foto não vem do Gemini: um modelo de linguagem devolve URLs de imagem com aparência certa que muitas vezes não existem. Fontes anteriores: Pexels (parou de emitir chaves) e Pixabay (2026-12-15, fotos de banco que nem sempre pareciam o produto). Por escolha do Rafael (2026-12-16), a fonte passou a ser o Open Food Facts, que traz fotos reais das embalagens vendidas no Brasil: busca textual pelo nome (`cgi/search.pl`, país `br`, idioma `pt`), sem chave, usando a foto da frente (200 px). A política de uso pede User-Agent com o nome do app e um contato (`Oraculum/1.0 (contato)`, contato na variável `OFF_CONTACT`) e limita a busca a 10 chamadas por minuto por IP, então o teto é de 8 buscas de produto por minuto, uma chamada por produto. O Open Food Facts só tem alimentos e bebidas, então, por escolha do Rafael (2026-12-16), a categoria da 019 escolhe o projeto irmão, que roda o mesmo software e a mesma API: higiene no Open Beauty Facts, pet no Open Pet Food Facts, limpeza no Open Products Facts e as demais, inclusive "Other", no Open Food Facts; a cota de 8 por minuto vale para os quatro juntos. Cada produto é buscado uma vez e o resultado (achou ou não) fica guardado; cada busca fica em cache por 24 horas (por termo, para todas as famílias), para poupar a cota. A foto escolhida é baixada e guardada no banco e servida pelo próprio backend; só as opções do diálogo de troca vêm direto do Open Food Facts. No diálogo, cada opção mostra o nome e a marca do produto. As fotos são CC BY-SA 3.0, então a tela mostra "Fotos: Open Food Facts · CC BY-SA" com links (os projetos irmãos são da mesma associação, com a mesma licença) onde há fotos ou resultados. Só vai para o Open Food Facts o nome do produto, nunca dados da família. Na troca de fonte (migrations V15 e V16, esta para os "sem foto" de higiene, pet e limpeza), as fotos do Pixabay, inclusive as escolhidas pela pessoa, e os "sem foto" voltam a ser buscados; a remoção feita pela pessoa continua valendo. `PHOTOS_ENABLED=false` desliga a busca; desligada, ou com o Open Food Facts fora do ar, tudo funciona com os ícones. Unsplash (50 buscas por hora sem aprovação) e Wikimedia Commons (resultados pouco relevantes para produtos de mercado) foram avaliados e descartados.
- **Interface:** sem mock; miniatura nas linhas atuais, seguindo `docs/regras-de-tela.md`.

### Feature 042 - Product Grid

- **Problema:** no catálogo e na despensa cada produto ocupa uma linha de ponta a ponta da tela; no celular cabem poucos produtos por vez e a tela é quase só texto.
- **Resultado esperado:** a tela Produtos (038) e a despensa mostram os produtos em grade de cartões quadrados, com a imagem da 041 e o nome embaixo; na despensa o cartão mostra também o status (texto, não só cor). Um toque no cartão abre as ações que hoje ficam na linha: editar e excluir em Produtos; "acabou", "ainda tenho" e remover (040) na despensa. A grade tem duas colunas a 360 px e mais colunas em telas maiores, sem rolagem horizontal. Busca, filtros e paginação da 039 continuam valendo na grade.
- **Fora de escopo:** grade na lista de compras, na revisão do cupom e no histórico de compras; alternar entre grade e linhas; arrastar para reordenar; novas ações nos produtos.
- **Depende de:** 038, 039, 040, 041.
- **Decisões tomadas:** a lista de compras continua em linhas, porque dentro do mercado marcar item com um toque é mais rápido que abrir um cartão; a revisão do cupom continua em linhas, porque cada item tem campos editáveis.
- **Interface:** sem mock; o PR traz print de celular da grade, seguindo `docs/regras-de-tela.md`.

### Feature 044 - Language Selection

- **Problema:** a interface mistura inglês e português: telas, botões, categorias, feriados e datas em inglês; mensagens de erro do backend, receitas e textos do cupom em português. A família fala português e nenhum documento define o idioma das telas.
- **Resultado esperado:** todo texto da interface (telas, botões, rótulos, categorias padronizadas da 019, nomes dos feriados da 029, estados vazio/carregando/erro e mensagens de erro, inclusive as que vêm do backend) existe em português e em inglês. Um seletor PT/EN troca o idioma na hora, sem perder o que está na tela, e a escolha fica guardada para a pessoa. Datas, horas e números seguem o idioma escolhido; valores continuam em reais (R$) nos dois idiomas.
- **Fora de escopo:** traduzir dados digitados ou importados (nomes de produtos, mercados, membros, compromissos, descrições do cupom); traduzir o catálogo de receitas da 033; outros idiomas; tradução automática; detectar o idioma pelo navegador.
- **Depende de:** nenhuma pendente.
- **Decisões tomadas:** pedido do Rafael (2026-12-15). Português é o idioma padrão, inclusive no primeiro acesso e na tela de login. A escolha é de cada pessoa, não da família. O catálogo de receitas continua só em português. Não há tela de configurações (045): o seletor fica no cabeçalho ou no menu do avatar. Onde guardar a escolha e o lugar exato do seletor são definidos no Grill.
- **Interface:** sem mock; seletor PT/EN seguindo `docs/regras-de-tela.md`; o PR traz prints de celular de uma tela nos dois idiomas.

### Feature 045 - Header Cleanup

- **Problema:** o cabeçalho e o menu têm elementos que não fazem nada (busca global, botão Settings no canto inferior do menu), o logo não leva a lugar nenhum, o botão do usuário mostra o e-mail e só tem "Expire cookie", e o histórico de compras abre todos os itens de todas as compras de uma vez.
- **Resultado esperado:** a busca global do cabeçalho e o botão Settings do menu deixam de existir. O logo Oraculum, no desktop e no celular, leva à home (Dashboard da 031). O botão do usuário vira um avatar redondo (sem o e-mail ao lado); um toque abre um menu com o nome ou e-mail da pessoa e a ação "Sair", que encerra a sessão e volta para a tela de login. No histórico de compras cada compra aparece recolhida (data, estabelecimento e total) e abre os itens com um toque; editar e excluir (020) continuam dentro da compra aberta.
- **Fora de escopo:** tela de configurações; foto enviada pela pessoa; trocar de conta sem sair; sino de notificações (047); tema (046); busca dentro das telas (039 continua valendo).
- **Depende de:** 020, 031.
- **Decisões tomadas:** pedido do Rafael (2026-12-15). Não existe tela de configurações: o que for preferência da pessoa (idioma da 044, tema da 046) fica no cabeçalho ou no menu do avatar. "Sair" substitui "Expire cookie". Todas as compras do histórico começam recolhidas. Se o avatar mostra a foto da conta Google ou as iniciais é definido no Grill.
- **Interface:** sem mock; o PR traz prints de celular do cabeçalho, do menu do avatar aberto e do histórico recolhido, seguindo `docs/regras-de-tela.md`.

### Feature 046 - Dark Theme

- **Problema:** o app só tem tema claro, e à noite a tela branca incomoda.
- **Resultado esperado:** um botão ao lado do sino, no cabeçalho, alterna entre tema claro e escuro na hora, sem recarregar a página nem perder o que está na tela. Todas as telas, estados (vazio, carregando, erro) e componentes funcionam nos dois temas, com o contraste de `docs/regras-de-tela.md`. A escolha fica guardada para a pessoa.
- **Fora de escopo:** temas além de claro e escuro, cores personalizadas, troca automática por horário.
- **Depende de:** 045.
- **Decisões tomadas:** pedido do Rafael (2026-12-15). O tema claro atual é o padrão no primeiro acesso. O escuro troca só os tokens de cor do frontend; fotos de produto (041) não mudam. Se a escolha fica no aparelho ou na conta, e se o primeiro acesso segue o tema do sistema, é definido no Grill.
- **Interface:** sem mock; o PR traz prints de celular de duas telas nos dois temas.

### Feature 047 - Notifications

- **Problema:** o sino do cabeçalho não faz nada, e a pessoa só descobre um compromisso, uma conta, um item novo na lista ou um produto acabando se abrir cada tela.
- **Resultado esperado:** o sino mostra um número com o total de avisos não lidos e, ao toque, a lista de avisos, do mais novo para o mais antigo; tocar num aviso leva à tela dele. Os avisos são: compromisso, aniversário ou feriado da família nos próximos 7 dias (028, 029); conta com vencimento nos próximos 7 dias (030); item adicionado à lista de compras por outro membro (012, 025) ou sugerido pelo app (027); produto da despensa estimada com estoque baixo (026). A lista se atualiza ao abrir o app e ao voltar à aba. A pessoa pode marcar avisos como lidos.
- **Fora de escopo:** notificação push no celular, e-mail, WhatsApp ou SMS (o Google Calendar já avisa os compromissos no celular); atualização em tempo real; escolher quais tipos de aviso receber; avisos de outras telas.
- **Depende de:** 025, 026, 027, 028, 029, 030, 045.
- **Decisões tomadas:** pedido do Rafael (2026-12-15). Os avisos são derivados dos dados que já existem; o que entrou ou mudou antes de a pessoa abrir o app também aparece. O que a própria pessoa adicionou à lista não gera aviso para ela. Lido é por pessoa. Como "lido" é guardado, por quanto tempo o aviso fica na lista e se o sino agrupa avisos repetidos são definidos no Grill.
- **Interface:** sem mock; o PR traz prints de celular do sino com número e da lista aberta, seguindo `docs/regras-de-tela.md`.

### Feature 048 - Interface Polish

- **Problema:** no uso real (2026-12-16) várias telas ficaram desajeitadas: o logo Oraculum virou um texto com cara de título e ganha destaque ao passar o mouse; o seletor de idioma (044) ocupa espaço demais no cabeçalho; os botões do cabeçalho ficam espalhados; na tela de mercados (016) a lista de itens comprados aparece inteira e deixa a tela enorme; no calendário (030) as contas mostram os botões de editar e excluir o tempo todo, e botões e cards são grandes demais.
- **Resultado esperado:** um logo novo, em imagem (SVG), no lugar do texto, no desktop e no celular, que leva ao Dashboard (031) e não muda de aparência ao passar o mouse ou ao focar, além do contorno de foco do teclado. O seletor de idioma fica compacto (só "PT"/"EN" ou ícone), do tamanho dos demais botões do cabeçalho. Todos os botões do cabeçalho (idioma, tema, sino, avatar) ficam juntos à direita. Na tela de mercados, as compras de cada mercado aparecem recolhidas, como no histórico de compras (045), e abrem os itens com um toque. No calendário, cada conta mostra só um ícone de lápis (editar) e um X (excluir), discretos, e os cards de contas e compromissos ficam menores, sem perder a área de toque mínima de `docs/regras-de-tela.md`.
- **Fora de escopo:** novas telas ou ações; mudar o que cada botão faz; redesenho de outras telas; favicon e ícone do app instalado.
- **Depende de:** 016, 030, 044, 045, 046.
- **Decisões tomadas:** pedido do Rafael (2026-12-16). O logo funciona nos dois temas (046). Excluir uma conta continua pedindo confirmação.
- **Interface:** sem mock; o PR traz prints de celular do cabeçalho, da tela de mercados e do calendário com contas.

### Feature 049 - Notification Dates

- **Problema:** os avisos do sino (047) chegam atrasados e com data errada. Causa provável no código (`frontend/src/services/notifications.ts`): compromisso, aniversário, feriado e conta recebem como data o dia do fato menos 7 dias, e não o dia do fato, então um compromisso de hoje aparece como "há 7 dias" e vai para o fim da lista; despensa e sugestões são sempre datadas de hoje. Além disso, o sino só relê os dados ao abrir o app, ao voltar à aba ou ao abrir o painel, então com o app aberto o número não muda.
- **Resultado esperado:** cada aviso mostra a data do fato: o dia do compromisso, do aniversário, do feriado ou do vencimento ("hoje", "amanhã", "em 3 dias"); o item adicionado à lista mostra quando foi adicionado. A lista ordena os avisos de compromisso e conta pelo mais próximo, e um aviso de hoje nunca fica abaixo de um de daqui a vários dias. O sino relê os dados a cada 5 minutos enquanto a aba está visível, além dos momentos que já existem.
- **Fora de escopo:** push, e-mail, tempo real (WebSocket/SSE), novos tipos de aviso, escolher tipos de aviso.
- **Depende de:** 047.
- **Decisões tomadas:** pedido do Rafael (2026-12-16). Avisos já marcados como lidos continuam lidos se a chave não mudar. Como ordenar entre si avisos sem data de fato (despensa, sugestão) e avisos com data é definido no Grill.
- **Interface:** sem mock; o PR traz print de celular da lista aberta com avisos de hoje e de dias seguintes.

### Feature 050 - Remove Product Photos

- **Problema:** as fotos de produto (041) não ficaram boas: muitas não parecem o produto genérico da família, e o Rafael desistiu delas (2026-12-16).
- **Resultado esperado:** todos os produtos aparecem com o ícone da categoria (019), em todas as telas que hoje mostram foto (catálogo, grade da 042, despensa, lista de compras, revisão do cupom). Sai tudo da 041: busca no Open Food Facts e projetos irmãos, cache de buscas, fotos guardadas no banco, diálogo de troca e remoção de foto, crédito "Fotos: Open Food Facts", variáveis `OFF_CONTACT` e `PHOTOS_ENABLED` e a documentação delas. Uma migration remove as tabelas e colunas de foto.
- **Fora de escopo:** novos ícones de categoria; outra fonte de imagens; foto enviada pela pessoa.
- **Depende de:** 041, 042.
- **Decisões tomadas:** pedido do Rafael (2026-12-16): "tira tudo e deixa a foto da categoria". A grade da 042 continua, com o ícone no lugar da foto. As fotos guardadas são apagadas, sem cópia.
- **Interface:** sem mock; o PR traz prints de celular da grade de produtos e da lista de compras com ícones.

### Feature 053 - Cozy Visual Refresh

- **Problema:** o app funciona, mas é sóbrio e cheio de texto, parece um sistema de controle. O Rafael quer se sentir bem usando, não fazendo um trabalho mecânico.
- **Resultado esperado:** todas as telas adotam o estilo "casinha aconchegante" da seção "Estilo visual" de `docs/regras-de-tela.md`: fundo creme, cartões pastel bem arredondados, emojis como ícones (menu, cartões, categorias), bonequinhos da família, saudação pelo horário ("Bom dia, Rafael! ☀️") e menos texto (sem subtítulos explicativos que repetem o título). O Dashboard ganha a fileira de bonequinhos da família, os quatro cartões coloridos e "Hoje na família". A lista de compras ganha barra de progresso do carrinho, o emoji da categoria em cada item e uma mensagem quando tudo for marcado. A agenda ganha emoji nos dias com evento e a lista "Vem aí". O desktop segue o mesmo estilo, com sidebar em cartão.
- **Fora de escopo:** funcionalidade nova (missões, sequência, placar, mascote); mudar fluxos, regras ou dados da família; trocar o logo da 048; animações além de transições simples.
- **Depende de:** 044, 045, 046, 047, 048, 050.
- **Decisões tomadas:** escolha do Rafael (2026-12-16) da opção A entre três protótipos. A cor principal continua roxa e o logo era o da 048; depois do merge, o Rafael (2026-12-17) trocou pelo logo do protótipo (🔮 Oraculum) e pediu fundo creme, botões do cabeçalho com emoji e bonequinhos humanos, como no protótipo. O cabeçalho mantém os botões da 048 (idioma, tema, sino, avatar), mesmo onde o protótipo mostra menos. O ícone de categoria que a 050 deixa no lugar das fotos passa a ser um emoji por categoria. Vale nos dois temas (046) e nos dois idiomas (044), com o contraste de `docs/regras-de-tela.md`. Se cada pessoa escolhe o próprio bonequinho (e onde isso é guardado) ou se ele é atribuído automaticamente, se os emojis usam a fonte do aparelho ou uma fonte de emoji fixa, se a fonte arredondada é uma webfont nova (e como é carregada) e como fica o tema escuro são definidos no Grill.
- **Interface:** `docs/ui/mocks/aconchegante-celular.png` (Início, Lista e Agenda) e `docs/ui/mocks/aconchegante-desktop.png`; protótipo navegável no canvas https://claude.ai/artifact/1gyxa5gyPKNfnvKxBQfGn4 (opção A). Os dados, o logo e os elementos dos protótipos que não existem no app (por exemplo "Paguei", "Convidar", "Que tal levar também?") são exemplos e não entram na 053. O PR traz prints de celular das telas principais nos dois temas.

### Feature 055 - Member Gender Avatar

- **Problema:** o bonequinho de cada membro (053) é sorteado pelo id, entre homens, mulheres, crianças e idosos. Um homem cadastrado pode aparecer como mulher, e vice-versa, e o Rafael não tem como corrigir.
- **Resultado esperado:** ao cadastrar ou editar um membro, dá para informar o gênero: masculino, feminino ou não informado (padrão). Membro masculino ganha um bonequinho masculino; feminino, um feminino. O bonequinho continua estável por pessoa (mesmo emoji e cor a cada acesso) e só muda se o gênero mudar. Vale em todas as telas que mostram o bonequinho (hoje, a fileira da família no Dashboard), nos dois temas e nos dois idiomas.
- **Fora de escopo:** escolher o emoji à mão; foto do membro; bonequinho por idade (criança, adulto, idoso) pela data de nascimento; outros usos do gênero no app (textos, saudação, relatórios).
- **Depende de:** 004, 010, 053.
- **Decisões tomadas:** pedido do Rafael (2026-12-18): "se for homem usa emoji masculino". O gênero é um campo opcional do membro, guardado no banco com migration (022); membros já cadastrados ficam como não informado e mantêm o sorteio atual até alguém editar. Os bonequinhos continuam pessoas com tons de pele variados, como na 053. Os emojis de cada grupo e se o não informado passa a usar só emojis neutros (🧑) são definidos no Grill.
- **Interface:** sem mock; o campo entra no formulário de membro existente, seguindo `docs/regras-de-tela.md`. O PR traz prints de celular do cadastro de membro e do Dashboard com os bonequinhos.

### Feature 056 - Production Security Review

- **Problema:** o app está em produção num endereço público e o repositório também é público. Ninguém verificou, com o app no ar, se dá para ver ou mudar dados de outra família, entrar sem login, abusar de endpoints públicos ou achar segredos expostos.
- **Resultado esperado:** uma revisão de segurança do app em produção e do código, registrada em `specs/056-production-security-review/security-review.md`, com cada achado classificado (crítico, alto, médio, baixo), onde está e como reproduzir. Cobre no mínimo: isolamento entre famílias em todos os endpoints (trocar ids na URL e no corpo); endpoints públicos (`/auth/**`, convite, callback do calendário) e o que eles aceitam; a lista de acesso (`ALLOWED_EMAILS`) em todos os caminhos de cadastro e login; cookie da sessão, JWT e logout; limite de tentativas; security headers e CORS no CloudFront; acesso direto à Function URL sem o CloudFront; segredos no bundle do frontend, no repositório e nos logs; dados pessoais nos logs; permissões IAM, buckets S3 e parâmetros SSM criados pelo Terraform; dependências com CVE conhecida. Achados críticos e altos são corrigidos no próprio PR da feature, cada um com teste que reproduz o problema; médios e baixos viram itens no documento, e o Rafael decide se viram features.
- **Fora de escopo:** pentest pago ou ferramenta paga; AWS WAF, Shield Advanced ou qualquer serviço que passe do teto de R$ 5 por mês; teste de carga ou de negação de serviço contra a produção; bug bounty.
- **Depende de:** 024.
- **Decisões tomadas:** pedido do Rafael (2026-12-18): "verificar segurança do app já que ele está público". Os testes contra a produção usam só contas e famílias do próprio Rafael e não apagam nem alteram dados reais dele; o que precisar de duas famílias roda no ambiente local. Quais ferramentas gratuitas de varredura entram (por exemplo OWASP ZAP em modo baseline, gitleaks, `npm audit`) é definido no Grill.
- **Interface:** sem tela nova.

### Feature 057 - Calendar Day Window

- **Problema:** no uso real (2026-12-18), a esposa do Rafael achou difícil criar um evento no calendário (028): toca no dia, desce até o card do dia, toca em "Adicionar evento", desce de novo até o formulário e só então preenche. Tocar num dia com evento (por exemplo o Natal, dia 25) não mostra o que é nem a descrição. Para mudar o horário de um evento, ela teve que apagar e criar de novo, porque o app não edita, e não há como marcar um compromisso como feito. A tela tem cards demais, um embaixo do outro: o mês, a lista de próximos eventos em cards roxos grandes, o card do dia, o formulário, as contas (030) e a conexão com o Google.
- **Resultado esperado:** tocar num dia do mês abre uma janela por cima da tela (no celular, ocupando a parte de baixo ou a tela toda; no desktop, centralizada). A janela mostra primeiro tudo o que já existe naquele dia, um item por linha, em letra menor que os títulos da página: uma caixinha de marcar, o horário (ou "dia inteiro") e o nome de cada compromisso, e também aniversários, feriados e contas (sem caixinha). Marcar a caixinha deixa o compromisso como feito (riscado, continua na lista) e desmarcar volta; o feito vale para todos os usuários da família e é guardado no próprio evento do Google Calendar, numa propriedade compartilhada do evento (`extendedProperties.shared`), sem banco próprio. Tocar ou clicar num compromisso abre a descrição dele e as ações lápis (editar) e lixeira (apagar, a da 043, com confirmação). Em tela de toque, deslizar o compromisso para o lado também mostra as duas ações; com mouse, não há deslizar, só o clique. Embaixo da lista ficam botões pequenos "Adicionar evento" e "Adicionar conta"; o formulário abre na própria janela, que aumenta para mostrá-lo, com título, data (já preenchida com o dia), dia inteiro, início, fim e descrição. Editar usa o mesmo formulário, já preenchido, e grava a mudança no Google Calendar (`events.patch`) para todos os usuários da família; se o Google recusar, a janela mostra uma mensagem clara e o evento continua como estava. Ao salvar, a janela volta à lista do dia já atualizada, sem recarregar o mês; se a data mudou, o evento passa para o novo dia. Dia vazio mostra a mensagem de dia sem eventos e os mesmos botões. A janela fecha pelo X, pelo Esc, tocando fora dela ou pelo voltar do celular, e não abre direto no formulário. Saem da página o card fixo do dia e o formulário solto embaixo dela. A lista de próximos eventos vira linhas simples dentro do card do mês, com fonte menor e sem os cards roxos. O card de contas fica recolhido por padrão, como o histórico de compras (045), e abre com um toque. O card "Conexão" deixa de existir: o nome do calendário e quem conectou viram uma nota de rodapé em uma linha, em fonte bem pequena, no fim da página (por exemplo "Calendário Oraculum · conectado por <nome>"), com "Desconectar" como link discreto na mesma nota (continua pedindo confirmação, se já pede hoje). Os alertas da conexão (membro sem compartilhamento, permissão de compartilhar negada, reconectar) só aparecem quando existem, com o botão de reconectar. A leitura dos eventos passa a devolver a descrição, que hoje só é enviada na criação.
- **Fora de escopo:** editar ou marcar como feito aniversários, feriados e contas; mudar o que já existe em contas (editar, excluir, recorrência), além de entrarem na lista do dia; novos campos no evento; criar evento recorrente; visão de semana ou de agenda; mudar o fluxo de conexão com o Google além de trocar o card pela nota de rodapé.
- **Depende de:** 028, 029, 030, 043, 045, 048, 053.
- **Decisões tomadas:** pedido do Rafael e da esposa (2026-12-18): a janela do dia mostra primeiro os eventos existentes, com horário e nome em letra pequena, e a descrição ao tocar; o botão de adicionar é pequeno e fica embaixo; o card de adicionar evento deixa de existir; menos cards na página; o card de conexão vira nota de rodapé bem pequena; editar evento entra (revoga o "editar continua fora" da 043), com lápis e lixeira ao tocar ou clicar no evento e, só em tela de toque, também ao deslizar; caixinha para marcar o compromisso como feito, guardada no evento do Google para a família toda. Apagar segue as regras já decididas na 043 (quem pode apagar, recorrentes, mensagens). A janela segue `docs/regras-de-tela.md` (foco preso na janela enquanto aberta, volta ao dia tocado ao fechar, área de toque mínima, contraste) e o estilo da 053, nos dois temas (046) e nos dois idiomas (044). Excluir compromisso ou conta continua pedindo confirmação. São definidos no Grill: se um compromisso feito some dos avisos do sino (047) e dos próximos eventos; se editar uma ocorrência de evento recorrente muda só ela ou a série (seguindo o que a 043 decidiu para apagar); quem pode editar (seguindo a 043); se a descrição longa aparece inteira ou com "ver mais"; e se a janela no celular é de tela cheia ou só a parte de baixo.
- **Interface:** sem mock; o PR traz prints de celular da página do calendário, da janela de um dia com vários eventos, com um evento marcado como feito, de um evento aberto com descrição, lápis e lixeira, de um dia vazio e do formulário de criar e de editar dentro da janela, nos dois temas.

### Feature 059 - Event Icons

- **Problema:** no calendário, todo compromisso aparece com o mesmo alfinete (📌) e todo feriado com árvore de Natal (🎄), inclusive o Ano Novo (053). A família não consegue dar um ícone que faça sentido ao evento, por exemplo uma seringa para a vacina da filha ou uma estrela.
- **Resultado esperado:** ao criar ou editar um compromisso (formulário da janela do dia da 057), dá para escolher um emoji para ele numa grade de opções; sem escolha, fica o alfinete atual. O emoji escolhido vale para todos os usuários da família e é guardado no próprio evento do Google Calendar, numa propriedade compartilhada do evento (`extendedProperties.shared`), como o "feito" da 057, sem banco próprio. O emoji aparece em todo lugar onde o compromisso aparece: no dia do mês, na janela do dia, nos próximos eventos e na agenda do Dashboard. Feriados deixam de usar sempre a árvore: cada feriado nacional ganha um emoji próprio fixo (por exemplo 🎆 Ano Novo, 🎭 Carnaval, 🎄 Natal), e feriado sem emoji próprio usa um emoji genérico de feriado. Aniversários (🎂) e contas (💡) continuam como estão.
- **Fora de escopo:** escolher emoji de feriado, aniversário ou conta; enviar imagem ou ícone próprio; cor por evento; mudar o ícone no Google Calendar (o Google não mostra o emoji, a não ser que esteja no título).
- **Depende de:** 028, 029, 053, 057.
- **Decisões tomadas:** pedido do Rafael e da esposa (2026-12-18). O emoji é escolha opcional por compromisso, guardado no evento do Google. Segue `docs/regras-de-tela.md` e o estilo da 053, nos dois temas (046) e nos dois idiomas (044); a grade de emojis tem área de toque mínima e nome acessível em cada opção. São definidos no Grill: quais emojis entram na grade (lista curta fixa por tema, como saúde, escola, festa, viagem, ou o teclado de emoji do aparelho), o emoji de cada feriado, e qual emoji o dia do mês mostra quando tem mais de um compromisso.
- **Interface:** sem mock; o PR traz prints de celular do formulário com a grade de emojis, de um dia com compromissos de emojis diferentes e do Ano Novo, nos dois temas.

### Feature 022 - Database Migrations

- **Problema:** o schema é recriado por `schema.sql` a cada inicialização; em produção isso arrisca os dados da família.
- **Resultado esperado:** mudanças de schema versionadas e aplicadas de forma incremental, preservando os dados existentes.
- **Fora de escopo:** réplicas, mudanças de modelo de dados de negócio.
- **Depende de:** nenhuma.
- **Decisões tomadas:** o schema deixa de ser aplicado na inicialização da aplicação; as migrations rodam antes do deploy, pelo endpoint direto do Neon (ADR-002). O banco continua PostgreSQL, local e no Neon.

### Feature 023 - AWS Infrastructure

- **Problema:** não há ambiente de produção.
- **Resultado esperado:** infraestrutura de produção da ADR-002 provisionada por Terraform: S3 + CloudFront servindo frontend e API na mesma origem, backend em Lambda com SnapStart e Function URL, banco PostgreSQL no Neon Free, HTTPS, segredos no SSM Parameter Store, alerta de custo no AWS Budgets e backup agendado do banco no S3.
- **Fora de escopo:** ambiente de desenvolvimento na AWS, alta disponibilidade, VPC, NAT Gateway, API Gateway, RDS, ECS, Kubernetes, observabilidade além de logs básicos.
- **Depende de:** 022.
- **Decisões tomadas:** desenvolvimento local, produção na AWS em `us-east-1` (Rafael, 2026-12-15, ADR-002 revista); conta AWS nova, de dezembro de 2026, com a conta de custo feita só com as cotas grátis sem prazo e a produção no plano Paid; Neon Free em `aws-us-east-1`; teto de R$ 5 por mês; hospedagem e riscos da ADR-002. Domínio próprio é opcional. O alerta de custo é o budget `oraculum-mensal` (US$ 1), criado à mão pelo Rafael, e o Terraform não o cria nem o altera. Comandos na AWS usam o perfil `oraculum` da AWS CLI. Nenhum recurso AWS é criado nem o plano da conta é trocado sem aprovação do Rafael, com o custo estimado; o `terraform apply` é dele.

### Feature 024 - Production Deployment

- **Problema:** a infraestrutura da 023 existe só como código, e publicar uma versão exigiria vários passos manuais (estado do Terraform, apply em dois passos, zip, migrations, SPA).
- **Resultado esperado:** merge em `main` (e disparo manual a partir dela) roda um workflow do GitHub Actions que, sem passo manual: garante o bucket de estado do Terraform (cria se não existir, usa o existente se existir) e roda `terraform init`; roda `terraform apply` da `infra/` da 023, resolvendo sozinho o domínio do CloudFront que a Lambda precisa (o "apply em dois passos"); gera o zip do backend, aplica as migrations no Neon pelo endpoint direto, publica a nova versão da Lambda e move o alias; faz o build do frontend, envia ao S3 e invalida o CloudFront; e termina com as checagens da 023 (SPA, `/actuator/health`, 401 sem HTML). Os valores do `tfvars` vêm de secrets e variáveis do repositório. O primeiro deploy é o aceite que a 023 deixou para cá (T009 dela); login Google funciona com várias instâncias da Lambda (sem estado em memória); proteções básicas ativas (security headers, limite de tentativas de login).
- **Fora de escopo:** promoção entre ambientes, deploy sem indisponibilidade, rollback automático.
- **Depende de:** 007, 023.
- **Decisões tomadas:** só existe o ambiente de produção na AWS, em `us-east-1`; riscos e mitigações da ADR-002 (cold start, pausa do Neon, conexões, Function URL só via CloudFront). Como na 023, nenhum recurso AWS novo nem troca de plano sem aprovação do Rafael, com o custo estimado. Escolha do Rafael (2026-12-18): a 023 termina sem deploy, e apply, build e deploy de frontend e backend ficam todos neste workflow. O GitHub assume na AWS a role `oraculum-github-deploy` por OIDC, só a partir da `main`; o provider OIDC e essa role foram criados uma vez, fora do Terraform, por `infra/bootstrap/github-oidc.sh` (a infra recebe o ARN do provider em `github_oidc_provider_arn`). O Rafael só cadastra no Google Console os redirects do domínio do CloudFront depois do primeiro deploy. Os agentes escrevem o workflow e não rodam `terraform apply` nem comandos `aws`; quem aplica é o próprio workflow, na `main`.

### Feature 025 - Shopping List Cycle

- **Problema:** a lista não conversa com a compra e precisa ser remontada à mão.
- **Resultado esperado:** ao finalizar a compra, a lista é zerada mantendo apenas os itens marcados como fixos; itens podem ser adicionados manualmente a qualquer momento.
- **Fora de escopo:** várias listas, listas por mercado, quantidades na lista.
- **Depende de:** 012, 014.
- **Decisões tomadas:** lista única da família, usada sempre.
- **Interface:** `shopping_list.png` (lista única; ignorar seletor "Lista da Semana" e "Nova lista").

### Feature 026 - Estimated Pantry

- **Problema:** a família não sabe o que tem em casa sem conferir.
- **Resultado esperado:** despensa estimada a partir das compras e da frequência de recompra de cada produto, com status em estoque / acabando / sem estoque e ajuste manual ("acabou", "ainda tenho").
- **Fora de escopo:** controle exato de estoque, consumo item a item, validade, lote, localização.
- **Depende de:** 014, 020.
- **Decisões tomadas:** substitui a 015 e aposenta sua tela; a despensa é estimativa e pode errar.
- **Interface:** `pantry.png`.

### Feature 027 - Shopping Suggestions

- **Problema:** itens frequentes e itens acabando são esquecidos na lista.
- **Resultado esperado:** produtos frequentes e acabando entram automaticamente na lista como sugeridos; o usuário mantém ou remove na hora da compra.
- **Fora de escopo:** notificações, sugestão de mercado ou preço.
- **Depende de:** 025, 026.
- **Decisões tomadas:** o usuário sempre decide se compra.
- **Interface:** `shopping_list.png` (itens sugeridos destacados).

### Feature 028 - Family Calendar

- **Problema:** os adultos da casa precisam da mesma versão dos compromissos sem sair do app.
- **Resultado esperado:** ver em calendário (mês e dia) os compromissos da família e criar novos pelo app; os usuários da família veem os mesmos eventos e recebem as notificações do Google.
- **Fora de escopo:** eventos armazenados no app, sincronização bidirecional, outros provedores, convites a pessoas de fora da família.
- **Depende de:** 005, 018.
- **Decisões tomadas:** Google Calendar é o armazenamento e o canal de notificações.
- **Interface:** `calendar.png`.

### Feature 043 - Calendar Event Deletion

- **Problema:** no aceite da 028 com a agenda real, o Rafael precisou apagar compromissos e o app não deixa: a 028 decidiu (Grill Q5) que editar e excluir ficavam no Google Calendar, o que obriga a sair do app para corrigir um evento criado por engano ou desmarcado.
- **Resultado esperado:** num evento do painel do dia do calendário da família, a ação "Delete" pede confirmação e apaga o evento no Google Calendar (`events.delete`); o evento some da tela sem recarregar o mês e some também no Google para todos os usuários da família. Se o Google recusar, a tela mostra uma mensagem clara e o evento continua na lista.
- **Fora de escopo:** editar evento; apagar eventos de outras agendas do Google; desfazer ou lixeira no app; exclusão em lote.
- **Depende de:** 028.
- **Decisões tomadas:** a exclusão vale para eventos do calendário da família ("Oraculum - <família>") e sempre tem confirmação; editar continua fora, a menos que o Rafael peça.
- **A decidir no Grill:** (1) quem pode apagar: qualquer usuário da família apaga qualquer evento do calendário, ou só o que ele mesmo criou (o app chama o Google com o token de quem conectou, então o Google vê todo evento criado pelo app como do dono do calendário; restringir ao autor exige o app registrar quem criou, por exemplo numa propriedade do evento, e eventos criados direto no Google não teriam autor); (2) evento recorrente: apagar só a ocorrência exibida (o id de instância que a 028 já recebe com `singleEvents=true`) ou a série inteira (`recurringEventId`), ou perguntar na confirmação; (3) a mensagem quando o Google recusar ou o evento já tiver sido apagado (404/410 pode ser tratado como sucesso).
- **Interface:** sem mock; painel do dia da 028, seguindo `docs/regras-de-tela.md`.

### Feature 029 - Birthdays & Holidays

- **Problema:** aniversários e feriados precisam ser lembrados.
- **Resultado esperado:** aniversários dos membros (data de nascimento da 004) e feriados aparecem no calendário da família.
- **Fora de escopo:** datas comemorativas personalizadas além dos aniversários dos membros.
- **Depende de:** 004, 028.
- **Decisões tomadas:** nenhuma.
- **Interface:** `calendar.png`.

### Feature 030 - Bill Reminders

- **Problema:** contas a pagar são esquecidas.
- **Resultado esperado:** criar lembretes recorrentes de contas (nome e dia de vencimento) que aparecem no calendário.
- **Fora de escopo:** valores, pagamento, histórico financeiro.
- **Depende de:** 028.
- **Decisões tomadas:** sem valor.
- **Interface:** `calendar.png`.

### Feature 031 - Home Dashboard

- **Problema:** não há uma visão rápida do dia da família.
- **Resultado esperado:** tela inicial do mock com próximos compromissos, itens na lista, produtos acabando e gasto do mês, derivados das features existentes.
- **Fora de escopo:** personalização do dashboard, widgets novos sem feature de origem.
- **Depende de:** 020, 026, 028.
- **Decisões tomadas:** nenhuma.
- **Interface:** `dashboard.png`.

### Feature 032 - Spending Insights

- **Problema:** a família não sabe para onde vai o gasto de supermercado.
- **Resultado esperado:** gasto do mês e comparação com o anterior, gastos por categoria e por mercado, tendência de preço por produto e produtos comprados acima do histórico (tela "Insights" do mock). Metas de gasto mensais, se mantidas.
- **Fora de escopo:** previsão, exportação, dados externos de preço.
- **Depende de:** 016, 019, 020.
- **Decisões tomadas:** dados derivados das compras, sem tabelas de agregação.
- **Interface:** `insights.png`.

### Feature 033 - Recipe Suggestions

- **Problema:** decidir o que cozinhar com o que há em casa.
- **Resultado esperado:** sugestões de receitas a partir da despensa estimada, indicando ingredientes faltantes.
- **Fora de escopo:** cadastro de receitas pelo usuário, planejamento semanal de refeições, serviços pagos.
- **Depende de:** 026.
- **Decisões tomadas:** custo zero. A fonte das receitas será decidida em ADR antes da spec.
- **Interface:** `recipes.png`, `recipes_suggestions.png`.

### Feature 052 - Admin Panel

- **Problema:** depois do deploy (024), o Rafael não tem onde ver como está a produção: região, se está no ar, último deploy, quanto já gastou no mês e quantas pessoas usam o app; hoje isso exige abrir o console da AWS e o GitHub.
- **Resultado esperado:** uma tela de administração, em forma de painel de controle, que só aparece para admins. Mostra: região da AWS; versão e data do último deploy; disponibilidade (% de respostas sem erro do backend nas últimas 24 horas e 30 dias); uso da Lambda no mês (invocações, duração, erros, cold starts quando houver); custo da AWS no mês até agora e o limite do orçamento; acessos ao app (logins e pessoas distintas por dia, total desde o início). Cada bloco mostra a hora da última leitura e funciona sozinho: se uma fonte falhar, os demais blocos continuam.
- **Fora de escopo:** alertas e notificações (o AWS Budgets já avisa por e-mail); ações sobre a infra (deploy, restart, mudar orçamento); painel do Neon além do que a API gratuita dele oferece; analytics de páginas vistas no frontend; administrar usuários e famílias; serviços pagos.
- **Depende de:** 023, 024.
- **Decisões tomadas:** pedido do Rafael (2026-12-16). Admin é quem tem o e-mail numa lista em variável de ambiente; para os demais a tela não aparece e a API responde 403 (ou 404). Na fase beta a lista fica vazia e, vazia, libera o painel para todo usuário logado (Rafael, 2026-12-19). O custo vem do AWS Budgets (`DescribeBudget`, grátis), não do Cost Explorer, que cobra por consulta. Métricas da Lambda vêm do CloudWatch, com cache para não passar do teto de R$ 5 por mês. Os acessos são contados no banco do app, no login, sem ferramenta externa de analytics. A região é a da 023. De onde vem o último deploy (GitHub Actions ou versão da Lambda) e o tempo do cache são definidos no Grill.
- **Interface:** sem mock; painel de cards seguindo `docs/regras-de-tela.md`; o PR traz prints de celular e desktop.

### Feature 060 - Notification Read and Event Details

- **Problema:** dois relatos sobre o sino (047). (1) Tocar num aviso deveria marcá-lo como lido (cenário 3 da spec da 047), mas em produção ele continua como não lido: o ponto e o negrito ficam, e o número do sino não diminui. O Playwright da 047 simula a API (`page.route`), então nunca exercitou o caminho real de gravar e reler a leitura. (2) O aviso de compromisso diz só o título e quantos dias faltam ("Mercado", "Natal em 7 dias"); ao tocar, abre o calendário e a pessoa tem que procurar o dia para saber a data, o horário e a descrição.
- **Resultado esperado:** ao tocar num aviso, ele fica lido na hora e continua lido ao reabrir o sino, ao recarregar o app e em outro aparelho da mesma pessoa, em produção. Se a gravação falhar, a pessoa vê a mensagem de erro (hoje o painel fecha ao tocar e o aviso de falha fica escondido). "Marcar todos como lidos" segue funcionando. Os avisos de compromisso, aniversário, feriado e conta mostram a data (e o horário, quando o compromisso tem) e, ao toque, abrem a janela do dia da 057 por cima do calendário, já naquele dia, com o compromisso e a descrição. Avisos da lista e da despensa seguem para as telas de hoje.
- **Fora de escopo:** mudar quais avisos existem, o visual do lido ou o tempo que um aviso fica na lista; abrir o formulário de edição direto pelo aviso.
- **Depende de:** 047, 049, 057.
- **Decisões tomadas:** pedidos do Rafael e da esposa (2026-12-19). A parte do lido é correção da 047, não comportamento novo. A leitura do código do frontend e do backend não mostrou a causa: o clique chama a gravação, a chave do aviso é estável e o endpoint grava. O primeiro passo é reproduzir com o backend real (local e, se não reproduzir, em produção pelos logs da Lambda e pela aba de rede do navegador) e registrar a causa na spec. O PR traz um teste que falha antes da correção, de preferência sem simular a API de leituras. O formato da data no aviso (por exemplo "sáb, 20/12 às 10:00") segue o idioma da 044; se a janela da 057 abre num dia com vários compromissos destacando o do aviso é definido no Grill.
- **Interface:** sem mock; mesma tela da 047 e janela do dia da 057. O PR traz prints de celular do sino com as datas e da janela aberta pelo aviso.

### Feature 051 - Real Logout

- **Problema:** "Sair" (045) só apaga o cookie no navegador. O token continua válido no servidor até expirar (até 4 horas), e quem tiver uma cópia dele segue entrando. Na próxima entrada, o Google entra direto na mesma conta, sem deixar escolher outra.
- **Resultado esperado:** "Sair" invalida a sessão no servidor: o token daquela sessão passa a ser recusado em qualquer instância do backend (inclusive várias Lambdas da 024), mesmo antes de expirar. Depois de sair, a tela de login volta e o botão do Google pede a escolha de conta. Os dados da família que estavam na tela somem da memória do frontend.
- **Fora de escopo:** "sair de todos os aparelhos"; lista de sessões ativas; refresh token; sair da conta Google em si.
- **Depende de:** 005, 045.
- **Decisões tomadas:** pedido do Rafael (2026-12-16). A invalidação fica no banco (PostgreSQL), porque o backend em Lambda não tem memória compartilhada. Se a sessão é invalidada por lista de tokens recusados até expirarem ou por versão de sessão do usuário, e se o login local também ganha a invalidação, é definido no Grill.
- **Interface:** sem tela nova.

### Feature 058 - Fewer Boxes

- **Problema:** no uso real (2026-12-18), a esposa do Rafael achou o app com quadrados demais, ocupando espaço sem necessidade. Na lista de compras, cada item é um cartão (um quadrado para "Leite", outro para "Maçã") com o emoji da categoria, a categoria (por exemplo "Dairy"), a unidade, o nome do grupo, o selo de fixo e dois botões ("Comprado" e "Mais"); com vários itens, a lista vira uma pilha de quadrados e o nome do produto, que é o que importa no mercado, se perde. No celular, os quatro cartões de resumo do Dashboard ficam um embaixo do outro e ocupam quase a tela inteira, escondendo os eventos da família; e "Hoje na família" mostra também os eventos de amanhã, que aparecem de novo em "Próximos eventos", duplicados. Em "Registrar compra", que já fica dentro de um cartão branco, os avisos "adicione um produto antes de registrar uma compra" e "adicione o mercado antes de registrar uma compra" aparecem cada um num cartão roxo, ocupando boa parte da tela.
- **Resultado esperado:**
  - **Lista de compras:** cada item é uma linha simples, sem cartão, borda ou fundo próprio: o nome do produto e, na ponta da linha, um check pequeno para marcar como comprado. A linha não mostra categoria, unidade, emoji da categoria, nome do grupo nem selo de fixo. Tocar no check marca o item como comprado (riscado, vai para o grupo recolhido de comprados no fim, como hoje) e tocar de novo no check de um item comprado volta ele para a lista. As linhas ficam próximas, separadas no máximo por uma linha fina, para caber bem mais itens na tela do celular que hoje. Fixar e remover continuam existindo, mas saem da linha: no celular, deslizando o item para o lado; com mouse, por um menu que abre ao clicar no nome. As sugestões (027) seguem o mesmo formato: uma linha com o nome e duas ações pequenas (manter e dispensar), sem categoria, unidade ou motivo visíveis. O campo de adicionar item mostra só o nome do produto nas opções. No desktop, passar o mouse sobre o nome pode mostrar um tooltip não clicável com a categoria e a unidade; ele é opcional e nunca aparece no celular.
  - **Resumo do Dashboard no celular:** os quatro cartões coloridos do Dashboard (eventos, itens na lista, acabando, gastos do mês) ficam numa grade de 2 por 2 no celular, em vez de um embaixo do outro: eventos e itens na lista na primeira linha, acabando e gastos do mês na segunda. Os cartões ficam mais baixos e compactos, para que a grade ocupe no máximo cerca de metade da tela de 360 px e "Hoje na família" já apareça sem rolar. No desktop, os cartões ficam como estão.
  - **Hoje e próximos eventos no Dashboard:** "Hoje na família" vira "Hoje" e mostra só o que é do dia de hoje pela data do aparelho (compromissos, aniversários, feriados e contas); quando não há nada hoje, a seção some. Logo abaixo, "Próximos eventos" mostra o que vem depois de hoje, com as mesmas categorias, e tem um filtro simples de período no topo, em botões pequenos tipo chip: "Próximos 3 dias" (padrão, de amanhã até daqui a 3 dias) e "Mais adiante" (a partir do 4º dia). Nenhum item aparece nas duas seções. As duas são listas de linhas, como a agenda da 057, sem cartão por evento.
  - **Avisos em todo o app:** as mensagens de aviso, carregando, sucesso, alerta e erro (o componente `Message`) deixam de ser cartões coloridos e viram linhas de texto em fonte menor que a do conteúdo, cada uma com um marcador na frente (por exemplo uma bolinha), sem fundo nem borda. A cor do marcador e do texto mostra o tipo: erro em vermelho, alerta em laranja, sucesso em verde, informação na cor neutra. Vários avisos seguidos ficam um embaixo do outro, como uma lista curta. Em "Registrar compra", os dois avisos viram duas linhas assim logo abaixo do título.
- **Fora de escopo:** tirar os cartões das outras telas e dos painéis de página (despensa, compras, catálogo, mercados, calendário) e os demais cartões do Dashboard; mudar o que os cartões de resumo mostram; mudar o texto dos avisos ou quando eles aparecem; estados vazios (`EmptyState`); mudar regras da lista (fixos, ciclo da 025, sugestões, comprados recolhidos, paginação da 039); quantidade na lista; reordenar itens à mão; agrupar a lista por categoria.
- **Depende de:** 021, 025, 027, 028, 029, 030, 031, 039, 053.
- **Decisões tomadas:** pedido do Rafael e da esposa (2026-12-18): na lista, "uma lista com nomes e um checkzinho na ponta", sem quadrado por item e sem informação a mais (como "leite, dairy"), tooltip no máximo e talvez nem isso; nos avisos, "não precisa ficar dentro do quadrado", uma linha em fonte menor com tracinho, estrela ou bolinha vermelha; no Dashboard do celular, os quatro cartões "um do lado do outro", ocupando metade da tela; "Eventos de hoje" só com o que é do dia, e próximos eventos embaixo, com opção de ver os próximos 3 dias ou os seguintes, sem repetir evento. Revoga, só no Dashboard, o "amanhã" que a 053 colocou em "Hoje na família". Os avisos viram regra geral nos `docs/regras-de-tela.md`, valendo para telas futuras. Revoga, só na lista de compras, o emoji da categoria em cada item da 053; a barra de progresso e a mensagem de tudo comprado da 053 ficam, porque não são por item. O check tem área de toque mínima de 44 px, mesmo parecendo pequeno, e o nome do produto continua no `aria-label` das ações. Os avisos mantêm `role="alert"` (erro) e `role="status"` (demais) e o contraste 4,5:1, porque a cor não pode ser o único sinal do tipo: o texto já diz o que é. Vale nos dois temas (046) e nos dois idiomas (044). São definidos no Grill: se o tooltip entra ou não; se o item fixo ganha algum sinal discreto ou só aparece no menu; se o check fica à direita ou à esquerda (o pedido é "na ponta"; a sugestão é à direita); se tocar no nome, no celular, também marca o item; qual marcador (bolinha, tracinho ou estrela) e se ele muda por tipo; e até quando vai "Mais adiante" (por exemplo 30 dias) e se o cartão de eventos do resumo passa a contar o mesmo período do filtro.
- **Interface:** sem mock; seguir esta descrição e a seção "Padrões no celular" de `docs/regras-de-tela.md`. O PR traz prints de celular, nos dois temas e com um print de antes para comparar, da lista com vários itens, com itens comprados, com sugestões e do deslizar, de "Registrar compra" sem produto nem mercado e do Dashboard com a grade 2 por 2, com e sem eventos hoje e nos dois filtros de próximos eventos.

### Feature 054 - Deploy Workflow Stages

- **Problema:** o workflow de deploy da 024 é um único job ("Deploy to AWS") que sempre faz tudo: infra, migrations, backend e frontend. Para publicar uma mudança de código é preciso rodar o `terraform apply` junto, e na tela do GitHub Actions não dá para ver em que etapa o deploy está, qual falhou nem quanto cada uma levou sem abrir o log inteiro.
- **Resultado esperado:** o deploy vira dois workflows separados, que o Rafael dispara de forma independente:
  - **Deploy infra:** checa a configuração, garante o bucket de estado do Terraform e roda `terraform apply` da `infra/`. Não publica código nem roda migrations.
  - **Deploy app:** aplica as migrations no Neon, publica a nova versão da Lambda e move o alias, faz o build do frontend, envia ao S3 e invalida o CloudFront, e termina com as checagens da 023. Não roda `terraform apply`; lê da infra já existente o que precisa (bucket, distribuição, função, domínio).
  Em cada workflow, cada etapa principal é um job com nome claro, visível no grafo e no summary do GitHub Actions; uma etapa só começa se a anterior passou, e a que falhou fica marcada. Cada etapa escreve no summary uma linha curta com o resultado (por exemplo: bucket criado ou existente, recursos alterados no apply, migrations aplicadas, versão da Lambda, arquivos enviados). O summary do Deploy app mantém o que a 024 já mostra (URL, versão da Lambda, redirects do Google); o do Deploy infra mostra as variáveis do backup.
- **Fora de escopo:** mudar o que cada passo faz (recursos, segredos, OIDC, região), rollback automático, aprovação manual entre etapas, novos ambientes, notificações.
- **Depende de:** 024.
- **Decisões tomadas:** pedido do Rafael (2026-12-18), que acompanha o deploy pelo summary e quer rodar o deploy de infra separado do deploy de frontend, backend e banco. Os dois workflows podem ser disparados à mão a partir da `main`. No merge em `main`, cada um roda sozinho só quando a área dele mudou: `infra/**` dispara o Deploy infra; `backend/**` ou `frontend/**` dispara o Deploy app; se as duas mudaram, o app roda depois da infra. Os dois usam o mesmo grupo de concorrência, para nunca rodarem ao mesmo tempo. O zip da Lambda é gerado uma vez por run e passado entre jobs como artifact; saídas entre jobs vão como outputs, sem segredo (segredos vêm de secrets em cada job que precisa). Cada job assume a role `oraculum-github-deploy` por OIDC. A Lambda já ignora mudanças de código no Terraform (`ignore_changes`), então o apply não desfaz a versão publicada pelo Deploy app. Ficam para o Grill: como o Deploy app lê os valores da infra (`terraform output` do estado ou nomes fixos), que zip o Terraform usa quando cria a Lambda do zero, e se Lambda e frontend rodam em paralelo, desde que as checagens finais rodem depois dos dois.

### Feature 061 - Calendar on Web and Mobile Menu

- **Problema:** no uso real (2026-12-23), três coisas incomodam:
  - **Calendário pequeno no computador:** o mês e "Vem aí" dividem um único cartão que ocupa só dois terços da largura; o terço da direita fica vazio, sobra da coluna do card do dia que a 057 tirou. Numa tela de 1440 × 900, cada dia tem 44 px de altura (o tamanho do celular), com emojis minúsculos, enquanto a lista de compromissos ocupa quase o mesmo espaço que o mês.
  - **Apagar evento no computador parece impossível:** a janela do dia mostra só a caixinha, o horário e o nome. O lápis e a lixeira só aparecem depois de clicar no nome, e nada na tela diz isso, nem ao passar o mouse; o Rafael entendeu que o app esperava deslizar. No código, a exclusão com mouse funciona depois desse clique (conferido em 2026-12-23 com a API simulada): o que falta é a ação estar visível.
  - **Menu do rodapé apertado no celular:** a barra inferior espreme 8 destinos (9 com o Admin) em 360 px, com cerca de 38 a 44 px e letra de 10 px para cada um, com os nomes quase encostados.
- **Resultado esperado:**
  - **Calendário no computador:** o mês é o elemento principal da página e usa a largura disponível, sem coluna vazia, com os dias bem mais altos que hoje e os emojis legíveis. "Vem aí" vira uma parte secundária e compacta, menor que o mês, ao lado dele quando houver largura. Numa tela de 1440 × 900, o mês inteiro aparece sem rolar. Em larguras intermediárias (tablet, janela reduzida), "Vem aí" fica embaixo do mês. No celular, a página continua como está.
  - **Editar e apagar com mouse:** na janela do dia, em aparelho com mouse, cada compromisso mostra o lápis e a lixeira na própria linha, sempre visíveis, sem precisar clicar no nome nem passar o mouse. Clicar no nome continua abrindo a descrição. A lixeira pede confirmação e apaga o evento, como na 043; se o Google recusar, a mensagem de erro aparece na janela. No toque, deslizar e tocar no nome continuam como na 057.
  - **Menu do rodapé:** a barra inferior do celular rola para os lados e mostra todos os destinos, cada um com largura confortável e nome legível, sem espremer. Um destino cortado na borda (ou sinal equivalente) mostra que há mais para o lado. Ao abrir uma tela, o destino atual aparece à vista na barra. A página em si continua sem rolagem horizontal.
- **Fora de escopo:** revisão das outras telas (062); visão de semana ou de agenda; arrastar evento entre dias; mudar as regras de quem pode editar ou apagar (043 e 057); editar ou apagar aniversários e feriados; tirar, juntar ou reordenar destinos do menu; mudar o menu lateral do computador.
- **Depende de:** 021, 043, 053, 057, 059.
- **Decisões tomadas:** pedido do Rafael (2026-12-23): calendário maior e compromissos menores no computador; apagar evento no computador sem depender de deslizar; menu do rodapé rolável para caber tudo. Revoga, só em aparelho com mouse, a regra da 057 de mostrar lápis e lixeira apenas ao clicar no compromisso. A escolha entre mouse e toque segue o tipo de ponteiro do aparelho, não a largura da tela; aparelho com os dois mostra os botões. Compromisso de vários dias mostra a lixeira e continua sem lápis, com a nota da 057. Os alvos do menu têm pelo menos 44 px. O aceite inclui apagar um evento real, no computador, com o Google conectado: a conferência de 2026-12-23 não passou pelo Google; se aí a exclusão falhar, a correção entra nesta feature. São definidos no Grill: se os dias do mês, no computador, mostram o nome dos compromissos além do emoji (sugestão: sim, até dois por dia e "+N"), e a partir de que largura "Vem aí" vai para o lado.
- **Interface:** sem mock; seguir esta descrição e `docs/regras-de-tela.md`. O PR traz prints de antes e depois, nos dois temas: calendário em 1440 px, 768 px e 360 px, janela do dia no computador com lápis e lixeira e com a confirmação, e a barra inferior em 360 px no começo e no fim da rolagem, com o Admin.

### Feature 063 - Remove Price Trends

- **Problema:** a tela Análises (032) mostra "Tendências de preço", que compara o preço de um produto com o da compra anterior. Desde que os nomes ficaram genéricos (036 e 037), o mesmo produto reúne marcas e tamanhos diferentes: "Suco" pode ser uma caixinha ou uma garrafa de 1 litro. A variação mostra a troca de embalagem, não aumento de preço, e nunca vai fazer sentido.
- **Resultado esperado:** o painel "Tendências de preço" some da tela Análises, sem deixar coluna ou espaço vazio no lugar. Continuam como estão: total gasto e comparação com o mês anterior, categoria principal, produto mais comprado, mercado mais usado, gastos por categoria, gastos por mercado e "Comprado acima do usual". O cálculo, os textos nos dois idiomas e os testes da tendência saem do código.
- **Fora de escopo:** comparar preço por litro, quilo, marca ou tamanho; guardar o tamanho da embalagem; qualquer outra análise de preço por produto; análises novas; mudar as análises que ficam; tirar o preço dos itens do cupom, das compras ou do histórico.
- **Depende de:** 032, 036, 037.
- **Decisões tomadas:** pedido do Rafael (2026-12-23). Revoga a tendência de preço da 032. O preço pago continua guardado em cada compra, porque os totais e os gastos dependem dele. A tendência é calculada só no frontend, então não há mudança de banco nem de API.
- **Interface:** sem mock novo; em `insights.png`, ignorar a tendência de preço. O PR traz prints da tela Análises em 360 px e 1440 px.

### Feature 064 - Recurring Product Suggestions

- **Problema:** a sugestão da lista (027) só aparece quando a despensa estimada (026) acha que o produto está acabando ou acabou. Um produto que a família compra sempre some das sugestões enquanto a estimativa diz "em estoque", e a pessoa precisa lembrar dele e adicionar à mão.
- **Resultado esperado:** a partir da terceira compra seguida, o app entende que a família compra aquele produto sempre e passa a sugeri-lo em toda lista, mesmo que a despensa diga "em estoque". A pessoa continua decidindo: manter põe o item na lista; dispensar tira a sugestão só da lista atual, e ela volta na próxima, quando a lista é finalizada ou uma compra é registrada (025). O produto que a família parou de comprar deixa de ser sugerido sozinho. Os demais produtos seguem a regra da 027 (acabando ou sem estoque, com pelo menos duas compras).
- **Regra de "compra sempre":**
  - Contam as datas de compra do próprio produto, em qualquer mercado, por cupom ou manual; duas compras no mesmo dia contam uma vez.
  - São "seguidas" as três compras mais recentes do produto quando há no máximo 45 dias entre uma e a próxima. Uma ida ao mercado ou à padaria sem o produto no meio não zera a contagem.
  - O produto deixa de ser sugerido quando sai da despensa pela regra da 040 (sem estoque e mais de três vezes o intervalo normal sem comprar, ou removido pela pessoa). Se voltar a ser comprado, a mesma regra das três compras decide.
  - Produto que já está na lista, inclusive fixo, não é sugerido.
- **Fora de escopo:** pôr o item direto na lista sem a pessoa manter; sugerir quantidade, marca, mercado ou preço; tela para configurar a regra; marcar produto como fixo automaticamente; uso de IA; mudar a estimativa da despensa.
- **Depende de:** 025, 026, 027, 036, 040, 047, 058.
- **Decisões tomadas:** pedido do Rafael (2026-12-23): sugerir em toda lista a partir da terceira compra seguida. Revoga, só para esses produtos, duas regras da 027: sugerir apenas o que está acabando e manter a dispensa até a próxima compra do produto. "Seguida" olha o produto, e não todas as compras da família, porque uma compra pequena no meio quebraria a sequência; o limite de 45 dias cobre quem compra uma vez por mês. As compras já registradas contam desde o primeiro dia. A sugestão por compra recorrente não gera aviso no sino (047), que senão mostraria os mesmos produtos em toda lista; os avisos de estoque continuam. O texto "Sugerido pela sua despensa" muda, porque a despensa deixa de ser o único motivo. São definidos no Grill: se há um botão para manter todas as sugestões de uma vez (sugestão: sim, porque a seção pode passar de vinte itens); e se "ainda tenho", marcado na despensa, segura a sugestão na lista atual (sugestão: sim, como uma dispensa).
- **Interface:** mesma seção "Sugeridos" e mesmas linhas da 058, sem motivo visível. O PR traz prints em 360 px e 1440 px com muitas sugestões.

### Feature 065 - Compact Dashboard Cards and Event Links

- **Problema:** no uso real (2026-12-23), o Dashboard agradou e cabe quase todo numa tela, mas duas coisas incomodam. Nos quatro cartões de resumo, o emoji ocupa uma linha só dele, acima do título, e deixa o cartão mais alto do que precisa. E os itens de "Hoje" e "Próximos eventos" são só texto: tocar no Natal não faz nada, e a pessoa precisa abrir o calendário e procurar o dia.
- **Resultado esperado:**
  - **Cartões de resumo:** o emoji fica menor e na mesma linha do título, à esquerda dele (📅 Próximos eventos, 🛒 Itens na lista, 🥫 Acabando, 💰 Gasto neste mês). O número e a linha curta continuam embaixo. Os cartões ficam mais baixos que hoje no celular e no computador, e nenhuma palavra ou valor quebra no meio, em nenhuma largura.
  - **Eventos clicáveis:** cada linha de "Hoje" e de "Próximos eventos", nos dois filtros, leva ao calendário e abre a janela do dia daquele item (057), como os avisos do sino (060). Vale para compromissos, feriados, aniversários e contas. Um sinal discreto na ponta da linha (por exemplo "›") mostra que ela abre algo.
- **Fora de escopo:** mudar o que os cartões mostram, suas cores, a ordem ou o destino de cada um; editar, apagar ou marcar como feito direto no Dashboard; mudar os filtros de período ou o botão "Ver calendário"; a lista "Vem aí" do calendário (066).
- **Depende de:** 053, 057, 058, 060.
- **Decisões tomadas:** pedido do Rafael (2026-12-23): emoji menor ao lado do título, para o cartão ficar menor, e evento do Dashboard clicável, levando ao calendário. Revoga, só nos cartões de resumo, o emoji acima do título da 053. Reaproveita o destino que o calendário já entende desde a 060 (`#calendar?day=...&event=...`), sem mudança de API nem de banco; compromisso leva também o identificador, e os demais só o dia. Compromisso em andamento desde antes abre no dia de hoje. Com o Google Calendar desconectado, vale o comportamento da 060. A linha inteira é o alvo do toque, com pelo menos 44 px, e funciona pelo teclado. Entre o celular e o computador (por exemplo 768 px), onde quatro cartões lado a lado já quebram palavras hoje, a grade fica 2 por 2 até haver largura para os quatro.
- **Interface:** sem mock; seguir esta descrição e `docs/regras-de-tela.md`. O PR traz prints de antes e depois do Dashboard em 360 px, 768 px e 1440 px, nos dois temas, e da janela do dia aberta a partir do Natal.

### Feature 066 - Clickable Calendar Items

- **Problema:** no uso real (2026-12-23), parte do calendário parece tocável e não é:
  - **Feriados e aniversários:** na janela do dia, tocar no Natal não faz nada. Não há onde escrever algo importante sobre a data, como onde vai ser a ceia ou o que levar.
  - **Compromisso que "duplica":** ao tocar num compromisso, a caixa roxa cresce e abre uma segunda linha só para o lápis e a lixeira, mesmo sem descrição para mostrar.
  - **"Vem aí":** as linhas da lista embaixo do mês não respondem ao toque; para ver ou editar o compromisso é preciso achar o dia no mês.
- **Resultado esperado:**
  - **Compromisso numa linha só:** no toque, tocar no compromisso ou deslizá-lo mostra o lápis e a lixeira na ponta da própria linha, ao lado do nome, sem abrir outra linha. Com mouse, eles já ficam na linha (061). A confirmação de apagar também aparece na própria linha, no lugar dos dois botões. Só a descrição, quando existe, aparece embaixo do nome.
  - **Anotação em feriado e aniversário:** tocar ou clicar num feriado ou aniversário mostra a anotação da família para aquela data e um lápis na mesma linha para escrever ou mudar. Salvar com o texto vazio apaga a anotação. A anotação vale para todos os usuários da família, e a linha mostra um sinal discreto quando ela existe. O nome, a data e o emoji do feriado e do aniversário não mudam.
  - **Conta na janela do dia:** tocar numa conta mostra na mesma linha o lápis e a lixeira, com as mesmas ações e regras que a lista de contas já tem (030).
  - **"Vem aí" clicável:** tocar ou clicar numa linha abre a janela do dia daquele item, com o item já aberto e à vista, como o aviso do sino (060). Vale para compromisso, aniversário, feriado e conta. Se o item for de outro mês, o calendário vai para esse mês. Ao fechar a janela, o foco volta para a linha tocada.
- **Fora de escopo:** renomear, mover, esconder ou apagar feriado ou aniversário; trocar o emoji deles; anotação que se repete todo ano; aviso no sino, lembrete ou histórico de anotação; mostrar a anotação no Google Calendar; anotação em conta; deixar os eventos do Dashboard clicáveis; feriados estaduais ou municipais; mudar quem pode editar ou apagar compromissos (043 e 057).
- **Depende de:** 029, 030, 043, 057, 060, 061.
- **Decisões tomadas:** pedido do Rafael (2026-12-23). O feriado é calculado pelo app e o aniversário vem do cadastro do membro, então não há evento da família para editar; a possibilidade de "escrever alguma coisa importante" vira uma anotação. A anotação é da data daquele ano: a do Natal de 2026 não aparece em 2027. Ela fica no banco do app, por família, e não no Google, para não criar um compromisso duplicado no mesmo dia; ela segue o boundary de família da constituição e some se o membro do aniversário for excluído. Revoga, no toque, a regra da 057 de mostrar lápis e lixeira num bloco embaixo do compromisso. Os alvos têm pelo menos 44 px; nome longo quebra em mais linhas e os botões continuam na ponta. Vale nos dois temas (046) e nos dois idiomas (044). São definidos no Grill: o tamanho máximo da anotação (sugestão: 500 caracteres) e qual é o sinal de que ela existe (sugestão: 📝 depois do nome).
- **Interface:** sem mock; seguir esta descrição e `docs/regras-de-tela.md`. O PR traz prints em 360 px e 1440 px, nos dois temas: compromisso tocado, com e sem descrição; confirmação de apagar; feriado sem anotação, com anotação e em edição; conta tocada; e a janela aberta a partir de "Vem aí".

### Feature 067 - Settings Menu

- **Problema:** o menu tem 8 destinos (9 com o Admin), e três deles quase não são usados no dia a dia: Família, Mercados e Administração. Eles disputam a barra do rodapé do celular com o que a família abre sempre e não deixam espaço para destinos novos (2026-12-23).
- **Resultado esperado:** Família, Mercados e Administração saem do menu e viram abas de uma tela nova, Configurações. O menu passa a ter, nesta ordem: Painel, Compras, Despensa, Calendário, Análises, Receitas e Configurações. A tela Configurações tem as abas:
  - **Família:** o que a tela Família mostra hoje (membros, pessoas com acesso e convite).
  - **Mercados:** o que a tela Mercados mostra hoje.
  - **Infraestrutura:** o que a tela Administração mostra hoje (disponibilidade, região, custo, acessos), só para quem é admin. Para os demais, a aba não aparece.
  Configurações abre na aba Família. Cada aba tem endereço próprio, que funciona ao recarregar a página e com o voltar do celular. Os endereços antigos (`#family`, `#markets` e `#administracao`) abrem a aba correspondente. Usuário que ainda não tem família continua caindo direto na criação da família ou no convite, como hoje.
- **Fora de escopo:** mudar o conteúdo ou as regras das três telas; mover idioma, tema ou "Sair", que ficam no cabeçalho e no menu do avatar (045); configuração nova; mudar quem é admin (052); mudar como a barra do rodapé rola (061).
- **Depende de:** 013, 018, 045, 052, 061.
- **Decisões tomadas:** pedido do Rafael (2026-12-23), com a ordem dos destinos dada por ele e Configurações por último. Revoga a decisão da 045 de não ter tela de configurações; o botão Settings que a 045 tirou não fazia nada, e esta tela tem conteúdo. O menu lateral do computador usa os mesmos destinos e a mesma ordem do celular. Esconder a aba Infraestrutura não é a proteção: a API continua recusando quem não é admin (052). A barra do rodapé continua rolável como na 061, agora com 7 destinos. As abas seguem o padrão acessível de abas, funcionam por teclado e cabem em 360 px sem rolagem horizontal da página.
- **Interface:** sem mock; seguir `docs/regras-de-tela.md`. O PR traz prints em 360 px e 1440 px, nos dois temas: o menu novo e as três abas, com e sem admin.

### Feature 068 - Compact Pantry

- **Problema:** na Despensa (042), cada produto é um quadrado grande, quase todo ocupado pelo ícone da categoria. Num celular de 360 × 740, os quadrados têm 160 px de lado e só começam a 465 px do topo, depois dos contadores, dos filtros e da busca: aparecem dois produtos inteiros antes de rolar (medido em 2026-12-23). Achar um produto exige rolar muito.
- **Resultado esperado:** cada produto vira um cartão baixo, com o ícone pequeno à esquerda e, ao lado, o nome e o status ("Abóbora", "Em estoque"). No celular são duas colunas, e no computador, mais colunas. O topo da página também encolhe: os três contadores deixam de ser cartões, e os números passam para os botões de filtro ("Todos 12", "Acabando 4", "Em falta 4"). Num celular de 360 × 740, pelo menos 8 produtos aparecem inteiros sem rolar. Tocar no cartão continua abrindo as mesmas ações ("acabou", "ainda tenho" e remover).
- **Fora de escopo:** mudar a estimativa, os status, os filtros, a busca, a ordem ou as ações; tirar a paginação de 20 por página (039); mudar os ícones das categorias (050); mostrar quantidade; a lista de compras.
- **Depende de:** 026, 039, 040, 042, 050, 053.
- **Decisões tomadas:** pedido do Rafael (2026-12-23): ícone do tamanho de um ícone, com o nome e o status ao lado, para ver mais produtos por tela. Revoga, na Despensa, o cartão quadrado da 042. O status continua em texto, não só em cor. O cartão inteiro é tocável, com pelo menos 44 px de altura. Nome longo ocupa até duas linhas, e o nome completo aparece ao abrir as ações. Vale nos dois temas (046) e nos dois idiomas (044). É definido no Grill se a tela Produtos, que usa o mesmo cartão, muda junto (sugestão: sim, para as duas ficarem iguais).
- **Interface:** sem mock; seguir esta descrição e `docs/regras-de-tela.md`. O PR traz prints de antes e depois em 360 px e 1440 px, nos dois temas, com 20 produtos e nomes longos.

### Feature 062 - Full Interface Review

- **Problema:** as telas foram feitas e ajustadas uma a uma, quase sempre conferidas só no celular (os prints dos PRs são de celular). O calendário no computador (061) mostrou que uma tela pode ficar ruim numa largura sem ninguém perceber. Outros casos já vistos em 2026-12-23: em 768 px, os quatro cartões do Dashboard quebram palavras no meio ("prod-utos", "event-os"); no computador, botões simples se esticam por quase toda a largura ("Convidar pessoa", "Ver calendário", "Tentar de novo"); na lista de compras, com mouse, fixar e remover ficam escondidos no clique do nome, o mesmo problema da lixeira do calendário.
- **Resultado esperado:** todas as telas do app são abertas e conferidas em celular (360 px), tablet (768 px) e computador (1440 px), com dados fictícios realistas (listas cheias, nomes longos) e também vazias, e o que estiver fora do padrão é corrigido nesta feature. As telas são: login e convite, Dashboard, Compras (menu, lista, ler cupom, produtos, compra manual e histórico), Despensa, Análises, Calendário, Receitas, Configurações (Família, Mercados e Infraestrutura), o painel do sino e o menu do avatar. Ao final, em cada tela e em cada largura:
  - nada fica cortado, sobreposto, com palavra quebrada no meio ou com rolagem horizontal da página;
  - o conteúdo principal é o maior elemento e não há coluna vazia nem bloco estreito perdido numa tela larga;
  - botões, campos e linhas de texto têm largura proporcional ao conteúdo no computador, e largura cheia só no celular;
  - toda ação feita por deslizar ou tocar no celular também existe no computador por um controle visível;
  - o último item da página não fica escondido atrás da barra inferior ou do botão flutuante.
- **Fora de escopo:** funcionalidade nova; mudar o estilo da 053, cores ou textos; mudar o que cada tela mostra ou as regras de negócio; refazer telas que já passam nos critérios; celular deitado; app nativo.
- **Depende de:** 021, 039, 046, 052, 053, 058, 061, 063, 064, 065, 066, 067, 068.
- **Decisões tomadas:** pedido do Rafael (2026-12-23): revisão completa da interface, no celular e no computador. A spec traz uma tabela com cada tela, cada largura e o problema encontrado (ou "ok"), levantada abrindo as telas e não só lendo o código; essa tabela é a lista de trabalho, e a feature só termina com todas as linhas em "ok". A conferência é feita nos dois temas (046) e nos dois idiomas (044). Correção vai no componente ou estilo compartilhado sempre que o problema se repetir em mais de uma tela. A verificação automática de rolagem horizontal, hoje só no celular (`mobile-experience.spec.ts`), passa a cobrir as três larguras, sem um teste novo por tela. É definido no Grill como fixar e remover aparecem para quem usa mouse na lista de compras, mantendo a linha limpa da 058 (sugestão: um botão "⋯" discreto na ponta da linha).
- **Interface:** sem mock; seguir `docs/regras-de-tela.md`. O PR traz prints de antes e depois de cada tela corrigida, na largura em que o problema aparecia.

### Feature 069 - Settings Products Tab

- **Problema:** o cadastro de produtos é uma das cinco opções do menu de Compras, mas a família quase não mexe nele: os produtos entram sozinhos pelo cupom (034 e 035). Ele disputa espaço com o que se usa no mercado (lista, cupom, compra manual e histórico). Nas Configurações (067), as abas dividem a largura da tela por igual; em 360 px, três já ficam justas, com 108 px cada, e uma quarta não cabe (medido em 2026-12-24).
- **Resultado esperado:**
  - **Produtos em Configurações:** a tela Produtos sai do menu de Compras e vira uma aba de Configurações, nesta ordem: Família, Produtos, Mercados e Infraestrutura (só admin). Ela faz tudo o que faz hoje: buscar, cadastrar, editar e excluir. O endereço antigo (`#shopping-list/products`) abre a aba nova. O menu de Compras fica com quatro opções, em grade de 2 por 2 no celular.
  - **Abas roláveis:** cada aba tem a largura do próprio nome, numa linha só, sem espremer nem quebrar palavra. Quando não cabem, a faixa de abas rola para os lados com o dedo, e a aba cortada na borda mostra que há mais. Ao abrir, trocar de aba ou andar pelo teclado, a aba atual fica à vista. A página em si continua sem rolagem horizontal.
- **Fora de escopo:** mudar o cadastro de produtos, o cartão do produto ou as regras do catálogo; mudar as outras abas; mudar as outras opções de Compras; mudar o menu principal.
- **Depende de:** 019, 038, 042, 061, 067.
- **Decisões tomadas:** pedido do Rafael (2026-12-24): produtos em Configurações e abas roláveis. Revoga, só para Produtos, o menu em grade da 038. Como Mercados, a aba Produtos só aparece para quem tem família. Cadastrar produto durante a compra manual, a lista ou o cupom continua onde está. Textos que mandam a pessoa a "Produtos" dentro de Compras passam a apontar para a aba. A rolagem usa o mesmo comportamento da barra do rodapé (061). As abas mantêm o padrão acessível da 067 e alvo de pelo menos 44 px.
- **Interface:** sem mock; seguir `docs/regras-de-tela.md`. O PR traz prints em 360 px e 1440 px, nos dois temas: as abas no começo e no fim da rolagem, com admin; a aba Produtos; e o menu de Compras com quatro opções.

### Feature 070 - Insights Dashboard

- **Problema:** a tela Análises (032) informa pouco e ocupa muito. No celular, a troca de mês quebra em duas linhas, com "Próximo mês" sozinho embaixo, e os quatro resumos são cartões altos, um embaixo do outro (medido em 360 px, 2026-12-24). Três deles só repetem o primeiro item das listas de baixo. O mês em andamento é comparado com o mês anterior inteiro, então parece sempre que a família gastou menos. Não dá para ver a evolução dos gastos.
- **Resultado esperado:** Análises vira um painel visual, no estilo do Painel (053 e 065), com esta ordem no celular:
  - **Troca de mês:** uma linha só, com seta, nome do mês e seta, em qualquer largura a partir de 360 px e nos dois idiomas. As setas têm nome acessível ("Mês anterior", "Próximo mês").
  - **Resumo:** quatro cartões compactos, 2 por 2 no celular e em linha no computador: **Gasto no mês**, com a variação; **Compras**, quantas foram e a diferença para o mês anterior; **Por compra**, o valor médio; e **Média por mês**, dos três meses fechados anteriores.
  - **Últimos 6 meses:** gráfico de barras com o gasto de cada mês, o mês aberto em destaque com o valor e uma linha tracejada na média por mês. Tocar numa barra abre aquele mês.
  - **Para onde foi o dinheiro:** as cinco categorias com maior gasto, com emoji, valor, barra, porcentagem e a diferença em reais para o mês anterior; as demais aparecem ao tocar em "Ver as outras".
  - **Mercados:** gasto, barra, número de compras e valor médio por compra em cada mercado.
  - **Produtos do mês:** cinco produtos, com dois botões: "Mais comprados" (em quantas compras o produto apareceu) e "Maior gasto" (quanto custou no mês).
  - **Acima do costume:** o "Comprado acima do usual" de hoje, com a mesma regra, em linhas.
- **Regras dos números:**
  - No mês em andamento, toda comparação com o mês anterior usa os mesmos dias: em 24 de dezembro, compara com 1 a 24 de novembro. Em mês fechado, compara os meses inteiros. O texto diz qual comparação é. O cartão "Gasto neste mês" do Painel passa a usar a mesma conta, para as duas telas não discordarem.
  - A média por mês usa os meses fechados anteriores que têm compras, até três. Sem nenhum, o cartão diz que ainda não há histórico e a linha do gráfico não aparece.
  - Sem compras no mês anterior, não há porcentagem nem diferença, e o texto diz isso. O gráfico só aparece quando há compras em pelo menos dois meses.
- **Fora de escopo:** tendência ou comparação de preço por produto (tirada na 063); metas de gasto; previsão de gasto; análise por pessoa ou por dia da semana; exportar; filtros além do mês; mudar a regra do "acima do usual"; tabelas de agregação no banco.
- **Depende de:** 031, 032, 053, 062, 063, 065.
- **Decisões tomadas:** pedido do Rafael (2026-12-24): design de painel, mostradores pertinentes e troca de mês que caiba no celular. Os mostradores acima são a sugestão do Claude, aceita com o merge deste texto. Saem os cartões de categoria principal, produto mais comprado e mercado mais usado, porque o primeiro item de cada lista já responde. Tudo é calculado das compras que a tela já recebe, sem mudança de banco nem de API. O gráfico usa uma cor só, com o mês aberto mais forte, não depende só da cor e tem o valor de cada mês em texto para leitor de tela. São definidos no Grill: se tocar numa categoria mostra os produtos dela (sugestão: não, fica para depois) e se uma biblioteca de gráficos é necessária (sugestão: não, as barras saem com HTML e CSS).
- **Interface:** `analises-celular.png` e `analises-computador.png`, que substituem o `insights.png`. O PR traz prints em 360, 768 e 1440 px, nos dois temas: mês em andamento, mês fechado, primeiro mês de uso (sem histórico) e mês sem compras.

### Feature 071 - Compact Recipes

- **Problema:** em Receitas (033), cada receita é um cartão da largura da tela, com 166 px de altura e um botão "Mostrar detalhes" que ocupa uma linha inteira. Num celular de 360 × 740, a primeira receita começa a 444 px do topo, depois do aviso, da busca e de duas linhas de filtros, e só ela aparece inteira antes de rolar (medido em 2026-12-24).
- **Resultado esperado:** as receitas seguem os cartões compactos do Painel (065): duas colunas no celular e mais colunas no computador, cada cartão com o emoji pequeno ao lado do nome e, embaixo, o tempo com a dificuldade ("10 min · fácil") e o que falta ("Você tem tudo", "Falta 1"). O botão "Mostrar detalhes" some: o cartão inteiro é tocável e abre a receita (porções, ingredientes e passos). Os filtros ficam numa linha só, que rola para os lados quando não cabe. Num celular de 360 × 740, pelo menos 4 receitas aparecem inteiras sem rolar.
- **Fora de escopo:** receitas novas, fotos, favoritos; mudar a sugestão, os filtros, a busca, a ordem ou a paginação; mudar o conteúdo da receita.
- **Depende de:** 033, 039, 053, 065, 069.
- **Decisões tomadas:** pedido do Rafael (2026-12-24): Receitas com a mesma diretriz do Painel, em quadrados menores. O que falta continua em texto, não só em cor. Nome longo ocupa até duas linhas no cartão, sem quebrar palavra, e aparece completo ao abrir. Os filtros reaproveitam a rolagem das abas da 069. São definidos no Grill: onde a receita abre (sugestão: numa janela, como a do dia no calendário, para a grade não se mexer) e qual emoji cada receita usa (sugestão: um por tipo de prato, sem mudar o banco).
- **Interface:** sem mock; seguir os cartões do Painel e `docs/regras-de-tela.md`. O PR traz prints de antes e depois em 360 px e 1440 px, nos dois temas, com nomes longos e uma receita aberta.

### Feature 072 - Pantry Action Dialog

- **Problema:** na Despensa, tocar num produto abre um quadro grande no fim da lista, longe do produto tocado, com 276 px de altura em 360 px (medido em 2026-12-24). Ele repete categoria, unidade e data da última compra, quando a pessoa só quer dizer se o produto acabou ou se ainda tem.
- **Resultado esperado:** tocar no produto abre uma janela pequena por cima da tela, com o nome do produto no título e só os botões: "Acabou", "Ainda tenho" e "Remover", este com menos destaque. Escolher uma ação aplica, fecha a janela e atualiza o produto na lista, sem a página sair do lugar. Tocar fora, no "✕" ou apertar Esc fecha sem mudar nada. Se a ação falhar, a janela continua aberta com o erro.
- **Fora de escopo:** mudar o que cada ação faz (026 e 040), o "Desfazer" depois de remover, os status, os filtros ou o cartão da 068; ações direto no cartão, sem janela; mudar o quadro da tela Produtos, que tem formulário.
- **Depende de:** 026, 040, 057, 068.
- **Decisões tomadas:** pedido do Rafael (2026-12-24): uma janela só com os botões, sem informação extra. Revoga, na Despensa, o quadro abaixo da grade da 042. Categoria, unidade, última compra e o selo de ajustado deixam de aparecer na Despensa; a data continua no histórico de compras. "Remover" fica porque é o único caminho para tirar um produto da despensa à mão. O foco entra na janela e volta ao produto ao fechar; se ele saiu da lista, vai para o título da página. Os botões têm pelo menos 44 px.
- **Interface:** sem mock; seguir a janela do dia (057) no comportamento, em tamanho pequeno. O PR traz prints em 360 px e 1440 px, nos dois temas: a janela aberta e a janela com erro.

### Feature 073 - Compact Pagination

- **Problema:** no celular, os botões de página ficaram grandes demais perto dos cartões compactos (068, 071). "Página anterior" e "Próxima página" têm 137 px de largura cada, não cabem na mesma linha e o controle quebra em duas, desalinhadas: "Página anterior · Página 1 de 3" em cima e "Próxima página · 45 itens" embaixo, com 98 px de altura (medido em 360 e 390 px, 2026-12-24). O defeito é igual em todas as telas, porque o controle é um só (`Pagination`, 039).
- **Resultado esperado:** até 720 px de largura, o controle de páginas fica numa linha só e centralizada, no padrão da troca de mês (070): seta, "1 de 3" com o total de itens em texto menor, seta. As setas são botões redondos e discretos de 44 px, sem texto visível, com nome acessível ("Página anterior", "Próxima página"). O controle inteiro tem no máximo 48 px de altura e não quebra a partir de 360 px, nos dois idiomas, mesmo com números grandes ("10 de 10 · 200 itens"). As setas não mudam de lugar ao trocar de página. Vale para todas as listas com páginas: Despensa, Receitas, Produtos, Família, Mercados (lista e compras de cada mercado), histórico de compras (lista e itens de cada compra), leitura do cupom, contas do Calendário e próximos eventos do Painel.
- **Fora de escopo:** mudar os 20 itens por página, a busca, os filtros ou a ordem; rolagem infinita; pular para uma página; mudar o controle no computador, onde ele já cabe numa linha; mudar outros botões dessas telas.
- **Depende de:** 039, 062, 068, 070, 071.
- **Decisões tomadas:** pedido do Rafael (2026-12-24): revisar os botões de paginação de todas as telas no celular. As setas no lugar dos textos são a sugestão do Claude, aceita com o merge deste texto. A correção é feita uma vez, no componente compartilhado, sem estilo próprio por tela. Na primeira e na última página, a seta sem uso fica desabilitada e visível. A troca de página continua anunciada ao leitor de tela e o foco continua indo para o começo da lista (039). O controle não fica atrás da barra inferior nem do botão "Ler cupom" ao rolar até o fim (062).
- **Interface:** sem mock; seguir a troca de mês da 070 e `docs/regras-de-tela.md`. O PR traz prints de antes e depois em 360 px, nos dois temas, da Despensa, do histórico com uma compra aberta e do cupom com 200 itens, e um print em 1440 px mostrando que o computador não mudou.

### Feature 074 - Recipe Search by Ingredient

- **Problema:** a busca de Receitas (033) só olha o nome da receita. Buscar "leite" não traz nada, embora 10 das 30 receitas do catálogo levem leite ou creme de leite (conferido em 2026-12-24). Além disso, a tela só conhece as receitas que têm algum ingrediente na despensa, então a busca não acha as outras.
- **Resultado esperado:** a mesma caixa de busca acha a receita pelo nome ou por qualquer ingrediente. Buscar "leite" traz as receitas que levam leite e as que têm leite no nome, sem repetir nenhuma. A busca atualiza enquanto a pessoa digita e não diferencia acento nem maiúscula. Com texto na busca, ela procura no catálogo inteiro, mesmo nas receitas sem nenhum ingrediente na despensa, e o cartão continua dizendo quanto falta. Com a busca vazia, a tela mostra as sugestões de hoje. Quando a receita aparece só pelo ingrediente, o cartão diz qual foi ("Leva creme de leite").
- **Fora de escopo:** receitas novas ou da internet; buscar no modo de preparo; excluir ingrediente ("sem leite"); sinônimos; traduzir o catálogo; mudar os filtros, os cartões da 071 ou a regra do que está disponível na despensa.
- **Depende de:** 033, 039, 071, 073.
- **Decisões tomadas:** pedido do Rafael (2026-12-24): buscar pelo nome da receita e pelo nome do ingrediente. São sugestão do Claude, aceita com o merge deste texto: procurar no catálogo inteiro, mostrar o ingrediente encontrado no cartão, listar primeiro as que têm o termo no nome e depois as do ingrediente (dentro de cada grupo vale a ordem de hoje), casar pelo começo da palavra ("lei" acha "leite", "ovo" não acha "novo") e, com mais de uma palavra, exigir todas. Ingredientes básicos, como sal e óleo, também contam. Os filtros continuam valendo junto com a busca, e o número de cada filtro acompanha o resultado. Família com a despensa vazia também pode buscar.
- **Interface:** sem mock; mesma tela da 071, com a caixa de busca dizendo que aceita receita ou ingrediente. O PR traz prints em 360 px e 1440 px, nos dois temas: busca por "leite" e busca sem resultado.

### Feature 075 - Product Search Box

- **Problema:** para pôr um item na lista de compras, a pessoa escolhe o produto num menu que mostra o catálogo inteiro. O cupom cadastra produtos sozinho (035), então o catálogo só cresce: com mil produtos, são mil linhas para procurar, no celular, dentro do mercado. O mesmo menu aparece em cada item ao registrar ou editar uma compra e ao corrigir o produto de um item do cupom.
- **Resultado esperado:** nas três telas, no lugar do menu há uma caixa de busca. A pessoa começa a digitar e os produtos que combinam aparecem logo abaixo, atualizando a cada letra, sem botão de buscar. A busca não diferencia acento nem maiúscula e acha qualquer palavra do nome ("integral" acha "Leite integral"). Aparecem no máximo 8 resultados, com um aviso para digitar mais quando houver outros. Com mil produtos, os resultados acompanham a digitação sem travar, inclusive num cupom de 200 itens.
  - **Lista de compras:** tocar num resultado põe o produto na lista na hora, limpa a caixa e deixa o cursor nela para o próximo item. Produto que já está na lista aparece marcado como "já na lista" e não entra de novo.
  - **Registrar e editar compra:** tocar num resultado escolhe o produto daquele item, e o nome fica na caixa. Para trocar, basta digitar de novo.
  - **Ler cupom:** igual ao registro de compra. A busca também acha os produtos novos daquele cupom, ainda não salvos, e a opção de cadastrar um produto continua sempre disponível.
- **Fora de escopo:** trocar os menus de mercado, categoria e unidade; mudar o reconhecimento de produtos do cupom (034 a 037) ou as ações em lote; buscar entre os itens que já estão na lista; mudar as sugestões (027 e 064), o deslizar ou o "Finalizar compras"; instalar servidor de busca (OpenSearch ou parecido); tolerar erro de digitação; busca por voz.
- **Depende de:** 021, 034, 035, 036, 058, 062.
- **Decisões tomadas:** pedido do Rafael (2026-12-24): caixa de busca no lugar do menu, com resultado automático ao digitar, no estilo do OpenSearch, também em registrar compra e em ler cupom. São sugestão do Claude, aceita com o merge deste texto: a busca roda no próprio navegador, com os produtos que a tela já carrega, sem custo e sem chamada ao servidor a cada letra; nada aparece com a caixa vazia; os nomes que começam com o texto vêm primeiro; na lista de compras, tocar já adiciona, e os botões "Adicionar à lista" e "Cancelar" saem. A caixa é um componente só, usado nas três telas. Produtos de mesmo nome se diferenciam por categoria e unidade, como hoje no registro de compra e no cupom. Texto digitado sem escolher um resultado não vale como produto: o item continua sem produto, com o erro de hoje ao salvar. Funciona pelo teclado (setas, Enter e Esc) e anuncia os resultados ao leitor de tela; cada resultado tem pelo menos 44 px e o teclado do celular não cobre a caixa. Se adicionar à lista falhar, o texto digitado continua na caixa, com o erro. São definidos no Grill: o que fazer quando nenhum produto combina na lista e no registro de compra (sugestão: dizer que não achou e oferecer um atalho para cadastrar em Produtos) e o que acontece ao tocar num item que está na lista já marcado como comprado (sugestão: ele volta para os que faltam comprar).
- **Interface:** sem mock; seguir a lista da 058 e `docs/regras-de-tela.md`. O PR traz prints em 360 px e 1440 px, nos dois temas: resultados ao digitar com um catálogo de mil produtos, produto que já está na lista, busca sem resultado, um item no registro de compra e um item no cupom.

### Feature 076 - Live Shopping List

- **Problema:** com os dois adultos no mercado, ou um em casa e o outro no corredor, cada um vê a lista de quando abriu a tela. O item que um marca ou adiciona só aparece para o outro depois de recarregar, e a família compra em dobro ou esquece alguma coisa.
- **Resultado esperado:** com a lista aberta nos dois celulares, o que um faz (marcar, desmarcar, adicionar, remover, fixar ou finalizar a compra) aparece no outro sozinho, em até uns 10 segundos, sem tocar em nada. Ao desbloquear o celular ou voltar para o app, a lista se atualiza na hora. A atualização não atrapalha quem está usando: não pisca, não mostra "carregando", não fecha o menu do item nem a confirmação de finalizar, não apaga o texto da busca, não rola a tela e não muda de lugar os itens que continuam na lista. Uma resposta atrasada nunca desfaz o que a pessoa acabou de marcar.
- **Fora de escopo:** uso sem sinal (077); aviso, som ou destaque dizendo quem mudou; mostrar quem está com a lista aberta; atualização sozinha nas outras telas (Painel, Despensa, Compras feitas); conexão permanente com o servidor (WebSocket ou SSE); push.
- **Depende de:** 025, 058, 064, 075.
- **Decisões tomadas:** pedido do Rafael (2026-12-26): a lista se atualiza sozinha entre os dois. Revoga, só para a lista de compras, o "tempo real" que a 047 e a 049 deixaram de fora. São sugestão do Claude, aceita com o merge deste texto: a tela consulta o servidor a cada 10 segundos, e só enquanto a lista está aberta, visível e em uso; depois de 10 minutos sem toque, para, e volta com atualização imediata no primeiro toque. Isso respeita a ADR-002, porque uma lista esquecida aberta não mantém o banco acordado, e o custo continua dentro do teto. As sugestões só são relidas quando a lista muda. Se uma atualização falhar, a lista continua na tela e a próxima tentativa segue sozinha, sem mensagem de erro; se a sessão tiver vencido, a tela pede para entrar de novo. Se os dois mudarem o mesmo item, vale a última mudança.
- **Interface:** sem mock e sem elemento novo; a tela é a da 058 e da 075. O PR traz um teste com duas sessões da mesma família: o que uma muda aparece na outra.

### Feature 077 - Offline Shopping List

- **Problema:** muitos mercados não têm sinal, ou têm um sinal que não carrega nada. Nessa hora o app não abre, e quem já está com a lista aberta não consegue marcar os itens: cada toque espera o servidor e trava os outros botões.
- **Resultado esperado:** quem já abriu a lista naquele celular consegue abrir o app sem sinal e cair direto nela, com os itens da última vez. Sem sinal dá para marcar, desmarcar e adicionar produtos do catálogo. Cada toque vale na hora, com sinal ou sem, sem esperar o servidor. O que foi feito sem sinal fica guardado mesmo se o app for fechado e é enviado sozinho quando o sinal volta com o app aberto, ou na próxima vez que ele for aberto. Uma linha de aviso diz que está sem sinal e quantas mudanças faltam enviar, e some quando tudo foi enviado. Sinal fraco conta como sem sinal: a lista guardada aparece sem esperar a resposta.
- **Fora de escopo:** as outras telas sem sinal (elas dizem que precisam de internet); sem sinal, finalizar a compra, remover, fixar, sugestões, ler cupom, registrar compra e cadastrar produto; envio com o app fechado; push; app nativo, loja de aplicativos e ícone na tela inicial.
- **Depende de:** 051, 075, 076.
- **Decisões tomadas:** pedido do Rafael (2026-12-26): a lista funciona sem sinal. Revoga, só para a lista de compras, o "uso offline" que a 021 deixou de fora; o app continua sendo o site, sem app nativo. São sugestão do Claude, aceita com o merge deste texto:
  - **Os dois mudaram a lista:** o app envia só o que a pessoa fez, item por item, e nunca a lista inteira, então as mudanças do outro continuam. No mesmo item, vale a última que chegar ao servidor. Adicionar um produto que o outro já pôs não duplica.
  - **O outro removeu o item ou finalizou a compra nesse meio-tempo:** a marcação antiga é descartada. Ela não traz o item de volta nem marca como comprado um item fixo na lista nova. Produto adicionado sem sinal entra na lista nova.
  - **Finalizar precisa de sinal**, porque tira itens da lista, inclusive os que o outro acabou de pôr. Com sinal, as mudanças guardadas são enviadas antes.
  - **Sessão vencida:** ela dura 4 horas, e sem sinal não há como entrar de novo. A lista guardada abre mesmo assim. Quando o sinal volta, a tela pede para entrar, e as mudanças só são enviadas depois, e só se for a mesma conta na mesma família. Com outra conta, são apagadas sem enviar.
  - **O que fica no celular:** a lista, os nomes dos produtos, as mudanças por enviar e o mínimo para saber de quem são. Nada de senha, sessão, compras, gastos ou calendário. Sair da conta apaga tudo; com mudanças por enviar, o app avisa antes. Sem sair, quem pegar o celular desbloqueado consegue ver a lista.
  - **Versão nova do app:** com sinal, o app abre sempre a última versão publicada. A cópia guardada só serve quando não há sinal, e publicar uma versão nova não apaga as mudanças por enviar.
  - **Custo:** nenhum serviço novo e nenhuma mudança na AWS.
- **Interface:** sem mock; mesma tela da 058, com o aviso como linha de texto. Os botões que precisam de sinal ficam desligados, e o aviso diz por quê. O PR traz prints em 360 px, nos dois temas: lista aberta sem sinal, com mudanças por enviar, e outra tela sem sinal. O roteiro "Como validar à mão" inclui abrir em modo avião no celular, marcar, adicionar, fechar o app, abrir de novo e voltar o sinal.

### Feature 078 - Safe Actions and Clear Errors

- **Problema:** alguns erros custam caro ou deixam a pessoa sem saída.
  - Em Configurações, "Remover" apaga o membro da família no primeiro toque, sem perguntar, junto com o nascimento e o gênero. O botão fica ao lado de "Editar" e do marcador "Responsável". Mercado, produto, compra e finalizar a lista já perguntam antes.
  - Quando a carga falha, Lista de compras, Histórico, Despensa, Análises e Receitas mostram só a frase de erro, sem "Tentar de novo". Painel e Calendário já têm o botão.
  - Na compra manual, enviar com algo faltando mostra uma frase única no fim do formulário ("Informe uma data, um mercado, um produto, uma quantidade e um preço unitário válidos"), sem dizer qual campo falta. No celular, o botão "Ler cupom" cobre parte dela.
  - Há mensagens de sistema na tela: "A requisição do membro falhou.", "API inacessível.", "Resultado desconhecido."
- **Resultado esperado:**
  - Remover membro pede confirmação com o nome da pessoa, no mesmo padrão de excluir mercado.
  - Toda tela que falha ao carregar tem "Tentar de novo", que repete só a carga que falhou.
  - Na compra manual, cada campo com problema fica marcado, com a sua mensagem embaixo, e o foco vai para o primeiro deles. A data já vem com o dia de hoje.
  - As mensagens de erro dizem o que aconteceu e o que fazer, em português e em inglês, sem "requisição", "API" ou "resultado desconhecido". Quando não dá para saber se a ação foi gravada, a mensagem diz isso e pede para conferir antes de repetir.
- **Fora de escopo:** desfazer ações; confirmar a remoção de item da lista ou de sugestão, que são fáceis de pôr de volta; mudar o que o backend valida; mudar o comportamento sem sinal da 077.
- **Depende de:** 004, 014, 019, 044, 058, 077.
- **Decisões tomadas:** correção direta, sem mudança de banco nem de API. O aviso continua no formato de linha da 058, com `role="alert"`.
- **Interface:** sem protótipo. O PR traz prints em 360 px da confirmação do membro, da compra manual com campos faltando e de uma tela com "Tentar de novo".

### Feature 079 - Shopping List First

- **Problema:** no mercado, a lista é o que importa, e ela não aparece ao abrir a tela. Com 7 sugestões, em 360 px, o primeiro item da lista começa a 942 px do topo, mais de uma tela para baixo. O progresso ("3 de 15 no carrinho") também fica escondido. O botão flutuante "Ler cupom" passa por cima dos botões das sugestões. E "Manter", numa sugestão que ainda não está na lista, não deixa claro que o toque adiciona o item.
- **Resultado esperado:**
  - Ao abrir a lista no celular, a pessoa vê, sem rolar, o campo de adicionar produto, o progresso e os primeiros itens.
  - As sugestões viram uma linha recolhida acima dos itens, com a quantidade ("Sugeridos (7)"). Um toque abre a lista de sugestões, com os mesmos botões de hoje.
  - Os botões passam a dizer "Adicionar", "Adicionar todas" e "Dispensar".
  - O botão "Ler cupom" não cobre nenhum controle da lista nem da compra manual.
- **Fora de escopo:** mudar quais produtos são sugeridos (027 e 064); mudar a linha do item, o "⋯" ou o deslizar (058 e 062); agrupar por categoria; mudar a ordem dos itens; mudar o menu de Compras.
- **Depende de:** 021, 027, 058, 062, 064, 076, 077.
- **Decisões tomadas:** propostas da revisão, que passam a valer com o merge deste bloco. As sugestões continuam acima dos itens, como na 027, mas recolhidas; abrem sozinhas quando a lista está vazia, porque aí elas são o ponto de partida. O botão flutuante da 021 fica no menu de Compras e no Histórico, e sai da Lista e da Compra manual, onde cobre controles; "Ler cupom" continua a um toque no menu. É definido no Grill se o app lembra que a pessoa deixou as sugestões abertas (sugestão: não).
- **Interface:** sem protótipo. O PR traz prints de antes e depois em 360 px e 1440 px, com sugestões recolhidas, abertas e com a lista vazia.

### Feature 080 - Compact Receipt Review

- **Problema:** a 035 permite confirmar o cupom inteiro sem mexer em cada item, mas a tela não mostra isso. Cada item é um formulário aberto de 560 a 785 px de altura em 360 px, com rótulos repetidos ("Item do cupom 1: preço unitário"). Um cupom de 14 itens tem 9.700 px, mais de 12 telas. Achar o que precisa de correção exige passar por todos, e "Criar novo produto" aparece duas vezes no mesmo item. Mudar em lote ocupa quase uma tela antes do primeiro item.
- **Resultado esperado:**
  - Cada item vira uma linha compacta: o nome do produto, a descrição do cupom embaixo em letra menor, a quantidade e o preço. Tocar na linha abre os campos daquele item, com os mesmos controles de hoje.
  - Itens que precisam de atenção (quantidade ou preço faltando, unidade diferente, categoria em "Outros") aparecem primeiro, com o motivo escrito na linha. Os demais ficam embaixo, prontos.
  - No topo, uma frase resume o cupom: quantos itens, quantos prontos, quantos produtos novos e o total.
  - A mudança em lote fica recolhida até a pessoa abrir.
  - Dentro do item, os rótulos são curtos ("Produto", "Quantidade", "Preço unitário"), e o número do item continua no nome lido pelo leitor de tela.
- **Fora de escopo:** mudar a leitura do QR, o reconhecimento de produtos (036 e 037), as regras de unidade e categoria (035) ou o que é gravado; confirmar sem a pessoa apertar "Confirmar compra"; editar compra já registrada.
- **Depende de:** 017, 034, 035, 036, 037, 058.
- **Decisões tomadas:** a meta da 035 continua: um cupom de 200 itens é confirmado sem ação obrigatória por item. Vale a regra de linhas no lugar de cartões da 058. É definido no Grill se só um item fica aberto por vez (sugestão: sim).
- **Interface:** sem protótipo. O PR traz prints de antes e depois em 360 px e 1440 px, com um cupom de pelo menos 14 itens, dois deles com pendência.

### Feature 081 - Grouped Notifications

- **Problema:** cada produto que o outro adulto põe na lista vira um aviso. Quem adiciona dez itens enche o sino do outro, que passa a mostrar "9+" e empurra para baixo os avisos de compromisso, conta e estoque. Cada aviso começa com o e-mail inteiro da pessoa, que ocupa a maior parte da linha.
- **Resultado esperado:** os itens adicionados pela mesma pessoa no mesmo dia viram um aviso só, por exemplo "Marina adicionou 8 itens à lista · hoje", que abre a lista. O número do sino conta esse grupo como um. Se a pessoa já leu o grupo e entram itens novos, ele volta a ficar não lido, só com os novos. Quem adicionou aparece por um nome curto, não pelo e-mail inteiro.
- **Fora de escopo:** aviso no celular (push), e-mail ou tempo real; escolher tipos de aviso; agrupar compromissos, contas ou estoque; mudar quando um aviso é criado ou por quanto tempo fica.
- **Depende de:** 047, 049, 060.
- **Decisões tomadas:** revê duas escolhas que os agentes fizeram no Grill da 047 e deixaram marcadas para revisar: Q3 (sem agrupar) e Q6 (mostrar o e-mail). O agrupamento usa os dados que já existem. É definido no Grill de onde sai o nome curto (sugestão: a parte do e-mail antes do "@", que não pede dado novo).
- **Interface:** sem protótipo. O PR traz prints do sino em 360 px e 1440 px, com um grupo, um compromisso e um produto acabando.

### Feature 083 - Readability Polish

- **Problema:** defeitos pequenos de leitura, medidos na revisão:
  - **Contraste abaixo de 4,5:1:** hora e vencimento sobre o lilás na janela do dia e em Contas (4,4:1, tema claro); texto de exemplo dos campos de busca (3,8:1, tema escuro); dias do mês vizinho no calendário (2,4:1 no claro e 3,4:1 no escuro).
  - **Letra aumentada:** com o texto em 130%, os botões do cabeçalho cobrem o nome "Oraculum" e os rótulos da barra inferior são cortados. Com 200%, várias telas ganham rolagem horizontal.
  - **Fonte:** os campos de seleção usam Arial, e o resto do app usa Nunito.
  - **Unidades:** as compras mostram "2 grama" e "3 quilograma".
  - **Telas vazias:** Análises, Histórico, Produtos e a Lista dizem que não há nada, sem dizer como começar.
  - **Entrada:** a família entra com o Google, mas o botão do Google é o último e o menos destacado. O título convida a criar conta, e o acesso é restrito.
- **Resultado esperado:**
  - Todo texto que informa passa em 4,5:1 nos dois temas.
  - Com o texto em 130%, nada fica coberto nem cortado; com 200%, a página não rola para os lados.
  - Os campos de seleção usam a fonte do app.
  - Unidades aparecem abreviadas (g, kg, ml, L, un.) nas compras e no catálogo.
  - Cada tela vazia tem uma frase e um botão para o próximo passo, como "Ler cupom" em Análises.
  - Na entrada, "Entrar com o Google" é o primeiro botão e o principal; e-mail e senha continuam embaixo. O título passa a ser "Entre no Oraculum".
- **Fora de escopo:** mudar cores, emojis ou o estilo da 053; remover o login local; mudar quem pode entrar; mudar as unidades gravadas; converter unidades.
- **Depende de:** 005, 044, 046, 053, 057, 062.
- **Decisões tomadas:** o contraste segue a regra que já existe em `docs/regras-de-tela.md`. Os dias do mês vizinho continuam mais discretos que os do mês atual, só que legíveis. A verificação automática de contraste da 046 passa a cobrir os casos acima.
- **Interface:** sem protótipo. O PR traz prints de antes e depois em 360 px, nos dois temas, da entrada, do calendário e do cabeçalho com texto em 130%.

### Feature 082 - Settings Cleanup

- **Problema:** as abas de Configurações ainda não seguem o que as outras telas já seguem.
  - **Família:** o formulário de novo membro fica sempre aberto, acima da família. Cada membro é um cartão dentro de outro, com até quatro controles à mostra, e os botões têm 38 px de altura (a regra é 44 px). Os membros aparecem com a inicial do nome, enquanto no Painel são bonequinhos. O selo "Autenticado" não informa nada a quem usa.
  - **Produtos:** tocar num produto abre as ações num quadro depois da lista, longe do item tocado e às vezes fora da tela. A 072 já proibiu esse padrão.
  - **Mercados:** a aba mostra todo o histórico de compras, separado por mercado. Com 14 compras, tem 2.900 px no celular, e repete o Histórico de Compras. O botão do formulário diz "Cancelar mercado".
- **Resultado esperado:**
  - **Família:** os membros vêm primeiro, uma linha por pessoa, com bonequinho, nome e papel. Tocar na linha abre uma janela com editar, responsável, tornar principal e remover. "Adicionar membro" é um botão que abre o formulário. O selo "Autenticado" sai.
  - **Produtos:** as ações do produto abrem na janela pequena da 072.
  - **Mercados:** uma linha por mercado, com a data da última compra e, ao tocar, as ações e as compras daquele mercado. Os blocos "Usados mais recentemente" e "Histórico de compras" saem da aba.
  - Todo alvo de toque dessas abas tem pelo menos 44 px.
- **Fora de escopo:** mudar as regras de responsável, de convite ou de exclusão; mudar a aba Infraestrutura; mudar o Histórico em Compras; mudar a ordem das abas.
- **Depende de:** 016, 053, 055, 058, 067, 069, 072, 078.
- **Decisões tomadas:** propostas da revisão, que passam a valer com o merge deste bloco. Revoga, só na aba Mercados, a exibição do histórico completo da 016: as compras continuam acessíveis por mercado e no Histórico. A confirmação de remover membro da 078 passa para dentro da janela.
- **Interface:** sem protótipo. O PR traz prints de antes e depois das três abas em 360 px e 1440 px e das janelas abertas.

### Feature 084 - Bills Below Upcoming

- **Problema:** no computador (a partir de 1100 px), o "Vem aí" fica na coluna ao lado do mês, mas a lista de contas a pagar fica embaixo do mês, ocupando a largura toda, longe do "Vem aí".
- **Resultado esperado:** na tela Calendário, a lista de contas fica logo abaixo do "Vem aí".
  - **No computador, a partir de 1100 px:** as duas ficam na mesma coluna, ao lado do mês, com a mesma largura. O espaço entre elas é o mesmo dos outros painéis da tela, mesmo quando o mês é mais alto que o "Vem aí". Abrir a lista não muda o tamanho do mês.
  - **No celular e em telas de até 1099 px:** continua a ordem de hoje, uma embaixo da outra: mês, "Vem aí" e contas.
  - Nomes compridos, os botões de editar e excluir, a confirmação de exclusão e a paginação cabem na coluna, sem rolagem lateral.
- **Fora de escopo:** mudar o que a lista mostra, os textos ou as ações das contas; mudar o "Vem aí", o mês ou a janela do dia; mudar o Painel.
- **Depende de:** 030, 057, 061, 066.
- **Decisões tomadas:** pedido do Rafael (2026-12-27): a lista de contas fica embaixo do "Vem aí". A lista continua abrindo recolhida, como na 057.
- **Interface:** sem protótipo. O PR traz prints de antes e depois em 360 px e 1440 px, com a lista recolhida e aberta.

### Feature 085 - Reliable Item Removal

- **Problema:** o Rafael pôs uns três itens na lista de compras e foi remover um depois do outro. O primeiro saiu. Os outros dois ficaram, e cada toque em "Remover" mostrava um erro embaixo da lista. Ele não lembra o texto. No teste de 2026-12-30, com o backend real e a tela em 360 px:
  - Remover quatro itens seguidos, com a lista em dia, funciona.
  - O mesmo sintoma aparece quando os itens já não existem no servidor (removidos no outro celular, ou lista zerada por uma compra registrada). O servidor responde 409, a tela mostra "Item da lista não encontrado." e o item continua ali, com o mesmo erro a cada toque, até a próxima leitura automática, que roda a cada 10 s. Em `ShoppingList.tsx`, `removeItem` só atualiza a lista quando a remoção dá certo ou fica sem resposta, não quando é recusada.
  - Com a rede lenta, os botões de remover ficam desligados até a remoção anterior e a releitura das sugestões terminarem, sem dizer por quê.
- **Resultado esperado:** dá para remover vários itens em sequência, sem esperar um terminar para tocar no outro. Item que já não existe no servidor sai da tela, sem erro, porque o que a pessoa queria já aconteceu. Se a remoção falhar de verdade, o item volta, com uma mensagem que diz o nome dele e o que fazer.
- **Fora de escopo:** remover sem sinal (a 077 decidiu que precisa de sinal); desfazer a remoção; mudar quais produtos são sugeridos (027 e 064).
- **Depende de:** 025, 027, 058, 076, 077, 079.
- **Decisões tomadas:** pedido do Rafael (2026-12-30): testar com três ou quatro itens, removendo um depois do outro. A causa exata no celular dele não foi confirmada: o 409 é o caminho que reproduz o que ele descreveu. Os testes cobrem quatro remoções seguidas, com resposta normal, resposta lenta e itens já removidos. O mesmo cuidado vale para "Marcar como fixo" num item que já não existe. É definido no Grill se um produto removido pode reaparecer na hora em "Sugeridos", o que hoje acontece e pode parecer que ele não saiu.
- **Interface:** sem protótipo; a lista da 058 não muda de desenho.

### Feature 086 - Known Market on Receipt

- **Problema:** ao ler uma nota de um mercado onde a família já comprou umas três vezes, a tela ainda pede para escolher o mercado. Não é defeito: na 017 ficou decidido que a pessoa sempre escolhe ou cria o mercado, sem preenchimento automático (Grill, Q5).
- **Resultado esperado:** quando a nota é de um mercado que a família já usou numa nota importada, ele já vem escolhido no formulário, e a pessoa pode trocar. Vale também para as notas importadas antes desta feature. Se o mercado é novo, a tela já vem com "criar mercado" e o nome da nota preenchido, pronto para ajustar.
- **Fora de escopo:** consultar CNPJ em serviço externo; endereço ou dados fiscais no cadastro do mercado; juntar mercados repetidos; reconhecer o mercado na compra manual.
- **Depende de:** 013, 017, 019, 080.
- **Decisões tomadas:** pedido do Rafael (2026-12-30), que substitui a Q5 da 017. A chave de acesso, já gravada em cada compra importada, contém o CNPJ de quem emitiu a nota (posições 7 a 20). Com ela dá para reconhecer o mercado pelas compras que já existem, sem pedir nada à pessoa. Vale a escolha mais recente da família para aquele CNPJ. A busca é só dentro da família. É definido no Grill se outra loja da mesma rede (mesma raiz de CNPJ, filial diferente) também vem preenchida (sugestão: sim, quando a rede aponta para um mercado só).
- **Interface:** sem protótipo; tela de revisão da 080. O PR traz prints em 360 px com mercado reconhecido e com mercado novo.

### Feature 087 - Generic Product Names

- **Problema:** a importação cria produtos específicos demais. Asinha de frango virou "Asinha de frango" em vez de "Frango", e um pack de refrigerante virou "Pack de refrigerante" em vez de "Refrigerante". O Rafael removeu os dois da nota, e o gasto sumiu das Análises. A instrução enviada à IA (037) manda tirar marca, tamanho e embalagem, mas não fala do corte da carne. O pack deveria ter saído sem a embalagem, e nada confere isso depois da resposta. Quando a IA não responde, o nome vem da própria descrição da nota.
- **Resultado esperado:** ao ler uma nota, peito, asa, coxa e bandeja de frango viram "Frango", e os cortes de carne bovina viram "Carne". Embalagem e quantidade (pack, fardo, caixa, bandeja) nunca entram no nome. Vários itens da mesma nota que viram o mesmo produto ficam ligados a um produto só, cada um com sua quantidade e seu preço. A pessoa continua podendo trocar o produto antes de confirmar.
- **Fora de escopo:** juntar ou renomear produtos já cadastrados; multiplicar a quantidade do pack pelas unidades de dentro; mudar o cadastro manual; IA paga.
- **Depende de:** 035, 036, 037, 080.
- **Decisões tomadas:** pedido do Rafael (2026-12-30): "carne é carne, frango é frango", sem registro de corte. Na hora de comprar, ele sabe o que é. A regra vale também quando a IA não responde, pelo menos para carnes e embalagens. São definidos no Grill:
  - Até onde vai o genérico fora de frango e carne bovina: porco, peixe, linguiça, queijo e leite. A 037 usou "Linguiça toscana" e "Queijo coalho" como exemplos aceitos (sugestão: porco e peixe viram "Carne de porco" e "Peixe", e os exemplos da 037 continuam).
  - O que fazer quando o produto é em quilo e a nota traz a bandeja por unidade. Hoje a quantidade e o preço vêm vazios e a pessoa precisa digitar; com nomes genéricos isso fica mais comum (sugestão: não perder o valor pago nem travar a confirmação).
  - Como evitar ligação errada por uma palavra só, como "Caldo de frango" ou "Ração sabor carne" virando "Frango" ou "Carne" pela semelhança da 036.
- **Interface:** sem protótipo; a tela de revisão da 080 não muda de desenho.

### Feature 088 - Quick Product by Name

- **Problema:** para pôr na lista de compras algo que ainda não está no catálogo, a pessoa precisa ir a Produtos e informar nome, categoria e unidade. O Rafael acha isso muito chato e não quer informar categoria nem unidade em lugar nenhum desse caminho.
- **Resultado esperado:** na busca da lista de compras, quando o nome digitado não existe, aparece "Adicionar «nome»". Um toque cria o produto e o põe na lista. Nada mais é perguntado. O sistema escolhe categoria e unidade, e a primeira nota importada com esse produto acerta as duas, se estiverem diferentes.
- **Fora de escopo:** criar produto sem sinal (077); tirar categoria e unidade da tela de Produtos, onde continuam editáveis; busca com erro de digitação; IA paga.
- **Depende de:** 034, 035, 037, 075, 077.
- **Decisões tomadas:** pedido do Rafael (2026-12-30): informar só o nome; ele deu dois caminhos, o sistema identificar sozinho ou completar na importação da nota. Sugestão do Claude: usar os dois. Na hora, a categoria sai do dicionário de palavras da 034, que já existe; se ele não achar, da IA gratuita da 037; se nenhum dos dois souber, fica "Outros". A unidade começa em "unidade". O produto entra na lista sem esperar a IA. Na primeira compra importada, a unidade e a categoria da nota substituem as provisórias. O que a pessoa editou à mão nunca é trocado. Nome que já existe, sem diferenciar acento nem maiúscula, usa o produto que existe. É definido no Grill se o atalho também aparece no registro de compra manual (sugestão: sim).
- **Interface:** sem protótipo; caixa de busca da 075. O PR traz prints em 360 px da busca sem resultado e do item já na lista.

### Feature 089 - Receipt Total in Spending

- **Problema:** o gasto do mês é a soma dos itens da compra. Quando a pessoa remove um item na revisão da nota, porque não quer aquele produto no catálogo, o valor dele some do mês e do mercado. Desconto da nota também não é considerado.
- **Resultado esperado:** ao importar uma nota, o valor total pago é guardado com a compra. O gasto do mês, a comparação entre meses, o valor por compra e o gasto por mercado, no Painel e em Análises, usam esse total. O que foi removido aparece em Análises como "Não detalhado", para as categorias fecharem com o total. A revisão mostra o total da nota e quanto ficou sem detalhe. Item removido continua sem entrar no catálogo, na despensa e nas sugestões. Ler de novo uma nota já importada permite completar o total daquela compra, sem criar outra.
- **Fora de escopo:** escolher, na importação, se o valor da nota conta ou não; gasto por produto de item removido (sem produto, o valor não tem a quem pertencer; a 087 reduz a necessidade de remover); formas de pagamento e impostos; mudar o total da compra manual, que continua sendo a soma dos itens.
- **Depende de:** 017, 020, 031, 032, 070, 080.
- **Decisões tomadas:** pedido do Rafael (2026-12-30): ver quanto gastou por mercado e por produto mesmo removendo itens da nota. O total pago conta sempre, em toda nota, porque foi ele que pagou. Ele pensou em escolher nota a nota (compra feita para outra pessoa) e descartou pela complexidade: a importação não pergunta nada sobre isso. Revê a 017 (totais fora do rascunho) e a 020 (total sempre derivado dos itens). A página da SEFAZ-SP que o app já lê traz o valor a pagar (visto na página de exemplo dos testes, que é fictícia; confirmar na primeira nota real). Se ele não puder ser lido, a importação segue com a soma de todos os itens da nota, inclusive os removidos. São definidos no Grill: como mostrar o desconto, quando os itens somam mais que o valor pago, e o que acontece com o total quando a pessoa edita a compra depois.
- **Interface:** `analises-celular.png` e `analises-computador.png`, com a linha "Não detalhado" no fim das categorias. O PR traz prints em 360 px e 1440 px da revisão da nota e de Análises, com e sem itens removidos.
