# Grill: Feature 018 - Family Invitation

**Feature Branch**: `spec/018-family-invitation`

**Status**: Ready for Solutions

**Base da análise**: [spec.md](spec.md) (aprovada), AI Handbook, Workflow, Context Policy, Product Vision (Feature 018, Guardrails, Core Domain, Authentication Strategy), specs das Features 003 e 005, `docs/ui-guidelines.md`, mock `family.png` e o esquema atual de `user_family`.

## Perguntas obrigatórias

- **Dependências reais**: 003 (Family Foundation) e 005 (Google Authentication) estão ✅ Concluídas no Product Vision. O esquema atual já aceita vários usuários por família: `user_family` só exige que cada usuário tenha uma família (`uq_user_family_user`), sem restrição por família. A feature é implementável agora.
- **Insumos externos**: nenhum novo. O cliente Google OIDC já existe desde a 005 (variáveis `GOOGLE_OIDC_*`). Os testes automatizados não dependem de login Google real: a aceitação vale para qualquer sessão autenticada (Spec, Assumptions), então E2E e integração usam contas locais. A validação manual com Google real fica com o Rafael, sem virar critério de conclusão de task.

## Limites Já Documentados

- **D1 - Critical**: Família é o boundary de segurança. Convite inválido ou de outra família não revela dados nem o nome da família (Spec FR-003, FR-010, FR-015, SC-003).
- **D2 - Critical**: Um usuário pertence a uma única família; quem já tem família não aceita convite (Product Vision, Decisões tomadas; Spec FR-007, US2-5).
- **D3 - Important**: Usuário da família não é Membro; aceitar convite não cria nem altera Membros (AI Handbook; Spec FR-013, SC-005).
- **D4 - Important**: Sem papéis: todos os usuários têm as mesmas permissões, inclusive para convidar e invalidar (Product Vision, Fora de escopo; Spec FR-001, FR-011).
- **D5 - Important**: No máximo um convite válido por família; gerar um novo invalida o anterior (Spec FR-005, US3-2).
- **D6 - Important**: A aceitação exige confirmação explícita depois de mostrar o nome da família (Spec FR-007).

## Questões Resolvidas

Rafael escolheu A em todas (Q1 a Q7), incorporadas à spec:

- **Q1 - Formato**: só link (Spec, Decisões de Escopo; FR-002).
- **Q2 - Validade**: 7 dias, com data e hora de expiração exibidas (FR-004).
- **Q3 - Uso**: uso único, inclusive com aceitações concorrentes (FR-006; US2-7).
- **Q4 - Limite**: 2 usuários por família, verificado ao gerar e ao aceitar (FR-009; US1-5, US2-8).
- **Q5 - Quem tem acesso**: a tela da família lista o email de cada conta vinculada, só para leitura (FR-014; US2-9; Interface).
- **Q6 - Convidado com família**: sempre recusado, mesmo com a família vazia (Spec, Decisões de Escopo; US2-5).
- **Q7 - Conta local**: uma sessão local já autenticada pode aceitar; o Google Login é o meio oferecido na tela do convite (Spec, Decisões de Escopo; Edge Cases).

## Riscos

- **K1 - Critical**: Entrada forçada. Alguém pode mandar o próprio convite para uma vítima, que aceita sem perceber e passa a registrar dados numa família alheia. A mitigação é a confirmação explícita com o nome da família (D6), e ela não pode ser pulada nem automatizada no retorno do login.
- **K2 - Critical**: Vazamento do link (encaminhamento, histórico, logs, cabeçalho Referer). O valor do convite não pode ser adivinhado (FR-003), vale por 7 dias (Q2) e uma vez só (Q3). Solutions decide como ele trafega e é guardado para não aparecer em logs nem no Referer.
- **K3 - Important**: Corrida na aceitação. Duas aceitações simultâneas, ou a mesma pessoa aceitando dois convites, não podem ultrapassar 2 usuários (Q4), usar o convite duas vezes (Q3) nem criar dois vínculos para o mesmo usuário (D2, SC-004).
- **K4 - Important**: Retorno do Google Login. O convite precisa sobreviver ao redirecionamento da 005 (FR-012) sem virar um redirecionamento aberto para destino externo.
- **K5 - Important**: Premissa de isolamento. A spec assume que todas as features já filtram dados pela família do usuário, e não pelo usuário que criou o dado. Uma feature que filtre pelo usuário quebraria o SC-002. Solutions confirma isso, e um E2E com dois usuários cobre todas as áreas.
- **K6 - Minor**: Outra família não pode descobrir se um convite existe por diferença de resposta ou de tempo (FR-010, US1-4).

## Itens para Solutions

- Modelo do convite (situação, validade, quem gerou) e geração do valor não adivinhável; armazenamento sem guardar o valor em texto puro (K2).
- Contrato da API: gerar, consultar o ativo, invalidar, abrir o convite (só nome da família) e aceitar. É o único lugar do contrato (handbook).
- Atomicidade da aceitação, com limite de usuários, uso único e vínculo único (K3).
- Preservar o convite através do Google Login, com retorno só para destino interno (K4).
- Verificação, área por área, de que os dados são filtrados por família (K5).
- Testes: integração para geração, invalidação, aceitação concorrente, convite inválido sem vazar a família e isolamento entre famílias. Playwright com viewport de celular para gerar, copiar, abrir, confirmar, desistir e convite inválido, e um E2E com backend real e dois usuários vendo os mesmos dados.

## Recommendation

**Ready for Solutions**

Q1 a Q7 foram decididas pelo Rafael e incorporadas à spec, que não tem mais pontos em aberto.
