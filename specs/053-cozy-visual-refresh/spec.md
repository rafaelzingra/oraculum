# Feature Specification: Cozy Visual Refresh

**Feature Branch**: `spec/053-cozy-visual-refresh`

**Created**: 2026-12-16

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 053 do Product Vision: todas as telas adotam o estilo "casinha aconchegante" da opção A escolhida pelo Rafael.

## Contexto e Limites

O app funciona, mas parece um sistema de controle. Esta feature é só visual e de textos: cores, formas, emojis, bonequinhos, saudação e menos texto, seguindo "Estilo visual" de `docs/ui-guidelines.md` e os mocks `docs/ui/mocks/aconchegante-celular.png` e `aconchegante-desktop.png`. Fora de escopo, como no Product Vision: funcionalidade nova (missões, sequência, placar, mascote), mudar fluxos, regras ou dados, trocar o logo da 048 e animações além de transições simples. "Paguei", "Convidar", "Que tal levar também?" e demais elementos só do protótipo não entram. Os botões do cabeçalho da 048 ficam. Nenhuma mudança de API ou de banco.

### Decisões de Escopo (Grill)

- Bonequinho automático e estável por pessoa, nada guardado (Q1); emoji do aparelho (Q2); Nunito empacotada, sem CDN (Q3); escuro com os mesmos matizes (Q4).
- Saudação pelo horário (Q5), "Hoje na família" (Q6), emoji da agenda e "Vem aí" (Q7), progresso da lista (Q8), emoji por categoria (Q9), menu com emoji (Q10).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visual aconchegante em todas as telas (Priority: P1)

Como pessoa da família, quero que o app seja bonito e leve de usar, no celular e no desktop.

**Independent Test**: Percorrer todas as telas a 360 px e a 1280 px, nos dois temas e idiomas.

**Acceptance Scenarios**:

1. **Given** qualquer tela, **Then** ela usa fundo creme (ou o equivalente escuro), cartões arredondados com sombra leve, fonte arredondada, e títulos com emoji, sem subtítulo que repita o título.
2. **Given** o celular, **Then** a barra inferior é flutuante e arredondada, com o destino atual destacado, e o menu mostra emoji junto do texto; no desktop, a sidebar é um cartão.
3. **Given** o cabeçalho, **Then** idioma, tema, sino e avatar da 048 continuam, com o novo estilo.
4. **Given** qualquer tela, **Then** nenhuma função, regra, texto de dado da família ou rota mudou.

### User Story 2 - Dashboard acolhedor (Priority: P1)

Como pessoa da família, quero abrir o app e ver quem somos e o que há para hoje.

**Acceptance Scenarios**:

1. **Given** o Dashboard, **Then** mostra a saudação pelo horário com o primeiro nome ("Bom dia, Rafael! ☀️") e a data por extenso.
2. **Given** uma família com membros, **Then** uma fileira de bonequinhos com o nome embaixo, cada um com emoji e cor estáveis entre acessos e telas; sem botão de convidar.
3. **Given** os dados já lidos pelo Dashboard, **Then** quatro cartões coloridos (itens na lista, eventos na semana, acabando na despensa, gastos do mês), cada um com emoji, número grande e linha curta; um bloco que falha mostra seu erro, como hoje, sem derrubar os outros.
4. **Given** eventos hoje ou amanhã, **Then** "Hoje na família 🏡" lista cada um com emoji do tipo e horário ou "amanhã"; sem eventos, "Nada marcado por hoje 🌿".

### User Story 3 - Lista de compras e agenda (Priority: P2)

**Acceptance Scenarios**:

1. **Given** a lista de compras, **Then** há barra de progresso com "N de M no carrinho" e a porcentagem; cada item mostra o emoji da categoria em fundo pastel; com todos marcados, "Tudo pronto! 🎉".
2. **Given** a agenda, **Then** os dias com evento mostram o emoji do tipo e, abaixo do calendário, "Vem aí ✨" lista os próximos 5 eventos com emoji; sem eventos, estado vazio curto.
3. **Given** produtos em catálogo, despensa e cupom, **Then** o ícone de categoria (050) usa o mesmo emoji e fundo pastel.

### Edge Cases

- Família de uma pessoa, ou de muitas: a fileira de bonequinhos rola na horizontal dentro dela, sem rolagem na página.
- Aparelho sem emoji colorido: o texto ao lado continua suficiente.
- Nome de conta ausente: saudação sem nome. Nome longo: quebra ou reticências, sem estourar 360 px.
- Aparelho com horário errado: a saudação segue o relógio local, sem consulta ao servidor.
- Fonte não carregada: fallback para a fonte atual, sem quebra de layout.

## Interface

- **Tela de referência**: `docs/ui/mocks/aconchegante-celular.png` (Início, Lista, Agenda) e `aconchegante-desktop.png`; dados e elementos só do protótipo não entram.
- **Estados**: vazio, carregando e erro de cada tela continuam, com o novo estilo e distintos entre si.
- **Celular** (021): 360 px sem rolagem horizontal, alvos de 44 px, barra inferior flutuante sem cobrir o último item.
- **Temas e idiomas**: claro e escuro (046); pt e en (044), todo texto novo nos dois dicionários.
- **PR**: prints de celular das telas principais nos dois temas.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Todas as telas DEVEM adotar o estilo de `docs/ui-guidelines.md` ("Estilo visual"), por tokens de tema, sem cor fixa fora deles.
- **FR-002**: O Dashboard DEVE ter saudação, fileira de bonequinhos, quatro cartões e "Hoje na família" (Story 2).
- **FR-003**: A lista de compras DEVE ter progresso, emoji de categoria e a mensagem de tudo marcado; a agenda DEVE ter emoji nos dias e "Vem aí" (Story 3).
- **FR-004**: Menu e navegação DEVEM ter emoji, barra inferior flutuante no celular e sidebar em cartão no desktop; sem destinos novos.
- **FR-005**: Emoji NÃO DEVE ser a única informação; contraste de 4,5:1 (3:1 em texto grande) nos dois temas.
- **FR-006**: NÃO DEVE haver mudança de API, banco, fluxo, regra ou dado, nem regressão funcional.
- **FR-007**: Subtítulos que repetem o título DEVEM sair; mensagens de dados da família não mudam.
- **FR-008**: A fonte DEVE ser servida pela própria origem, sem terceiros.

### Key Entities

- Nenhuma nova. Bonequinho e cor são derivados do `id` do membro, só no frontend.

## Success Criteria *(mandatory)*

- **SC-001**: Playwright confirma o conteúdo do Dashboard, da lista e da agenda (saudação por horário simulado, bonequinhos, quatro cartões, "Hoje na família", progresso, "Tudo pronto!", "Vem aí") nos dois idiomas.
- **SC-002**: Verificação de contraste nos dois temas nas telas principais e 360 px sem rolagem horizontal.
- **SC-003**: Suíte do backend inalterada e verde, `tsc`, lint e Playwright verdes (incluindo `no-literal-text` e paridade pt/en); busca por `#` de cor fixa fora de `tokens.css` sem novos achados.
- **SC-004**: PR com prints de celular nos dois temas.

## Assumptions

- 044 a 048 e 050 estão em `develop`; `categoryEmoji` existe desde a 019.
- O primeiro nome vem do perfil já usado pelo avatar (045).
