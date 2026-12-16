# Feature Specification: Dark Theme

**Feature Branch**: `spec/046-dark-theme`

**Created**: 2026-12-16

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 046 do Product Vision: botão ao lado do sino que alterna entre tema claro e escuro na hora, com a escolha guardada.

## Contexto e Limites

O app só tem tema claro. As cores vivem em `styles/tokens.css`, mas `App.css` ainda tem cores fixas (fundos de aviso, bordas, branco translúcido do cabeçalho). Esta feature cria o tema escuro trocando só cores do frontend. Fora de escopo, como no Product Vision: outros temas, cores personalizadas e troca automática por horário. Fotos de produto (041) não mudam. Sem mudança de API ou de banco.

### Decisões de Escopo (Grill)

- **Escolha guardada no aparelho** (`localStorage`), sem conta nem backend (Q1).
- **Primeiro acesso sempre claro**, sem seguir o tema do sistema (Q2).
- **Botão sol/lua** ao lado do sino, no cabeçalho (Q3).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Alternar o tema na hora (Priority: P1)

Como pessoa da família, quero escurecer a tela à noite sem perder o que estou fazendo.

**Independent Test**: Com respostas simuladas, abrir uma tela com formulário preenchido, alternar o tema e conferir.

**Acceptance Scenarios**:

1. **Given** o app logado, **Then** o botão de tema aparece ao lado do sino, nome acessível pelo estado ("Usar tema escuro" / "Usar tema claro", nos dois idiomas) e `aria-pressed` coerente.
2. **Given** o tema claro, **When** toco no botão, **Then** as cores trocam na hora, sem recarregar, sem mudar de tela e sem perder campos preenchidos ou posição da lista.
3. **Given** o tema escuro, **When** toco de novo, **Then** volta ao claro.
4. **Given** primeiro acesso (nada guardado), **Then** o app abre no tema claro, mesmo com o sistema em modo escuro.

### User Story 2 - Escolha guardada (Priority: P1)

Como pessoa da família, quero que o app lembre meu tema.

**Acceptance Scenarios**:

1. **Given** escolhi o escuro, **When** recarrego ou volto outro dia, **Then** o app abre escuro, sem piscar o claro antes.
2. **Given** a tela de login, **Then** ela segue o tema guardado no aparelho (sem botão de tema nela).
3. **Given** valor guardado inválido, **Then** vale o claro.

### User Story 3 - Todas as telas legíveis no escuro (Priority: P1)

Como pessoa da família, quero que nenhuma tela fique ilegível ou com "manchas" claras.

**Acceptance Scenarios**:

1. **Given** o tema escuro, **Then** todas as telas (Dashboard, Família, Lista, Despensa, Mercado, Compras, Insights, Agenda, Receitas, login), componentes (cartões, campos, botões, avisos, diálogos, calendário, menu do avatar) e estados (vazio, carregando, erro) usam fundo e texto escuros, sem superfície branca.
2. **Given** os dois temas, **Then** texto e ícones informativos têm contraste de pelo menos 4,5:1 (3:1 para texto grande) e o foco continua visível (`docs/ui-guidelines.md`).
3. **Given** fotos de produto (041), **Then** continuam iguais nos dois temas.

### Edge Cases

- `localStorage` indisponível: o tema vale só na sessão, sem erro.
- Troca de idioma (044) e do tema são independentes.
- Cores de status (sucesso, aviso, erro): fundo escuro com texto claro, mantendo o sentido.

## Interface

- **Tela de referência**: sem mock; segue `docs/ui-guidelines.md`.
- **Estados**: botão no tema claro e no escuro; cada tela nos dois temas.
- **Celular** (021): botão de 44 px; a 360 px, nos dois idiomas, cabeçalho sem rolagem horizontal (idioma, tema, sino e avatar).
- **Textos**: novos nos dois idiomas (044).
- **PR**: prints de celular de duas telas (Dashboard e uma com formulário) nos dois temas.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O cabeçalho DEVE ter um botão de tema ao lado do sino, que alterna claro e escuro sem recarregar e sem perder estado da tela.
- **FR-002**: A escolha DEVE ser guardada no aparelho e aplicada antes da primeira pintura; sem escolha, o tema é o claro.
- **FR-003**: Todas as telas, componentes e estados DEVEM usar tokens de cor do tema, sem cor fixa de superfície, texto, borda ou status, com o contraste do `docs/ui-guidelines.md` nos dois temas.
- **FR-004**: Fotos de produto NÃO DEVEM mudar com o tema.
- **FR-006**: O tema claro mantém as cores atuais, sem mudança visual perceptível. Exceção: `--color-secondary` e `--color-input-border` ficam abaixo de 3:1 no claro (contraste de elementos gráficos) e não entram no teste de contraste do claro; ajuste fino de `--color-neutral` para 4,5:1.
- **FR-005**: NÃO DEVE haver terceiro tema, cor personalizada, troca por horário, mudança de API ou de banco.

### Key Entities

Nenhuma nova. A preferência é só `localStorage['oraculum.theme']`.

## Success Criteria *(mandatory)*

- **SC-001**: Playwright confirma alternância na hora com campo preenchido preservado, e persistência após recarga.
- **SC-002**: Playwright confirma primeiro acesso claro mesmo com `prefers-color-scheme: dark`.
- **SC-003**: Teste automatizado calcula o contraste dos pares de tokens dos dois temas (4,5:1) e o Playwright confirma, nas telas principais, que nenhum elemento visível tem fundo claro fixo no tema escuro.
- **SC-004**: 360 px nos dois idiomas e temas sem rolagem horizontal; alvo do botão de 44 px.

## Assumptions

- A 045 está em `develop` (cabeçalho limpo, sino desativado ao lado do idioma).
- A 047 (notificações) habilitará o sino; o botão de tema não depende dela.
