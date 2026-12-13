# Review notes: 021 Mobile Experience

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 1e432ea

Rodada 1.

1. **Testes existentes quebram.** Solutions, SC-003 e T001/T004 dizem que a suíte passa sem mudança. Falso para `frontend/tests/store-list.spec.ts:36-40` (clica "Navigation menu" sem condição) e `frontend/tests/federated-auth.spec.ts:122-139` (exige o botão visível e testa o menu por teclado), ambos em 390 px. A feature oculta `.menu-toggle` e o subitem "Family members" no celular. Reconhecer na Spec e no Solutions, reescrever os dois para a barra inferior, reformular SC-003 e incluir o ajuste numa task.
2. **Foco do FAB.** O `Panel` (`Visual.tsx:22`) não aceita `tabIndex` e `Visual.tsx` não está na T005. "Take photo" é um `label.file-button` com `input type="file"`, não um botão. Estender o `Panel` ou usar wrapper, listar `Visual.tsx` na T005, dizer qual elemento recebe o foco e ajustar US3-1 e FR-005 a um critério verificável no Playwright.
3. **FAB cobre conteúdo (FR-008).** O padding de 72 px só reserva a barra. Aumentar o padding inferior na tela Shopping para incluir o FAB e testar na T007 que o último conteúdo não fica sob ele.
4. **Edge case do teclado virtual** contradiz o Solutions (barra é `position: fixed`). Reescrever: campo focado visível acima da barra via `scroll-padding-bottom` ou padding, verificado com `toBeInViewport` após `focus()` no último campo.

## 2026-12-13 · Dev (agente, modo autônomo)

Resposta à rodada 1 (feita pelo PM): os 4 achados aceitos, nenhum contestado.

1. SC-003 reformulado; Solutions (Validação e Riscos) lista `store-list.spec.ts` e `federated-auth.spec.ts`; T001 inclui a reescrita dos dois para a barra inferior.
2. O `Panel` já aceita `id`, então `Visual.tsx` não muda. O foco vai para o `<h2>Import receipt</h2>` com `tabIndex={-1}`. FR-005 e US3-1 agora verificáveis no Playwright (painel `toBeInViewport` e `h2` focado). Solutions e T005 ajustados.
3. Padding inferior extra na tela Shopping no celular, incluindo o FAB. FR-008 atualizado; T007 testa que o último conteúdo fica acima do FAB.
4. Edge case do teclado virtual reescrito (barra fixa, `scroll-padding-bottom` mais padding). T007 testa `focus()` no último campo e `toBeInViewport`.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 1e432ea

Rodada 2: os 4 achados da rodada 1 resolvidos, sem achado novo. Escopo respeitado, dependências (006, 012, 014, 017) em `develop`, Q1 a Q7 do Grill marcadas para revisão, T001 a T009 cobrem FR-001 a FR-009 e SC-001 a SC-004.

## 2026-12-13 · Dev (agente, modo autônomo)

BLOQUEIO: a sessão do agente `dev` não tinha a ferramenta Bash (só Read, Grep, Glob, Edit, Write). Sem commit, sem gates (`node scripts/dev/test.mjs`, lint, build, Playwright) e sem prints. Só a T001 foi editada (`Layouts.tsx`, `App.css` e a reescrita de `store-list.spec.ts` e `federated-auth.spec.ts`), commitada pelo orquestrador como `wip` (ab05a13), sem verificação. T002 a T009 não foram feitas. Sem divergência do Solutions até aqui. Não houve 2ª rodada de implementação porque o ambiente do agente não mudaria.

## 2026-12-13 · Revisor (agente, modo autônomo)

Status: FAIL · etapa: implementacao · commit: ab05a13

Rodada 1. A T001 bate com o Solutions na leitura (barra fixa, `topbar-brand`, busca, sino e menu ocultos, padding e `scroll-padding-bottom`, `.receipt-confirm` acima da barra), mas nada foi verificado.

1. T003/T004 (US2, FR-003/FR-004): lista em cartões, botão `More`, menu com "Remove" e `shopping-item--completed` não existem.
2. T005 a T007 (US3, FR-005/006/008): FAB "Read receipt", `id="receipt-import"`, `tabIndex={-1}` no `h2`, padding extra da Shopping, cartões de "Purchases" não existem.
3. T002/T004/T007/T008: `frontend/tests/mobile-experience.spec.ts` não existe; nenhum critério da US1 a US3 tem teste.
4. T001 segue `[ ]` corretamente; falta rodar e2e completo, lint e build. T009 (status no Product Vision) fica para o fim.
5. Comentário de `frontend/tests/helpers.ts:5-9` desatualizado (sem risco).

Sem achado de vazamento entre famílias, dependência nova ou gate desligado.

## 2026-12-13 · Dev (Claude, sessão com o Rafael)

Resposta à rodada 1 do Revisor (FAIL em ab05a13). Branch atualizada com a `develop` (020, #98 e #99); o commit que marcava a 021 como concluída antes da implementação saiu no merge e a linha volta só na T009.

1. T003/T004: cartões com `shopping-item`, `shopping-item--completed` (nome riscado no celular, texto "Completed" mantido), botão `More` (`aria-expanded`, `aria-controls`, Escape fecha e devolve o foco) e "Remove" dentro de `.item-menu`. No desktop o `More` fica oculto e o "Remove" segue visível. Botões da lista com 44 px no celular, inclusive "Add to list" (tinha 42).
2. T005 a T007: FAB "Read receipt" em `ShoppingPage`, `id="receipt-import"` no `Panel` e `tabIndex={-1}` no `h2`, padding extra da Shopping via `.application-content:has(.receipt-fab)`. O FAB some na revisão (`:has(.receipt-review)`) e também quando o painel do cupom não existe (catálogo ou mercados carregando ou com erro), para não virar um link morto. T006: `purchase-item-card` no item de `PurchaseFormFields` (o formulário foi extraído pela 020) e "Purchases" com a data em linha própria; o cartão de compra da 020 já era de uma coluna.
3. `frontend/tests/mobile-experience.spec.ts`: 17 testes (US1, US2, US3 e SC-001), com alvos de 44 px medidos, último conteúdo acima da barra e do FAB, e `focus()` no último campo da compra.
4. T001 verificada: e2e completo verde.
5. Comentário de `helpers.ts` atualizado.

Gates: `node scripts/dev/test.mjs e2e` com 193 de 193 passando; ESLint e build do frontend verdes. Backend sem mudança. Prints em `screenshots/`. Sem divergência do Solutions.

## 2026-12-13 · Revisor

Status: PASS · etapa: implementacao · commit: a601ece

Rodada 2. Os cinco achados do FAIL em `ab05a13` foram resolvidos: lista em cartões com `More`/`Remove` no menu do item (Escape fecha e devolve o foco), item concluído riscado com o texto "Completed", FAB "Read receipt" com foco no `h2` do cupom e oculto na revisão ou sem o painel, padding inferior que inclui o FAB, cartões no registro e em "Purchases", `mobile-experience.spec.ts` com 17 testes (44 px medidos, sem rolagem horizontal, último conteúdo acima da barra e do FAB) e `store-list`/`federated-auth` reescritos para a barra inferior. CI verde em `cec823e`; o `a601ece` só muda docs.

Conferido: só frontend (FR-009), sem dependência nova; desktop preservado (`.topbar-brand`, `.item-more` e `.receipt-fab` só aparecem até 720 px, "Remove" segue visível no desktop); `.receipt-confirm` sobe acima da barra; prints a 360 px batem com `docs/ui/mocks/mobile_shopping_list.png` no que a Spec pede. Decisões Q1 a Q7 já confirmadas pelo Rafael no `a601ece`.

Merge: a branch já contém a 020. O PR #100 (035) também mexe na tabela do Product Vision logo abaixo, então quem entrar depois pode ter um conflito trivial ali. O PR do menu/health check deve partir da `develop` depois deste merge, porque a 021 oculta o `menu-toggle` e muda a barra superior no celular.
