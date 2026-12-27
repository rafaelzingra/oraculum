# Visão do produto: Oraculum

## Purpose

Oraculum é uma plataforma de organização familiar que combina calendário compartilhado, lista de compras, registro de compras por foto do cupom, despensa estimada, histórico de compras, insights de gastos e sugestão de receitas.

O objetivo é que os adultos responsáveis pela casa tenham a mesma versão dos compromissos e das compras da família em um único lugar, acessível de qualquer lugar e principalmente pelo celular, permitindo melhor planejamento, organização, controle de gastos recorrentes e tomada de decisão com base nos próprios dados históricos da família.

A plataforma evolui gradualmente de um modelo baseado em entrada manual para recursos mais avançados de automação e inteligência artificial, mantendo simplicidade e utilidade como princípios centrais.

O projeto também existe para aprender na prática: SDD, agentes de IA, engenharia e arquitetura de software, AWS, Terraform, GitHub Actions e CI/CD.

---

# Product Principles

- Resolver problemas reais da rotina familiar.
- Permitir entrada manual antes de qualquer automação.
- Evoluir gradualmente com recursos de IA.
- Priorizar simplicidade e utilidade.
- Utilizar inteligência baseada nos dados históricos da própria família.
- Evitar dependência de integrações externas para funcionalidades essenciais.
- Construir recursos incrementais com valor imediato para os usuários.
- Manter a família como principal boundary de segurança do sistema.
- Projetar toda tela para uso no celular, além do desktop (ver `docs/regras-de-tela.md`).
- Interface em português por padrão, com opção de inglês (Feature 044).
- Manter o custo de operação perto de zero, com teto de R$ 5 por mês em produção (serviços grátis, sem APIs pagas).

---

# Core Domain

## Family

Família é a entidade central do sistema.

Todos os dados operacionais pertencem a uma família.

Exemplos:

- Membros
- Eventos
- Listas de compras
- Compras realizadas
- Produtos
- Despensa
- Insights
- Receitas

### Security Boundary

A família representa o principal boundary de segurança da aplicação.

Todo acesso aos dados deve estar associado à família do usuário autenticado.

Nenhum dado de uma família pode ser acessado por membros de outra família.

---

## Family Members

Membros da família representam pessoas pertencentes ao núcleo familiar.

Um membro da família:

- Possui nome
- Pode possuir data de nascimento
- Pode possuir observações
- Pode participar de eventos familiares

Membros da família não possuem conta própria.

Apenas usuários autenticados administram os membros da família.

---

# Modules

## Module 1 - Family Management

### Objective

Permitir criação e administração da família e o uso compartilhado por mais de um usuário.

### Planned Features

- Criação, visualização e atualização da família
- Gerenciamento de membros
- Responsável principal
- Convite de usuário adicional para a mesma família

### Future Scenarios

- Minha esposa e eu vemos os mesmos dados da família?
- Quem faz parte da família?

---

## Module 2 - Shopping & Pantry

### Objective

Montar a lista de compras, registrar o que foi comprado com o mínimo de digitação e, a partir das compras, estimar a despensa e sugerir o que precisa entrar na próxima compra.

### Planned Features

- Catálogo de produtos com categorias padronizadas
- Mercados
- Lista de compras única da família, com itens adicionados manualmente, itens fixos e itens sugeridos
- Registro de compras manual e por foto do QR code do cupom fiscal (NFC-e de SP)
- Reconhecimento do mesmo produto do cupom entre mercados e marcas, sem duplicar o catálogo
- Correção e exclusão de cadastros e compras
- Despensa estimada a partir das compras e da frequência de recompra, com ajuste manual
- Sugestão automática, em toda lista, dos produtos que a família compra sempre (a partir da terceira compra seguida), e dos itens acabando
- Shopping com submenu, listas longas paginadas e sem IDs técnicos, despensa que se limpa sozinha, foto do produto e produtos em grade, pensados para o celular
- Busca de produto com resultado ao digitar na lista de compras, no registro de compra e no cupom, no lugar do menu com o catálogo inteiro
- Lista de compras enxuta: uma linha por item, só o nome e o check de comprado; avisos como linhas de texto, sem cartão; resumo do Dashboard em grade 2 por 2 no celular
- Lista de compras que se atualiza sozinha entre os dois adultos e funciona sem sinal no mercado

### Future Scenarios

- O que preciso comprar?
- O que está acabando?
- Quando comprei café pela última vez?
- Registrar a compra de hoje tirando foto do cupom.

---

## Module 3 - Family Calendar

### Objective

Ter o calendário da família dentro do app, com a mesma versão para os usuários da família, usando o Google Calendar como armazenamento e para notificações.

### Planned Features

- Visualização em calendário dos compromissos da família
- Criação de compromissos pelo app
- Exclusão de compromissos pelo app
- Edição de compromissos pelo app
- Emoji escolhido para cada compromisso
- Anotação da família em feriados e aniversários
- Aniversários dos membros da família
- Feriados
- Lembretes recorrentes de contas a pagar (sem valores)

### Calendar Integration

A única integração de calendário suportada é o Google Calendar. Os eventos ficam armazenados no Google Calendar; o app não mantém cópia própria nem sincronização bidirecional.

### Future Scenarios

- Quais compromissos temos esta semana?
- Existe aniversário ou feriado próximo?
- Quando vence a conta de luz?

---

## Module 4 - Dashboard & Insights

### Objective

Mostrar um resumo do dia da família e gerar inteligência sobre gastos e hábitos de compra a partir das compras registradas.

### Planned Features

- Dashboard inicial: próximos compromissos, itens na lista, produtos acabando, gasto do mês
- Gasto total do mês e comparação com o mesmo período do mês anterior
- Evolução dos gastos nos últimos 6 meses, média por mês e valor médio por compra
- Gastos por categoria e por mercado
- Produtos mais comprados e de maior gasto no mês
- Produtos comprados em excesso em relação ao histórico
- Metas de gasto mensais (opcional)

### Future Scenarios

- Quanto gastamos com supermercado este mês?
- Em que categoria gastamos mais?
- Que produto compramos mais?
- Estamos comprando algo além do normal?

---

## Module 5 - Recipes

### Objective

Sugerir receitas usando o que está na despensa, sem custo de operação.

### Planned Features

- Sugestão de receitas com os produtos da despensa
- Identificação de ingredientes faltantes
- Busca pelo nome da receita ou de um ingrediente

### Future Scenarios

- O que posso cozinhar hoje?

---

# Authentication Strategy

Os usuários da família entram com Google Login. A autenticação local (Feature 002) permanece implementada, mas não recebe evolução no roadmap atual; verificação de email, recuperação de senha e administração de contas locais ficam em "A decidir".

O JWT em cookie HttpOnly permanece sendo a representação oficial da sessão da aplicação.

---

# Environments

- Desenvolvimento: local (Feature 001).
- Produção: AWS serverless e PostgreSQL no Neon, com teto de R$ 5 por mês (ver `docs/adr/ADR-002-serverless-low-cost-hosting.md`).

---

# Non Goals

Não fazem parte do escopo atual:

- Marketplace
- ERP doméstico
- Controle financeiro completo (pagamento, conciliação ou valores de contas)
- Compartilhamento público
- Rede social familiar
- Multi-organização
- Multi-tenant
- Aplicativos móveis nativos (o uso em celular é pelo navegador)
- Assistentes em linguagem natural (conversa ou comandos em texto livre). Uma etapa automática que usa um modelo de IA para sugerir dados, sem conversa e sempre revisada pela pessoa, não é assistente (ver 037)
- APIs ou serviços pagos
- Integração com Outlook Calendar
- Integração com Microsoft Login

---

# Product Roadmap

## Status das Features

Esta tabela é a única fonte do status das features. Outros documentos (README, instruções de agentes) devem referenciá-la em vez de copiá-la.

Legenda: ✅ Concluída (implementação mergeada) · 🚧 Em especificação · 🔁 Em revisão · 📝 Somente spec · ⬜ Planejada · ⛔ Cancelada · ♻️ Substituída.

| Feature | Nome | Status | Observação |
|---|---|---|---|
| 001 | Local Development Environment | ✅ Concluída |  |
| 002 | Authentication Foundation | ✅ Concluída | Autenticação local sem evolução no roadmap atual. |
| 003 | Family Foundation | ✅ Concluída |  |
| 004 | Family Members Foundation | ✅ Concluída |  |
| 005 | Google Authentication Foundation | ✅ Concluída | Specs em `specs/005-federated-authentication-foundation`. |
| 006 | Frontend Design Foundation | ✅ Concluída |  |
| 007 | CI Foundation | ✅ Concluída |  |
| 008 | Pull Request Quality Gates | ⛔ Cancelada | Cancelada quando o repositório era privado e sem branch protection; os gates rodam no CI por área alterada. |
| 009 | Security Maintenance & CVE Remediation | ✅ Concluída | Dependabot e verificação de CVE no CI efetivados pelo PR #68. |
| 010 | Family Management | ✅ Concluída |  |
| 011 | Product Catalog Foundation | ✅ Concluída | Edição, exclusão e categorias padronizadas na 019. |
| 012 | Shopping List Foundation | ✅ Concluída | Ciclo da lista evolui na 025. |
| 013 | Store Foundation | ✅ Concluída | Edição e exclusão na 019. |
| 014 | Purchase Registration | ✅ Concluída | Edição, exclusão e total na 020. |
| 015 | Pantry Foundation | ♻️ Substituída | Substituída pela 026 (despensa estimada). |
| 016 | Market History | ✅ Concluída |  |
| 017 | Receipt Import | ✅ Concluída | Leitura do QR da NFC-e (PR #76). Cadastro automático de produtos a partir do cupom na 034. |
| 018 | Family Invitation | ✅ Concluída | PR #85. |
| 019 | Catalog & Store Management | ✅ Concluída | PR #87. |
| 020 | Purchase Management | ✅ Concluída | PR #96. |
| 021 | Mobile Experience | ✅ Concluída | PR #97. |
| 022 | Database Migrations | ✅ Concluída | PR #106. |
| 023 | AWS Infrastructure | ✅ Concluída | PR #162. |
| 024 | Production Deployment | ✅ Concluída | PR #174. |
| 025 | Shopping List Cycle | ✅ Concluída | PR #107. |
| 026 | Estimated Pantry | ✅ Concluída | Substitui a 015 (PR #110). |
| 027 | Shopping Suggestions | ✅ Concluída | PR #115. |
| 028 | Family Calendar | ✅ Concluída | PR #128. |
| 029 | Birthdays & Holidays | ✅ Concluída | PR #143. |
| 030 | Bill Reminders | ✅ Concluída | PR #136. |
| 031 | Home Dashboard | ✅ Concluída | PR #137. |
| 032 | Spending Insights | ✅ Concluída | PR #112. |
| 033 | Recipe Suggestions | ✅ Concluída | PR #116. |
| 034 | Receipt Product Auto-Registration | ✅ Concluída | PR #93. |
| 035 | Receipt Bulk Registration | ✅ Concluída | Evolução da 034, levantada no teste real do cupom (PR #102). |
| 036 | Receipt Product Matching | ✅ Concluída | Evolução da 034 e da 035: liga itens do cupom por código de barras e por nome semelhante (PR #117). |
| 037 | Receipt Description Normalization | ✅ Concluída | PR #121. |
| 038 | Shopping Menu | ✅ Concluída | PR #131. |
| 039 | Long Lists | ✅ Concluída | PR #141. |
| 040 | Pantry Cleanup | ✅ Concluída | PR #140. |
| 041 | Product Photos | ✅ Concluída | PR #142. Fotos removidas na 050. |
| 042 | Product Grid | ✅ Concluída | PR #147. |
| 043 | Calendar Event Deletion | ✅ Concluída | PR #139. |
| 044 | Language Selection | ✅ Concluída | PR #150. |
| 045 | Header Cleanup | ✅ Concluída | PR #153. |
| 046 | Dark Theme | ✅ Concluída | PR #156. |
| 047 | Notifications | ✅ Concluída | PR #158. |
| 048 | Interface Polish | ✅ Concluída | PR #168. |
| 049 | Notification Dates | ✅ Concluída | PR #164. |
| 050 | Remove Product Photos | ✅ Concluída | PR #165. |
| 051 | Real Logout | ✅ Concluída | PR #166. |
| 052 | Admin Panel | ✅ Concluída | PR #207. |
| 053 | Cozy Visual Refresh | ✅ Concluída | PR #170. |
| 054 | Deploy Workflow Stages | ✅ Concluída | PR #219. |
| 055 | Member Gender Avatar | ✅ Concluída | PR #200. |
| 056 | Production Security Review | ✅ Concluída | PR #203. |
| 057 | Calendar Day Window | ✅ Concluída | PR #205. |
| 058 | Fewer Boxes | ✅ Concluída | PR #218. |
| 059 | Event Icons | ✅ Concluída | PR #214. |
| 060 | Notification Read and Event Details | ✅ Concluída | PR #217. |
| 061 | Calendar on Web and Mobile Menu | ✅ Concluída | PR #226. |
| 062 | Full Interface Review | ✅ Concluída | PR #235. |
| 063 | Remove Price Trends | ✅ Concluída | PR #228. |
| 064 | Recurring Product Suggestions | ✅ Concluída | PR #229. |
| 065 | Compact Dashboard Cards and Event Links | ✅ Concluída | PR #230. |
| 066 | Clickable Calendar Items | ✅ Concluída | PR #233. |
| 067 | Settings Menu | ✅ Concluída | PR #234. |
| 068 | Compact Pantry | ✅ Concluída | PR #231. |
| 069 | Settings Products Tab | ✅ Concluída | PR #242. |
| 070 | Insights Dashboard | ✅ Concluída | PR #243. |
| 071 | Compact Recipes | ✅ Concluída | PR #247. |
| 072 | Pantry Action Dialog | ✅ Concluída | PR #245. |
| 073 | Compact Pagination | ✅ Concluída | PR #250. |
| 074 | Recipe Search by Ingredient | ✅ Concluída | PR #252. |
| 075 | Product Search Box | ✅ Concluída | PR #253. |
| 076 | Live Shopping List | ✅ Concluída | PR #263. |
| 077 | Offline Shopping List | ✅ Concluída | PR #265. |

Feature sem linha nesta tabela é ⬜ Planejada; a ordem do roadmap é a dos blocos em "Próximas features". O PR de cada feature acrescenta a sua linha como ✅ Concluída, que só vale com o merge.

Atualizado em 2026-12-27.

## Limites das features

Os campos de cada bloco, que a spec deve respeitar, estão em `metodo/fluxo.md`. O campo "Interface" cita o mock de referência em `docs/ui/mocks/`, quando houver tela.

Toda feature com tela segue `docs/regras-de-tela.md` e tem a seção "Interface" na spec. Dados exibidos nos mocks são exemplos, não requisitos.

## Features concluídas

Os blocos das features entregues estão em `docs/visao-concluidas.md` e nas specs em `specs/`. São registro histórico e não são reescritos; evoluções entram em features novas que os referenciam. Ao entrar como ✅ na tabela, o bloco da feature sai daqui e vai para lá.

---

## Próximas features

A ordem dos blocos abaixo é a ordem do roadmap: o modo autônomo pega a primeira feature ⬜ cujas dependências já estão ✅.

As features 078 a 083 vêm da revisão de UX feita com o Impeccable em 2026-12-27 (pedido do Rafael), com o app em 360 e 1440 px, nos dois temas, e dados fictícios.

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

---

## A decidir

- Administração de contas locais: verificação de email, recuperação e redefinição de senha.
- Observabilidade além do painel da 052 (alertas, tracing).

---

# Success Metrics

O produto será considerado evoluindo corretamente quando:

- Os adultos da casa usarem o app no celular com os mesmos dados da família.
- Compras forem registradas regularmente, em sua maioria por foto do cupom.
- A lista de compras se montar em boa parte sozinha a partir das sugestões.
- O calendário da família for usado no lugar de outros calendários compartilhados.
- Os insights de gastos forem consultados mensalmente.
