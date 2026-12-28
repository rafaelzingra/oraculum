# Spec: 084 - Bills Below Upcoming

**Branch:** `spec/084-bills-below-upcoming` · **Data:** 2026-12-28 · **Origem:** Feature 084 da visão do produto

## Contexto e limites

No computador (a partir de 1100 px), o "Vem aí" fica na coluna ao lado do mês, mas a lista de contas (057, 066) ocupa a largura toda embaixo do mês, longe dele. Esta feature só muda a posição da lista na tela Calendário. Só front-end (CSS e a estrutura do `FamilyCalendar`); sem API, banco ou infra.

**Fora de escopo:** mudar o que a lista mostra, os textos ou as ações das contas; mudar o "Vem aí", o mês ou a janela do dia; mudar o Painel.

**Decisões:** as do roadmap. A lista continua abrindo recolhida (057). O [Grill](grill.md) resolveu o resto.

## Histórias

### US1 - Contas logo abaixo do "Vem aí" (P1)

Como pessoa da família, quero a lista de contas colada abaixo do "Vem aí", para ver o que vem e o que pagar no mesmo lugar.

1. **Dado** a tela Calendário a partir de 1100 px, **então** "Vem aí" e contas ficam na mesma coluna, ao lado do mês, com a mesma largura, e as contas logo abaixo do "Vem aí".
2. **Dado** um mês mais alto que o "Vem aí", **então** o espaço entre "Vem aí" e contas é o mesmo dos outros painéis da tela, não cresce.
3. **Dado** a lista de contas aberta ou fechada, **então** o tamanho do mês não muda.
4. **Dado** celular ou tela de até 1099 px, **então** a ordem segue: mês, "Vem aí" e contas, uma embaixo da outra.

## Regras

- **R1:** a lista de contas deixa de ocupar a largura toda; no computador ela divide com o "Vem aí" uma coluna única, ao lado do mês.
- **R2:** o espaçamento entre painéis da coluna é o `gap` do `calendar-layout`, sem folga extra.
- **R3:** a altura do mês não depende da coluna ao lado: o mês fica no topo da sua célula e a coluna cresce para baixo.
- **R4:** nomes compridos, botões de editar e excluir, confirmação de exclusão e paginação cabem na coluna de 320 px sem rolagem lateral (quebra de linha e `min-width: 0`), também com texto em 130%.
- **R5:** a ordem no DOM é mês, "Vem aí", contas; o diálogo do dia é fixo e fica fora da coluna. O comportamento de foco do "Vem aí", da lista e do diálogo não muda.

## Interface

- **Referência:** sem protótipo; mesma tela com a lista reposicionada.
- **Ações principais:** as de hoje (abrir/recolher a lista, editar, excluir, paginar).
- **Vazio, carregando e erro:** como hoje.
- **No celular:** 360 px, ordem inalterada. O PR traz prints de antes e depois em 360 px e 1440 px, com a lista recolhida e aberta.

## Como saber que ficou certo

- **C1:** em 1440 px, a lista de contas e o "Vem aí" têm a mesma largura e o mesmo `left`; o topo da lista está a um `gap` do fim do "Vem aí".
- **C2:** em 1440 px, com mês mais alto que a coluna, a distância entre "Vem aí" e contas é igual à do `gap` (não aumenta); abrir a lista não muda a altura do mês.
- **C3:** em 1099 px e 360 px, a ordem vertical é mês, "Vem aí", contas.
- **C4:** em 1100 px, com nome comprido, confirmação de exclusão e paginação, `scrollWidth` da página não excede a largura.
- **C5:** sem dependência nova, sem mudança em backend ou `infra/`; testes existentes da lista e do calendário seguem passando.
