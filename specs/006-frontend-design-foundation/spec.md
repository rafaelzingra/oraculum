# Feature Specification: Frontend Design Foundation

**Feature Branch**: `spec/006-frontend-design-foundation`

**Created**: 2026-12-05

**Status**: Draft

**Input**: Criar a base visual da aplicação Oraculum, incluindo Design System inicial, estrutura visual e layout reutilizável.

## Contexto

As Features 001 a 005 disponibilizaram ambiente local, autenticação local e Google, família e membros da família. A interface atual já permite exercer esses fluxos, mas utiliza estilos dispersos e não apresenta uma estrutura visual consistente para os próximos módulos.

A Feature 006 estabelece apenas uma fundação visual reutilizável. Ela não cria novos fluxos de negócio, módulos de calendário, compras ou despensa.

## Referência Visual

A imagem `Designer.png` é a referência visual normativa para o shell da aplicação e para a linguagem visual desta feature. Os mocks de telas completas orientam a composição visual dos módulos, mas não autorizam a implementação dos fluxos de negócio, dados ou integrações que ainda não existem.

Os mocks identificados são:

- Dashboard da família
- Despensa
- Lista de compras
- Compras realizadas
- Calendário familiar
- Receitas
- Administração da família
- Insights de consumo
- Padrões de layout e componentes

Diretrizes visuais observadas:

- Navegação lateral persistente com logotipo, menu principal e configurações
- Cabeçalho superior compacto com identificação do usuário e área reservada a ações relacionadas ao contexto
- Conteúdo central organizado em cartões com hierarquia visual clara
- Uso recorrente de títulos simples, subtítulos informativos e ações de destaque
- Estados visuais diferenciados por cor para informação, aviso, sucesso e atenção
- Paleta predominante clara, com fundo neutro, texto escuro e destaque em tons de violeta
- Fundo visual leve e sem elementos decorativos que disputem atenção com o conteúdo
- Componentes de tamanho adequado para desktop e uso responsivo
- Indicadores visuais simples para status de produtos, itens e compromissos

### Elementos visuais obrigatórios

- O layout autenticado DEVE reproduzir o shell da referência: wordmark Oraculum com ícone de casa, sidebar persistente em telas amplas, contexto selecionado destacado em violeta suave, ícones de navegação e Configurações no rodapé.
- A sidebar DEVE apresentar Dashboard, Família, Compras, Despensa, Mercados, Insights, Calendário, Receitas e Configurações, conforme a referência. Somente destinos já implementados podem navegar; os demais itens são apenas visuais, identificados como indisponíveis e sem rota, página ou ação.
- A barra superior DEVE apresentar um campo de busca horizontal arredondado, ícone de notificações e área de identidade da sessão com avatar ou ícone de usuário e dados reais. Nesta feature, busca e notificações são controles visuais indisponíveis, sem comportamento, chamadas de API ou dados fictícios. O contexto de família, quando exibido, deve usar a família atual sem oferecer troca de família.
- O conteúdo autenticado DEVE usar uma área ampla e responsiva, com título e subtítulo de página, ações alinhadas ao contexto e composição em cartões ou painéis. A referência demonstra padrões de cartões de resumo, filtros ou abas, listas e tabelas, indicadores de status, calendário e cartões com imagem. Esta feature deve aplicar somente os padrões necessários aos fluxos e dados existentes; não deve inventar dados ou implementar telas de módulos futuros.
- A linguagem visual DEVE preservar o fundo neutro claro, superfícies brancas, roxo como cor primária e de seleção, cores semânticas de estado, tipografia hierárquica, bordas suaves, cantos arredondados, sombras leves e ícones simples observados na referência.
- Os tokens de cor DEVEM corresponder às amostras do quadro “Cores (Sugestão)” em `Designer.png`, cobrindo cores primária, secundária, sucesso, aviso, erro, neutra, fundo e superfície. Abas só devem ser usadas em contextos administrativos quando houver necessidade, conforme as diretrizes visuais da referência.
- O layout público para autenticação permanece distinto e não recebe a navegação autenticada.
- Em telas pequenas, a sidebar deve continuar acessível por navegação colapsável; a barra superior e o conteúdo devem se reorganizar sem sobreposição ou perda de ações existentes.

Os nomes, valores, produtos, receitas, reuniões, gráficos e demais dados exibidos nos mocks são exemplos visuais, não requisitos de dados. A presença visual de um item de navegação ou controle indisponível não cria um fluxo funcional nesta feature.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Navegar por uma interface consistente (Priority: P1)

Como pessoa usuária, quero encontrar os elementos principais da aplicação em uma estrutura visual consistente para identificar facilmente o contexto atual e realizar tarefas sem confusão.

**Why this priority**: Uma estrutura visual comum é a base para apresentar autenticação, família e recursos futuros com previsibilidade.

**Independent Test**: Abrir login ou registro no Layout Público e os fluxos autenticados no Layout de Aplicação, confirmando que cada layout usa uma estrutura visual consistente com hierarquia de conteúdo clara e padrões reutilizáveis.

**Acceptance Scenarios**:

1. **Given** uma pessoa na tela inicial não autenticada, **When** ela visualizar a aplicação, **Then** encontrará um layout organizado com identidade visual, área de conteúdo e ações claramente distinguíveis.
2. **Given** uma pessoa autenticada com ou sem família, **When** ela navegar pelas áreas existentes da aplicação, **Then** continuará utilizando a mesma estrutura visual e hierarquia de conteúdo.
3. **Given** uma mensagem de sucesso ou erro exibida pela aplicação, **When** ela aparecer em uma tela existente, **Then** será apresentada em uma região visual consistente e perceptível.
4. **Given** uma pessoa autenticada em uma largura ampla, **When** visualizar a aplicação, **Then** reconhecerá o shell da referência, incluindo sidebar, contexto selecionado, navegação no rodapé, busca visual, notificações visuais e identidade real da sessão.
5. **Given** uma pessoa selecionar um item de navegação ainda não implementado ou visualizar busca e notificações, **When** interagir com esses elementos, **Then** não será direcionada a uma rota ou fluxo inexistente nem será apresentada informação fictícia.

---

### User Story 2 - Utilizar componentes visuais reutilizáveis (Priority: P1)

Como pessoa usuária, quero que botões, campos, painéis e mensagens tenham aparência e comportamento previsíveis para reconhecer ações comuns sem aprender padrões diferentes em cada tela.

**Why this priority**: A reutilização visual reduz confusão e prepara a interface para novos módulos sem duplicar decisões de aparência.

**Independent Test**: Percorrer autenticação, família e membros e confirmar que ações principais, entradas de texto e mensagens seguem padrões visuais comuns.

**Acceptance Scenarios**:

1. **Given** ações principais em telas diferentes, **When** elas forem exibidas, **Then** terão aparência consistente para indicar o mesmo nível de importância.
2. **Given** campos de entrada em formulários existentes, **When** forem apresentados, **Then** terão rótulos, estados visuais e espaçamento consistentes.
3. **Given** uma área que apresenta dados da família ou da conta, **When** ela for exibida, **Then** utilizará o mesmo padrão visual de conteúdo, título e indicação de estado.

---

### User Story 3 - Usar a aplicação em diferentes tamanhos de tela (Priority: P1)

Como pessoa usuária, quero utilizar a aplicação em telas pequenas e grandes sem perder acesso a informações ou ações.

**Why this priority**: A interface precisa ser utilizável em dispositivos comuns sem exigir telas específicas ou redimensionamento manual.

**Independent Test**: Executar os principais fluxos existentes em largura móvel e largura ampla, confirmando que conteúdo e ações continuam acessíveis.

**Acceptance Scenarios**:

1. **Given** uma largura de tela pequena, **When** a pessoa abrir a aplicação, **Then** o conteúdo será apresentado em uma única coluna ou organização equivalente sem sobreposição.
2. **Given** uma largura de tela ampla, **When** a pessoa abrir a aplicação, **Then** o conteúdo poderá usar mais espaço horizontal sem esticar controles além do necessário.
3. **Given** formulários e listas existentes em qualquer largura suportada, **When** a pessoa interagir com eles, **Then** poderá ler os dados e ativar todas as ações.

---

### User Story 4 - Utilizar a interface por teclado e recursos de leitura (Priority: P2)

Como pessoa usuária que depende de teclado ou recursos de leitura assistiva, quero navegar e compreender os elementos da interface para concluir tarefas com autonomia.

**Why this priority**: A base visual deve preservar acessibilidade desde o início, evitando retrabalho em todos os módulos futuros.

**Independent Test**: Percorrer os principais fluxos usando apenas teclado e confirmar que foco, rótulos e estados são identificáveis.

**Acceptance Scenarios**:

1. **Given** elementos interativos na interface, **When** uma pessoa utilizar teclado, **Then** todos poderão receber foco em uma ordem compreensível.
2. **Given** um controle de formulário, **When** ele for apresentado, **Then** possuirá um rótulo associado e identificável.
3. **Given** uma mensagem dinâmica de sucesso, erro ou estado vazio, **When** ela aparecer, **Then** será anunciada ou indicada de maneira compreensível.

---

### Edge Cases

- Conteúdo longo em nomes de família, email ou membro não deve criar sobreposição ou quebrar o layout.
- A interface deve preservar ações principais visíveis ou acessíveis quando a área disponível for reduzida.
- Estados vazios devem explicar a situação sem parecer erro.
- Estados de carregamento e indisponibilidade devem permanecer legíveis e não deslocar ações essenciais de forma confusa.
- Preferências de redução de movimento não devem reduzir a compreensão ou acessibilidade da interface.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE estabelecer uma identidade visual consistente para a aplicação, incluindo hierarquia tipográfica e linguagem visual comum.
- **FR-002**: O sistema DEVE fornecer padrões reutilizáveis para botões primários, secundários e ações perigosas.
- **FR-003**: O sistema DEVE fornecer padrões reutilizáveis para campos de texto, rótulos, ajuda e validação.
- **FR-004**: O sistema DEVE fornecer padrões reutilizáveis para painéis, títulos, mensagens e estados vazios.
- **FR-005**: O sistema DEVE organizar os fluxos existentes em um layout-base comum de aplicação.
- **FR-005.1**: O sistema DEVE distinguir visualmente um layout público, usado por login e registro, de um layout de aplicação, usado por fluxos autenticados.
- **FR-005.2**: O layout público NÃO DEVE reutilizar obrigatoriamente navegação principal ou cabeçalho administrativo do layout de aplicação.
- **FR-006**: O sistema DEVE adaptar o layout para larguras pequenas e grandes sem ocultar ações essenciais.
- **FR-007**: O sistema DEVE manter foco de teclado visível e uma ordem de navegação compreensível.
- **FR-008**: O sistema DEVE associar rótulos claros a campos e ações da interface.
- **FR-009**: O sistema DEVE indicar estados de sucesso, erro, carregamento e informação de forma visualmente distinta e textual.
- **FR-010**: O sistema NÃO DEVE introduzir novos fluxos de negócio fora da apresentação visual dos fluxos já existentes.
- **FR-011**: O sistema NÃO DEVE implementar fluxos, dados, APIs ou integrações de catálogo, compras, despensa, calendário, receitas, insights ou outros módulos futuros.
- **FR-012**: O sistema NÃO DEVE substituir funcionalidades existentes de autenticação, família ou membros.
- **FR-012.1**: O sistema NÃO DEVE criar rotas, páginas ou fluxos funcionais para módulos não implementados. É permitido apresentar os rótulos de navegação da referência como itens visuais indisponíveis, sem ação ou destino.
- **FR-012.2**: Somente contextos implementados DEVEM ser interativos e navegáveis; itens futuros DEVEM ser identificados como indisponíveis e não podem parecer ações habilitadas.
- **FR-012.3**: Itens e controles indisponíveis DEVEM ser identificáveis por tecnologia assistiva e NÃO DEVEM entrar na ordem de foco como ações habilitadas.
- **FR-013**: O layout de aplicação DEVE manter navegação persistente para os contextos disponíveis, adaptando-a a uma navegação colapsável ou drawer em larguras pequenas sem remover o acesso às ações principais.
- **FR-013.1**: A sidebar DEVE seguir a composição da referência, incluindo a marca, os rótulos de navegação definidos nesta especificação e Configurações no rodapé.
- **FR-014**: O layout de aplicação DEVE utilizar uma barra superior compacta com contexto da página e identidade da sessão, conforme a referência.
- **FR-014.1**: A busca DEVE aparecer como elemento visual indisponível, sem aceitar consulta, filtrar conteúdo ou realizar chamadas de rede.
- **FR-014.2**: O ícone de notificações DEVE aparecer como elemento visual indisponível, sem abrir painel ou apresentar notificações fictícias.
- **FR-014.3**: A identificação da sessão DEVE usar dados reais do usuário autenticado. O contexto familiar, quando exibido, DEVE representar a família atual e NÃO DEVE permitir alternância de família.
- **FR-015**: O conteúdo principal DEVE usar composição responsiva em cartões ou painéis, com hierarquia clara de título, informação e ação, seguindo os padrões aplicáveis da referência.
- **FR-015.1**: A composição DEVE usar cartões de resumo para indicadores e listas ou tabelas para conjuntos de dados quando esses padrões forem aplicáveis aos fluxos existentes. Abas NÃO DEVEM ser adicionadas fora de contextos administrativos.
- **FR-016**: Estados visuais relacionados a sucesso, aviso, atenção e informação DEVEM ser distinguidos por padrões consistentes e textos explícitos.
- **FR-018**: Os componentes e layouts desta feature DEVEM seguir a referência visual fornecida sem depender dos dados ilustrativos dos mocks.
- **FR-019**: O Design System inicial DEVE limitar-se aos componentes necessários aos fluxos existentes de autenticação, família e membros da família.
- **FR-019.1**: Componentes desta feature DEVEM incluir, entre os necessários, layout público, layout de aplicação, navegação responsiva, cabeçalho, botão, campo de texto, seleção, painel ou cartão, cartão de resumo, mensagem de estado, estado vazio, lista, item de lista, indicador de status, controle binário e padrão visual de abas/filtros reutilizáveis.
- **FR-019.2**: Componentes, variantes ou estados que não apareçam na referência e não sejam necessários aos fluxos existentes NÃO DEVEM ser criados antecipadamente.
- **FR-020**: A revisão visual DEVE comparar o shell e os padrões utilizados com `Designer.png` em uma largura ampla de 1152 × 648 e confirmar uso responsivo em uma largura móvel de 390 × 844.

### Key Entities

- **Visual Foundation**: Conjunto de padrões visuais reutilizáveis usado pelas telas existentes.
- **Reusable Interface Pattern**: Elemento ou composição visual com aparência, estado e comportamento consistentes.
- **Application Layout**: Estrutura comum que organiza contexto, conteúdo e ações das telas.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Pessoas usuárias conseguem completar login, criação de família e gerenciamento de membro sem encontrar elementos visuais sobrepostos ou inacessíveis em larguras móveis e amplas.
- **SC-002**: Pelo menos 90% das ações principais e campos de formulário existentes usam padrões visuais documentados pela fundação.
- **SC-003**: Todos os fluxos principais existentes permanecem concluíveis usando apenas teclado.
- **SC-004**: Em uma revisão visual das telas existentes, 100% das telas auditadas apresentam título da página, ação primária, ação secundária quando aplicável e mensagens de estado com hierarquia claramente distinguível.
- **SC-005**: Não são introduzidos fluxos ou entidades de módulos fora do roadmap atual desta feature.
- **SC-006**: Em largura ampla, o shell autenticado apresenta todos os elementos globais descritos na referência; somente os destinos implementados são navegáveis.
- **SC-007**: Busca, notificações e itens de navegação indisponíveis não produzem chamadas de rede, alteram estado de domínio ou exibem dados fictícios.
- **SC-008**: A revisão visual documentada confirma a hierarquia, composição e linguagem visual da referência nos fluxos existentes em 1152 × 648 e confirma acesso às ações em 390 × 844.

## Assumptions

- Os fluxos existentes de autenticação, família e membros são a base concreta da nova interface.
- O Design System inicial pode começar com componentes simples e reutilizáveis, sem catálogo amplo de componentes.
- A primeira versão deve oferecer uma interface responsiva para desktop e dispositivos móveis comuns.
- Estados visuais e mensagens existentes devem ser preservados, com apresentação mais consistente.
- Conteúdo longo deve ser truncado ou disposto em múltiplas linhas somente quando necessário para preservar legibilidade.
- A navegação visual pode antecipar os rótulos da referência, mas não rotas, telas, integrações ou funcionalidades de módulos futuros.
