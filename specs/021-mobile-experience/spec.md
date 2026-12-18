# Feature Specification: Mobile Experience

**Feature Branch**: `spec/021-mobile-experience`

**Created**: 2026-12-13

**Status**: Approved (decisões do Grill incorporadas no modo autônomo e confirmadas pelo Rafael)

**Input**: Feature 021 do Product Vision: navegação, lista de compras e registro de compra usáveis no celular, conforme `docs/ui-guidelines.md`.

## Contexto e Limites

O uso principal do app é no navegador do celular, inclusive dentro do mercado. As telas nasceram para desktop e ganharam só ajustes pontuais de largura (breakpoint de 720 px em `App.css`, menu colapsável, revisão do cupom da 017 com confirmação fixa no rodapé). Esta feature faz três áreas funcionarem bem a partir de 360 px, sem rolagem horizontal: navegação, lista de compras e registro de compra (incluindo "Purchases" e a entrada do cupom). É só apresentação: nenhuma regra de negócio, endpoint, tabela ou dependência muda.

### Decisões de Escopo

- **Navegação em barra inferior** (Grill Q1), com os destinos que existem hoje: Family, Shopping, Pantry e Markets. Destinos ainda indisponíveis (Dashboard, Insights, Calendar, Recipes, Settings) não aparecem na barra. No desktop nada muda.
- **Barra superior no celular** (Grill Q2) mantém só a marca e o menu da conta. Busca e sino, que são só visuais, ficam ocultos no celular.
- **Lista de compras** (Grill Q3): alvos de toque de pelo menos 44 px, mudar o status do item com um toque, adicionar item sem sair da tela e remover pelo menu do item, sem botão de lixeira em cada linha. Sem gesto de deslizar. O ciclo da lista (zerar, itens fixos) é da Feature 025 e não entra.
- **Ação principal flutuante** (Grill Q4): na tela Shopping, o botão "Read receipt" fica no canto inferior direito, acima da barra, e leva à entrada do cupom da 017. Ele some enquanto a revisão do cupom está aberta.
- **Registro de compra** (Grill Q5): formulário em uma coluna, cada item da compra num cartão, teclado numérico para quantidade e preço (já existente) e "Purchases" como lista de cartões. Conteúdo e textos não mudam.
- **Demais telas** (Grill Q6): Family, Pantry, Markets e catálogo de produtos só ganham a nova navegação e a garantia de não rolar na horizontal a 360 px. Sem redesenho.
- **Um breakpoint** (Grill Q7): o de 720 px que já existe.
- Fora de escopo, como no Product Vision: app nativo, uso offline e notificações push. Também fora: PWA e instalação na tela inicial, gesto de deslizar, tema escuro, regra nova de lista ou de compra.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Navegar com uma mão (Priority: P1)

Como usuário no celular, quero trocar de área por uma barra inferior, para não abrir menu a cada troca.

**Independent Test**: viewport de 360 x 740, entrar numa família e percorrer Family, Shopping, Pantry e Markets pela barra.

**Acceptance Scenarios**:

1. **Given** viewport de até 720 px e usuário com família, **When** a tela abre, **Then** a barra inferior mostra Family, Shopping, Pantry e Markets, cada destino com alvo de pelo menos 44 px de altura, e a área atual está identificada por texto e por `aria-current`.
2. **Given** a barra inferior, **When** a pessoa toca num destino, **Then** a área abre no topo, como no desktop.
3. **Given** usuário sem família, **When** a tela abre, **Then** a barra mostra só Family.
4. **Given** viewport acima de 720 px, **When** a tela abre, **Then** sidebar e barra superior seguem como na 006, sem barra inferior.
5. **Given** o celular, **When** a pessoa rola qualquer tela, **Then** a barra inferior não cobre o último conteúdo nem o botão de confirmar.

---

### User Story 2 - Lista de compras no mercado (Priority: P1)

Como usuário dentro do mercado, quero marcar, adicionar e remover itens da lista com uma mão.

**Independent Test**: viewport de 360 px, com itens na lista, mudar o status de um, adicionar outro e remover um pelo menu.

**Acceptance Scenarios**:

1. **Given** itens na lista, **When** a lista é apresentada, **Then** cada item é um cartão de uma coluna com nome, categoria e unidade, e o controle de status tem alvo de pelo menos 44 px.
2. **Given** um item "Needed", **When** a pessoa toca no controle de status, **Then** o item vai para "Completed", como hoje, num toque.
3. **Given** um item "Completed", **Then** o nome aparece riscado e, junto, o texto "Completed" (nunca só o risco ou a cor).
4. **Given** um item, **When** a pessoa abre o menu do item e escolhe "Remove", **Then** o item sai da lista, como hoje. Não há botão "Remove" visível em cada linha.
5. **Given** a lista, **When** a pessoa usa o seletor de produto e "Add to list", **Then** o item é adicionado sem sair da tela, e o formulário fica no topo da lista.
6. **Given** erro ao carregar, lista vazia e carregando, **Then** continuam distintos entre si (ui-guidelines).

---

### User Story 3 - Registrar compra no celular (Priority: P1)

Como usuário, quero ler o cupom e registrar uma compra no celular sem rolar para os lados nem errar o teclado.

**Independent Test**: viewport de 360 px, tocar "Read receipt", revisar um cupom simulado, e registrar uma compra manual com dois itens.

**Acceptance Scenarios**:

1. **Given** a tela Shopping, **When** a pessoa toca "Read receipt", **Then** a entrada do cupom fica visível na tela (`toBeInViewport`) e o foco vai para o seu título ("Import receipt" ou o título atual do painel), que é focável.
2. **Given** a revisão do cupom aberta, **Then** o botão "Read receipt" não aparece e a confirmação fixa não fica atrás da barra inferior.
3. **Given** o formulário "Register purchase", **Then** ele fica em uma coluna, cada item da compra num cartão com produto, quantidade e preço, e quantidade e preço abrem teclado numérico (`inputMode="decimal"`).
4. **Given** compras registradas, **Then** "Purchases" mostra cada compra como cartão: data em destaque, mercado, e itens com quebra de linha, sem corte nem rolagem horizontal.
5. **Given** qualquer estado (carregando, erro, vazio, sucesso, rejeição, resultado desconhecido da 014), **Then** as mensagens ficam visíveis a 360 px e o comportamento é o das Features 014 e 017.

---

### Edge Cases

- Textos longos (nome de produto, mercado, identificadores) quebram linha e não geram rolagem horizontal.
- Teclado virtual aberto: a barra inferior é fixa, então o campo focado DEVE ficar visível acima dela (`scroll-padding-bottom` e padding inferior; verificado com `toBeInViewport` após `focus()` no último campo).
- Rotação para paisagem e telas acima de 720 px voltam ao layout de desktop.
- Nome de e-mail longo no menu da conta: truncado, sem empurrar a barra superior.
- Usuário sem família: a barra mostra só Family e o botão "Read receipt" não existe (a tela Shopping não é acessível).

## Interface

- **Tela de referência**: `docs/ui/mocks/mobile_shopping_list.png` e `mobile_dashboard.png` (celular, 360 px), `shopping_list.png` e `purchases.png` como base de conteúdo. O mock é referência visual, não requisito de conteúdo (ex.: progresso "3 de 8", lista da semana e "Apagar" por deslize não entram).
- **Ações principais**: trocar de área pela barra inferior; marcar, adicionar e remover item da lista; "Read receipt"; registrar compra.
- **Estados**: carregando, vazio e erro continuam como estão e distintos; o item concluído tem texto além do risco.
- **Celular**: a partir de 360 px, uma coluna, alvos de toque de pelo menos 44 px, sem rolagem horizontal. Acima de 720 px, nada muda.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Até 720 px de largura, a navegação principal DEVE ser uma barra inferior com os destinos disponíveis (Family, Shopping, Pantry, Markets), cada um com rótulo de texto, ícone, `aria-current` na área atual e altura de toque de pelo menos 44 px. Acima de 720 px, o shell da 006 permanece.
- **FR-002**: A barra superior no celular DEVE mostrar só a marca e o menu da conta.
- **FR-003**: Os itens da lista de compras DEVEM ser cartões de uma coluna, com controle de status de pelo menos 44 px que muda o status com um toque.
- **FR-004**: A remoção de item da lista DEVE ficar num menu do item, sem botão visível por linha, com o mesmo efeito de hoje. O item concluído DEVE mostrar o nome riscado e o texto "Completed".
- **FR-005**: Na tela Shopping, o celular DEVE ter o botão flutuante "Read receipt", acima da barra inferior, que leva à entrada do cupom da 017, a deixa visível e move o foco para o título dela. O botão NÃO DEVE aparecer com a revisão do cupom aberta.
- **FR-006**: O formulário de registro de compra DEVE ser de uma coluna, com cada item da compra num cartão, e "Purchases" DEVE ser uma lista de cartões, sem alterar campos, textos de rótulo, validações ou resultados.
- **FR-007**: Nenhuma das telas (Family, Shopping, Pantry, Markets, incluindo a revisão do cupom) DEVE ter rolagem horizontal a 360 px.
- **FR-008**: A barra inferior e o botão flutuante NÃO DEVEM cobrir conteúdo nem a confirmação fixa da revisão do cupom. Na tela Shopping o espaço inferior inclui o botão flutuante.
- **FR-009**: A feature NÃO DEVE alterar backend, contrato de API, schema, regra de lista ou de compra, nem acrescentar dependência.

### Key Entities

Nenhuma. Feature só de apresentação.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A 360 px, `document.documentElement.scrollWidth <= innerWidth` em Family, Shopping (com lista, revisão de cupom e compras registradas), Pantry e Markets.
- **SC-002**: Todo controle interativo de navegação, status do item, menu do item, "Add to list", "Read receipt" e confirmação do cupom tem pelo menos 44 px de altura e largura medidas no teste.
- **SC-003**: A suíte Playwright existente passa. Dois testes de celular (`store-list.spec.ts` e `federated-auth.spec.ts`, 390 px) dependem do botão "Navigation menu" e do subitem "Family members", que a barra inferior oculta; eles são reescritos para a barra inferior, mantendo o que verificam (troca de área ao topo, acesso aos membros da família). Os demais passam sem alteração.
- **SC-004**: A troca de área, a mudança de status de item e a abertura da entrada do cupom exigem um toque cada.

## Assumptions

- As Features 006, 012, 014 e 017 estão em `develop`. A 020 (edição de compra) e a 025 (ciclo da lista) são posteriores e não são consideradas.
- O navegador do celular suporta `:has()` e `env(safe-area-inset-bottom)` (versões atuais de Chrome e Safari).
- O breakpoint de 720 px de `App.css` é o limite do "celular" para esta feature.
