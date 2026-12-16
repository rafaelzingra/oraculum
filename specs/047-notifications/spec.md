# Feature Specification: Notifications

**Feature Branch**: `spec/047-notifications`

**Created**: 2026-12-16

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 047 do Product Vision: o sino do cabeçalho mostra o número de avisos não lidos e abre a lista de avisos da família.

## Contexto e Limites

O sino do cabeçalho está desativado. A pessoa só descobre compromisso, conta, item novo na lista ou produto acabando abrindo cada tela. Fora de escopo, como no Product Vision: push no celular, e-mail, WhatsApp, SMS, tempo real, escolher tipos de aviso e avisos de outras telas. Os avisos são derivados dos dados existentes; só "lido" e o autor do item da lista são novos.

### Decisões de Escopo (Grill)

- **Lido** é por pessoa, guardado no banco (Q1).
- **Duração**: o aviso vale enquanto a condição vale; lidos ficam esmaecidos (Q2).
- **Sem agrupar**; a sugestão de um produto com estoque baixo não duplica o aviso (Q3).
- **Tocar no aviso** marca como lido e abre a tela; há "Marcar todos como lidos" (Q4).
- **Atualiza** ao abrir o app, ao voltar à aba e ao abrir a lista (Q8).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sino com número e lista (Priority: P1)

Como pessoa da família, quero ver quantos avisos novos tenho e abri-los.

**Independent Test**: Com respostas simuladas, abrir o app a 360 px e a 1280 px e conferir o sino e a lista.

**Acceptance Scenarios**:

1. **Given** avisos não lidos, **Then** o sino mostra o total (9+ acima de 9) e some o número quando é zero.
2. **Given** o sino, **When** toco nele, **Then** abre a lista do mais novo para o mais antigo, com tipo, texto e data; tocar fora ou Esc fecha.
3. **Given** a lista aberta, **When** toco num aviso, **Then** ele vira lido e vou para a tela dele (Solutions, Destinos).
4. **Given** a lista, **When** toco em "Marcar todos como lidos", **Then** o número zera e os avisos ficam esmaecidos.
5. **Given** que nada gera aviso, **Then** a lista mostra o estado vazio.
6. **Given** uma pessoa que leu o aviso em outro aparelho, **Then** ele já aparece como lido.

### User Story 2 - Avisos de datas e contas (Priority: P1)

Como pessoa da família, quero ser lembrada do que vem nos próximos 7 dias.

**Acceptance Scenarios**:

1. **Given** compromisso do calendário da família nos próximos 7 dias (hoje inclusive), **Then** há um aviso com título e dia.
2. **Given** aniversário ou feriado (029) nos próximos 7 dias, **Then** há um aviso.
3. **Given** conta (030) com vencimento nos próximos 7 dias, **Then** há um aviso com nome e dia (mês curto segue a regra do último dia da 030).
4. **Given** o Google Calendar desconectado ou com falha, **Then** só os avisos de compromisso faltam, sem mensagem de erro.
5. **Given** o dia passou, **Then** o aviso some.

### User Story 3 - Avisos de lista e despensa (Priority: P2)

Como pessoa da família, quero saber o que mudou na lista e o que está acabando.

**Acceptance Scenarios**:

1. **Given** outro membro adicionou um item à lista nos últimos 7 dias e ele continua na lista, **Then** há um aviso com o item e quem adicionou; o que a própria pessoa adicionou não avisa a ela.
2. **Given** uma sugestão de compra (027) pendente de um produto sem estoque baixo na despensa, **Then** há um aviso de sugestão.
3. **Given** produto da despensa estimada (026) acabando ou sem estoque, **Then** há um aviso de estoque baixo, e a sugestão do mesmo produto não gera outro aviso.
4. **Given** o item sai da lista, a sugestão é dispensada ou o estoque é reposto, **Then** o aviso some na próxima atualização.
5. **Given** itens que já estavam na lista antes desta feature, **Then** não geram aviso.

### Edge Cases

- Sem família: sem avisos e o sino fica sem número.
- Falha em todas as leituras: estado de erro na lista, com "Tentar de novo"; o número do sino fica oculto.
- Evento de vários dias em curso: um aviso, no dia de hoje.
- Muitos avisos: a lista rola dentro do painel.

## Interface

- **Tela de referência**: sem mock; segue `docs/ui-guidelines.md`.
- **Estados**: sino sem número, com número e com 9+; painel carregando, vazio, erro e com avisos lidos e não lidos.
- **Celular** (021): a partir de 360 px, o painel ocupa a largura da tela, alvos de 44 px, sem rolagem horizontal.
- **Textos**: novos nos dois idiomas (044).
- **PR**: prints de celular do sino com número e da lista aberta.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sino DEVE mostrar o total de avisos não lidos e abrir a lista ao toque.
- **FR-002**: A lista DEVE ser ordenada do mais novo para o mais antigo e cada aviso DEVE levar à sua tela.
- **FR-003**: Os avisos DEVEM ser de: compromisso, aniversário ou feriado e conta nos próximos 7 dias; item adicionado por outro membro; sugestão de compra; estoque baixo.
- **FR-004**: "Lido" DEVE ser por pessoa e valer em todos os aparelhos.
- **FR-005**: A lista DEVE atualizar ao abrir o app, ao voltar à aba e ao abrir o sino.
- **FR-006**: NÃO DEVE haver push, e-mail, mensagem, tempo real, filtro por tipo nem avisos de outras telas.

### Key Entities

- **Aviso**: derivado, não persistido; tem chave estável, tipo, título, data e destino.
- **Leitura**: pessoa e chave do aviso lido (nova).
- **Item da lista**: ganha quem adicionou e quando (Solutions).

## Success Criteria *(mandatory)*

- **SC-001**: Playwright confirma o número do sino, a lista, a navegação e o "lido" persistido.
- **SC-002**: Testes de backend confirmam o autor do item, o "lido" por pessoa e o isolamento entre pessoas.
- **SC-003**: Testes de unidade confirmam janelas de 7 dias, ordem, fusão da sugestão e item próprio sem aviso.
- **SC-004**: 360 px nos dois idiomas sem rolagem horizontal.

## Assumptions

- 025 a 030, 044 e 045 estão em `develop`; o sino do cabeçalho existe, desativado.
- O banco está na V16 (a V16 é da 041, projetos irmãos do Open Food Facts); a migration desta feature é a V17.
