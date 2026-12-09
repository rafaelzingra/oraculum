# Solutions: Feature 006 - Frontend Design Foundation

**Feature Branch**: `spec/006-frontend-design-foundation`

**Status**: Draft

**Inputs**: `spec.md`, `grill.md` e Decisions 001-010 registradas no Grill.

## Objetivo

Definir uma solução visual reutilizável e fiel ao shell de `Designer.png`, sem implementar os fluxos de negócio dos módulos futuros.

A solução reorganizará as telas já existentes de Authentication, Family e Family Members em layouts públicos e autenticados reutilizáveis, seguindo a direção visual dos mocks fornecidos.

## Decisões de Arquitetura

### 1. Limite da fundação visual

- Esta feature alterará apenas apresentação e organização visual do frontend.
- Authentication, Family e Family Members continuarão consumindo os mesmos serviços e contratos existentes.
- Backend, banco de dados, autenticação e regras de negócio não serão alterados.
- Busca e notificações serão representadas visualmente, mas permanecerão indisponíveis e sem comportamento.
- A sidebar mostrará os rótulos existentes em `Designer.png`. Destinos futuros serão estáticos/indisponíveis até que suas respectivas features existam; não serão criadas rotas, páginas ou fluxos.
- Abas, filtros, cartões de resumo, tabelas, indicadores de status e cartões com imagem serão tratados como padrões visuais reutilizáveis, sem dados fictícios ou novos fluxos de domínio.

### 2. Layout público

- Login e registro utilizarão o Layout Público.
- O Layout Público apresentará uma área central limpa com identidade visual da aplicação e o formulário de autenticação.
- Não será obrigatório incluir sidebar ou cabeçalho administrativo no Layout Público.
- Estados existentes de erro, cancelamento do Google Login e sucesso ou falha local continuarão sendo exibidos com padrões visuais consistentes.
- O Layout Público será responsivo e poderá ocupar uma única coluna em telas pequenas.

### 3. Layout de aplicação

- Fluxos autenticados utilizarão o Layout de Aplicação.
- O layout de aplicação será composto por:
  - Sidebar com marca, destinos da referência e Configurações no rodapé; destinos ainda não implementados não são interativos.
  - Cabeçalho compacto com contexto, busca visual indisponível, notificações visuais indisponíveis e identidade real da sessão.
  - Área principal de conteúdo.
- Apenas contextos implementados serão navegáveis.
- Quando disponível, o contexto familiar apresentará o nome da família atual sem permitir troca de família.
- Os controles visuais indisponíveis não realizarão ações, chamadas de rede ou alterações de estado.

### 4. Navegação responsiva

- Em larguras grandes, a navegação será apresentada como sidebar persistente.
- Em larguras pequenas, a mesma navegação será apresentada por um botão de menu e drawer colapsável.
- O drawer não removerá o acesso às ações existentes.
- Quando fechado, o conteúdo principal não ficará parcialmente oculto ou sobreposto.
- O estado aberto ou fechado do drawer não alterará os dados exibidos nem o comportamento das APIs.

### 5. Estrutura de componentes

O Design System inicial será composto pelos componentes necessários aos fluxos existentes:

- Layout público.
- Layout de aplicação.
- Navegação responsiva.
- Cabeçalho com busca, notificações e identidade da sessão em suas formas visuais.
- Botão primário.
- Botão secundário.
- Botão de ação perigosa.
- Campo de texto com rótulo.
- Campo de seleção.
- Painel ou cartão.
- Mensagem de estado.
- Estado vazio.
- Lista.
- Item de lista.
- Indicador de status.
- Controle binário reutilizável.
- Padrão visual de filtro/aba para contextos administrativos quando necessário.

Esses componentes serão genéricos e reutilizáveis. Não serão criados componentes de domínio, páginas ou dados para pantry, shopping, calendar, recipes ou insights nesta feature.

### 6. Tela de autenticação

- Login, registro e Google Login serão apresentados dentro do Layout Público.
- Campos de email e senha utilizarão componentes de campo reutilizáveis.
- Login local, registro local e Google Login continuarão sendo ações existentes.
- Erros e mensagens continuarão ocupando uma região consistente de mensagem de estado.
- O estado autenticado deixará o Layout Público e poderá usar o Layout de Aplicação.

### 7. Tela de família

- A família existente será apresentada dentro do Layout de Aplicação.
- Criação de família continuará sendo exibida somente quando o usuário não possuir família.
- Família existente utilizará painel ou cartão para nome e estado da família.
- Mensagens de família inexistente ou falha da API utilizarão padrões reutilizáveis de estado vazio ou mensagem.
- Nenhum cartão de dashboard ou resumo de módulos futuros será criado.

### 8. Tela de membros

- Os membros serão apresentados em uma lista reutilizável.
- Cada item da lista conterá o nome do membro e as ações já existentes.
- O controle visual de responsabilidade utilizará o componente binário reutilizável.
- Remoção continuará sendo uma ação explícita e visualmente distinguível.
- Estado sem membros, membro inválido e falha temporária utilizarão padrões reutilizáveis de estado vazio ou mensagem.
- Não será criado componente específico para perfis, convites ou responsabilidades administrativas.

### 9. Estados visuais

- Sucesso, erro, carregamento e informação serão distinguíveis por padrão visual e texto explícito.
- Cor não será o único meio de comunicar estado.
- Estados vazios explicarão a ausência de dados sem parecer falha técnica.
- O estado de saúde local existente poderá permanecer como informação secundária dentro da área autenticada ou pública quando aplicável, sem criar novo produto ou indicador externo.

### 10. Responsividade

- O frontend suportará larguras móveis e amplas.
- Layouts usarão uma única coluna em larguras pequenas.
- Larguras grandes poderão usar dois ou mais blocos somente quando não reduzirem legibilidade ou ocultarem ações.
- Formulários manterão campos acessíveis e controles com tamanho adequado.
- Conteúdo longo em nomes, email e mensagens será disposto em múltiplas linhas ou com quebra segura.

### 11. Acessibilidade

- Elementos interativos terão foco visível e ordem de navegação compreensível.
- Campos terão rótulos associados.
- Botões terão nomes perceptíveis sem depender apenas de ícones.
- Mensagens dinâmicas de sucesso e erro serão anunciáveis ou identificáveis por recursos assistivos.
- Navegação mobile será operável por teclado.
- Navegação não dependerá exclusivamente de hover ou cor.

### 12. Organização esperada do frontend

Estrutura mínima sugerida sem criar arquitetura prematura:

- `layout/`: componentes de Layout Público e Layout de Aplicação.
- `components/`: componentes visuais reutilizáveis necessários aos fluxos.
- `styles/`: tokens visuais e estilos globais da fundação.
- `App.tsx`: composição dos layouts e dos fluxos já existentes.

Essa organização não exigirá bibliotecas externas ou criação de catálogos extensos.

## Contrato da Interface

- Nenhum serviço novo será criado para dados puramente visuais.
- Os serviços existentes de auth, family, member e federated auth continuarão sendo usados.
- Componentes visuais receberão dados e callbacks já disponíveis nos fluxos existentes.
- Nenhum componente calculará autorização de família ou isolamento de dados.
- Nenhum componente persistirá dados diretamente.

## Decisões do Grill Atendidas

- **Decision 001 and 008**: Fundação visual limitada aos fluxos existentes e sem dados ilustrativos.
- **Decision 002**: `Designer.png` é referência normativa para o shell e linguagem visual.
- **Decision 003-004**: Itens de navegação futuros e controles de busca/notificação são visuais e indisponíveis.
- **Decision 005-006**: Layout Público separado e sidebar responsiva.
- **Decision 007-009**: Padrões e componentes visuais genéricos, abas restritas aos contextos administrativos e sem fluxos de negócio futuros.
- **Decision 010**: Dados dos mocks são ilustrativos.

## Riscos Aceitos

- Os destinos da navegação serão ativados gradualmente quando as respectivas features implementarem páginas e fluxos.
- Itens futuros podem aparecer na sidebar como indisponíveis, sem rotas ou comportamento.
- A identidade visual poderá evoluir sem catálogo amplo durante esta fundação.
- A validação visual deve confirmar a composição do shell e os padrões reutilizados; não valida a funcionalidade de telas de módulos futuros.

## Estrutura Esperada

A solução poderá ser organizada sem criar módulos prematuros:

- Frontend: Layout Público, Layout de Aplicação, componentes reutilizáveis e estilos globais.
- Fluxos existentes: Authentication, Family e Family Members integrados aos novos layouts.
- Serviços existentes: reutilizados sem alteração de contrato.
- Backend e banco: reutilizados sem alterações nesta feature.

## Fora do Escopo

- Novas APIs ou alterações de backend.
- Busca global.
- Notificações.
- Módulos de catálogo de produtos, despensa, compras, calendário, receitas ou insights.
- Fluxos funcionais para módulos futuros ou ativação dos respectivos destinos da navegação.
- Busca, filtros de dados ou notificações funcionais.
- Novos componentes ou variantes sem uso confirmado.
- Integrações externas além das já existentes.
