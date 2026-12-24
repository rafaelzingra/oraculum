# Oraculum Product Vision

## Purpose

Oraculum é uma plataforma de organização familiar que combina calendário compartilhado, lista de compras, registro de compras por foto do cupom, despensa estimada, histórico de compras, insights de gastos e sugestão de receitas.

O objetivo é que os adultos responsáveis pela casa tenham a mesma versão dos compromissos e das compras da família em um único lugar, acessível de qualquer lugar e principalmente pelo celular, permitindo melhor planejamento, organização, controle de gastos recorrentes e tomada de decisão com base nos próprios dados históricos da família.

A plataforma evolui gradualmente de um modelo baseado em entrada manual para recursos mais avançados de automação e inteligência artificial, mantendo simplicidade e utilidade como princípios centrais.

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
- Projetar toda tela para uso no celular, além do desktop (ver `docs/ui-guidelines.md`).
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

Feature sem linha nesta tabela é ⬜ Planejada; a ordem do roadmap é a dos blocos em "Próximas features". O PR de cada feature acrescenta a sua linha como ✅ Concluída, que só vale com o merge.

Atualizado em 2026-12-24.

## Guardrails das features

Toda feature planejada tem cinco campos, que a spec deve respeitar:

- **Problema:** a situação real da família.
- **Resultado esperado:** o que o usuário consegue fazer ao final.
- **Fora de escopo:** o que a spec não deve incluir.
- **Depende de:** só features concluídas ou anteriores na ordem deste roadmap. Uma spec aprovada deve poder ser implementada logo em seguida; se precisar de uma feature posterior, a ordem do roadmap muda antes da spec.
- **Decisões tomadas:** escolhas do Rafael que o agente não pode refazer. O que não estiver decidido e mudar o produto deve ser perguntado no Grill, não decidido pelo agente.

- **Interface:** mock de referência em `docs/ui/mocks/`, quando houver tela.

Toda feature com tela segue `docs/ui-guidelines.md` e tem a seção "Interface" na spec. Dados exibidos nos mocks são exemplos, não requisitos.

## Features concluídas

Os guardrails das features entregues estão em `docs/product-vision-concluidas.md` e nas specs em `specs/`. São registro histórico e não são reescritos; evoluções entram em features novas que os referenciam. Ao entrar como ✅ na tabela, o bloco da feature sai daqui e vai para lá.

---

## Próximas features

A ordem dos blocos abaixo é a ordem do roadmap: o modo autônomo pega a primeira feature ⬜ cujas dependências já estão ✅.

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
- **Decisões tomadas:** pedido do Rafael e da esposa (2026-12-18): na lista, "uma lista com nomes e um checkzinho na ponta", sem quadrado por item e sem informação a mais (como "leite, dairy"), tooltip no máximo e talvez nem isso; nos avisos, "não precisa ficar dentro do quadrado", uma linha em fonte menor com tracinho, estrela ou bolinha vermelha; no Dashboard do celular, os quatro cartões "um do lado do outro", ocupando metade da tela; "Eventos de hoje" só com o que é do dia, e próximos eventos embaixo, com opção de ver os próximos 3 dias ou os seguintes, sem repetir evento. Revoga, só no Dashboard, o "amanhã" que a 053 colocou em "Hoje na família". Os avisos viram regra geral nos `docs/ui-guidelines.md`, valendo para telas futuras. Revoga, só na lista de compras, o emoji da categoria em cada item da 053; a barra de progresso e a mensagem de tudo comprado da 053 ficam, porque não são por item. O check tem área de toque mínima de 44 px, mesmo parecendo pequeno, e o nome do produto continua no `aria-label` das ações. Os avisos mantêm `role="alert"` (erro) e `role="status"` (demais) e o contraste 4,5:1, porque a cor não pode ser o único sinal do tipo: o texto já diz o que é. Vale nos dois temas (046) e nos dois idiomas (044). São definidos no Grill: se o tooltip entra ou não; se o item fixo ganha algum sinal discreto ou só aparece no menu; se o check fica à direita ou à esquerda (o pedido é "na ponta"; a sugestão é à direita); se tocar no nome, no celular, também marca o item; qual marcador (bolinha, tracinho ou estrela) e se ele muda por tipo; e até quando vai "Mais adiante" (por exemplo 30 dias) e se o cartão de eventos do resumo passa a contar o mesmo período do filtro.
- **Interface:** sem mock; seguir esta descrição e a seção "Padrões no celular" de `docs/ui-guidelines.md`. O PR traz prints de celular, nos dois temas e com um print de antes para comparar, da lista com vários itens, com itens comprados, com sugestões e do deslizar, de "Registrar compra" sem produto nem mercado e do Dashboard com a grade 2 por 2, com e sem eventos hoje e nos dois filtros de próximos eventos.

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
- **Interface:** sem mock; seguir esta descrição e `docs/ui-guidelines.md`. O PR traz prints de antes e depois, nos dois temas: calendário em 1440 px, 768 px e 360 px, janela do dia no computador com lápis e lixeira e com a confirmação, e a barra inferior em 360 px no começo e no fim da rolagem, com o Admin.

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
- **Interface:** sem mock; seguir esta descrição e `docs/ui-guidelines.md`. O PR traz prints de antes e depois do Dashboard em 360 px, 768 px e 1440 px, nos dois temas, e da janela do dia aberta a partir do Natal.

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
- **Interface:** sem mock; seguir esta descrição e `docs/ui-guidelines.md`. O PR traz prints em 360 px e 1440 px, nos dois temas: compromisso tocado, com e sem descrição; confirmação de apagar; feriado sem anotação, com anotação e em edição; conta tocada; e a janela aberta a partir de "Vem aí".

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
- **Interface:** sem mock; seguir `docs/ui-guidelines.md`. O PR traz prints em 360 px e 1440 px, nos dois temas: o menu novo e as três abas, com e sem admin.

### Feature 068 - Compact Pantry

- **Problema:** na Despensa (042), cada produto é um quadrado grande, quase todo ocupado pelo ícone da categoria. Num celular de 360 × 740, os quadrados têm 160 px de lado e só começam a 465 px do topo, depois dos contadores, dos filtros e da busca: aparecem dois produtos inteiros antes de rolar (medido em 2026-12-23). Achar um produto exige rolar muito.
- **Resultado esperado:** cada produto vira um cartão baixo, com o ícone pequeno à esquerda e, ao lado, o nome e o status ("Abóbora", "Em estoque"). No celular são duas colunas, e no computador, mais colunas. O topo da página também encolhe: os três contadores deixam de ser cartões, e os números passam para os botões de filtro ("Todos 12", "Acabando 4", "Em falta 4"). Num celular de 360 × 740, pelo menos 8 produtos aparecem inteiros sem rolar. Tocar no cartão continua abrindo as mesmas ações ("acabou", "ainda tenho" e remover).
- **Fora de escopo:** mudar a estimativa, os status, os filtros, a busca, a ordem ou as ações; tirar a paginação de 20 por página (039); mudar os ícones das categorias (050); mostrar quantidade; a lista de compras.
- **Depende de:** 026, 039, 040, 042, 050, 053.
- **Decisões tomadas:** pedido do Rafael (2026-12-23): ícone do tamanho de um ícone, com o nome e o status ao lado, para ver mais produtos por tela. Revoga, na Despensa, o cartão quadrado da 042. O status continua em texto, não só em cor. O cartão inteiro é tocável, com pelo menos 44 px de altura. Nome longo ocupa até duas linhas, e o nome completo aparece ao abrir as ações. Vale nos dois temas (046) e nos dois idiomas (044). É definido no Grill se a tela Produtos, que usa o mesmo cartão, muda junto (sugestão: sim, para as duas ficarem iguais).
- **Interface:** sem mock; seguir esta descrição e `docs/ui-guidelines.md`. O PR traz prints de antes e depois em 360 px e 1440 px, nos dois temas, com 20 produtos e nomes longos.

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
- **Interface:** sem mock; seguir `docs/ui-guidelines.md`. O PR traz prints de antes e depois de cada tela corrigida, na largura em que o problema aparecia.

### Feature 069 - Settings Products Tab

- **Problema:** o cadastro de produtos é uma das cinco opções do menu de Compras, mas a família quase não mexe nele: os produtos entram sozinhos pelo cupom (034 e 035). Ele disputa espaço com o que se usa no mercado (lista, cupom, compra manual e histórico). Nas Configurações (067), as abas dividem a largura da tela por igual; em 360 px, três já ficam justas, com 108 px cada, e uma quarta não cabe (medido em 2026-12-24).
- **Resultado esperado:**
  - **Produtos em Configurações:** a tela Produtos sai do menu de Compras e vira uma aba de Configurações, nesta ordem: Família, Produtos, Mercados e Infraestrutura (só admin). Ela faz tudo o que faz hoje: buscar, cadastrar, editar e excluir. O endereço antigo (`#shopping-list/products`) abre a aba nova. O menu de Compras fica com quatro opções, em grade de 2 por 2 no celular.
  - **Abas roláveis:** cada aba tem a largura do próprio nome, numa linha só, sem espremer nem quebrar palavra. Quando não cabem, a faixa de abas rola para os lados com o dedo, e a aba cortada na borda mostra que há mais. Ao abrir, trocar de aba ou andar pelo teclado, a aba atual fica à vista. A página em si continua sem rolagem horizontal.
- **Fora de escopo:** mudar o cadastro de produtos, o cartão do produto ou as regras do catálogo; mudar as outras abas; mudar as outras opções de Compras; mudar o menu principal.
- **Depende de:** 019, 038, 042, 061, 067.
- **Decisões tomadas:** pedido do Rafael (2026-12-24): produtos em Configurações e abas roláveis. Revoga, só para Produtos, o menu em grade da 038. Como Mercados, a aba Produtos só aparece para quem tem família. Cadastrar produto durante a compra manual, a lista ou o cupom continua onde está. Textos que mandam a pessoa a "Produtos" dentro de Compras passam a apontar para a aba. A rolagem usa o mesmo comportamento da barra do rodapé (061). As abas mantêm o padrão acessível da 067 e alvo de pelo menos 44 px.
- **Interface:** sem mock; seguir `docs/ui-guidelines.md`. O PR traz prints em 360 px e 1440 px, nos dois temas: as abas no começo e no fim da rolagem, com admin; a aba Produtos; e o menu de Compras com quatro opções.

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
- **Interface:** sem mock; seguir os cartões do Painel e `docs/ui-guidelines.md`. O PR traz prints de antes e depois em 360 px e 1440 px, nos dois temas, com nomes longos e uma receita aberta.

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
- **Interface:** sem mock; seguir a troca de mês da 070 e `docs/ui-guidelines.md`. O PR traz prints de antes e depois em 360 px, nos dois temas, da Despensa, do histórico com uma compra aberta e do cupom com 200 itens, e um print em 1440 px mostrando que o computador não mudou.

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
- **Interface:** sem mock; seguir a lista da 058 e `docs/ui-guidelines.md`. O PR traz prints em 360 px e 1440 px, nos dois temas: resultados ao digitar com um catálogo de mil produtos, produto que já está na lista, busca sem resultado, um item no registro de compra e um item no cupom.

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
