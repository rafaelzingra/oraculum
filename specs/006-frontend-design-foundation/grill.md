# Grill: Feature 006 - Frontend Design Foundation

**Feature Branch**: `spec/006-frontend-design-foundation`

**Status**: Ready for Solutions

**Base da análise**: `spec.md`, governança atual em `docs/ai-handbook.md`, `docs/project-constitution.md`, `docs/workflow.md`, `docs/architecture-vision.md`, `docs/adr/ADR-001-initial-architecture.md` e `docs/product-vision.md`.

## Decisões Confirmadas

- **Decision 001 - Critical**: A Feature 006 estabelece somente a fundação visual do frontend.
- **Decision 002 - Critical**: Authentication, Family e Family Members são os únicos fluxos que devem ser contemplados pela interface desta feature.
- **Decision 003 - Critical**: Busca e notificações não são funcionalidades desta feature.
- **Decision 004 - Critical**: Nenhuma rota, página placeholder, menu funcional ou navegação antecipada deve ser criada para módulos futuros.
- **Decision 005 - Critical**: O layout público será utilizado por login e registro.
- **Decision 006 - Critical**: O layout de aplicação será utilizado pelos fluxos autenticados.
- **Decision 007 - Critical**: A sidebar será persistente em larguras grandes e pode ser adaptada para um drawer colapsável em larguras pequenas.
- **Decision 008 - Critical**: Abas não são requisitos desta feature.
- **Decision 009 - Critical**: O Design System inicial será limitado aos componentes necessários aos fluxos existentes.
- **Decision 010 - Important**: A referência visual orienta aparência e hierarquia, mas não transforma elementos ilustrativos em requisitos funcionais.

## 1. Ambiguidades Identificadas

- **A1 - Critical - Resolved by Decision 001**: “Frontend Design Foundation” não amplia o escopo funcional da aplicação.
- **A2 - Critical - Resolved by Decision 003**: Busca e notificações não devem ser implementadas nesta feature.
- **A3 - Critical - Resolved by Decision 004**: Elementos futuros dos mocks não geram rotas, páginas ou menus nesta fase.
- **A4 - Critical - Resolved by Decision 005 and Decision 006**: Login e registro usam o Layout Público; Family e Family Members usam o Layout de Aplicação.
- **A5 - Critical - Resolved by Decision 007**: A sidebar não precisa permanecer fixa da mesma forma em todas as larguras.
- **A6 - Important - Resolved by Decision 008**: Não existe fluxo atual que exija abas.
- **A7 - Critical - Resolved by Decision 009**: O Design System não deve virar uma biblioteca ampla antecipando componentes futuros.

## 2. Perguntas e Status das Respostas

- **Q1 - Critical - Resolved by Decision 002**: Quais fluxos devem ser visualmente preparados? Authentication, Family e Family Members.
- **Q2 - Critical - Resolved by Decision 003**: Busca e notificações devem ser implementadas? Não.
- **Q3 - Critical - Resolved by Decision 004**: Mocks futuros podem gerar navegação agora? Não.
- **Q4 - Critical - Resolved by Decision 005 and Decision 006**: Login e registro devem usar o mesmo layout das telas autenticadas? Não; devem usar layouts distintos.
- **Q5 - Critical - Resolved by Decision 007**: Sidebar persistente é obrigatória em todas as larguras? Não; mobile pode usar drawer colapsável.
- **Q6 - Important - Resolved by Decision 008**: Existe caso atual que exija abas? Não.
- **Q7 - Critical - Resolved by Decision 009**: O Design System deve incluir componentes específicos de Family Members? Não; componentes genéricos como lista, item de lista e controle binário são suficientes.

## 3. Premissas Ocultas

- **P1 - Critical**: Authentication, Family e Family Members já possuem comportamento funcional e precisam apenas de apresentação visual consistente.
- **P2 - Critical**: A navegação autenticada pode conter somente os contextos já implementados.
- **P3 - Important**: O layout público não precisa conter sidebar ou cabeçalho administrativo.
- **P4 - Important**: Conteúdo longo não deve causar sobreposição ou perda de ações em larguras pequenas.
- **P5 - Important**: Estados vazios, carregamento, sucesso e erro devem ser apresentados de forma textual e visualmente distinguível.

## 4. Dependências Não Explicitadas

- **D1 - Critical - Resolved by Features 002, 003 and 004**: Telas e contratos existentes de autenticação, família e membros serão a base da apresentação visual.
- **D2 - Critical**: Estrutura responsiva existente no frontend precisará suportar layouts públicos e de aplicação.
- **D3 - Important**: Componentes visuais precisarão manter foco de teclado, rótulos associados e estados perceptíveis.
- **D4 - Important**: A interface deverá apresentar estados vazios e mensagens existentes sem criar novos fluxos de negócio.

## 5. Riscos de Implementação

- **R1 - Critical**: Interpretar a referência visual como implementação integral de todos os módulos apresentados pode causar feature creep.
- **R2 - Critical**: Adicionar sidebar ou páginas placeholder para módulos futuros pode criar navegação quebrada ou inoperante.
- **R3 - Critical**: Implementar busca ou notificações apesar da exclusão explícita pode desviar a feature do roadmap atual.
- **R4 - Important**: Reunir Layout Público e Layout de Aplicação em um único componente pode tornar login e registro dependentes de navegação autenticada.
- **R5 - Important**: Criar componentes específicos demais pode produzir um Design System amplo sem necessidade comprovada.
- **R6 - Important**: Remover a navegação em mobile sem substituto acessível pode impedir acesso aos fluxos existentes.

## 6. Itens Vagos ou Sujeitos a Interpretações Diferentes

- **V1 - Critical - Resolved by Decision 007**: Sidebar persistente significa navegação disponível em todas as larguras, com apresentação adaptada em mobile.
- **V2 - Critical - Resolved by Decision 003**: Busca no cabeçalho dos mocks não faz parte desta feature.
- **V3 - Critical - Resolved by Decision 004**: Módulos futuros dos mocks são referência visual, não itens de navegação.
- **V4 - Important - Resolved by Decision 009**: Componentes específicos de tela não são necessários para o Design System inicial.

## 7. Questões de Developer Experience

- **DX1 - Critical - Resolved**: Usuários não autenticados devem ver uma experiência pública simples e clara.
- **DX2 - Critical - Resolved**: Usuários autenticados devem ver navegação dos contextos implementados e identidade da sessão.
- **DX3 - Critical - Resolved**: Mobile deve preservar acesso às ações principais por navegação adaptada.
- **DX4 - Important**: Estados visuais devem acompanhar texto explícito para evitar depender apenas de cor.

## Itens Postergáveis para Solutions

- **Critical**: D2 e D3 devem definir a composição técnica dos layouts públicos e autenticados sem alterar os contratos existentes.
- **Critical**: R2 e R6 devem definir o comportamento responsivo da navegação em larguras pequenas.
- **Important**: R5 deve preservar componentes genéricos suficientes para Authentication, Family e Family Members sem catálogo amplo.

## Recommendation

**Ready for Solutions**

O núcleo está definido: Layout Público para autenticação, Layout de Aplicação para fluxos autenticados, navegação responsiva sem módulos futuros e um conjunto mínimo de componentes reutilizáveis. Busca, notificações, abas e elementos de módulos futuros não fazem parte desta feature.
