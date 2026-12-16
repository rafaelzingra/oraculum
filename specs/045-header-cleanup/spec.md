# Feature Specification: Header Cleanup

**Feature Branch**: `spec/045-header-cleanup`

**Created**: 2026-12-15

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 045 do Product Vision: tirar do cabeçalho e do menu o que não faz nada, fazer o logo levar à home, trocar o botão do usuário por um avatar com "Sair" e recolher as compras do histórico.

## Contexto e Limites

O cabeçalho tem uma busca global desativada, o menu tem um botão Settings desativado, o logo não é clicável, o botão do usuário mostra o e-mail e só oferece "Expire cookie", e o histórico de compras (020) abre todos os itens de todas as compras. Esta feature limpa isso. Fora de escopo, como no Product Vision: tela de configurações, foto enviada pela pessoa, trocar de conta sem sair, sino de notificações (047), tema (046) e busca dentro das telas (039 continua valendo). Sem mudança de API ou de banco.

### Decisões de Escopo (Grill)

- **Avatar com iniciais**, sem foto da conta Google (Q1).
- **Menu do avatar** mostra o e-mail (a conta não tem nome) e "Sair" (Q2).
- **Logo** leva ao Dashboard, ou à Família quando ainda não há família (Q3).
- **Compras** começam recolhidas, em toda carga e página; editar abre a compra (Q4).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cabeçalho e menu sem elementos mortos (Priority: P1)

Como pessoa da família, quero ver só o que funciona.

**Independent Test**: Com respostas simuladas, abrir o app a 360 px e a 1280 px e conferir cabeçalho e menu.

**Acceptance Scenarios**:

1. **Given** o app logado, **Then** não existe campo de busca global no cabeçalho nem botão Settings no menu.
2. **Given** qualquer tela, **When** toco no logo Oraculum (menu lateral no desktop, cabeçalho no celular), **Then** vou para o Dashboard.
3. **Given** uma conta sem família, **When** toco no logo, **Then** vou para a Família (o Dashboard não está disponível sem família).
4. **Given** o seletor de idioma (044) e o sino desativado, **Then** continuam no cabeçalho, sem rolagem horizontal a 360 px.

### User Story 2 - Avatar e Sair (Priority: P1)

Como pessoa da família, quero um avatar discreto e um "Sair" claro.

**Acceptance Scenarios**:

1. **Given** o cabeçalho, **Then** o botão do usuário é um círculo com a inicial do e-mail, sem o e-mail ao lado, com nome acessível que inclui o e-mail.
2. **Given** o avatar, **When** toco nele, **Then** abre um menu com o e-mail da pessoa e a ação "Sair"; toque fora ou Esc fecha.
3. **Given** o menu aberto, **When** toco em "Sair", **Then** a sessão é encerrada e volto para a tela de login, sem dados da conta anterior na tela e sem nenhum aviso; só uma falha ao sair mostra mensagem.
4. **Given** falha ao encerrar a sessão, **Then** um aviso informa o erro e a pessoa continua logada.
5. **Given** o menu, **Then** não existe mais "Expire cookie" em nenhum idioma.

### User Story 3 - Histórico de compras recolhido (Priority: P2)

Como pessoa da família, quero ver a lista de compras sem ela ocupar a tela toda.

**Acceptance Scenarios**:

1. **Given** o histórico, **Then** cada compra mostra só data, estabelecimento e total, com os itens ocultos.
2. **Given** uma compra recolhida, **When** toco nela, **Then** abre os itens e as ações Editar e Excluir (020); tocar de novo recolhe.
3. **Given** mudança de página ou recarga, **Then** as compras voltam recolhidas; uma compra nova entra recolhida e as já abertas seguem como estavam.
4. **Given** uma compra em edição ou com confirmação de exclusão, **Then** ela fica aberta até a ação terminar ou ser cancelada.

### Edge Cases

- E-mail vazio ou ausente: avatar mostra o ícone de usuário atual.
- Histórico vazio ou em carregamento: sem mudança.
- Várias compras podem estar abertas ao mesmo tempo.

## Interface

- **Tela de referência**: sem mock; segue `docs/ui-guidelines.md`.
- **Estados**: menu do avatar fechado e aberto; compra recolhida e aberta; erro ao sair.
- **Celular** (021): a partir de 360 px, alvos de 44 px, sem rolagem horizontal; sem a linha de busca, o cabeçalho fica mais baixo.
- **Textos**: novos nos dois idiomas (044).
- **PR**: prints de celular do cabeçalho, do menu do avatar aberto e do histórico recolhido.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O cabeçalho NÃO DEVE ter busca global e o menu NÃO DEVE ter botão Settings.
- **FR-002**: O logo (menu lateral e cabeçalho) DEVE ser um link para a home, conforme Q3.
- **FR-003**: O botão do usuário DEVE ser um avatar redondo com iniciais, abrindo um menu com o e-mail e "Sair".
- **FR-004**: "Sair" DEVE encerrar a sessão e voltar ao login; "Expire cookie" DEVE deixar de existir.
- **FR-005**: Cada compra do histórico DEVE aparecer recolhida (data, estabelecimento, total) e abrir por toque, com editar e excluir dentro.
- **FR-006**: NÃO DEVE haver tela de configurações, foto da pessoa nem mudança de contrato de API.

### Key Entities

Nenhuma nova.

## Success Criteria *(mandatory)*

- **SC-001**: Playwright confirma que busca e Settings não existem e que o logo leva à home nos dois layouts.
- **SC-002**: Playwright confirma avatar sem e-mail visível, menu com e-mail e "Sair", e retorno ao login.
- **SC-003**: Playwright confirma compras recolhidas, abrir/recolher, e editar/excluir dentro da compra aberta.
- **SC-004**: 360 px nos dois idiomas sem rolagem horizontal, alvos de 44 px.

## Assumptions

- A 020, a 031 e a 044 estão em `develop`; `POST /auth/expire-cookie` já encerra a sessão.
