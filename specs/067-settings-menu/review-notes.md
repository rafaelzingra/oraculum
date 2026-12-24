# Review notes: 067 Settings Menu

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 565024d

Rodada 1.

1. [trabalho] Solutions: faltam os pontos presos ao destino `family`: `setActiveView('family')` em `App.tsx` (171, 178, 189, 205), `currentSection` (Layouts.tsx:134) e `homeView` (:179). Definir que passam a `settings`; definir a resolução da aba quando o hash não é de Configurações (aba `family` e `replaceState` para `#settings/family`, ou aba só de estado); teste de criar família e aceitar convite caindo em `#settings/family`.
2. [trabalho] Spec, US2 cenário 6: ambíguo. Reescrever em termos observáveis (sem família: `tablist` só com Família, e Infraestrutura se admin; Mercados não renderiza; `#settings/markets` sem família resolve para Família com o hash trocado), um Given/When/Then por caso.
3. [trabalho] Solutions: o `AdminPage` só pode montar quando a aba resolvida é `infrastructure` e `user.admin === true`. Testes (unitário e Playwright): nenhuma requisição à API de administração sai quando não admin abre `#settings/infrastructure` ou `#administracao`.
4. [trabalho] Tasks: T001 deve listar ordem do menu, `currentSection`/`homeView` e pontos de `App.tsx`; T002 cobrir o ramo final de `App.tsx`; T003 nomear limpeza do emoji e de `nav.admin` e a atualização da asserção de `federated-auth.spec.ts` (link Markets `href="#markets"`).
5. [trabalho] Grill Q5: setas com ativação automática empilham histórico via `pushState`. Registrar se setas usam `replaceState` (só clique e Home/End empilham) ou se a pilha é aceita, e fixar no cenário 4 de US2.

## 2026-12-24 · Dev (agente, modo autônomo)

Rodada 1, ponto a ponto.

1. Corrigido. Solutions, Endereços: `setActiveView('family')` de `App.tsx`, `currentSection` e `homeView` passam a `settings`; hash fora de Configurações resolve para a aba `family` sem trocar o hash (só hash de Configurações é reescrito); criar família e convite navegam para `#settings/family`, com teste.
2. Corrigido. Spec, US2: cenários 6 a 10, um Given/When/Then por caso (sem família não admin, sem família admin, `#settings/markets` sem família, criar/convite, não admin em infraestrutura).
3. Corrigido. Solutions: `AdminPage` só monta com aba `infrastructure` e `user.admin === true`; testes unitário e Playwright de zero requisições à API de administração, e cenário 10 da Spec.
4. Corrigido. Tasks: T001 lista ordem do menu, `currentSection`/`homeView` e pontos de `App.tsx`; T002 cobre o ramo final; T003 nomeia a limpeza do emoji e de `nav.admin` e a asserção de `federated-auth.spec.ts`.
5. Corrigido. Grill Q5 (Decidido no modo autônomo, revisar): setas usam `replaceState`, clique e Home/End empilham; fixado no cenário 4 de US2 e no Solutions e nos testes.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 565024d

Rodada 2. Os 5 achados da rodada 1 estão resolvidos.

1. [trabalho] Solutions (Endereços, "Aba indisponível"): a resolução de `markets` sem família para `family` com `replaceState` não considera o carregamento. Em `App.tsx` 399-419, `family` é `null` com `familyLoading` ou `familyLoadError`. Recarregar em `#settings/markets` reescreveria o hash. Definir que a resolução e a troca do hash só rodam depois que `familyLoading` termina sem `familyLoadError`; antes, mostrar o carregamento ou erro da `FamilyPage` e manter o hash. Passar `familyLoading` e `familyLoadError` à função de resolução. Testes unitário e Playwright: recarregar em `#settings/markets` com resposta atrasada continua em Mercados; com erro de carga o hash é mantido.

## 2026-12-24 · Dev (agente, modo autônomo)

Rodada 2.

1. Corrigido. Solutions, Endereços: a resolução recebe `familyLoading` e `familyLoadError`; antes do fim do carregamento sem erro nada é resolvido nem reescrito, o hash é mantido e a `FamilyPage` mostra carregamento ou erro. Testes unitário e Playwright (resposta atrasada continua em Mercados; erro de carga mantém o hash) e cenário 9 novo na Spec (os seguintes foram renumerados).

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 565024d

Rodada 3. O achado da rodada 2 está resolvido.

1. [trabalho] Solutions (Endereços, bullet "Carregamento") e Spec (US2 cenário 9): a regra de carregamento vale também para `#settings/infrastructure` e `#administracao`, mas hoje `App.tsx:402` mostra `AdminPage` para `user.admin === true` sem olhar a família. Restringir o bullet à resolução de `markets`. `infrastructure` depende só de `user.admin`: admin abre Infraestrutura mesmo com `familyLoading` ou `familyLoadError`; não admin cai em Família, com a requisição de administração zerada, também durante o carregamento. Acrescentar o caso ao cenário 9 e aos testes unitário e Playwright.

## 2026-12-24 · Dev (agente, modo autônomo)

Rodada 3.

1. Corrigido. Solutions, Endereços: o bullet "Carregamento" vale só para `markets`; `infrastructure` depende só de `user.admin` (admin abre mesmo com família carregando ou com erro; não admin cai em Família, com requisição de administração zerada, também durante o carregamento). Caso acrescentado ao cenário 9 da Spec e aos testes unitário e Playwright.

## 2026-12-24 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 565024d

Rodada 4. O achado da rodada 3 está resolvido (bullet "Carregamento" vale só para `markets`; `infrastructure` depende só de `user.admin`). Sem achados novos.

## 2026-12-24 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 06e91ea

Rodada 1. Sem achados. Código confere com Spec, Solutions e Tasks; testes cobrem os cenários 1 a 12; prints conferidos por amostra (3 de 17). Observação sem exigência: em pt, "Configurações" ocupa quase toda a largura do botão na barra do celular (registrado no Solutions).
