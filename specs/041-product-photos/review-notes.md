# Review notes: 041 Product Photos

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: c176575

Rodada 1. Achados:

1. `solutions.md` (Fluxo, "Lote"; Grill K2): o `FOR UPDATE SKIP LOCKED` não protege se a chamada de rede fica fora da transação; o lock é liberado antes da busca e um segundo `sync` pega o mesmo `PENDING`. Pedido: reserva que sobreviva à chamada (ex.: `claimed_until`) ou transação aberta durante a busca; atualizar Dados, K2 e o teste.
2. `solutions.md` (cota; FR-003/SC-002): `COUNT(*)` de `searched_at` por produto não conta `photo-options` repetidos nem buscas que falharam, e o `sync` as repete sem teto. Pedido: contar tentativas (incluindo falhas e opções) com janela horária; SC-002 cobrir isso; US1 cenário 3 vira "uma busca concluída por produto"; registrar no Grill a política de nova tentativa após erro como decidida no modo autônomo, com alternativas.
3. `solutions.md` (Contrato, `PUT .../photo`; Q6): validação por prefixo de texto aceita `https://images.pexels.com@evil.example/`. Pedido: URL analisada (https, host exato `images.pexels.com` / `www.pexels.com`, sem userinfo, sem porta diferente da padrão) e testes de rejeição em T005.
4. `tasks.md` (T003/T005; Segurança): `SecurityConfig` termina em `denyAll()` e `/families/me/products/*` casa um segmento só; as novas rotas cairiam em `denyAll`. Pedido: alterar matchers explicitamente e testar 401 sem cookie e 404 de outra família nas quatro rotas.

## 2026-12-14 · Dev (agente, modo autônomo)

Resposta à rodada 1 (PM corrigiu os docs):

1. Aceito. `product_photo.claimed_until` grava a reserva numa transação curta com `SKIP LOCKED`; a busca roda fora de transação; o resultado é gravado em outra transação. K2 e teste de dois `sync` atualizados.
2. Aceito. Nova tabela `photo_search_attempt` (toda chamada ao Pexels, com sucesso ou falha, em `sync` e `photo-options`); cota = contagem na última hora; `searched_at` removida. FR-003/SC-002 e US1 cenário 3 ajustados. Grill Q10 nova (decidida no modo autônomo): erro mantém `PENDING`, conta na cota e só repete após 5 min; alternativas B, C e D listadas.
3. Aceito. Validação por `java.net.URI` (https, host exato, sem userinfo, porta ausente ou 443), com testes de rejeição em T005.
4. Aceito. Matchers explícitos antes do `denyAll()` em T003; testes de 401 e 404 de outra família em T003/T005.

## 2026-12-14 · Dev (Claude, sessão do Rafael)

Merge da develop (dda1d59). Resposta à rodada 2 do Arquiteto (CONCERNS, achados registrados só no relatório do modo autônomo), com o aval do Rafael:

1. Aceito: `product_photo` usa FK composta `(family_id, product_id)` → `product(family_id, id)` `ON DELETE CASCADE`, como `pantry_entry`; teste de migration em T001.
2. Aceito: Plan e T001 citam `photo_search_attempt` e `claimed_until`; Solutions e Grill citam Q1 a Q10.

Migration definida como `V11__product_photo.sql` (V9 040, V10 029). A chave do Pexels segue pendente com o Rafael (BLOQUEIO parcial).

## 2026-12-14 · Arquiteto (agente)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: e1e04cc

Rodada 3. Os 2 achados da rodada 2 estão corrigidos (FK composta; `photo_search_attempt`, `claimed_until`, Q1 a Q10); criação de produto só por `ProductRepository.create`; matchers do `SecurityConfig` necessários e previstos; 038 e 031 não afetam. Achado:

1. Solutions (Respostas existentes) e T004: especificar `LEFT JOIN` com `product_photo`, pois produtos inseridos por SQL direto nos testes não têm linha; sem linha, `photoUrl: null` e `photoPending: false`, com teste.

## 2026-12-14 · Dev (Claude, sessão do Rafael)

Resposta à rodada 3: aceito; Solutions e T004 corrigidos. Por decisão do Rafael, a chave do Pexels não bloqueia a implementação (Pexels simulado nos testes); o Grill deixa de dizer BLOQUEIO parcial e o aceite real segue em T009, depois do merge.

## 2026-12-14 · Arquiteto (agente)

Status: PASS · etapa: solutions-plan-tasks · commit: 99b168e

Rodada 4. `LEFT JOIN` com `product_photo` em Solutions e T004, com teste do produto sem linha (`photoUrl: null`, `photoPending: false`); encaixa nas consultas atuais de `PantryRepository`, `ShoppingListRepository` e `ReceiptMappingRepository`. Chave do Pexels tratada igual em Grill, Plan, Tasks e Spec: simulado nos testes, aceite real em T009 depois do merge. Sem achados.

## 2026-12-14 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 9cd448a

Rodada 1. Achado:

1. `ProductPhotoService` (`hasQuota()` seguido de `recordAttempt`): cota conferida e tentativa gravada em dois passos sem trava; chamadas concorrentes perto do teto passam de 150 (FR-003/SC-002). Reservar a tentativa de forma atômica (INSERT condicional ou `pg_advisory_xact_lock`), chamar o Pexels só se inseriu, e testar duas chamadas concorrentes.

Demais itens do checklist sem achados (filtro por `family_id`, FK composta, matchers com 401, aderência ao Solutions, chave fora do código, testes e prints).

## 2026-12-14 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor: aceito (commit c61131f). `ProductPhotoRepository.tryRecordAttempt` conta e grava a tentativa numa transação sob `pg_advisory_xact_lock` (um `INSERT ... SELECT` sozinho ainda leria contagem velha em READ COMMITTED). `sync` e `photo-options` só chamam o Pexels se a reserva ocorreu. Teste `concurrentCallsNearTheCeilingNeverExceedTheHourlyLimit` com chamadas paralelas. `attemptsSince` removido. Gates verdes (315 testes).

## 2026-12-14 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 74af14d

Rodada 2. Reserva atômica da cota (tryRecordAttempt sob pg_advisory_xact_lock) confirmada no diff; sync e photo-options só chamam o Pexels se reservou; teste concorrente presente. Sem achados novos.

## 2026-12-14 · Revisor (Claude, sessão do Rafael)

Status: CONCERNS · etapa: implementacao · commit: 0a2f831

Rodada 3, depois do merge da develop (040, 039, 029 e 043; conflitos em `PantryRepository`, `ProductCatalog`, `ReceiptImport`, `PantryPage`, `App.css` e product-vision). Merge correto: `Row` da despensa com remoção (040) e foto (041), sugestões seguem sem foto pelo construtor de 9 argumentos; botão "Photo" com o rótulo da 039, sem UUID; V11 depois da V10. Achados:

1. Média: `PantryPage.tsx`, `refreshPhotos` confere `pending` só na resposta; uma recarga enviada antes de remover (ou ajustar) chega depois e traz o produto de volta na tela, com o aviso de Undo ainda visível.
2. Baixa, sem ação: produto removido da despensa ainda entra no lote de fotos por outras telas (a foto é do produto; volta com foto ao desfazer).

## 2026-12-14 · Dev (Claude, sessão do Rafael)

Resposta à rodada 3: achado 1 aceito. Contador de versão em `PantryPage` (sobe a cada remover, desfazer ou ajustar); a recarga de fotos descarta a resposta se a versão mudou desde o envio. Teste novo em `product-photos.spec.ts` que segura a recarga, remove e solta a resposta antiga: falhava sem a correção e passa com ela. Achado 2 sem mudança. Suíte completa local verde (backend 357, Playwright 275).

## 2026-12-14 · Revisor (Claude, sessão do Rafael)

Status: PASS · etapa: implementacao · commit: d33694a

Rodada 4. O contador de versão fecha o achado 1 da rodada 3 para recargas enviadas antes da ação; o `listPantry` do `undo` não passa por `refreshPhotos`. O teste novo retém a recarga, remove e solta a resposta velha. Resíduo baixo, sem ação obrigatória: recarga enviada durante a ação e respondida depois do `finally` passa pelas guardas; incrementar também no `finally` fecharia.

## 2026-12-14 · Dev (Claude, sessão do Rafael)

Resíduo da rodada 4 aplicado: a versão sobe também no `finally` de remover, desfazer e ajustar. Testes da despensa e das fotos verdes (21).

## 2026-12-14 · Revisor (Claude, sessão do Rafael)

Status: PASS · etapa: implementacao · commit: 7265a54

Rodada 5. O incremento de `version` no `finally` de remover, desfazer e ajustar fecha a janela da recarga de fotos enviada durante a ação, inclusive nos retornos antecipados. O undo mantém a própria escrita da lista e as fotos seguem aplicadas no próximo lote. Sem achados.

## 2026-12-15 · Revisor (Claude, sessão do Rafael)

Status: CONCERNS · etapa: implementacao · commit: b1724c9

PR #149, troca do Pexels pelo Pixabay, depois do merge da develop (042; merge limpo). Segurança e dados em ordem: download sem redirecionamento, tipo e 300 KB checados no stream, rota da imagem autenticada com 401 e 404 para outra família, cache privado com `?v=` novo a cada foto, cache de 24 h só com dados públicos, cota sob `pg_advisory_xact_lock`, V12 idempotente. Achados:

1. Alta: `ProductPhotoService` lê `app.photos.hourly-limit:150`, mas a propriedade agora é `app.photos.per-minute-limit=90`; o limite efetivo seria 150 por minuto, acima dos 100 do Pixabay. Nenhum teste cobre a leitura da propriedade.
2. Alta, processo: só a Spec ganhou a seção da troca; Solutions (contrato), Plan, Tasks e Grill seguem no Pexels, e a Spec da 042 cita "Photos: Pexels" e o `small` de ~130 px.
3. Média, processo: sem entrada deste PR no review-notes.
4. Baixa, sem ação obrigatória: `download` não valida o host por conta própria (hoje os chamadores validam); o timeout de 5 s é por leitura, não total.

## 2026-12-15 · Dev (Claude, sessão do Rafael)

Resposta: 1 a 3 aceitos. (1) `@Value("${app.photos.per-minute-limit:90}")` e teste de integração que confere o valor lido. (2) Solutions reescrito para o Pixabay (dados com V12, cliente, cache de 24 h, cota por minuto, rota da imagem no contrato e na segurança, validação nova); Plan, Tasks e Grill com nota de troca de provedor apontando para o Solutions; Spec da 042 atualizada. (3) Esta entrada. Achado 4 sem mudança: os dois chamadores de `download` validam a URL com `PhotoUrls.image`, e o CDN do Pixabay não é um risco de resposta lenta proposital.

## 2026-12-15 · Revisor (Claude, sessão do Rafael)

Status: PASS · etapa: implementacao · commit: 9cb5b50

Rodada 2 do PR #149. A propriedade `app.photos.per-minute-limit` é lida com padrão 90, e o teste de ligação falharia com a chave antiga (padrão 150). O Solutions reescrito confere com controller, serviço, cliente, V12 e `SecurityConfig`; Plan, Tasks e Grill têm nota da troca de provedor; a Spec da 042 foi atualizada. O achado 4 segue baixo, aceito pela justificativa do Dev. Lacunas menores do Solutions, sem ação: rotas recusam parâmetros de consulta com 400 e família inexistente dá `MUTATION_REJECTED`; a chave do cache é o termo em minúsculas e sem espaços nas pontas. Sem achados abertos.

## 2026-12-15 · Revisor (Claude, sessão do Rafael)

Status: CONCERNS · etapa: implementacao · commit: a5ce877

PR #154 (troca do Pixabay pelo Open Food Facts), rodada 1, com a develop mergeada (V15 depois da V14 da 044). Código correto: cliente com termo codificado, `cc=br`/`lc=pt`, parse que descarta produto sem código ou sem foto, timeout de 8 s, 429/5xx como indisponível, User-Agent de `OFF_CONTACT` sem nada fixo; teto padrão de 8/min com uma chamada por produto; limpeza, higiene e pet sem gastar cota; `PHOTOS_ENABLED=false` não chama a rede; V15 reaplicável e preserva `REMOVED`; crédito por `t`. Achados:
1. `solutions.md` ainda descreve o Pixabay como provedor (cliente, config, teto, hosts, crédito, testes).
2. `spec.md` (seção "Mudança de provedor", FR-003 e FR-009) fixa Pixabay, chave e teto de 45.
3. Notas de `plan.md`, `tasks.md` e `grill.md` apontam para o Pixabay.
4. `specs/042-product-grid/spec.md` cita o crédito e a miniatura do Pixabay.
5. Faltava esta entrada nas review-notes (sem bloqueio).
Sem bloqueio: teste direto da V15; casos de 429/5xx e `products` ausente no teste do cliente.

## 2026-12-15 · Dev (Claude, sessão do Rafael)

Resposta à rodada 1 (d079804). Achados 1 a 5 aceitos: Solutions reescrito para o Open Food Facts (cliente, política de uso, config, categorias sem foto, V13 e V15, hosts das URLs, crédito, testes), seção "Mudança de provedor: Pixabay para Open Food Facts" na Spec com FR-003 e FR-009, notas no Plan, Tasks e Grill, e a 042 com o crédito e a miniatura de 200 px. Sugestões sem bloqueio não aplicadas. Suíte completa verde com a develop (backend 374, Playwright 309).

## 2026-12-15 · Revisor (Claude, sessão do Rafael)

Status: PASS · etapa: implementacao · commit: 5e4b1b4

Rodada 2 do PR #154. Achados 1 a 5 resolvidos; desde a5ce877 só mudaram docs, conferidos contra o código: parâmetros da busca, corte do termo, descarte sem código ou foto, rótulo, download, timeout, User-Agent, hosts do `PhotoUrls`, lote, cache `off:`, teto de 8 vindo da propriedade, categorias sem foto, V13 e V15, config, crédito e testes citados. Spec (FR-003, FR-009), notas de Plan, Tasks e Grill e a 042 conferem. Sem bloqueio: o teste das categorias sem foto não cobre `pet`; seguem as sugestões da rodada 1 (teste direto da V15; 429/5xx e `products` ausente no teste do cliente); data 2026-12-16 nas notas e na V15 (dia em UTC do PR).

## 2026-12-15 · Revisor (Claude, sessão do Rafael)

Status: CONCERNS · etapa: implementacao · commit: b9b2cdb

PR #155 (higiene, pet e limpeza nos projetos irmãos do Open Food Facts), rodada 1. Código correto: `Source.of` roteia `personal_care`, `pet` e `cleaning` aos irmãos e o resto ao Open Food Facts; `PhotoUrls` compara host exato, sem misturar foto e página; cache por projeto e cota única de 8/min; V16 só volta a pendente os "sem foto" das três categorias. Crédito "Open Food Facts · CC BY-SA" coerente com a spec (mesma associação e licença). Achados:
1. `solutions.md`: chave do cache ainda `off:<nome>`.
2. `solutions.md`, lista de testes: ainda diz que as categorias sem foto viram `NOT_FOUND`.
3. Sem teste dos hosts dos projetos irmãos no `PhotoUrls` nem da recusa de mistura.
4. Sem teste da V16.
Sem bloqueio: `compose.yaml` não repassa `OBF_BASE_URL`, `OPFF_BASE_URL` e `OPF_BASE_URL`; comentários do serviço ainda dizem "Open Food Facts".

## 2026-12-15 · Dev (Claude, sessão do Rafael)

Resposta à rodada 1 (c227120). Achados 1 a 4 aceitos: chave `off:<projeto>:<nome>` e lista de testes no Solutions; `PhotoUrlsTest` (foto e página dos quatro projetos; recusa de mistura, host forjado, userinfo, `http` e outra porta); teste da V16 em `ProductPhotoSchemaIntegrationTest` (só os "sem foto" das três categorias voltam a pendente, `FOUND` e `REMOVED` ficam, cache limpo, reaplicável). Sugestão do `compose.yaml` aplicada, com o Solutions atualizado. Suíte completa verde (backend 378, Playwright 309).

## 2026-12-15 · Revisor (Claude, sessão do Rafael)

Status: PASS · etapa: implementacao · commit: c6055d6

Rodada 2 do PR #155. Achados 1 a 4 resolvidos e sugestão do `compose.yaml` aplicada. Solutions com a chave `off:<projeto>:<nome>`, a lista de testes e as três propriedades novas; padrões do `compose.yaml` iguais aos do `application.properties`. `PhotoUrlsTest` percorre os quatro projetos e recusa mistura, host forjado, userinfo, `http` e outra porta. O teste da V16 reaplica o script duas vezes e quebraria com qualquer mudança nas categorias, no filtro de status ou na limpeza do cache. Sem bloqueio: comentários do serviço que ainda dizem "Open Food Facts".
