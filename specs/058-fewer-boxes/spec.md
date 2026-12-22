# Feature Specification: Fewer Boxes

**Feature Branch**: `spec/058-fewer-boxes`

**Created**: 2026-12-21

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 058 do Product Vision: menos cartões na lista de compras, no Dashboard e nos avisos.

## Contexto e Limites

No celular o app tem quadrados demais: um cartão por item da lista, quatro cartões de resumo empilhados, eventos repetidos no Dashboard e avisos em cartões coloridos. Esta feature troca isso por linhas e uma grade compacta. Escopo e fora de escopo são os do Product Vision; regras da lista (021, 025, 027), das datas (029, 030) e do calendário (028) não mudam.

### Decisões de Escopo (Grill)

- Sem tooltip (Q1); item fixo sem sinal na linha, só no menu (Q2).
- Check à direita (Q3); tocar no nome abre o menu e não marca o item (Q4).
- Uma bolinha para todos os tipos de aviso, só a cor muda (Q5).
- "Mais adiante" vai do 4º ao 30º dia; o cartão de eventos continua contando 7 dias (Q6).
- A linha mostra só o nome, mesmo com produtos homônimos (Q7).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Lista de compras em linhas (Priority: P1)

Como pessoa no mercado, quero ver muitos nomes de uma vez e marcar cada um com um toque.

**Independent Test**: Com vários itens a 360 px, marcar, desmarcar, fixar e remover.

**Acceptance Scenarios**:

1. **Given** itens na lista, **Then** cada um é uma linha sem cartão, borda nem fundo próprio, separada das outras no máximo por uma linha fina, só com o nome e, à direita, um check; sem categoria, unidade, emoji, nome do grupo nem selo de fixo.
2. **Given** um item necessário, **When** toco no check, **Then** ele fica riscado e vai para o grupo recolhido de comprados; tocar no check de um comprado devolve o item à lista.
3. **Given** o celular, **When** deslizo a linha para o lado ou toco no nome, **Then** abrem "fixar" (ou "remover marca de fixo") e "remover"; o item não muda de estado.
4. **Given** mouse ou teclado, **When** aciono o nome, **Then** abre o mesmo menu; Esc fecha e devolve o foco ao nome; só um menu fica aberto.
5. **Given** sugestões, **Then** cada uma é uma linha com o nome e duas ações pequenas (manter e remover), sem categoria, unidade, motivo nem caixa em volta.
6. **Given** o campo de adicionar item, **Then** as opções mostram só o nome do produto.
7. **Given** a lista, **Then** barra de progresso, mensagem de tudo comprado, "Finalizar compras" e grupo recolhido funcionam como antes.

### User Story 2 - Avisos em linha (Priority: P1)

Como pessoa da família, quero avisos que informem sem ocupar a tela.

**Independent Test**: Abrir "Registrar compra" sem produto nem mercado.

**Acceptance Scenarios**:

1. **Given** qualquer aviso do app, **Then** é texto em fonte menor que a do conteúdo, com uma bolinha na frente, sem fundo nem borda.
2. **Given** o tipo do aviso, **Then** texto e bolinha são vermelhos (erro), laranja (alerta), verdes (sucesso) ou neutros (informação e carregando).
3. **Given** "Registrar compra" sem produto nem mercado, **Then** os dois avisos são duas linhas seguidas logo abaixo do título.

### User Story 3 - Resumo em grade no celular (Priority: P1)

Como pessoa da família, quero ver o resumo e o dia sem rolar.

**Acceptance Scenarios**:

1. **Given** um celular, **Then** os quatro cartões ficam em 2 por 2 (eventos e itens na lista; acabando e gastos do mês), compactos, com o mesmo conteúdo.
2. **Given** o desktop, **Then** os cartões ficam como antes.
3. **Given** um cartão carregando, em erro ou sem Google Agenda, **Then** o texto e "Tentar de novo" cabem no cartão sem rolagem horizontal.

### User Story 4 - Hoje e próximos eventos sem repetição (Priority: P2)

Como pessoa da família, quero separar o que é hoje do que vem depois.

**Acceptance Scenarios**:

1. **Given** itens de hoje, **Then** a seção "Hoje" mostra só eles; sem itens hoje, a seção não aparece.
2. **Given** o Dashboard, **Then** "Próximos eventos" fica abaixo, com os chips "Próximos 3 dias" (padrão, de amanhã a hoje+3) e "Mais adiante" (de hoje+4 a hoje+30).
3. **Given** compromissos, aniversários, feriados e contas, **Then** as duas seções os mostram em linhas, sem cartão por item, e nenhum item aparece nas duas.
4. **Given** um período sem itens, **Then** há um estado vazio próprio; os chips continuam visíveis.
5. **Given** falha ao ler os compromissos, **Then** "Próximos eventos" mostra o erro com "Tentar de novo" (nunca só o estado vazio); Agenda não conectada ou a reconectar mostra o aviso e os demais itens.

### Edge Cases

- "Hoje" é a data do aparelho; evento de vários dias em andamento aparece só em "Hoje".
- Conta aparece uma vez, na próxima ocorrência; vencendo hoje, só em "Hoje".
- Mais de 20 itens num período: controle de páginas (039).
- Deslizar na vertical rola a página e não abre o menu.
- Nome longo quebra em mais de uma linha sem empurrar o check para fora.
- Erro ao marcar, fixar ou remover: o item continua como o servidor confirmar, com o aviso em linha (como antes).

## Interface

- **Tela de referência**: sem mock; descrição do Product Vision e "Padrões no celular" de `docs/ui-guidelines.md`.
- **Ações principais**: marcar item, abrir menu do item, manter ou remover sugestão, trocar o período.
- **Estados**: os de hoje (vazio, carregando, erro), mais os da US4.
- **Celular**: a partir de 360 px sem rolagem horizontal; alvos de toque de 44 px, inclusive check e chips.
- **Temas e idiomas**: claro e escuro (046), pt e en (044).
- **PR**: prints de celular, nos dois temas e com um "antes" para comparar, da lista com vários itens, com comprados, com sugestões e com o menu aberto pelo deslizar; "Registrar compra" sem produto nem mercado; Dashboard com a grade, com e sem eventos hoje e nos dois filtros.

## Requirements *(mandatory)*

- **FR-001**: A lista e as sugestões usam o formato de linha da US1, em celular e desktop.
- **FR-002**: Fixar e remover ficam num menu por item, aberto por deslizar (toque) ou pelo nome (toque, mouse e teclado).
- **FR-003**: O check e as ações mantêm o nome do produto no nome acessível.
- **FR-004**: Todo `Message` segue a US2 e mantém `role="alert"` (erro) e `role="status"` (demais), com contraste de 4,5:1 nos dois temas. Textos e momentos em que aparecem não mudam.
- **FR-005**: No celular, os cartões de resumo ficam em grade de 2 por 2.
- **FR-006**: "Hoje" e "Próximos eventos" seguem a US4.
- **FR-007**: Textos novos nos dois dicionários.

## Success Criteria *(mandatory)*

- **SC-001**: A 360×740, com 10 itens necessários e sem sugestões, cada linha de nome curto tem no máximo 52 px.
- **SC-002**: A 360×740, a grade tem no máximo 300 px de altura e o título "Hoje" aparece sem rolar, acima da barra inferior, com os quatro cartões carregados.
- **SC-003**: Nenhum item aparece ao mesmo tempo em "Hoje" e em "Próximos eventos".
- **SC-004**: Testes e gates verdes, e os prints da seção Interface no PR.

## Assumptions

- Cartões de outras telas e painéis de página continuam como estão.
