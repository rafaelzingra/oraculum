# Feature Specification: Admin Panel

**Feature Branch**: `spec/052-admin-panel`

**Created**: 2026-12-19

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 052 do Product Vision: painel de controle só para admins, com região, último deploy, disponibilidade, uso da Lambda, custo do mês e acessos ao app.

## Contexto e Limites

Depois do deploy (024), ver como a produção está exige abrir o console da AWS e o GitHub. Esta feature entrega uma tela "Administração" que só aparece para admins e mostra seis blocos de leitura. Admin é quem tem o e-mail na variável `ADMIN_EMAILS` (array JSON, como `ALLOWED_EMAILS`); com a lista vazia, todo usuário logado é admin (fase beta). Só leitura: nada de alerta, ação sobre a infra, painel do Neon, analytics de páginas, administração de usuários ou serviço pago (Product Vision).

### Decisões de Escopo (Grill)

- Último deploy vem da própria Lambda (alias `live`), sem token do GitHub (Q1). Cache de 10 minutos em memória (Q2). Disponibilidade pelas métricas de Function URL do CloudWatch (Q4). Cold starts não entram (Q5). Acessos num registro novo de logins no banco (Q6). Não admin recebe 404 (Q3).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver a saúde da produção (Priority: P1)

Como admin, quero abrir uma tela e ver se a produção está bem e quanto já gastei no mês.

**Independent Test**: Logar com e-mail de `ADMIN_EMAILS`, abrir "Administração" e ver os seis blocos.

**Acceptance Scenarios**:

1. **Given** um admin, **Then** o menu mostra "Administração" e a tela traz os blocos: região da AWS; versão e data do último deploy; disponibilidade (% sem erro em 24 horas e 30 dias); uso da Lambda no mês (invocações, duração média, erros); custo do mês até agora e limite do orçamento; acessos (logins e pessoas distintas por dia, total desde o início).
2. **Given** qualquer bloco, **Then** mostra a hora da última leitura.
3. **Given** que uma fonte falha (CloudWatch, Budgets ou Lambda), **Then** só o bloco dela mostra erro curto e os demais continuam.
4. **Given** nenhuma métrica ainda (sem tráfego), **Then** o bloco mostra "sem dados", não 0% nem erro.

### User Story 2 - Quem não é admin não vê (Priority: P1)

**Acceptance Scenarios**:

1. **Given** um usuário que não é admin, **Then** o menu não mostra "Administração", a rota da tela leva ao início e a API responde 404.
2. **Given** requisição sem login, **Then** a API responde 401 como nos demais endpoints.
3. **Given** `ADMIN_EMAILS` vazio ou ausente, **Then** todo usuário logado é admin.

### User Story 3 - Contar acessos (Priority: P2)

**Acceptance Scenarios**:

1. **Given** um login com sucesso (senha ou Google), **Then** um registro é gravado e o dia passa a contar um login e uma pessoa distinta.
2. **Given** falha de login, **Then** nada é registrado.

## Requirements *(mandatory)*

- **FR-001**: Admin = e-mail (comparado sem espaços e em minúsculas) presente em `ADMIN_EMAILS`, ou qualquer usuário logado quando a lista está vazia. A decisão é feita no backend a cada requisição.
- **FR-002**: Cada bloco é lido de forma independente; a falha de um não derruba o endpoint nem os outros.
- **FR-003**: Leituras da AWS passam por cache de 10 minutos por bloco; abrir a tela repetidas vezes não gera chamadas novas dentro da janela. Custo extra da AWS: zero (Budgets `DescribeBudget` e Lambda `Get*` são grátis; `GetMetricData` fica na ordem de centavos por mês com o cache).
- **FR-004**: O custo vem de `DescribeBudget` do orçamento `oraculum-mensal`: gasto atual e limite. Sem Cost Explorer.
- **FR-005**: Acessos vêm de uma tabela do app preenchida no login. O "total desde o início" conta a partir da data de entrada em produção desta feature (logins anteriores não foram registrados); a tela diz a data do primeiro registro.
- **FR-006**: A região é a da Lambda (`us-east-1`), lida do ambiente da função, não digitada na tela.
- **FR-007**: Nenhum dado pessoal na resposta além de contagens; a API não devolve e-mails nem ids de usuário.
- **FR-008**: A tela segue `docs/ui-guidelines.md`, funciona nos dois temas e nos dois idiomas (pt e en), no celular e no desktop.

## Success Criteria

- **SC-001**: Admin abre a tela e vê os seis blocos com a hora da leitura; o PR traz prints de celular e desktop.
- **SC-002**: Com uma fonte forçada a falhar nos testes, os outros cinco blocos continuam preenchidos.
- **SC-003**: Teste automatizado prova 404 para não admin e 401 sem login.

## Interface

Sem mock. Página nova "Administração" com cards, um por bloco, seguindo `docs/ui-guidelines.md` e o visual da 053; cada card traz título, valor principal, detalhe e "Lido às HH:mm". Item de menu visível só para admin. Estados de carregando e de erro por card. Prints de celular e desktop no PR.

## Questões Resolvidas

Ver [grill.md](grill.md).
