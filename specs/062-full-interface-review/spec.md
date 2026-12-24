# Feature Specification: Full Interface Review

**Feature Branch**: `spec/062-full-interface-review`

**Created**: 2026-12-24

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 062 do Product Vision: revisão completa da interface em 360, 768 e 1440 px.

## Contexto e Limites

As telas foram feitas uma a uma, quase sempre conferidas só no celular. Esta feature abre todas, nas três larguras, com dados cheios e vazios, nos dois temas (046) e idiomas (044), e corrige o que estiver fora dos critérios abaixo. Fora de escopo, como no Product Vision: funcionalidade nova; mudar o estilo da 053, cores ou textos; mudar o que cada tela mostra ou as regras de negócio; refazer telas que já passam; celular deitado; app nativo. Correção vai no componente ou estilo compartilhado quando o problema se repete em mais de uma tela.

### Decisões de Escopo (Grill)

- Fixar e remover na lista de compras, com mouse, ficam num botão "⋯" na ponta da linha, que abre o mesmo menu do clique no nome (Q1).
- A tabela abaixo é a lista de trabalho, levantada abrindo as telas (Q2); a feature só termina com todas as linhas em "ok".
- A rolagem horizontal é verificada nas três larguras por um teste único que percorre as telas (Q3); as demais medidas viram asserções de regressão (Solutions, Testes) e o que não for mensurável fica como conferência visual registrada na tabela (Q6).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tabela de achados (Priority: P1)

Como Rafael, quero uma lista objetiva do que está fora do padrão, por tela e largura, para saber o que foi corrigido.

1. **Given** cada tela da lista abaixo, **When** aberta em 360, 768 e 1440 px, com dados cheios (nomes longos, 20+ itens) e vazia, **Then** a tabela registra "ok" ou o problema, e o PR a traz preenchida ao final.
2. **Given** um problema que se repete em mais de uma tela, **Then** a correção está no componente ou no CSS compartilhado, e a tabela cita a mesma causa nas linhas.

### User Story 2 - Sem defeitos de layout (Priority: P1)

Como pessoa da família, quero usar o app no celular, no tablet e no computador sem texto cortado ou controles perdidos.

1. **Given** qualquer tela em qualquer largura, **Then** nada fica cortado, sobreposto, com palavra quebrada no meio ou com rolagem horizontal da página.
2. **Given** 768 ou 1440 px, **Then** o conteúdo principal é o maior elemento, sem coluna vazia nem bloco estreito perdido. Verificação: conferência visual nas capturas, registrada na tabela; o que for mensurável (contêiner principal com pelo menos 60% da largura útil, sem bloco de apoio mais largo que ele) vira asserção.
3. **Given** o computador (acima de 720 px), **Then** botão com rótulo curto ocupa a largura do conteúdo (no máximo o rótulo mais o preenchimento), nunca a do contêiner; campo e linha de texto seguem a largura da coluna. Largura cheia só no celular. Exceção intencional: a linha de alternância "Concluídos (N)" da lista de compras (área de toque inteira, com contador e seta nas pontas).
4. **Given** 360 px, **Then** o último item de cada página pode ser rolado até ficar acima da barra inferior e do botão flutuante.

### User Story 3 - Toda ação tem controle visível (Priority: P1)

1. **Given** a lista de compras com mouse, **Then** cada linha tem um botão "⋯" visível que abre fixar e remover; o clique no nome continua abrindo o mesmo menu (Q1).
2. **Given** cada ação feita só por deslizar ou tocar no celular, **Then** ela existe no computador por um controle visível. O levantamento conferiu os deslizares existentes: a agenda do Calendário (057: evento, conta e data especial) já tem controle visível com mouse (`usePointerFine`); a lista de compras é o único que não tem.
3. **Given** o toque, **Then** o deslizar segue funcionando e o "⋯" tem alvo de 44 px.

## Tabela de levantamento

Levantada em 2026-12-24 abrindo o app (build de produção, Chromium, API simulada) em 360, 768 e 1440 px, em pt e en, com dados cheios (25 produtos de nome longo, 22 compras, 6 membros) e vazios. Medidas por tela e largura: rolagem horizontal, elemento fora da tela, botão com mais de 400 px e mais de 2,5 vezes o rótulo, palavra partida entre linhas, fim da página atrás da barra inferior. Dashboard, sino, avatar, login e convite usaram dados vazios (API devolvendo listas vazias). O tema escuro só muda cores e é conferido nas capturas e nos testes de contraste, não pela medida. A T001 repete a medição com o teste de regressão e completa as capturas.

Legenda: ok = nada fora do padrão medido; B = botão esticado (causa em Solutions, Botões esticados); D = ver nota. Todas as linhas têm rolagem horizontal 0 nas três larguras.

| Tela | 360 | 768 | 1440 |
|---|---|---|---|
| Login | ok | ok | ok |
| Convite | ok | ok | ok |
| Dashboard | ok | B ("Ver calendário"); D1 | B ("Ver calendário"); D1 |
| Compras, menu | ok | ok | ok |
| Compras, lista | ok | ok (alternância intencional) | ok (alternância intencional); L ("⋯") |
| Compras, ler cupom | ok | ok | ok |
| Compras, produtos | ok | B ("Adicionar produto") | B ("Adicionar produto") |
| Compras, compra manual | ok | B ("Adicionar item") | B ("Adicionar item", "Registrar compra", "Cancelar compra") |
| Compras, histórico | ok | ok | ok |
| Despensa | ok | ok | ok |
| Análises | ok | ok | ok |
| Calendário | ok | B ("Tentar de novo") | B ("Tentar de novo") |
| Receitas | ok | ok | ok |
| Configurações, Família | ok | B ("Convidar pessoa") | B ("Convidar pessoa", "Adicionar membro") |
| Configurações, Mercados | ok | ok | B ("Adicionar mercado", "Cancelar mercado") |
| Configurações, Infraestrutura | ok | ok | ok |
| Sino | ok | ok | ok |
| Menu do avatar | ok | ok | ok |

Botões esticados (B), com o seletor do botão e do contêiner que o estica:

| Tela | Botão | Seletor |
|---|---|---|
| Dashboard | Ver calendário | `.dashboard-events > .dashboard-calendar-link` |
| Calendário | Tentar de novo | `.calendar-error > .button` |
| Compras, produtos | Adicionar produto | `.panel-heading > .button` (catálogo) |
| Compras, compra manual | Adicionar item | `#register-purchase .form > .button` |
| Compras, compra manual | Registrar compra, Cancelar compra | `#register-purchase .form-actions > .button` |
| Família | Convidar pessoa | `.family-access .form-actions > .button` |
| Família | Adicionar membro | `#members .form > .button` |
| Mercados | Adicionar mercado, Cancelar mercado | `.store-form .form-actions > .button` (adicionar e editar) |

- **L**: com mouse, fixar e remover só aparecem no clique do nome (US3). O deslizar da agenda do Calendário já tem controle visível.
- **D1**: o relato de palavras partidas ("prod-utos", "event-os") nos cartões do Dashboard a 768 px não se reproduziu com texto de amostra (nenhuma palavra partida de 360 a 1440 px; o cartão mais estreito mede 138 px a 1024 px). A regra `overflow-wrap: anywhere` de `.stat-note` e `.message-text` abaixo de 1024 px permite a quebra no meio da palavra; a correção é preventiva (Solutions) e a T001 repete a medição com dados cheios.
- **Falsos positivos descartados**: o sensor de palavra partida marcou a data da saudação do Dashboard e nomes truncados com `line-clamp` em "Produtos"; o primeiro é quebra normal de linha com vírgula e o segundo é texto cortado de propósito por `line-clamp`.
- **Último item atrás da barra, 360 px**: nenhuma tela com conteúdo escondido nas medidas (a folga atual basta); vira asserção de regressão.

## Interface

- **Tela de referência**: sem mock; segue `docs/ui-guidelines.md` ("Padrões no computador") e o estilo da 053.
- **Estados**: cheio, vazio, carregando e erro; nome longo; tema claro e escuro; pt e en.
- **PR**: a tabela preenchida e prints de antes e depois de cada tela corrigida, na largura em que o problema aparecia.

## Requirements *(mandatory)*

- **FR-001**: Todas as telas listadas são conferidas em 360, 768 e 1440 px, nos dois temas e idiomas, e a tabela termina com todas as linhas em "ok".
- **FR-002**: Os critérios do Product Vision valem em cada tela e largura, com as verificações da US2 (medida onde dá, conferência visual registrada na tabela onde não dá).
- **FR-003**: A lista de compras tem o "⋯" visível para fixar e remover (Solutions, Lista de compras); nenhum outro deslizar fica sem controle visível.
- **FR-004**: O teste de rolagem horizontal cobre as três larguras sem um teste novo por tela (Solutions, Testes).
- **FR-005**: Nenhuma regra de negócio, API, cor ou texto muda; textos novos só para o rótulo acessível do "⋯", em pt e en.

## Success Criteria

- **SC-001**: A tabela do PR não tem linha fora de "ok".
- **SC-002**: Nenhuma tela tem rolagem horizontal da página em 360, 768 e 1440 px.
- **SC-003**: Nenhum botão de rótulo curto da tabela ("Convidar pessoa", "Ver calendário", "Tentar de novo" e os demais B) passa de rótulo mais preenchimento a 768 e 1440 px.
