# Feature Specification: Real Logout

**Feature Branch**: `spec/051-real-logout`

**Created**: 2026-12-16

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 051 do Product Vision: "Sair" invalida a sessão no servidor e a próxima entrada com Google deixa escolher a conta.

## Contexto e Limites

Hoje "Sair" (045) só apaga o cookie no navegador. O token segue válido até 4 horas e, na próxima entrada, o Google reaproveita a mesma conta. Fora de escopo, como no Product Vision: "sair de todos os aparelhos", lista de sessões ativas, refresh token e sair da conta Google em si.

### Decisões de Escopo (Grill)

- **Invalidação por sessão**, guardada no banco (PostgreSQL), valendo em qualquer instância do backend (Q1).
- **Vale para os dois logins**, Google e e-mail com senha (Q2).
- **Sessões já abertas antes desta versão** pedem nova entrada uma vez (Q3).
- **Escolha de conta** no Google a cada entrada (Q4).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sair invalida a sessão (Priority: P1)

Como pessoa da família, quero que "Sair" encerre a sessão de verdade, para que uma cópia do meu token não entre mais.

**Independent Test**: Entrar, guardar o valor do cookie, sair e repetir uma chamada autenticada com o cookie guardado.

**Acceptance Scenarios**:

1. **Given** uma sessão ativa, **When** toco em "Sair", **Then** volto à tela de login e o cookie é apagado.
2. **Given** o token da sessão encerrada, **When** ele é enviado ao backend antes de expirar, **Then** é recusado como sessão inválida, em qualquer instância.
3. **Given** duas sessões da mesma pessoa (dois aparelhos), **When** saio em uma, **Then** a outra continua válida.
4. **Given** que o servidor falhou ao encerrar a sessão, **When** toco em "Sair", **Then** continuo dentro e vejo "Não foi possível sair." (a sessão não é dada como encerrada sem estar).
5. **Given** um token já expirado, ausente ou inválido, **When** toco em "Sair", **Then** o cookie é apagado e volto ao login sem erro.

### User Story 2 - Entrar de novo escolhendo a conta (Priority: P1)

Como pessoa da família, quero escolher a conta ao entrar com o Google depois de sair.

**Acceptance Scenarios**:

1. **Given** que saí, **When** toco em entrar com Google, **Then** o Google pede a escolha de conta em vez de entrar direto.
2. **Given** que saí, **When** entro com e-mail e senha ou com outra conta, **Then** a nova sessão funciona normalmente.

### User Story 3 - Dados somem da memória (Priority: P2)

Como pessoa da família, quero que, ao sair, nada da minha família fique na tela de quem usar o aparelho depois.

**Acceptance Scenarios**:

1. **Given** que saí, **Then** família, membros, avisos e demais dados carregados deixam de existir na memória do frontend.
2. **Given** que outra pessoa entrou em seguida no mesmo aparelho, **Then** ela vê só os próprios dados, sem resquício dos anteriores.

### Edge Cases

- Duplo toque em "Sair": a segunda chamada é inofensiva (idempotente).
- Sessão encerrada em outro aparelho (token recusado): o app se comporta como hoje com sessão expirada, sem tratamento novo; a próxima chamada responde 401 e a tela mostra a mensagem de sessão desconhecida (`app.state_unknown_sign_in`) (Q11).
- Falha do banco ao validar um token: a requisição é tratada como não autenticada (fecha por segurança).

## Interface

- **Tela de referência**: sem tela nova; o botão "Sair" do menu do avatar (045) mantém a aparência.
- **Estados**: erro "Não foi possível sair." (texto já existe nos dois idiomas, 044). Sem estado "saindo": o duplo toque é coberto pela idempotência do backend (Q12).
- **Celular** (021): sem mudança de layout.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Cada token de sessão DEVE ter um identificador próprio, e "Sair" DEVE registrar esse identificador como encerrado no banco até a expiração do token.
- **FR-002**: O backend DEVE recusar token cujo identificador esteja encerrado ou ausente, em qualquer instância.
- **FR-003**: "Sair" DEVE funcionar para sessões de e-mail e de Google e NÃO DEVE afetar outras sessões da mesma pessoa.
- **FR-004**: Se o encerramento não for gravado, o app DEVE manter a pessoa dentro e mostrar o erro.
- **FR-005**: A entrada com Google DEVE pedir a escolha de conta.
- **FR-006**: Ao sair, o frontend DEVE descartar todo o estado em memória da pessoa e da família.
- **FR-007**: NÃO DEVE haver "sair de todos os aparelhos", lista de sessões, refresh token nem logout da conta Google.

### Key Entities

- **Sessão encerrada**: identificador do token e instante em que ele expiraria (Solutions).

## Success Criteria *(mandatory)*

- **SC-001**: Teste de integração confirma que o token usado antes de "Sair" é recusado depois, e que outra sessão da mesma pessoa continua válida.
- **SC-002**: Teste confirma token sem identificador recusado e "Sair" com cookie inválido ou ausente respondendo 204.
- **SC-003**: Teste confirma o parâmetro de escolha de conta na URL de início do Google.
- **SC-004**: Playwright confirma o fluxo sair, login e ausência de dados da pessoa anterior.

## Assumptions

- 005 e 045 estão em `develop`; login local e Google emitem o token por `JwtService.generateToken`.
- O banco está na V17 (047); a migration desta feature é a V18, ou o próximo número livre na implementação.
