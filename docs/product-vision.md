# Oraculum Product Vision

## Purpose

Oraculum é uma plataforma de organização familiar que combina calendário compartilhado, lista de compras, registro de compras por foto do cupom, despensa estimada, histórico de preços, insights de gastos e sugestão de receitas.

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
- Histórico de preços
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
- Sugestão automática de itens frequentes e de itens acabando na lista
- Shopping com submenu, listas longas paginadas e sem IDs técnicos, despensa que se limpa sozinha, foto do produto e produtos em grade, pensados para o celular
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
- Gasto total do mês e comparação com o mês anterior
- Gastos por categoria e por mercado
- Tendências de preço por produto
- Produtos comprados em excesso em relação ao histórico
- Metas de gasto mensais (opcional)

### Future Scenarios

- Quanto gastamos com supermercado este mês?
- Em que categoria gastamos mais?
- O café aumentou de preço?
- Estamos comprando algo além do normal?

---

## Module 5 - Recipes

### Objective

Sugerir receitas usando o que está na despensa, sem custo de operação.

### Planned Features

- Sugestão de receitas com os produtos da despensa
- Identificação de ingredientes faltantes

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
| 008 | Pull Request Quality Gates | ⛔ Cancelada | Sem branch protection enquanto o repositório for privado; os gates rodam no CI por área alterada. |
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
| 052 | Admin Panel | ✅ Concluída | PR #207. |
| 053 | Cozy Visual Refresh | ✅ Concluída | PR #170. |
| 055 | Member Gender Avatar | ✅ Concluída | PR #200. |
| 056 | Production Security Review | ✅ Concluída | PR #203. |
| 057 | Calendar Day Window | ✅ Concluída | PR #205. |

Features de 020 a 033, de 038 a 042 e de 044 a 060 sem linha nesta tabela: ⬜ Planejadas. A 034 foi adicionada depois e fica logo após a 019 na ordem do roadmap. A 035 também foi adicionada depois e fica logo após a 021. A 036 também foi adicionada depois e fica logo após a 035. A 037 também foi adicionada depois e fica logo após a 036. As features de 038 a 042 também foram adicionadas depois e ficam, nessa ordem, logo após a 037. A 043 também foi adicionada depois e fica logo após a 028. A 044 também foi adicionada depois e fica logo após a 042. As features de 045 a 047 também foram adicionadas depois e ficam, nessa ordem, logo após a 044. As features de 048 a 051 também foram adicionadas depois e ficam, nessa ordem, logo após a 047; nenhuma depende da 023, então podem andar em paralelo a ela. A 052 também foi adicionada depois e fica logo após a 024. A 053 também foi adicionada depois e fica logo após a 051. A 054 também foi adicionada depois e fica logo após a 052. A 055 também foi adicionada depois e fica logo após a 053. A 056 também foi adicionada depois e fica logo após a 055. A 057 também foi adicionada depois e fica logo após a 056. A 059 também foi adicionada depois e fica logo após a 058. A 060 também foi adicionada depois e fica logo após a 057, de quem depende. O PR de cada feature acrescenta a sua linha como ✅ Concluída, que só vale com o merge.

Atualizado em 2026-12-18.

A 058 também foi adicionada depois, é ⬜ Planejada e fica logo após a 057.

## Guardrails das features

Toda feature planejada tem cinco campos, que a spec deve respeitar:

- **Problema:** a situação real da família.
- **Resultado esperado:** o que o usuário consegue fazer ao final.
- **Fora de escopo:** o que a spec não deve incluir.
- **Depende de:** só features concluídas ou anteriores na ordem deste roadmap. Uma spec aprovada deve poder ser implementada logo em seguida; se precisar de uma feature posterior, a ordem do roadmap muda antes da spec.
- **Decisões tomadas:** escolhas do Rafael que o agente não pode refazer. O que não estiver decidido e mudar o produto deve ser perguntado no Grill, não decidido pelo agente.

- **Interface:** mock de referência em `docs/ui/mocks/`, quando houver tela.

Toda feature com tela segue `docs/ui-guidelines.md` e tem a seção "Interface" na spec. Dados exibidos nos mocks são exemplos, não requisitos.

## Features concluídas (001 a 016)

As features concluídas estão descritas nas suas specs em `specs/`. As specs implementadas são registro histórico e não são reescritas; evoluções entram em features novas que as referenciam.

---

## Feature antecipada

A 017 foi antecipada e implementada antes da Fase A (concluída, PR #76), porque não dependia de nenhuma feature planejada.

### Feature 017 - Receipt Import

- **Problema:** digitar cada item da compra é lento.
- **Resultado esperado:** tirar foto do cupom no celular; o sistema lê o QR code da NFC-e, consulta a página pública da SEFAZ-SP e monta um rascunho da compra com data, estabelecimento e itens (descrição, quantidade, unidade, preço unitário); o usuário revisa e confirma. Descrições já associadas a produtos vêm preenchidas nas próximas vezes, e produtos e estabelecimentos novos podem ser criados no próprio fluxo.
- **Fora de escopo:** OCR do texto impresso, cupons de outros estados, consulta manual pela chave de acesso, PDF ou XML, vários cupons por operação, persistência da imagem ou da página consultada, dados do consumidor (CPF), serviços pagos.
- **Depende de:** 011, 013, 014 (cadastro de produto e estabelecimento no fluxo segue as regras da 011 e da 013; layout de celular segue `docs/ui-guidelines.md`).
- **Decisões tomadas:** cupons de São Paulo; desde 01/01/2026 o varejo de SP emite NFC-e (o CF-e SAT foi encerrado em 31/12/2025), e todo cupom traz QR code com link para a consulta pública. A leitura é pelo QR, sem custo. Se o QR não for lido ou a SEFAZ estiver indisponível, o usuário registra a compra manualmente (014). Nenhuma compra é criada sem confirmação.
- **Interface:** sem mock; ação de câmera a partir de `purchases.png`.
- **Especificação:** `specs/017-receipt-import` (QR da NFC-e). Riscos e decisões no Grill da feature.

---

## Fase A - Usar de verdade, a dois e no celular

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
- **Interface:** sem mock; seguir `docs/ui-guidelines.md`.

### Feature 034 - Receipt Product Auto-Registration

- **Problema:** na primeira importação de um cupom (017), cada item precisa ser associado a um produto existente ou cadastrado à mão, um por vez; um cupom de 30 itens exige 30 cadastros ou associações. Um cadastro automático simples duplicaria o mesmo produto a cada mercado, porque a descrição é texto livre de cada varejista e a página pública da SEFAZ-SP mostra só o código interno do mercado, não o código de barras.
- **Resultado esperado:** ao revisar o rascunho do cupom, os itens sem produto associado vêm marcados para cadastro automático. O produto criado recebe só os campos do catálogo da 011: nome a partir da descrição, unidade pela equivalência da 017 (UN, KG, G, L, ML) e categoria sugerida da lista padronizada da 019, confirmada pela pessoa. Quantidade, peso e preço vão para o item da compra, como já acontece na 017. Antes de criar, o sistema sugere produtos da família com nome parecido, e a pessoa escolhe entre usar o existente ou criar um novo. Tudo é gravado numa única confirmação, junto com as associações de descrição da 017.
- **Fora de escopo:** base externa de produtos ou código de barras (Cosmos e similares), leitura do XML da NFC-e, associação pelo par mercado + código interno do item, mescla de produtos já duplicados, associação entre famílias, biblioteca de busca aproximada ou extensão nova no PostgreSQL, serviços pagos.
- **Depende de:** 017, 019.
- **Decisões tomadas:** categoria sugerida da lista padronizada da 019 e confirmada pela pessoa, sem categoria padrão provisória; itens sem associação vêm marcados para cadastro automático, com opção de desmarcar e associar a um produto existente; a sugestão de produtos parecidos entra nesta feature, por comparação simples das palavras do nome normalizado entre os produtos da família; a associação por mercado + código interno fica fora, porque a associação por descrição da 017 já resolve compras repetidas no mesmo mercado e o código não ajuda entre mercados.
- **Interface:** sem mock; tela de revisão do cupom da 017, seguindo `docs/ui-guidelines.md`.

### Feature 020 - Purchase Management

- **Problema:** compras registradas com erro não podem ser corrigidas e a lista de compras realizadas não mostra o total.
- **Resultado esperado:** editar e excluir compras e seus itens; ver total e quantidade de itens de cada compra (tela "Compras Realizadas" do mock).
- **Fora de escopo:** descontos, formas de pagamento, impostos.
- **Depende de:** 014.
- **Decisões tomadas:** total é derivado dos itens, sem persistência própria.
- **Interface:** `purchases.png`.

### Feature 021 - Mobile Experience

- **Problema:** o uso principal é no celular, inclusive dentro do mercado, e as telas foram pensadas para desktop.
- **Resultado esperado:** navegação, lista de compras e registro de compra usáveis no celular conforme `docs/ui-guidelines.md`.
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
- **Interface:** sem mock; tela de revisão do cupom da 017/034, seguindo `docs/ui-guidelines.md`.

### Feature 036 - Receipt Product Matching

- **Problema:** o cupom só reconhece um produto pela descrição exata já associada antes (017). A mesma coisa aparece com descrições diferentes em cada mercado e em cada marca ("LEITE INTEG PIRAC 1L", "LT INTEGRAL ITALAC 1L"), então na primeira vez que cada descrição aparece o padrão da 034/035 é criar um produto novo, e a sugestão de parecidos passa despercebida num cupom de 200 itens. O catálogo fica com "Leite integral" duplicado, e despensa, sugestões e insights passam a contar o mesmo produto em pedaços.
- **Resultado esperado:** ao importar um cupom, itens que já existem no catálogo da família vêm ligados ao produto certo, mesmo vindos de outro mercado, de outra marca ou com outra descrição. O reconhecimento usa, nesta ordem: a descrição já associada (017); o código de barras (GTIN) do item, quando o código exibido no cupom for um GTIN válido; e a semelhança alta entre a descrição e o nome de um produto da família. Os itens ligados automaticamente aparecem identificados na revisão, e a pessoa pode trocar o produto antes de confirmar. Na confirmação, a descrição e o GTIN do item ficam associados ao produto escolhido, para as próximas compras. Nenhuma confirmação cria um produto com o mesmo nome de outro da família, nem dois produtos com o mesmo nome no mesmo cupom.
- **Fora de escopo:** base externa de produtos ou de códigos de barras (Cosmos e similares), leitura do XML da NFC-e, associação por código interno do mercado (código que não é GTIN válido), mescla de produtos já duplicados, mudança no cadastro manual do catálogo (011/019), associação entre famílias, IA ou aprendizado de máquina, biblioteca de busca aproximada ou extensão nova no PostgreSQL, serviços pagos.
- **Depende de:** 017, 034, 035.
- **Decisões tomadas:** o produto do app é genérico ("Leite integral") e reúne várias marcas, embalagens, descrições e GTINs; marca, tamanho e embalagem na descrição não impedem a ligação. O GTIN identifica a variante (uma marca e embalagem), não o produto, então vários GTINs podem apontar para o mesmo produto, e um GTIN nunca cria produto sozinho. A página pública da SEFAZ-SP mostra o código do produto informado pelo mercado: muitos mercados usam o próprio GTIN, outros usam código interno; só código com dígito verificador válido e fora do prefixo 2 (uso interno, como itens pesados) conta como GTIN, e sem GTIN o reconhecimento segue pela descrição e pela semelhança. A ligação automática por semelhança só acontece quando um único produto da família tem semelhança alta; com mais de um candidato ou semelhança baixa, o item segue como hoje (produto novo com sugestão de parecidos). Ligação errada se corrige na revisão do cupom, e nenhuma compra é criada sem a confirmação única da 034. As associações são por família.
- **Interface:** sem mock; tela de revisão do cupom da 017/034/035, seguindo `docs/ui-guidelines.md`.

### Feature 037 - Receipt Description Normalization

- **Problema:** a descrição do item na NFC-e é abreviada e traz marca e tamanho ("L TOSC SADIA", "QJO COALHO TIROLEZ KG"). O nome sugerido pela 034 repete esse texto, às vezes ilegível, e a 036 só reconhece o produto quando a descrição já foi ligada antes, tem GTIN ou se parece com o nome de um produto da família. Itens pesados, como linguiça e queijo, não trazem GTIN, e uma descrição abreviada quase nunca se parece com o nome genérico ("Linguiça toscana").
- **Resultado esperado:** ao importar um cupom, os itens que a 036 não reconheceu recebem, numa única consulta a um modelo de IA, um nome genérico sem marca, tamanho ou embalagem ("Linguiça toscana", "Queijo coalho") e uma categoria da lista padronizada da 019. Quando o nome genérico é o de um produto que já existe na família, o item vem ligado a esse produto, identificado como sugestão da IA, como a 036 faz com as outras ligações. A pessoa revisa e corrige na tela de revisão do cupom, inclusive em lote (035), antes da confirmação única. Se a IA não responder, demorar ou devolver algo inválido, ou se não houver chave configurada, a importação segue exatamente como antes, sem bloquear.
- **Fora de escopo:** renomear ou mesclar produtos já cadastrados, normalização fora da importação do cupom, consulta de código de barras em base externa (Cosmos e similares), conversa ou comando em texto livre com a IA, foto ou OCR do cupom, provedor de IA pago, aprendizado ou ajuste do modelo com os dados da família.
- **Depende de:** 017, 019, 034, 035, 036.
- **Decisões tomadas:** escolha do Rafael (2026-12-13): IA no momento da importação, pelo free tier do Gemini Flash (Google AI Studio), sem custo; provedor pago, consulta de EAN no Cosmos e normalização posterior por agente foram descartados. Só vão para a IA as descrições dos itens não reconhecidos pela 036 e os nomes e categorias dos produtos da família, nunca CPF, valores, estabelecimento ou dados de pessoas. O free tier permite ao Google usar as entradas, e o Rafael aceitou isso (2026-12-13), porque são só itens de compra. Uma chamada por cupom, com todos os itens não reconhecidos. Descrições já ligadas (017/036) não vão para a IA, então o uso cai à medida que o catálogo cresce. O resultado é sempre sugestão, nunca grava nada sem a confirmação única da 034, e não cria produto com nome repetido (036). A chave da API fica fora do código: variável de ambiente no desenvolvimento e SSM Parameter Store em produção (023). Isto não é um assistente em linguagem natural (Non Goals): não há conversa, só uma etapa automática do import revisada pela pessoa. Free tier: se o Google mudar ou encerrar o plano gratuito, a funcionalidade é desligada pela ausência da chave, sem afetar o import.
- **Interface:** sem mock; tela de revisão do cupom da 017/034/035/036, seguindo `docs/ui-guidelines.md`.

### Feature 038 - Shopping Menu

- **Problema:** a tela de Shopping junta tudo numa página só: catálogo de produtos, cadastro de produto, lista de compras, leitura do cupom, compra manual e histórico de compras. Ela ficou longa demais, e no celular é preciso rolar muito para achar a seção certa.
- **Resultado esperado:** ao entrar em Shopping, a pessoa vê um menu em grade de quadradinhos, um para cada seção: Lista de compras, Ler cupom, Produtos (lista e cadastro de produto), Compra manual e Histórico de compras. Um toque abre a seção na sua própria tela, com um caminho de volta ao menu. Cada tela tem endereço próprio, então o botão voltar do navegador e do celular volta ao menu, e um link pode abrir uma seção direto. O botão flutuante "Ler cupom" continua disponível.
- **Fora de escopo:** submenu em Família, Despensa, Mercados ou outras telas; mudança no conteúdo e nas regras de cada seção; paginação (039); fotos e grade de produtos (041 e 042).
- **Depende de:** 017, 019, 020, 021, 025.
- **Decisões tomadas:** escolha do Rafael (2026-12-14): só Shopping ganha submenu agora; Família, Despensa e Mercados ficam numa tela só. O cadastro de produto fica dentro de Produtos, como ação da lista, para não ter dois quadradinhos para o mesmo assunto.
- **Interface:** sem mock; grade de quadradinhos com ícone e nome, alvo de toque de 44 px, duas colunas a 360 px, seguindo `docs/ui-guidelines.md`.

### Feature 039 - Long Lists

- **Problema:** as listas cresceram com o uso real. A revisão de um cupom de 200 itens, o catálogo de produtos, a despensa e as compras realizadas obrigam a rolar muito a tela no celular para achar um item ou chegar ao fim. Além disso, várias telas mostram o ID técnico dos registros (mercado, produto, compra, membro, família), que não diz nada para a pessoa e ocupa espaço.
- **Resultado esperado:** toda lista que pode passar de uma tela mostra uma página de tamanho fixo por vez, com página anterior e próxima, a indicação "página X de Y" e o total de itens. Vale para a revisão do cupom, o catálogo, a despensa, as compras realizadas, os itens de uma compra, os mercados e as demais listas longas do app. Catálogo, despensa e revisão do cupom ganham busca por nome. Busca e filtros que já existem (status da despensa, "Other" do cupom) se combinam com a paginação e voltam para a primeira página quando mudam. A lista de compras não é paginada: os itens marcados ficam recolhidos num grupo "Comprados (N)" no fim, que abre com um toque. Nenhuma tela mostra ID técnico, nem em listas, seletores, títulos ou textos lidos por leitor de tela. As regras de listas longas e de não mostrar IDs entram em `docs/ui-guidelines.md` para as próximas telas.
- **Fora de escopo:** rolagem infinita, ordenação escolhida pela pessoa, paginação nas APIs, grade de produtos (042), fotos (041), mudança nas ações de cada lista.
- **Depende de:** 019, 020, 025, 026, 035, 038.
- **Decisões tomadas:** o volume de uma família cabe numa resposta da API, então a paginação é só na tela; paginar a API fica para quando o volume exigir. Na revisão do cupom, selecionar todos, aplicar em lote e confirmar valem para todos os itens do filtro atual, não só para a página visível, e nenhum item fica de fora da confirmação por estar em outra página. Todas as telas usam o mesmo controle de paginação e o mesmo tamanho de página. A lista de compras fica sem paginação porque é usada dentro do mercado, marcando item com um toque. Escolha do Rafael (2026-12-14): IDs não aparecem em nenhuma tela. Quando dois registros têm o mesmo nome (por exemplo, dois membros), a tela os diferencia por um dado que a pessoa entende, como data, mercado ou categoria. Os IDs continuam existindo nas APIs e nos endereços internos.
- **Interface:** sem mock; controles de página com alvo de toque de 44 px, seguindo `docs/ui-guidelines.md`.

### Feature 040 - Pantry Cleanup

- **Problema:** a despensa estimada (026) mostra todo produto já comprado. Um produto que acabou e que a família não pretende comprar de novo fica para sempre como "sem estoque", e importar cupons antigos enche a despensa de itens que já saíram da rotina. A despensa só cresce.
- **Resultado esperado:** a pessoa pode remover qualquer produto da despensa por gesto ou menu, com a opção de desfazer logo em seguida. Além disso, um produto sem estoque sai da despensa sozinho quando passa de três vezes o seu intervalo normal de recompra sem ser comprado (com o intervalo padrão de 30 dias da 026, isso dá 90 dias). Um produto removido, pela pessoa ou pela regra, volta para a despensa automaticamente se for comprado de novo, inclusive pelo cupom. Produto fora da despensa não entra nas sugestões da lista (027) nem conta como disponível nas receitas (033). O catálogo e o histórico de compras não mudam.
- **Fora de escopo:** excluir o produto do catálogo ou suas compras, tela de produtos removidos para restaurar, prazo configurável pela pessoa, regra baseada em número de compras.
- **Depende de:** 026, 027, 033.
- **Decisões tomadas:** a despensa é estimada a partir das compras (026), então remover não apaga nada: só esconde o produto até a próxima compra dele. A regra automática usa o intervalo de recompra do próprio produto, e não um número de compras da família, porque um produto comprado uma vez por mês não deve sumir depois de três idas semanais ao mercado. O múltiplo de três vezes o intervalo é fixo nesta feature.
- **Interface:** `pantry.png`; remover por gesto ou menu, conforme `docs/ui-guidelines.md`.

### Feature 041 - Product Photos

- **Problema:** as telas de produtos são só texto, e achar um produto de relance no catálogo, na despensa ou na lista de compras é lento.
- **Resultado esperado:** cada produto aparece com uma foto ilustrativa, buscada pelo nome genérico do produto ("Linguiça toscana", "Papel higiênico") num banco gratuito de fotos, ou com um ícone da categoria do produto (lista padronizada da 019) quando não há foto. A busca acontece sozinha quando um produto é criado, por qualquer caminho (cadastro manual, cupom, normalização da 037), e uma vez para os produtos que já existem, sem atrasar o cadastro nem a importação; enquanto a foto não chega, aparece o ícone. A pessoa pode trocar a foto por outra das opções da mesma busca, ou remover a foto e voltar ao ícone; a escolha dela não é refeita automaticamente. Renomear o produto não troca a foto escolhida. A imagem aparece em miniatura no catálogo, na despensa, na lista de compras e na revisão do cupom.
- **Fora de escopo:** URL de imagem pedida a um modelo de IA (incluindo a chamada da 037), busca pelo código de barras, foto enviada ou tirada pela pessoa, cópia de imagens além da miniatura escolhida, outros bancos de imagem além do escolhido, dados nutricionais, grade de produtos (042), serviços pagos.
- **Depende de:** 019, 037.
- **Decisões tomadas:** escolha do Rafael (2026-12-14): o produto do app é genérico (036), então uma foto genérica do nome serve, e a busca pelo código de barras foi descartada porque raramente acharia a foto. A foto não vem do Gemini: um modelo de linguagem devolve URLs de imagem com aparência certa que muitas vezes não existem. Fontes anteriores: Pexels (parou de emitir chaves) e Pixabay (2026-12-15, fotos de banco que nem sempre pareciam o produto). Por escolha do Rafael (2026-12-16), a fonte passou a ser o Open Food Facts, que traz fotos reais das embalagens vendidas no Brasil: busca textual pelo nome (`cgi/search.pl`, país `br`, idioma `pt`), sem chave, usando a foto da frente (200 px). A política de uso pede User-Agent com o nome do app e um contato (`Oraculum/1.0 (contato)`, contato na variável `OFF_CONTACT`) e limita a busca a 10 chamadas por minuto por IP, então o teto é de 8 buscas de produto por minuto, uma chamada por produto. O Open Food Facts só tem alimentos e bebidas, então, por escolha do Rafael (2026-12-16), a categoria da 019 escolhe o projeto irmão, que roda o mesmo software e a mesma API: higiene no Open Beauty Facts, pet no Open Pet Food Facts, limpeza no Open Products Facts e as demais, inclusive "Other", no Open Food Facts; a cota de 8 por minuto vale para os quatro juntos. Cada produto é buscado uma vez e o resultado (achou ou não) fica guardado; cada busca fica em cache por 24 horas (por termo, para todas as famílias), para poupar a cota. A foto escolhida é baixada e guardada no banco e servida pelo próprio backend; só as opções do diálogo de troca vêm direto do Open Food Facts. No diálogo, cada opção mostra o nome e a marca do produto. As fotos são CC BY-SA 3.0, então a tela mostra "Fotos: Open Food Facts · CC BY-SA" com links (os projetos irmãos são da mesma associação, com a mesma licença) onde há fotos ou resultados. Só vai para o Open Food Facts o nome do produto, nunca dados da família. Na troca de fonte (migrations V15 e V16, esta para os "sem foto" de higiene, pet e limpeza), as fotos do Pixabay, inclusive as escolhidas pela pessoa, e os "sem foto" voltam a ser buscados; a remoção feita pela pessoa continua valendo. `PHOTOS_ENABLED=false` desliga a busca; desligada, ou com o Open Food Facts fora do ar, tudo funciona com os ícones. Unsplash (50 buscas por hora sem aprovação) e Wikimedia Commons (resultados pouco relevantes para produtos de mercado) foram avaliados e descartados.
- **Interface:** sem mock; miniatura nas linhas atuais, seguindo `docs/ui-guidelines.md`.

### Feature 042 - Product Grid

- **Problema:** no catálogo e na despensa cada produto ocupa uma linha de ponta a ponta da tela; no celular cabem poucos produtos por vez e a tela é quase só texto.
- **Resultado esperado:** a tela Produtos (038) e a despensa mostram os produtos em grade de cartões quadrados, com a imagem da 041 e o nome embaixo; na despensa o cartão mostra também o status (texto, não só cor). Um toque no cartão abre as ações que hoje ficam na linha: editar e excluir em Produtos; "acabou", "ainda tenho" e remover (040) na despensa. A grade tem duas colunas a 360 px e mais colunas em telas maiores, sem rolagem horizontal. Busca, filtros e paginação da 039 continuam valendo na grade.
- **Fora de escopo:** grade na lista de compras, na revisão do cupom e no histórico de compras; alternar entre grade e linhas; arrastar para reordenar; novas ações nos produtos.
- **Depende de:** 038, 039, 040, 041.
- **Decisões tomadas:** a lista de compras continua em linhas, porque dentro do mercado marcar item com um toque é mais rápido que abrir um cartão; a revisão do cupom continua em linhas, porque cada item tem campos editáveis.
- **Interface:** sem mock; o PR traz print de celular da grade, seguindo `docs/ui-guidelines.md`.

### Feature 044 - Language Selection

- **Problema:** a interface mistura inglês e português: telas, botões, categorias, feriados e datas em inglês; mensagens de erro do backend, receitas e textos do cupom em português. A família fala português e nenhum documento define o idioma das telas.
- **Resultado esperado:** todo texto da interface (telas, botões, rótulos, categorias padronizadas da 019, nomes dos feriados da 029, estados vazio/carregando/erro e mensagens de erro, inclusive as que vêm do backend) existe em português e em inglês. Um seletor PT/EN troca o idioma na hora, sem perder o que está na tela, e a escolha fica guardada para a pessoa. Datas, horas e números seguem o idioma escolhido; valores continuam em reais (R$) nos dois idiomas.
- **Fora de escopo:** traduzir dados digitados ou importados (nomes de produtos, mercados, membros, compromissos, descrições do cupom); traduzir o catálogo de receitas da 033; outros idiomas; tradução automática; detectar o idioma pelo navegador.
- **Depende de:** nenhuma pendente.
- **Decisões tomadas:** pedido do Rafael (2026-12-15). Português é o idioma padrão, inclusive no primeiro acesso e na tela de login. A escolha é de cada pessoa, não da família. O catálogo de receitas continua só em português. Não há tela de configurações (045): o seletor fica no cabeçalho ou no menu do avatar. Onde guardar a escolha e o lugar exato do seletor são definidos no Grill.
- **Interface:** sem mock; seletor PT/EN seguindo `docs/ui-guidelines.md`; o PR traz prints de celular de uma tela nos dois idiomas.

### Feature 045 - Header Cleanup

- **Problema:** o cabeçalho e o menu têm elementos que não fazem nada (busca global, botão Settings no canto inferior do menu), o logo não leva a lugar nenhum, o botão do usuário mostra o e-mail e só tem "Expire cookie", e o histórico de compras abre todos os itens de todas as compras de uma vez.
- **Resultado esperado:** a busca global do cabeçalho e o botão Settings do menu deixam de existir. O logo Oraculum, no desktop e no celular, leva à home (Dashboard da 031). O botão do usuário vira um avatar redondo (sem o e-mail ao lado); um toque abre um menu com o nome ou e-mail da pessoa e a ação "Sair", que encerra a sessão e volta para a tela de login. No histórico de compras cada compra aparece recolhida (data, estabelecimento e total) e abre os itens com um toque; editar e excluir (020) continuam dentro da compra aberta.
- **Fora de escopo:** tela de configurações; foto enviada pela pessoa; trocar de conta sem sair; sino de notificações (047); tema (046); busca dentro das telas (039 continua valendo).
- **Depende de:** 020, 031.
- **Decisões tomadas:** pedido do Rafael (2026-12-15). Não existe tela de configurações: o que for preferência da pessoa (idioma da 044, tema da 046) fica no cabeçalho ou no menu do avatar. "Sair" substitui "Expire cookie". Todas as compras do histórico começam recolhidas. Se o avatar mostra a foto da conta Google ou as iniciais é definido no Grill.
- **Interface:** sem mock; o PR traz prints de celular do cabeçalho, do menu do avatar aberto e do histórico recolhido, seguindo `docs/ui-guidelines.md`.

### Feature 046 - Dark Theme

- **Problema:** o app só tem tema claro, e à noite a tela branca incomoda.
- **Resultado esperado:** um botão ao lado do sino, no cabeçalho, alterna entre tema claro e escuro na hora, sem recarregar a página nem perder o que está na tela. Todas as telas, estados (vazio, carregando, erro) e componentes funcionam nos dois temas, com o contraste de `docs/ui-guidelines.md`. A escolha fica guardada para a pessoa.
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
- **Interface:** sem mock; o PR traz prints de celular do sino com número e da lista aberta, seguindo `docs/ui-guidelines.md`.

### Feature 048 - Interface Polish

- **Problema:** no uso real (2026-12-16) várias telas ficaram desajeitadas: o logo Oraculum virou um texto com cara de título e ganha destaque ao passar o mouse; o seletor de idioma (044) ocupa espaço demais no cabeçalho; os botões do cabeçalho ficam espalhados; na tela de mercados (016) a lista de itens comprados aparece inteira e deixa a tela enorme; no calendário (030) as contas mostram os botões de editar e excluir o tempo todo, e botões e cards são grandes demais.
- **Resultado esperado:** um logo novo, em imagem (SVG), no lugar do texto, no desktop e no celular, que leva ao Dashboard (031) e não muda de aparência ao passar o mouse ou ao focar, além do contorno de foco do teclado. O seletor de idioma fica compacto (só "PT"/"EN" ou ícone), do tamanho dos demais botões do cabeçalho. Todos os botões do cabeçalho (idioma, tema, sino, avatar) ficam juntos à direita. Na tela de mercados, as compras de cada mercado aparecem recolhidas, como no histórico de compras (045), e abrem os itens com um toque. No calendário, cada conta mostra só um ícone de lápis (editar) e um X (excluir), discretos, e os cards de contas e compromissos ficam menores, sem perder a área de toque mínima de `docs/ui-guidelines.md`.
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

### Feature 051 - Real Logout

- **Problema:** "Sair" (045) só apaga o cookie no navegador. O token continua válido no servidor até expirar (até 4 horas), e quem tiver uma cópia dele segue entrando. Na próxima entrada, o Google entra direto na mesma conta, sem deixar escolher outra.
- **Resultado esperado:** "Sair" invalida a sessão no servidor: o token daquela sessão passa a ser recusado em qualquer instância do backend (inclusive várias Lambdas da 024), mesmo antes de expirar. Depois de sair, a tela de login volta e o botão do Google pede a escolha de conta. Os dados da família que estavam na tela somem da memória do frontend.
- **Fora de escopo:** "sair de todos os aparelhos"; lista de sessões ativas; refresh token; sair da conta Google em si.
- **Depende de:** 005, 045.
- **Decisões tomadas:** pedido do Rafael (2026-12-16). A invalidação fica no banco (PostgreSQL), porque o backend em Lambda não tem memória compartilhada. Se a sessão é invalidada por lista de tokens recusados até expirarem ou por versão de sessão do usuário, e se o login local também ganha a invalidação, é definido no Grill.
- **Interface:** sem tela nova.

### Feature 053 - Cozy Visual Refresh

- **Problema:** o app funciona, mas é sóbrio e cheio de texto, parece um sistema de controle. O Rafael quer se sentir bem usando, não fazendo um trabalho mecânico.
- **Resultado esperado:** todas as telas adotam o estilo "casinha aconchegante" da seção "Estilo visual" de `docs/ui-guidelines.md`: fundo creme, cartões pastel bem arredondados, emojis como ícones (menu, cartões, categorias), bonequinhos da família, saudação pelo horário ("Bom dia, Rafael! ☀️") e menos texto (sem subtítulos explicativos que repetem o título). O Dashboard ganha a fileira de bonequinhos da família, os quatro cartões coloridos e "Hoje na família". A lista de compras ganha barra de progresso do carrinho, o emoji da categoria em cada item e uma mensagem quando tudo for marcado. A agenda ganha emoji nos dias com evento e a lista "Vem aí". O desktop segue o mesmo estilo, com sidebar em cartão.
- **Fora de escopo:** funcionalidade nova (missões, sequência, placar, mascote); mudar fluxos, regras ou dados da família; trocar o logo da 048; animações além de transições simples.
- **Depende de:** 044, 045, 046, 047, 048, 050.
- **Decisões tomadas:** escolha do Rafael (2026-12-16) da opção A entre três protótipos. A cor principal continua roxa e o logo era o da 048; depois do merge, o Rafael (2026-12-17) trocou pelo logo do protótipo (🔮 Oraculum) e pediu fundo creme, botões do cabeçalho com emoji e bonequinhos humanos, como no protótipo. O cabeçalho mantém os botões da 048 (idioma, tema, sino, avatar), mesmo onde o protótipo mostra menos. O ícone de categoria que a 050 deixa no lugar das fotos passa a ser um emoji por categoria. Vale nos dois temas (046) e nos dois idiomas (044), com o contraste de `docs/ui-guidelines.md`. Se cada pessoa escolhe o próprio bonequinho (e onde isso é guardado) ou se ele é atribuído automaticamente, se os emojis usam a fonte do aparelho ou uma fonte de emoji fixa, se a fonte arredondada é uma webfont nova (e como é carregada) e como fica o tema escuro são definidos no Grill.
- **Interface:** `docs/ui/mocks/aconchegante-celular.png` (Início, Lista e Agenda) e `docs/ui/mocks/aconchegante-desktop.png`; protótipo navegável no canvas https://claude.ai/artifact/1gyxa5gyPKNfnvKxBQfGn4 (opção A). Os dados, o logo e os elementos dos protótipos que não existem no app (por exemplo "Paguei", "Convidar", "Que tal levar também?") são exemplos e não entram na 053. O PR traz prints de celular das telas principais nos dois temas.

### Feature 055 - Member Gender Avatar

- **Problema:** o bonequinho de cada membro (053) é sorteado pelo id, entre homens, mulheres, crianças e idosos. Um homem cadastrado pode aparecer como mulher, e vice-versa, e o Rafael não tem como corrigir.
- **Resultado esperado:** ao cadastrar ou editar um membro, dá para informar o gênero: masculino, feminino ou não informado (padrão). Membro masculino ganha um bonequinho masculino; feminino, um feminino. O bonequinho continua estável por pessoa (mesmo emoji e cor a cada acesso) e só muda se o gênero mudar. Vale em todas as telas que mostram o bonequinho (hoje, a fileira da família no Dashboard), nos dois temas e nos dois idiomas.
- **Fora de escopo:** escolher o emoji à mão; foto do membro; bonequinho por idade (criança, adulto, idoso) pela data de nascimento; outros usos do gênero no app (textos, saudação, relatórios).
- **Depende de:** 004, 010, 053.
- **Decisões tomadas:** pedido do Rafael (2026-12-18): "se for homem usa emoji masculino". O gênero é um campo opcional do membro, guardado no banco com migration (022); membros já cadastrados ficam como não informado e mantêm o sorteio atual até alguém editar. Os bonequinhos continuam pessoas com tons de pele variados, como na 053. Os emojis de cada grupo e se o não informado passa a usar só emojis neutros (🧑) são definidos no Grill.
- **Interface:** sem mock; o campo entra no formulário de membro existente, seguindo `docs/ui-guidelines.md`. O PR traz prints de celular do cadastro de membro e do Dashboard com os bonequinhos.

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
- **Decisões tomadas:** pedido do Rafael e da esposa (2026-12-18): a janela do dia mostra primeiro os eventos existentes, com horário e nome em letra pequena, e a descrição ao tocar; o botão de adicionar é pequeno e fica embaixo; o card de adicionar evento deixa de existir; menos cards na página; o card de conexão vira nota de rodapé bem pequena; editar evento entra (revoga o "editar continua fora" da 043), com lápis e lixeira ao tocar ou clicar no evento e, só em tela de toque, também ao deslizar; caixinha para marcar o compromisso como feito, guardada no evento do Google para a família toda. Apagar segue as regras já decididas na 043 (quem pode apagar, recorrentes, mensagens). A janela segue `docs/ui-guidelines.md` (foco preso na janela enquanto aberta, volta ao dia tocado ao fechar, área de toque mínima, contraste) e o estilo da 053, nos dois temas (046) e nos dois idiomas (044). Excluir compromisso ou conta continua pedindo confirmação. São definidos no Grill: se um compromisso feito some dos avisos do sino (047) e dos próximos eventos; se editar uma ocorrência de evento recorrente muda só ela ou a série (seguindo o que a 043 decidiu para apagar); quem pode editar (seguindo a 043); se a descrição longa aparece inteira ou com "ver mais"; e se a janela no celular é de tela cheia ou só a parte de baixo.
- **Interface:** sem mock; o PR traz prints de celular da página do calendário, da janela de um dia com vários eventos, com um evento marcado como feito, de um evento aberto com descrição, lápis e lixeira, de um dia vazio e do formulário de criar e de editar dentro da janela, nos dois temas.

### Feature 059 - Event Icons

- **Problema:** no calendário, todo compromisso aparece com o mesmo alfinete (📌) e todo feriado com árvore de Natal (🎄), inclusive o Ano Novo (053). A família não consegue dar um ícone que faça sentido ao evento, por exemplo uma seringa para a vacina da filha ou uma estrela.
- **Resultado esperado:** ao criar ou editar um compromisso (formulário da janela do dia da 057), dá para escolher um emoji para ele numa grade de opções; sem escolha, fica o alfinete atual. O emoji escolhido vale para todos os usuários da família e é guardado no próprio evento do Google Calendar, numa propriedade compartilhada do evento (`extendedProperties.shared`), como o "feito" da 057, sem banco próprio. O emoji aparece em todo lugar onde o compromisso aparece: no dia do mês, na janela do dia, nos próximos eventos e na agenda do Dashboard. Feriados deixam de usar sempre a árvore: cada feriado nacional ganha um emoji próprio fixo (por exemplo 🎆 Ano Novo, 🎭 Carnaval, 🎄 Natal), e feriado sem emoji próprio usa um emoji genérico de feriado. Aniversários (🎂) e contas (💡) continuam como estão.
- **Fora de escopo:** escolher emoji de feriado, aniversário ou conta; enviar imagem ou ícone próprio; cor por evento; mudar o ícone no Google Calendar (o Google não mostra o emoji, a não ser que esteja no título).
- **Depende de:** 028, 029, 053, 057.
- **Decisões tomadas:** pedido do Rafael e da esposa (2026-12-18). O emoji é escolha opcional por compromisso, guardado no evento do Google. Segue `docs/ui-guidelines.md` e o estilo da 053, nos dois temas (046) e nos dois idiomas (044); a grade de emojis tem área de toque mínima e nome acessível em cada opção. São definidos no Grill: quais emojis entram na grade (lista curta fixa por tema, como saúde, escola, festa, viagem, ou o teclado de emoji do aparelho), o emoji de cada feriado, e qual emoji o dia do mês mostra quando tem mais de um compromisso.
- **Interface:** sem mock; o PR traz prints de celular do formulário com a grade de emojis, de um dia com compromissos de emojis diferentes e do Ano Novo, nos dois temas.

### Feature 060 - Notification Read and Event Details

- **Problema:** dois relatos sobre o sino (047). (1) Tocar num aviso deveria marcá-lo como lido (cenário 3 da spec da 047), mas em produção ele continua como não lido: o ponto e o negrito ficam, e o número do sino não diminui. O Playwright da 047 simula a API (`page.route`), então nunca exercitou o caminho real de gravar e reler a leitura. (2) O aviso de compromisso diz só o título e quantos dias faltam ("Mercado", "Natal em 7 dias"); ao tocar, abre o calendário e a pessoa tem que procurar o dia para saber a data, o horário e a descrição.
- **Resultado esperado:** ao tocar num aviso, ele fica lido na hora e continua lido ao reabrir o sino, ao recarregar o app e em outro aparelho da mesma pessoa, em produção. Se a gravação falhar, a pessoa vê a mensagem de erro (hoje o painel fecha ao tocar e o aviso de falha fica escondido). "Marcar todos como lidos" segue funcionando. Os avisos de compromisso, aniversário, feriado e conta mostram a data (e o horário, quando o compromisso tem) e, ao toque, abrem a janela do dia da 057 por cima do calendário, já naquele dia, com o compromisso e a descrição. Avisos da lista e da despensa seguem para as telas de hoje.
- **Fora de escopo:** mudar quais avisos existem, o visual do lido ou o tempo que um aviso fica na lista; abrir o formulário de edição direto pelo aviso.
- **Depende de:** 047, 049, 057.
- **Decisões tomadas:** pedidos do Rafael e da esposa (2026-12-19). A parte do lido é correção da 047, não comportamento novo. A leitura do código do frontend e do backend não mostrou a causa: o clique chama a gravação, a chave do aviso é estável e o endpoint grava. O primeiro passo é reproduzir com o backend real (local e, se não reproduzir, em produção pelos logs da Lambda e pela aba de rede do navegador) e registrar a causa na spec. O PR traz um teste que falha antes da correção, de preferência sem simular a API de leituras. O formato da data no aviso (por exemplo "sáb, 20/12 às 10:00") segue o idioma da 044; se a janela da 057 abre num dia com vários compromissos destacando o do aviso é definido no Grill.
- **Interface:** sem mock; mesma tela da 047 e janela do dia da 057. O PR traz prints de celular do sino com as datas e da janela aberta pelo aviso.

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

### Feature 052 - Admin Panel

- **Problema:** depois do deploy (024), o Rafael não tem onde ver como está a produção: região, se está no ar, último deploy, quanto já gastou no mês e quantas pessoas usam o app; hoje isso exige abrir o console da AWS e o GitHub.
- **Resultado esperado:** uma tela de administração, em forma de painel de controle, que só aparece para admins. Mostra: região da AWS; versão e data do último deploy; disponibilidade (% de respostas sem erro do backend nas últimas 24 horas e 30 dias); uso da Lambda no mês (invocações, duração, erros, cold starts quando houver); custo da AWS no mês até agora e o limite do orçamento; acessos ao app (logins e pessoas distintas por dia, total desde o início). Cada bloco mostra a hora da última leitura e funciona sozinho: se uma fonte falhar, os demais blocos continuam.
- **Fora de escopo:** alertas e notificações (o AWS Budgets já avisa por e-mail); ações sobre a infra (deploy, restart, mudar orçamento); painel do Neon além do que a API gratuita dele oferece; analytics de páginas vistas no frontend; administrar usuários e famílias; serviços pagos.
- **Depende de:** 023, 024.
- **Decisões tomadas:** pedido do Rafael (2026-12-16). Admin é quem tem o e-mail numa lista em variável de ambiente; para os demais a tela não aparece e a API responde 403 (ou 404). Na fase beta a lista fica vazia e, vazia, libera o painel para todo usuário logado (Rafael, 2026-12-19). O custo vem do AWS Budgets (`DescribeBudget`, grátis), não do Cost Explorer, que cobra por consulta. Métricas da Lambda vêm do CloudWatch, com cache para não passar do teto de R$ 5 por mês. Os acessos são contados no banco do app, no login, sem ferramenta externa de analytics. A região é a da 023. De onde vem o último deploy (GitHub Actions ou versão da Lambda) e o tempo do cache são definidos no Grill.
- **Interface:** sem mock; painel de cards seguindo `docs/ui-guidelines.md`; o PR traz prints de celular e desktop.

### Feature 054 - Deploy Workflow Stages

- **Problema:** o workflow de deploy da 024 é um único job ("Deploy to AWS") que sempre faz tudo: infra, migrations, backend e frontend. Para publicar uma mudança de código é preciso rodar o `terraform apply` junto, e na tela do GitHub Actions não dá para ver em que etapa o deploy está, qual falhou nem quanto cada uma levou sem abrir o log inteiro.
- **Resultado esperado:** o deploy vira dois workflows separados, que o Rafael dispara de forma independente:
  - **Deploy infra:** checa a configuração, garante o bucket de estado do Terraform e roda `terraform apply` da `infra/`. Não publica código nem roda migrations.
  - **Deploy app:** aplica as migrations no Neon, publica a nova versão da Lambda e move o alias, faz o build do frontend, envia ao S3 e invalida o CloudFront, e termina com as checagens da 023. Não roda `terraform apply`; lê da infra já existente o que precisa (bucket, distribuição, função, domínio).
  Em cada workflow, cada etapa principal é um job com nome claro, visível no grafo e no summary do GitHub Actions; uma etapa só começa se a anterior passou, e a que falhou fica marcada. Cada etapa escreve no summary uma linha curta com o resultado (por exemplo: bucket criado ou existente, recursos alterados no apply, migrations aplicadas, versão da Lambda, arquivos enviados). O summary do Deploy app mantém o que a 024 já mostra (URL, versão da Lambda, redirects do Google); o do Deploy infra mostra as variáveis do backup.
- **Fora de escopo:** mudar o que cada passo faz (recursos, segredos, OIDC, região), rollback automático, aprovação manual entre etapas, novos ambientes, notificações.
- **Depende de:** 024.
- **Decisões tomadas:** pedido do Rafael (2026-12-18), que acompanha o deploy pelo summary e quer rodar o deploy de infra separado do deploy de frontend, backend e banco. Os dois workflows podem ser disparados à mão a partir da `main`. No merge em `main`, cada um roda sozinho só quando a área dele mudou: `infra/**` dispara o Deploy infra; `backend/**` ou `frontend/**` dispara o Deploy app; se as duas mudaram, o app roda depois da infra. Os dois usam o mesmo grupo de concorrência, para nunca rodarem ao mesmo tempo. O zip da Lambda é gerado uma vez por run e passado entre jobs como artifact; saídas entre jobs vão como outputs, sem segredo (segredos vêm de secrets em cada job que precisa). Cada job assume a role `oraculum-github-deploy` por OIDC. A Lambda já ignora mudanças de código no Terraform (`ignore_changes`), então o apply não desfaz a versão publicada pelo Deploy app. Ficam para o Grill: como o Deploy app lê os valores da infra (`terraform output` do estado ou nomes fixos), que zip o Terraform usa quando cria a Lambda do zero, e se Lambda e frontend rodam em paralelo, desde que as checagens finais rodem depois dos dois.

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

---

## Fase B - Compras inteligentes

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

---

## Fase C - Calendário da família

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
- **Interface:** sem mock; painel do dia da 028, seguindo `docs/ui-guidelines.md`.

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

---

## Fase D - Dashboard e insights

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

---

## Fase E - Receitas

### Feature 033 - Recipe Suggestions

- **Problema:** decidir o que cozinhar com o que há em casa.
- **Resultado esperado:** sugestões de receitas a partir da despensa estimada, indicando ingredientes faltantes.
- **Fora de escopo:** cadastro de receitas pelo usuário, planejamento semanal de refeições, serviços pagos.
- **Depende de:** 026.
- **Decisões tomadas:** custo zero. A fonte das receitas será decidida em ADR antes da spec.
- **Interface:** `recipes.png`, `recipes_suggestions.png`.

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
