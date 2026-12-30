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
| 078 | Safe Actions and Clear Errors | ✅ Concluída | PR #269. |
| 079 | Shopping List First | ✅ Concluída | PR #270. |
| 080 | Compact Receipt Review | ✅ Concluída | PR #271. |
| 081 | Grouped Notifications | ✅ Concluída | PR #272. |
| 082 | Settings Cleanup | ✅ Concluída | PR #275. |
| 083 | Readability Polish | ✅ Concluída | PR #273. |
| 084 | Bills Below Upcoming | ✅ Concluída | PR #278. |

Feature sem linha nesta tabela é ⬜ Planejada; a ordem do roadmap é a dos blocos em "Próximas features". O PR de cada feature acrescenta a sua linha como ✅ Concluída, que só vale com o merge.

Atualizado em 2026-12-30.

## Limites das features

Os campos de cada bloco, que a spec deve respeitar, estão em `metodo/fluxo.md`. O campo "Interface" cita o mock de referência em `docs/ui/mocks/`, quando houver tela.

Toda feature com tela segue `docs/regras-de-tela.md` e tem a seção "Interface" na spec. Dados exibidos nos mocks são exemplos, não requisitos.

## Features concluídas

Os blocos das features entregues estão em `docs/visao-concluidas.md` e nas specs em `specs/`. São registro histórico e não são reescritos; evoluções entram em features novas que os referenciam. Ao entrar como ✅ na tabela, o bloco da feature sai daqui e vai para lá.

---

## Próximas features

A ordem dos blocos abaixo é a ordem do roadmap: o modo autônomo pega a primeira feature ⬜ cujas dependências já estão ✅.

As features 085 a 089 vêm do uso real, relatado pelo Rafael em 2026-12-30.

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
