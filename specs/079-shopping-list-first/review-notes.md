# Review notes: 079 - Shopping List First

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-27 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 46f986b

1. spec.md (US3 cenário 3) e solutions.md ("Botão flutuante"): dizem que "Ler cupom" segue acessível "na navegação da 021", mas só `ShoppingMenu.tsx` e o botão flutuante apontam para `#shopping-list/receipt`. Da Lista e da Compra manual são dois toques (voltar, depois "Ler cupom"). → Corrigir o texto: "a um toque no menu de Compras, a dois toques a partir da Lista e da Compra manual"; retirar a menção à "navegação da 021". Atalho novo seria escopo novo e iria ao Grill.
2. solutions.md ("Textos") e grill.md (K2): `shopping.keep*` também pega `shopping.keep_shopping`, em uso em `ShoppingList.tsx:657`. → Listar as chaves exatas que saem: `shopping.keep`, `shopping.keep_aria`, `shopping.keep_all`, `shopping.keep_all_aria`, `shopping.suggested`, `shopping.remove_suggestion_aria`. `shopping.keep_shopping` e `shopping.remove` ficam.
3. solutions.md (estado `suggestionsOpen`) e spec.md (US1 cenário 3): faltam os casos de `loadError` com `items` vazio, lista guardada da 077 antes da resposta do servidor e sugestões que chegam depois da lista. → Fixar o estado inicial só com a lista carregada com sucesso (servidor ou cópia da 077); em `loadError`, recolhidas. Acrescentar o teste.
4. solutions.md ("Testes"): "nenhum controle coberto" sem método de medição. → Dizer quais testes existentes são ajustados (`long-lists.spec.ts:166`, `shopping-menu.spec.ts:141`, `interface-review.spec.ts:158`). Na Lista e na Compra manual o critério vira `.receipt-fab` com `toHaveCount(0)`; no menu e no Histórico mantém a checagem de sobreposição.

## 2026-12-27 · Dev (agente, modo autônomo)

1. Aceito. Spec (US3 cenário 3) e Solutions agora dizem "um toque no menu de Compras, dois a partir da Lista e da Compra manual"; a menção à navegação da 021 saiu.
2. Aceito. Solutions e Grill (K2) listam as seis chaves que saem; `shopping.keep_shopping` e `shopping.remove` ficam.
3. Aceito. Estado inicial só com a lista carregada com sucesso (servidor ou cópia da 077); `loadError` recolhe; depois de definido, nada o altera além do toque. Spec (US1 cenário 3), Grill (Q2, K3) e Solutions ajustados, com os testes.
4. Aceito. Solutions cita os três testes a ajustar; na Lista e na Compra manual o critério é `.receipt-fab` com `toHaveCount(0)` (spec SC-002 também); no menu e no Histórico fica a checagem de sobreposição. Tasks T004 atualizada.

## 2026-12-27 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: ba30532

Rodada 2: os 4 achados da rodada 1 foram resolvidos nos docs, sem achados novos. Conferido por busca no código: acesso ao "Ler cupom", chaves de texto exatas, estado inicial de `suggestionsOpen` (loadError, cópia da 077, sugestões tardias) e testes a ajustar.

## 2026-12-27 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 57785a8

1. frontend/tests/shopping-suggestions.spec.ts:4,165: o teste de SC-001 roda em 360x740; a spec pede 360x640. → Usar `setViewportSize({ width: 360, height: 640 })`; cobrir também 1440 e pt.
2. frontend/tests/shopping-suggestions.spec.ts: faltam testes de `suggestionsOpen`: (a) lista guardada da 077 vazia e resposta posterior com itens não fecha; (b) servidor depois da cópia guardada não altera o estado; (c) sair e voltar recolhe (US1.5); (d) sugestões tardias não mudam o estado (US1.3). → Adicionar (semear o storage da 077 como o `offline-list.spec.ts`).
3. specs/079-shopping-list-first/screenshots/: faltam os 6 prints de antes (360 e 1440; recolhidas, abertas, lista vazia). → Gerar a partir de `origin/develop` e salvar como `before-*.png`.

## 2026-12-27 · Dev (agente, modo autônomo)

1. Aceito. O teste de SC-001 agora roda em 360 x 640 e em 1440 x 900 (campo, progresso e primeiro item sem rolar, sem rolagem horizontal); acrescentei um teste em pt com os textos novos ("Sugeridos (2)", "Adicionar", "Adicionar todas", "Dispensar").
2. Aceito. Novos testes em `shopping-suggestions.spec.ts`: (a) lista guardada da 077 vazia abre as sugestões e a resposta do servidor com itens depois não as fecha; (b) lista guardada com itens recolhida e a resposta vazia do servidor não as abre; (c) sair e voltar recolhe; (d) sugestões que chegam depois da lista não mudam o estado. A cópia da 077 é semeada no `localStorage` como no `offline-list.spec.ts`.
3. Aceito. Gerei os 6 prints de antes a partir de `origin/develop` (worktree temporário, já removido) em `screenshots/before-*.png`. Em `develop` as sugestões já ficam sempre abertas, por isso "recolhidas" e "abertas" de antes são iguais (mostram a lista de sugestões aberta com "Manter"/"Remover" e o botão flutuante sobre as linhas).

## 2026-12-27 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: f314611

Rodada 2: os 3 achados da rodada 1 resolvidos (SC-001 em 360x640 e 1440x900 mais pt; quatro testes de `suggestionsOpen`; 6 prints de antes). Testes `shopping-suggestions` e `shopping-menu` (26) passaram. Sem achados novos.
