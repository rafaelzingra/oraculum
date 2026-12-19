# Feature Specification: Production Security Review

**Feature Branch**: `spec/056-production-security-review`

**Created**: 2026-12-19

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 056 do Product Vision: verificar a segurança do app público e do repositório público, registrar os achados e corrigir os críticos e altos.

## Contexto e Limites

O app está no ar num endereço público e o repositório é público, e ninguém verificou na prática se dá para ver ou mudar dados de outra família, entrar sem login, abusar de endpoint público ou achar segredo exposto. Esta feature produz `specs/056-production-security-review/security-review.md` e corrige, no mesmo PR, só os achados críticos e altos, cada um com teste que reproduz o problema. Médios e baixos ficam listados; o Rafael decide se viram features.

Fora de escopo, como no Product Vision: pentest ou ferramenta paga; AWS WAF, Shield Advanced ou serviço acima de R$ 5 por mês; teste de carga ou negação de serviço contra a produção; bug bounty. Sem tela nova. Sem mudança de produto: correções não alteram fluxos legítimos, com uma exceção aceita pelo Rafael (2026-12-18): a correção do F-03 apaga a senha de uma conta quando o Google verificado do mesmo e-mail se vincula a ela, e essa pessoa passa a entrar só pelo Google.

### Decisões de Escopo (Grill)

- Produção só recebe sondagem não destrutiva e sem autenticação; o que exige duas famílias roda local (Q1). Ferramentas gratuitas definidas na Q2. Correção só de crítico e alto (Q3).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Revisão registrada (Priority: P1)

Como dono do app, quero um relatório dos riscos reais para decidir o que corrigir.

**Independent Test**: Ler `security-review.md` e reproduzir um achado pelos passos escritos.

**Acceptance Scenarios**:

1. **Given** a revisão concluída, **Then** `security-review.md` cobre cada item da lista de cobertura abaixo, mesmo quando o resultado é "sem achado" (com a evidência: comando ou teste).
2. **Given** um achado, **Then** ele traz severidade (crítico, alto, médio, baixo), local (arquivo ou recurso), como reproduzir e estado (corrigido no PR, aberto).
3. **Given** um item que não pôde ser verificado em produção, **Then** o documento diz o motivo e como foi verificado no lugar (código, Terraform ou ambiente local).

### User Story 2 - Críticos e altos corrigidos (Priority: P1)

Como família, quero que ninguém de fora veja nem mude meus dados.

**Acceptance Scenarios**:

1. **Given** um achado crítico ou alto, **Then** o PR o corrige e traz um teste que falha sem a correção e passa com ela.
2. **Given** a correção, **Then** nenhum fluxo legítimo muda (suítes do backend e do Playwright continuam verdes).
3. **Given** um achado médio ou baixo, **Then** ele só é documentado, com sugestão de correção.

### Cobertura mínima (Product Vision)

1. Isolamento entre famílias em todos os endpoints (ids trocados na URL e no corpo).
2. Endpoints públicos (`/auth/**`, convite, callback do calendário) e o que aceitam.
3. `ALLOWED_EMAILS` em todos os caminhos de cadastro e login (senha, federado, convite).
4. Cookie da sessão, JWT e logout.
5. Limite de tentativas.
6. Security headers e CORS no CloudFront.
7. Acesso direto à Function URL sem o CloudFront.
8. Segredos no bundle do frontend, no repositório (histórico incluso) e nos logs.
9. Dados pessoais nos logs.
10. IAM, buckets S3 e parâmetros SSM do Terraform.
11. Dependências com CVE conhecida (backend e frontend).

## Requirements *(mandatory)*

- **FR-001**: `security-review.md` existe e cobre os 11 itens, com a data e a versão (commit) revisada.
- **FR-002**: Toda sondagem em produção é somente leitura ou rejeitada pelo app, sem criar, alterar ou apagar dado real, e sem volume que pareça carga (limites no Solutions). Única exceção aceita: linhas efêmeras de `login_attempt` (apagadas após 15 min) da rajada com e-mail inexistente.
- **FR-003**: Todo endpoint autenticado tem teste automatizado de isolamento entre duas famílias, rodando no CI.
- **FR-004**: Achado crítico ou alto tem correção e teste de regressão no PR; achado médio ou baixo não é corrigido aqui.
- **FR-005**: Nenhuma ferramenta, serviço ou dependência paga; custo extra da AWS zero.
- **FR-006**: O documento não publica segredo, token ou dado pessoal (o repositório é público): achado de segredo descreve o local sem repetir o valor, e o segredo exposto é rotacionado pelo Rafael (vira item "Precisa de você").

## Success Criteria

- **SC-001**: Os 11 itens têm veredito com evidência no documento.
- **SC-002**: Zero achado crítico ou alto aberto ao fim do PR.
- **SC-003**: Todo endpoint autenticado mapeado nos controllers está na lista de casos do teste de isolamento ou na lista de exclusão explícita (com motivo por item, repetida no `security-review.md`); o teste de cobertura falha se existir endpoint fora das duas listas.

## Interface

Sem tela nova (Product Vision).

## Questões Resolvidas

Ver [grill.md](grill.md).
