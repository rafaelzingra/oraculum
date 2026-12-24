# Feature Specification: Settings Products Tab

**Feature Branch**: `spec/069-settings-products-tab`

**Created**: 2026-12-24

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 069 do Product Vision: o cadastro de produtos sai do menu de Compras e vira aba de Configurações, e a faixa de abas passa a rolar.

## Contexto e Limites

O cadastro de produtos quase não é usado (os produtos entram pelo cupom, 034 e 035) e disputa espaço com o que se usa no mercado. Em Configurações (067), as abas dividem a largura por igual e uma quarta não cabe em 360 px. Ordem das abas: Família, Produtos, Mercados e Infraestrutura (só admin). Fora de escopo, como no Product Vision: mudar o cadastro, o cartão do produto ou as regras do catálogo; mudar as outras abas; mudar as outras opções de Compras; mudar o menu principal. Revoga, só para Produtos, o menu em grade da 038.

### Decisões de Escopo (Grill)

- Endereço `#settings/products`; `#shopping-list/products` é alias e vira o canônico sem entrada no histórico (Q1).
- Produtos só aparece para quem tem família, como Mercados (Product Vision) (Q2).
- A aba carrega o catálogo sozinha; Compras segue carregando o seu (Q3).
- O menu de Compras fica com 4 opções, em grade 2 por 2 no celular (Q4).
- Textos que mandam a "Produtos" apontam para a aba, em texto, sem link novo (Q5).
- Abas roláveis sem sombra ou seta: a aba cortada na borda é o sinal (Q6).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Produtos em Configurações (Priority: P1)

Como pessoa da família, quero o cadastro de produtos em Configurações, para que Compras tenha só o que uso no mercado.

**Acceptance Scenarios**:

1. **Given** uma família, **When** abro Configurações, **Then** as abas são Família, Produtos, Mercados e, só para admin, Infraestrutura, nesta ordem.
2. **When** abro a aba Produtos, **Then** posso buscar, cadastrar, editar e excluir produtos, com as mesmas regras de hoje.
3. **When** abro `#shopping-list/products`, **Then** abre a aba Produtos e o endereço vira `#settings/products` sem empilhar histórico.
4. **Given** usuário sem família, **When** abro `#settings/products` ou `#shopping-list/products`, **Then** a aba não é renderizada, abre Família e o endereço vira `#settings/family`. Com a família carregando ou com erro de carga, o endereço é mantido e vale o carregamento ou o erro (mesma regra de Mercados, 067).
5. **Given** o menu de Compras, **Then** tem Lista, Ler cupom, Compra manual e Histórico, em 2 por 2 no celular, e não tem Produtos.
6. **Given** os textos que mandavam a "Produtos" dentro de Compras, **Then** dizem que é em Configurações, nos dois idiomas.
7. **Given** a aba Produtos aberta, **When** recarrego, volto ou troco de aba pelo teclado, **Then** valem as mesmas regras de endereço e histórico da 067.
8. **Given** cadastro de produto na compra manual, na lista ou no cupom, **Then** continua onde está e os produtos criados aparecem na aba.

### User Story 2 - Abas roláveis (Priority: P1)

Como pessoa da família, quero que as abas caibam em qualquer largura, para não ter nome espremido.

**Acceptance Scenarios**:

1. **Given** as abas, **Then** cada uma tem a largura do próprio nome, numa linha só, sem quebrar palavra, com alvo de pelo menos 44 px de altura.
2. **Given** abas que não cabem na largura (ex.: 360 px com admin, ou en), **When** passo o dedo na faixa, **Then** ela rola para os lados, e a aba cortada na borda mostra que há mais. A página não rola na horizontal.
3. **When** abro Configurações, troco de aba ou ando pelo teclado (setas, Home, End), **Then** a aba atual fica inteira à vista na faixa.
4. **Given** abas que cabem, **Then** não há rolagem e todas aparecem inteiras.
5. **Then** o padrão acessível da 067 (`tablist`, `tab`, `tabpanel`, setas, Home e End) segue valendo, com o mesmo comportamento de histórico.

### Edge Cases

- Idioma en e nomes longos: a faixa rola; nenhuma palavra quebra.
- Preferência de movimento reduzido: a aba atual entra à vista sem animação.
- Troca de família ou idioma com a aba Produtos aberta: a lista recarrega sem erro velho.
- Admin sem família: abas Família e Infraestrutura.

## Interface

- **Tela de referência**: sem mock; segue `docs/ui-guidelines.md` e o estilo da 053/067.
- **Estados**: abas no começo e no fim da rolagem, com admin; aba Produtos (vazia, cheia, carregando, erro); menu de Compras com quatro opções.
- **Temas e idiomas**: claro e escuro (046), pt e en (044).
- **PR**: prints em 360 px e 1440 px, nos dois temas: as abas no começo e no fim da rolagem, com admin; a aba Produtos; e o menu de Compras com quatro opções.

## Requirements *(mandatory)*

- **FR-001**: Configurações tem a aba Produtos, entre Família e Mercados, só com família, com o catálogo atual sem mudança (Solutions, Aba Produtos).
- **FR-002**: Produtos sai do menu de Compras e do roteamento de Compras; o endereço antigo é alias (Solutions, Endereços e Compras).
- **FR-003**: A faixa de abas rola na horizontal, cada aba com a largura do nome, e a aba atual fica à vista (Solutions, Abas roláveis).
- **FR-004**: Textos que apontam para Produtos dentro de Compras passam a apontar para Configurações, em pt e en (Solutions, Textos).
- **FR-005**: Nenhuma API, regra de catálogo ou regra de família muda; paridade pt/en e `no-literal-text` verdes.

## Success Criteria

- **SC-001**: Em 360 px, com admin, as quatro abas são alcançáveis, sem rolagem horizontal da página e sem palavra quebrada.
- **SC-002**: `#settings/products` e `#shopping-list/products` abrem a aba Produtos ao recarregar.
- **SC-003**: O menu de Compras tem quatro opções, em duas colunas em 360 px.
