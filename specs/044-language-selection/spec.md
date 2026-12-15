# Feature Specification: Language Selection

**Feature Branch**: `spec/044-language-selection`

**Created**: 2026-12-15

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 044 do Product Vision: toda a interface em português e inglês, com seletor PT/EN.

## Contexto e Limites

Hoje a interface mistura idiomas: telas, botões, categorias, feriados e datas em inglês; erros do backend em português. A família fala português. Esta feature faz todo texto da interface existir em PT e EN, com português como padrão, e um seletor que troca na hora e guarda a escolha da pessoa. Fora de escopo, como no Product Vision: traduzir dados digitados ou importados (produtos, mercados, membros, compromissos, descrições do cupom), traduzir o catálogo de receitas (033), outros idiomas, tradução automática, detectar idioma pelo navegador.

### Decisões de Escopo (Grill)

- **Padrão `pt`**, no primeiro acesso e no login; a escolha é de cada pessoa e fica na conta (Q1).
- **Seletor PT | EN** no cabeçalho do app e na tela de login (Q2).
- **Mensagens do backend** chegam no idioma da requisição (Q3); feriados e aniversários também (Q5).
- **Troca imediata**: avisos já exibidos são descartados; formulários e seleções ficam (Q6).
- **Datas, horas e números** seguem o idioma; valores em R$ nos dois (Q7).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Usar o app em português (Priority: P1)

Como pessoa da família, quero ver todo o app em português, sem nada em inglês.

**Independent Test**: Com respostas simuladas, abrir cada tela com o padrão e conferir que não há texto de interface em inglês.

**Acceptance Scenarios**:

1. **Given** primeiro acesso (sem escolha), **Then** a tela de login e o app aparecem em português.
2. **Given** qualquer tela (painel, família, compras, despensa, calendário, receitas, insights, mercados), **Then** títulos, botões, rótulos, estados vazio/carregando/erro e confirmações estão em português.
3. **Given** categorias da 019 e feriados e aniversários da 029, **Then** aparecem em português (ex.: "Dia da Independência", "Aniversário de Ana (8 anos)").
4. **Given** um erro vindo do backend (ex.: login inválido, conexão do calendário), **Then** a mensagem exibida está em português.
5. **Given** datas, horas e números, **Then** seguem o formato brasileiro (ex.: "15/12/2026", "1.234,50"), e valores aparecem como "R$ 1.234,50".

### User Story 2 - Trocar para inglês e guardar (Priority: P1)

Como pessoa da família, quero ler em inglês e que o app lembre.

**Acceptance Scenarios**:

1. **Given** o seletor no cabeçalho, **When** escolho EN, **Then** todo texto fixo, categorias, feriados e mensagens passam para inglês na hora, sem recarregar a página.
2. **Given** formulário preenchido, item selecionado ou mês aberto, **When** troco o idioma, **Then** esses dados e a posição na tela continuam.
3. **Given** a troca, **Then** datas e números passam ao formato do inglês ("12/15/2026", "1,234.50") e valores seguem em "R$ 1,234.50".
4. **Given** a escolha feita, **When** entro de novo, em outro aparelho ou depois de sair, **Then** o app abre no meu idioma; outra pessoa da família mantém o dela.
5. **Given** a tela de login, **When** escolho EN, **Then** o login e seus erros ficam em inglês; depois de entrar, vale o idioma da minha conta.
6. **Given** falha ao gravar a escolha, **Then** o idioma muda na tela e um aviso informa que não foi guardado.

### Edge Cases

- Dados digitados ou importados (nomes de produtos, mercados, membros, compromissos, descrições do cupom) e o catálogo de receitas aparecem como estão nos dois idiomas.
- Aviso ou erro exibido no momento da troca é descartado; erro de carregamento é recarregado.
- Valor inválido ou ausente do idioma no cabeçalho ou no `localStorage`: `pt`. Resposta de `/auth/me` sem `language`: mantém o idioma local; o da conta só vence quando existe.
- Contas existentes passam a `pt` pela migration.

## Interface

- **Tela de referência**: sem mock; seletor "PT | EN" (dois botões em grupo, o ativo marcado com `aria-pressed`) no cabeçalho do app e na tela de login, seguindo `docs/ui-guidelines.md`.
- **Estados**: PT ativo, EN ativo, gravando (sem bloquear a tela), aviso de falha ao gravar.
- **Celular** (021): a partir de 360 px, alvos de 44 px, sem rolagem horizontal nos dois idiomas (textos em inglês e português têm tamanhos diferentes; nenhum botão estoura).
- **PR**: prints de celular de uma tela nos dois idiomas.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Todo texto de interface DEVE existir em `pt` e `en`; o padrão é `pt`.
- **FR-002**: O seletor DEVE trocar o idioma na hora e guardá-lo na conta da pessoa (contrato em [solutions.md](solutions.md)).
- **FR-003**: Mensagens de erro do backend, categorias da 019 e títulos de feriados e aniversários da 029 DEVEM vir no idioma ativo.
- **FR-004**: Datas, horas e números DEVEM seguir o idioma; valores DEVEM continuar em R$.
- **FR-005**: NÃO DEVE haver tradução de dados da família, do catálogo de receitas, outros idiomas, tradução automática nem detecção pelo navegador.
- **FR-006**: A troca NÃO DEVE perder dados de formulário, seleção nem a posição na tela.

### Key Entities

- **Idioma da pessoa**: `pt` ou `en`, atributo da conta (`app_user`); sem entidade nova.

## Success Criteria *(mandatory)*

- **SC-001**: Em cada tela, com o padrão, nenhum texto de interface em inglês (testes Playwright por tela).
- **SC-002**: Trocar para EN muda a tela sem recarregar e sem perder formulário ou seleção (Playwright).
- **SC-003**: A escolha persiste entre sessões e é independente por pessoa (teste de backend e Playwright).
- **SC-004**: Erro do backend chega em `pt` por padrão e em `en` com `Accept-Language: en` (teste de backend).
- **SC-005**: Todo texto de interface tem chave nos dois dicionários (o build falha se faltar) e não restam textos fixos fora deles (verificação do Solutions).
- **SC-006**: Os dois idiomas rodam a 360 px sem rolagem horizontal, com alvos de 44 px.

## Assumptions

- As migrations (022) estão em uso e `app_user` existe.
- A 019, a 029 e as telas atuais estão em `develop`.
