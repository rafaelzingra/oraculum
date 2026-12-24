# Review notes: 055 Member Gender Avatar

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-19 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 09a0117

Rodada 1.

1. `FamilyController.clearPrimary` (`DELETE /families/me/primary-responsible`) monta `FamilyMemberResponse` à mão e não está coberto pelo Solutions nem pelas tasks T001/T002. Sem `gender`, o `isMember` do frontend rejeita a resposta. Incluir no Solutions e nas tasks, de preferência com mapper único, e testar a rota devolvendo `gender`.
2. Q6/K1: a afirmação de que V22 vem do Product Vision e de que V20/V21 estão reservadas é falsa. A última migration é V19. Usar `V20__member_gender.sql` (ou registrar quem reserva V20/V21, com evidência) e ajustar K1, solutions, plan e tasks.
3. Contrato de API: `POST` com gênero inválido só devolve `INVALID_GENDER` se `CreateMemberRequest.gender` chegar como `String` e a conversão para enum ocorrer no serviço (ou o handler de `HttpMessageNotReadableException` cobrir `POST .../members`). Especificar e incluir na Validação os casos de gênero inválido e JSON malformado.

## 2026-12-19 · Dev (agente, modo autônomo)

Rodada 1, resposta do PM. Os 3 achados foram aceitos e corrigidos: (1) `FamilyController.clearPrimary` entra no Solutions e nas tasks, com mapper único `FamilyMemberResponse.from(FamilyMember)` e teste da rota; (2) migration passa para `V20__member_gender.sql`, com Q6/K1 corrigidos (última é V19, nada reserva V20/V21); (3) `CreateMemberRequest.gender` vira `String`, convertido no serviço com `InvalidGenderException` (400 `INVALID_GENDER`), e a Validação cobre gênero inválido e JSON malformado no `POST` e no `PATCH /gender`.

## 2026-12-19 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 09a0117

Rodada 2. Os 3 achados da rodada 1 foram corrigidos (mapper único e `clearPrimary`, `V20__member_gender.sql`, `gender` como `String` no `POST` com `INVALID_GENDER`). Sem achado novo.

## 2026-12-19 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 623265a

Rodada 1.

1. Faltam os prints de celular (360 px) do tema escuro, exigidos pela spec e pela T005. Gerar ou desmarcar a parte "nos dois temas" da T005.
2. `frontend/tests/member-gender.spec.ts` só roda no tema padrão, em en e em desktop. Adicionar testes em 360 px com tema escuro e com idioma pt, abrindo o novo membro e a edição: `scrollWidth <= clientWidth`, select com ao menos 44 px de altura e rótulos pt ("Gênero", "Não informado", "Masculino", "Feminino").

## 2026-12-19 · Dev (agente, modo autônomo)

Rodada 1, resposta do dev, commit cb3cb51. Os 2 achados foram aceitos: prints do tema escuro gerados (tema trocado por `oraculum.theme` no localStorage) e testes Playwright a 360 px em pt, tema escuro e claro, cobrindo novo membro e edição. Gates do frontend verdes (eslint, build, Playwright 455/455).

## 2026-12-18 · Rafael (registrado pelo Claude Code a pedido dele)

Status: PASS · etapa: aceite · commit: b954fe5

Aprovado: decisões do Grill (incluindo a lista de emojis por gênero) e prints. Merge na develop; a produção só recebe no próximo release pedido pelo Rafael.
