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
