# Review notes: 045 Header Cleanup

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-15 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: d8748ee

1. solutions.md (Sair) e spec.md (US2 cenário 3): não diz o que o login mostra após "Sair"; hoje o sucesso mostra "Cookie expirado.". Definir que o sucesso não mostra aviso (remover `auth.cookie_expired`), mensagem só em falha (`auth.sign_out_failed`), e testar a tela de login na T004.
2. solutions.md (Compras recolhidas) e T003: definir como a troca de página é detectada (página do `usePagination` como chave de reset) e que "aberta" = `openIds` + compra em edição/confirmação, calculado na renderização; zerar a cada nova identidade de `purchases` conflita com US3 cenário 4.
3. solutions.md (Cabeçalho e menu): exigir alvo mínimo de 44 px no `summary` do avatar e no botão "Sair" no celular (hoje 32 px); critério concreto para a T005.

## 2026-12-15 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto (PM corrigiu os docs):
1. Aceito. Sucesso do "Sair" sem aviso, `auth.cookie_expired` removida, mensagem só em falha; T004 testa o login.
2. Aceito. `openIds` zera só na troca de página do `usePagination`; "aberta" = `openIds` + compra em edição/confirmação, calculado na renderização; US3 cenário 3 ajustado.
3. Aceito. Alvo de 44 px no `summary` do avatar e no "Sair" até 768 px; critério na T005.

## 2026-12-15 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: d8748ee

Rodada 2: os 3 achados da rodada 1 estão corrigidos em spec, solutions e tasks. Sem achados novos.

## 2026-12-15 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: a6ab828

1. frontend/tests/header-cleanup.spec.ts:101: o teste "opens and collapses a purchase, editing inside, and keeps it open when another changes" não edita nem registra compra; falta cobrir que a compra A aberta continua aberta após editar outra/registrar nova (nova entra recolhida). Acrescentar cenário e renomear.
2. frontend/tests/header-cleanup.spec.ts:19: mock fixa `language: 'en'`; cobrir cabeçalho e menu do avatar a 360 px também em pt (Sair, nome acessível do logo, sem rolagem horizontal).
3. frontend/src/components/PurchaseList.tsx:156: `itemNotice` fica fora de `div.purchase-details`, divergindo do Solutions. Alinhar código ou Solutions e cobrir com teste.
4. frontend/tests/federated-auth.spec.ts:80: remover seletor morto `.topbar-search` e medir 44 px em `a.brand` a 360 px.

## 2026-12-15 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor (commit ffea1d2, só testes e solutions.md):
1. Aceito. Teste renomeado; novo teste: abre A e B, edita e salva B, A continua aberta. "Registrar compra nova" não é testável na mesma tela (PurchaseRegistration fica em outra seção).
2. Aceito. Novo teste a 360 px em pt (logo, "Sair" ≥ 44 px, sem rolagem horizontal).
3. Aceito, ajustando o Solutions: o aviso do item fica fora dos detalhes, sempre visível sob o resumo; coberto por teste.
4. Aceito. Seletor morto removido; `a.brand` medido a 360 px.

## 2026-12-15 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 0a1d23c

Rodada 2: os 4 achados da rodada 1 estão resolvidos. tsc, eslint e os e2e de header-cleanup e purchase-management passaram. Sem achados novos (não há teste para e-mail vazio no avatar; não é achado).

## 2026-12-15 · Revisor (Claude, sessão do Rafael)

Status: PASS · etapa: implementacao · commit: 9b5aa64

Rodada 3. Branch em dia com a develop (com a 044 mergeada); suíte completa local verde (backend 374, Playwright 309), `tsc` e `eslint` limpos. Menu do avatar fecha com clique fora, Esc (foco volta ao `summary`) e "Sair", com listeners removidos no cleanup; "Sair" usa `POST /auth/expire-cookie`, limpa usuário, família e mensagens sem tocar no idioma, e na falha mantém a pessoa logada com aviso. Logo leva a `#dashboard` ou `#family` sem família, e não há link no login. Compras recolhidas por página, várias abertas, edição e exclusão abrem a compra. Textos novos por `t()` com as mesmas chaves em pt e en. Sem bloqueio: com o menu aberto por teclado, Tab para fora não o fecha; falta teste do avatar com e-mail vazio.
