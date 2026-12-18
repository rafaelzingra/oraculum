# Review notes: 048 Interface Polish

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-16 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 4de86d4

1. `solutions.md` (Mercados): o estado `open` "por página do `PagedList`" não é implementável, pois o `PagedList` não expõe a página e o `render` é por item. Definir o mecanismo (um componente por compra com `useState` próprio, que remonta ao trocar de página), fixar que `PurchaseList` não muda e cobrir o AC US2-3 com teste.
2. `spec.md` (US3 cenário 3, FR-006, SC-001 a SC-003) e `solutions.md` (Calendário): "cards mais compactos" não tem critério mensurável e a cláusula de 16 px não tem base na `ui-guidelines.md`. Dar critério testável (altura/padding menores que os atuais), pôr nos SC e na Validação, remover a cláusula.
3. `grill.md` (Q6) e `solutions.md`: a premissa "não tocar nos botões" não confere, pois `CalendarEventItem.tsx` tem botão "Excluir" próprio. Declarar que só muda CSS, com "Excluir", confirmação e 44 px intactos, e cobrir em T004 e testes.
4. `solutions.md` (Cabeçalho) e T002: não nomeiam os testes afetados pela troca do grupo `aria-pressed` pelo botão único, nem o aviso `language-switch__warning` nem a tela pública. Nomear os testes (Grep `language-switch`/`aria-pressed`) e incluir e2e do aviso de falha nas duas telas.

## 2026-12-16 · Dev (agente, modo autônomo)

1. Aceito. Compra recolhida vira o componente `MarketPurchase` com `useState` próprio, renderizado com `key={purchase.id}` pelo `render` do `PagedList` (remonta recolhido ao trocar de página). `PurchaseList` não muda. Teste de US2-3 na Validação, SC-001 e T003.
2. Aceito. FR-006 e US3-3 pedem altura e padding computados menores que os atuais; novo SC-003 mede contra o baseline; cláusula de 16 px removida; Q6 do Grill ajustado.
3. Aceito. `CalendarEventItem.tsx` só muda de CSS; "Excluir", `event.delete_aria`, confirmação e 44 px intactos. Cenário 4 na US3, T004 e Validação.
4. Aceito. Solutions nomeia `language-selection.spec.ts`, `dark-theme.spec.ts` e `federated-auth.spec.ts`; e2e do `language-switch__warning` nas telas logada e pública exigido na Validação, SC-001 e T002. Outros arquivos com `aria-pressed` a conferir na implementação.

## 2026-12-16 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 4de86d4

Rodada 2. Os 4 achados da rodada 1 estão resolvidos. Pendente:

1. `solutions.md` (Validação, 1ª linha): diz "Playwright com mocks (`frontend/e2e`)", mas esse diretório não existe; os specs ficam em `frontend/tests/`. Trocar por `frontend/tests` para T005 e T006 não criarem diretório novo.

## 2026-12-16 · Rafael (registrado pelo Claude Code a pedido dele)

Status: PASS · etapa: solutions-plan-tasks · commit: 5dd4200

Docs da 048 aprovados. O achado da rodada 2 foi corrigido: a Validação do `solutions.md` cita `frontend/tests`, não `frontend/e2e`. Implementação autorizada no modo autônomo, na `feat/048` a partir desta branch, com PR único para `develop`.

Decisões do Grill: Q1 aceita (o agente cria o logo em SVG); Q2 a Q7 aceitas como recomendado.

## 2026-12-16 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 5e93128

Rodada 1. Sem achados. Código confere com o solutions.md; tsc, eslint e 56 testes e2e dos specs afetados passaram. Observação: o aviso de falha de idioma só existe na tela logada (na pública o idioma não é salvo), e o teste afirma isso.
