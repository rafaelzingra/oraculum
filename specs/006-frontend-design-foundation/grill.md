# Grill: Feature 006 - Frontend Design Foundation

**Feature Branch**: `spec/006-frontend-design-foundation`

**Status**: Ready for Solutions

**Base da análise**: `spec.md`, governança atual em `docs/ai-handbook.md`, `docs/project-constitution.md`, `docs/workflow.md`, `docs/architecture-vision.md`, `docs/adr/ADR-001-initial-architecture.md` e `docs/product-vision.md`.

## Decisões Confirmadas

- **Decision 001 - Critical**: A Feature 006 estabelece somente a fundação visual do frontend.
- **Decision 002 - Critical**: `Designer.png` é referência normativa para o shell autenticado e para a linguagem visual, não apenas inspiração geral.
- **Decision 003 - Critical**: A sidebar apresenta os rótulos da referência; somente destinos implementados são navegáveis. Itens futuros são visualmente indisponíveis e não criam rotas ou páginas.
- **Decision 004 - Critical**: Busca e notificações aparecem somente como elementos visuais indisponíveis, sem comportamento, chamadas de rede ou dados fictícios.
- **Decision 005 - Critical**: Login e registro usam o Layout Público; fluxos autenticados usam o Layout de Aplicação.
- **Decision 006 - Critical**: A sidebar é persistente em larguras amplas e acessível por drawer colapsável em larguras pequenas.
- **Decision 007 - Important**: Abas só aparecem em contextos administrativos quando necessárias; o padrão visual não cria novo fluxo de negócio.
- **Decision 008 - Critical**: A fundação visual aplica-se aos fluxos e dados existentes; não cria telas completas nem dados ilustrativos para módulos futuros.
- **Decision 009 - Critical**: O Design System permanece limitado aos componentes genéricos visíveis na referência e necessários aos fluxos existentes.
- **Decision 010 - Important**: Nomes, valores e dados nos mocks são ilustrativos; a aplicação deve usar dados reais existentes quando disponíveis.

## 1. Ambiguidades Identificadas

- **A1 - Critical - Resolved by Decision 001**: “Frontend Design Foundation” não amplia o escopo funcional da aplicação.
- **A2 - Critical - Resolved by Decision 004**: Busca e notificações são elementos visuais indisponíveis, sem funcionalidade.
- **A3 - Critical - Resolved by Decision 003 and Decision 008**: Os rótulos futuros da sidebar podem ser exibidos sem rotas, páginas ou fluxos de negócio.
- **A4 - Critical - Resolved by Decision 005 and Decision 006**: Login e registro usam o Layout Público; Family e Family Members usam o Layout de Aplicação.
- **A5 - Critical - Resolved by Decision 006**: A sidebar não precisa permanecer fixa da mesma forma em todas as larguras.
- **A6 - Important - Resolved by Decision 007**: Abas só são usadas em contexto administrativo quando necessárias; não são adicionadas por padrão aos demais fluxos.
- **A7 - Critical - Resolved by Decision 009**: O Design System não deve virar uma biblioteca ampla antecipando componentes futuros.

## 2. Perguntas e Status das Respostas

- **Q1 - Critical - Resolved by Decision 008**: Quais fluxos devem ser visualmente preparados? Authentication, Family e Family Members.
- **Q2 - Critical - Resolved by Decision 004**: Busca e notificações podem aparecer visualmente, mas não terão comportamento.
- **Q3 - Critical - Resolved by Decision 003**: Mocks futuros podem gerar rótulos na sidebar? Sim, como elementos indisponíveis, sem navegação.
- **Q4 - Critical - Resolved by Decision 005 and Decision 006**: Login e registro devem usar o mesmo layout das telas autenticadas? Não; devem usar layouts distintos.
- **Q5 - Critical - Resolved by Decision 006**: Sidebar persistente é obrigatória em todas as larguras? Não; mobile pode usar drawer colapsável.
- **Q6 - Important - Resolved by Decision 007**: Quando usar abas? Somente em contextos administrativos e quando houver necessidade.
- **Q7 - Critical - Resolved by Decision 009**: O Design System deve incluir componentes específicos de Family Members? Não; componentes genéricos como lista, item de lista e controle binário são suficientes.

## 3. Premissas Ocultas

- **P1 - Critical**: Authentication, Family e Family Members já possuem comportamento funcional e precisam apenas de apresentação visual consistente.
- **P2 - Critical**: A navegação visual pode listar destinos futuros, mas apenas destinos implementados são interativos.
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
- **R2 - Critical**: Tornar destinos futuros navegáveis sem suas features pode criar páginas vazias ou comportamento enganoso.
- **R3 - Critical**: Dar comportamento à busca ou notificações sem requisitos pode desviar a feature do roadmap atual.
- **R4 - Important**: Reunir Layout Público e Layout de Aplicação em um único componente pode tornar login e registro dependentes de navegação autenticada.
- **R5 - Important**: Criar componentes específicos demais pode produzir um Design System amplo sem necessidade comprovada.
- **R6 - Important**: Remover a navegação em mobile sem substituto acessível pode impedir acesso aos fluxos existentes.

## 6. Itens Vagos ou Sujeitos a Interpretações Diferentes

- **V1 - Critical - Resolved by Decision 006**: Sidebar persistente significa navegação disponível em todas as larguras, com apresentação adaptada em mobile.
- **V2 - Critical - Resolved by Decision 004**: Busca e notificações fazem parte da composição visual, mas não são funcionais.
- **V3 - Critical - Resolved by Decision 003**: Destinos futuros aparecem como itens indisponíveis sem rota ou página.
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

O núcleo está definido: Layout Público para autenticação, Layout de Aplicação fiel ao shell de `Designer.png`, navegação responsiva com destinos futuros indisponíveis e componentes visuais reutilizáveis. Busca, notificações e padrões de abas não terão comportamento de negócio nesta feature.
