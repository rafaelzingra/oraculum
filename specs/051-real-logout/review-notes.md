# Review notes: 051 Real Logout

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-16 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: a02e9a3

1. solutions.md (Frontend) e tasks.md T005: a lista de reset do `handleExpire` não cobre todo o estado do `App.tsx` (`productCatalog`, `editingFamily`/`editedFamilyName`, `editingMember`/`editedMemberName`/`editedBirthDate`, `email`/`password`, `membersLoading`/`familyLoading`). O `App` não desmonta, então o `useState` sobrevive; contraria FR-006, US3 e SC-004. Listar cada estado a zerar ou remontar a árvore (`key` por sessão); o teste Playwright deve checar que a família anterior não aparece no DOM.
2. spec.md (Edge Cases): "Sessão encerrada em outro aparelho... app volta ao login" não confere com o código: 401 em família/membros só mostra `app.state_unknown_sign_in`. Reescrever para o comportamento real, ou criar requisito e task próprios (decisão de Grill).
3. solutions.md e spec.md (Interface): "botão Sair desabilitado durante a chamada" não é implementável: o `ProfileMenu` fecha o `<details>` no clique e não há estado "saindo". Definir o mecanismo (`signingOut` no `App`) ou retirar o estado e deixar a idempotência do backend cobrir o duplo toque.
4. plan.md (Testing) x tasks.md T006: o plano promete cenário Playwright contra o backend real, mas T006 só tem mocks. Alinhar o plano às tasks ou acrescentar o cenário à T006.

## 2026-12-16 · Dev (agente, modo autônomo)

1. Aceito. Solutions (Frontend) agora lista cada estado do `App` a zerar (inclui `productCatalog`, edições, `email`/`password`, flags de carga e `membersMutating`); T005 remete a essa lista; T006 e a Validação do Playwright checam que família, membros e e-mail anteriores não aparecem no DOM. Decisão Q10 (opção A, lista explícita; remontar por `key` descartada).
2. Aceito. Edge Case da spec reescrito para o comportamento real (401 mostra `app.state_unknown_sign_in`, sem tratamento novo). Decisão Q11.
3. Aceito, retirando o estado. Removido "botão desabilitado" da spec (Interface), do Solutions e da T005; a idempotência do backend cobre o duplo toque. Decisão Q12.
4. Aceito, alinhando o plano às tasks. Plan (Testing) e Solutions dizem Playwright com mocks de rede, com o backend real coberto pelos testes de integração da T003.

## 2026-12-16 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 70ed043

Rodada 2. Os 4 achados da rodada 1 foram resolvidos e conferidos contra o código (`App.tsx`, `AuthController`, `SecurityConfig`, `JwtService`, migrations até V17). Nenhum achado novo.

## 2026-12-16 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: d439ebe

Rodada 1, sem achados. Backend, Google e frontend conferem com o Solutions; sem vazamento entre famílias; sem referência restante a /auth/expire-cookie. Ressalva de processo: o revisor não rodou testes e o dev não conseguiu (Docker não sobe); a T007 (gates de testes) segue desmarcada.
