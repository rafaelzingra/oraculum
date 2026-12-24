# Feature Specification: Settings Menu

**Feature Branch**: `spec/067-settings-menu`

**Created**: 2026-12-24

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 067 do Product Vision: Família, Mercados e Administração saem do menu e viram abas de Configurações.

## Contexto e Limites

O menu tem 8 destinos (9 com o Admin) e três quase não são usados: Família, Mercados e Administração. Passam a ser abas de uma tela nova, Configurações. Menu, nesta ordem: Painel, Compras, Despensa, Calendário, Análises, Receitas, Configurações (a mesma ordem no celular e no menu lateral do computador). Fora de escopo, como no Product Vision: mudar o conteúdo ou as regras das três telas; mover idioma, tema ou "Sair"; configuração nova; mudar quem é admin (052); mudar como a barra do rodapé rola (061). A decisão da 045 de não ter tela de configurações é revogada por pedido do Rafael.

### Decisões de Escopo (Grill)

- Endereços: `#settings/family`, `#settings/markets` e `#settings/infrastructure`; `#settings` abre Família (Q1).
- Os endereços antigos abrem a aba correspondente e são trocados pelo novo sem criar entrada no histórico (Q2).
- Sem família, Configurações mostra só a aba Família (Q3).
- Quem não é admin e abre a aba Infraestrutura cai em Família (Q4).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Menu enxuto (Priority: P1)

Como pessoa da família, quero o menu só com o que uso no dia a dia.

**Acceptance Scenarios**:

1. **Given** uma família, **Then** o menu mostra Painel, Compras, Despensa, Calendário, Análises, Receitas e Configurações, nesta ordem, no celular e no computador, sem Família, Mercados nem Administração, com ou sem admin.
2. **Given** usuário sem família, **Then** Configurações está ativa e os destinos que exigem família seguem indisponíveis, como hoje.
3. **When** abro Configurações, **Then** ela fica marcada como destino atual em qualquer aba.
4. **Given** 360 px, **Then** a barra rola como na 061, com 7 destinos, o atual à vista.

### User Story 2 - Abas de Configurações (Priority: P1)

Como pessoa da família, quero achar Família, Mercados e, se for admin, Infraestrutura em um só lugar.

**Acceptance Scenarios**:

1. **When** abro Configurações, **Then** abre a aba Família, com o que a tela Família mostra hoje (membros, pessoas com acesso, convite).
2. **When** escolho Mercados, **Then** vejo o que a tela Mercados mostra hoje.
3. **Given** admin, **Then** existe a aba Infraestrutura, com o que a Administração mostra hoje. **Given** não admin, **Then** a aba não aparece e abrir o endereço dela cai em Família (a API segue recusando, 052).
4. **Given** qualquer aba, **When** recarrego a página, **Then** a mesma aba é exibida. **When** troco de aba por clique, Home ou End e uso o voltar, **Then** volto à aba anterior; trocas pelas setas substituem a entrada do histórico e não empilham (Q5).
5. **Given** `#family`, `#markets` ou `#administracao`, **Then** abre a aba correspondente.
6. **Given** usuário sem família e não admin, **When** abro Configurações, **Then** o `tablist` tem só a aba Família, com a criação da família ou o convite, como hoje.
7. **Given** usuário sem família e admin, **Then** o `tablist` tem Família e Infraestrutura.
8. **Given** usuário sem família, **When** abro `#settings/markets` ou `#markets`, **Then** a aba Mercados não é renderizada, abre Família e o endereço vira `#settings/family`.
9. **Given** a família ainda carregando ou com erro de carga, **When** abro `#settings/markets`, **Then** vejo o carregamento ou o erro e o endereço não muda; com família carregada, abre Mercados. **Given** admin, **When** abro `#settings/infrastructure` ou `#administracao` com a família carregando ou com erro, **Then** abre Infraestrutura; **Given** não admin, **Then** cai em Família, também durante o carregamento, sem requisição à API de administração.
10. **Given** família criada ou convite aceito, **Then** o endereço fica `#settings/family` e a aba Família aparece.
11. **Given** não admin, **When** abro `#settings/infrastructure` ou `#administracao`, **Then** abre Família, o endereço vira `#settings/family` e nenhuma requisição à API de administração é feita.
12. **Given** as abas, **Then** seguem o padrão acessível de abas (`tablist`, `tab`, `tabpanel`, `aria-selected`, setas, Home e End), têm alvo de 44 px e cabem em 360 px sem rolagem horizontal da página.

### Edge Cases

- Convite aceito ou família criada: segue para a aba Família, como antes.
- Notificações e links internos que apontavam para `#family` ou `#markets` continuam funcionando pelos aliases.
- Idioma en: nomes das abas mais longos quebram em duas linhas, sem cortar a palavra no meio.
- Admin sem família: vê Família (criação) e Infraestrutura; Mercados não aparece sem família.

## Interface

- **Tela de referência**: sem mock; segue `docs/ui-guidelines.md` (Shell) e o estilo da 053.
- **Estados**: cada aba com e sem família; Infraestrutura só para admin; abas em foco por teclado.
- **Temas e idiomas**: claro e escuro (046), pt e en (044).
- **PR**: prints em 360 px e 1440 px, nos dois temas: o menu novo e as três abas, com e sem admin.

## Requirements *(mandatory)*

- **FR-001**: O menu tem os sete destinos na ordem da Spec, nos dois layouts (Solutions, Menu).
- **FR-002**: Configurações tem as abas Família, Mercados e Infraestrutura (esta só para admin), com o conteúdo atual das telas, sem alteração (Solutions, Configurações).
- **FR-003**: Cada aba tem endereço próprio; os antigos viram aliases (Solutions, Endereços).
- **FR-004**: Esconder a aba não é a proteção: a API de administração continua recusando quem não é admin.
- **FR-005**: Textos novos em pt e en (paridade e `no-literal-text` verdes); nenhuma regra de negócio nem API muda.

## Success Criteria

- **SC-001**: O menu em 360 px tem 7 destinos e o primeiro e o último ficam alcançáveis rolando.
- **SC-002**: Os três endereços antigos e os três novos abrem a aba certa ao recarregar.
- **SC-003**: Sem rolagem horizontal da página em 360 e 1440 px, nas três abas.
