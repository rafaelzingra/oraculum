# Grill: Feature 018 - Family Invitation

**Feature Branch**: `spec/018-family-invitation`

**Status**: Pending decisions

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

## Questões em aberto

- **Q1 - Formato do convite** (Spec FR-002):
  - **A (recomendado)**: só link. Abre direto do aplicativo de mensagens e é o caminho mais curto até a aceitação (SC-001).
  - B: só código para digitar no app.
  - C: link e código curto.
- **Q2 - Validade** (Spec FR-004):
  - **A (recomendado)**: 7 dias. Cobre a outra pessoa abrir no fim de semana, e o risco de vazamento fica limitado por Q3 e pela invalidação (US3).
  - B: 48 horas.
  - C: 24 horas.
- **Q3 - Uso do convite** (Spec FR-006):
  - **A (recomendado)**: uso único. Um link encaminhado por engano não deixa mais ninguém entrar depois da primeira aceitação.
  - B: vários usos dentro da validade.
- **Q4 - Limite de usuários por família** (Spec FR-009):
  - **A (recomendado)**: 2 usuários, como no Problema do Product Vision ("a outra pessoa adulta") e no nome da Fase A ("a dois"). Como remover usuário está fora de escopo, um limite baixo evita acessos que depois não podem ser desfeitos. O limite pode subir em outra feature.
  - B: sem limite.
  - C: outro limite fixo (exemplo: 5).
- **Q5 - Quem tem acesso** (Spec FR-014):
  - **A (recomendado)**: a tela da família lista os usuários com acesso (email da conta), só para leitura. Sem isso, nenhum dos dois consegue confirmar que a aceitação aconteceu nem ver quem enxerga os dados.
  - B: não mostrar.
- **Q6 - Convidado que já criou uma família** (Spec US2-5):
  - **A (recomendado)**: sempre recusar, como a spec define. O produto ainda não está em produção (Feature 024), então hoje ninguém além do Rafael tem família, e o caso não acontece no primeiro uso.
  - B: aceitar quando a família do convidado não tem nenhum dado, descartando essa família. Isso se aproxima da "troca entre famílias" que está fora de escopo, por isso precisa de decisão explícita.
- **Q7 - Conta local** (Spec, Assumptions):
  - **A (recomendado)**: uma sessão local já autenticada também pode aceitar. A autenticação local continua implementada, e isso simplifica os testes.
  - B: exigir login Google na aceitação, mesmo para quem já tem sessão local.

## Riscos

- **K1 - Critical**: Entrada forçada. Alguém pode mandar o próprio convite para uma vítima, que aceita sem perceber e passa a registrar dados numa família alheia. A mitigação é a confirmação explícita com o nome da família (D6), e ela não pode ser pulada nem automatizada no retorno do login.
- **K2 - Critical**: Vazamento do link (encaminhamento, histórico, logs, cabeçalho Referer). O valor do convite não pode ser adivinhado (FR-003), vale por tempo limitado (Q2) e, recomendado, uma vez só (Q3). Solutions decide como ele trafega e é guardado para não aparecer em logs nem no Referer.
- **K3 - Important**: Corrida na aceitação. Duas aceitações simultâneas, ou a mesma pessoa aceitando dois convites, não podem ultrapassar o limite (Q4), usar o convite duas vezes (Q3) nem criar dois vínculos para o mesmo usuário (D2, SC-004).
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

**Pending decisions**: Q1 a Q7. Com as respostas incorporadas à spec e sem novas pendências, Solutions, Plan e Tasks seguem numa só parada de revisão (workflow).
