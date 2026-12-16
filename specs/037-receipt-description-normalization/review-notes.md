# Review notes: 037 Receipt Description Normalization

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 441b788

1. **Testes podem chamar o Google** (solutions.md, Validação e Cliente de IA). `application.properties` lê `GEMINI_API_KEY` do ambiente e o de teste não anula `app.ai.api-key`; quem tiver a chave exportada manda descrições dos testes ao Google e quebra o determinismo da 036 (SC-001). Exigir em T001 que `backend/src/test/resources/config/application.properties` fixe `app.ai.api-key=` vazia, que o Playwright com backend real suba sem `GEMINI_API_KEY`, e um teste de que o normalizador sem chave não abre conexão mesmo com `base-url` apontando para servidor falso.
2. **Limite de 8 s não cobre o corpo** (solutions.md, Cliente de IA). `HttpRequest.timeout` só cobre a espera pela resposta. Exigir limite injetável (propriedade ou construtor com `Duration`, como o `SefazClient`), valendo para a chamada inteira (ex.: `sendAsync(...).orTimeout` ou deadline), e teste de demora com limite curto.
3. **US3.3 sem teste** (solutions.md Validação, tasks.md T002). Acrescentar teste de integração: rascunho com `aiSuggestion`, confirmação, novo rascunho do mesmo cupom, normalizador simulado não recebe aquela descrição.

## 2026-12-14 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto: os 3 achados aceitos. (1) `solutions.md`, T001, T005 e `plan.md` agora exigem `app.ai.api-key=` vazia no `application.properties` de teste, Playwright com backend real sem `GEMINI_API_KEY` e teste de que sem chave não há conexão mesmo com `base-url` falso. (2) O limite de 8 s é injetável (`Duration` no construtor, como o `SefazClient`), vale para a chamada inteira incluindo o corpo (`sendAsync(...).orTimeout`), e o teste de demora usa limite curto. (3) Teste de integração da US3.3 (rascunho com `aiSuggestion`, confirmação, novo rascunho sem a descrição no normalizador) incluído na Validação e no T002.

## 2026-12-14 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 441b788

Rodada 2: os 3 achados da rodada 1 estão corrigidos (chave vazia nos testes e Playwright sem `GEMINI_API_KEY`; limite injetável por `Duration` cobrindo o corpo; teste de integração da US3.3). Nenhum achado novo.

## 2026-12-14 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 48fe362

Rodada 1: sem achados. Código confere com spec, tasks e solutions (chamada única, limites, chave em cabeçalho, prazo de 8 s cobrindo o corpo, validação de nome e categoria, ligação por `NameKey` com `matchSource = "ai"`, isolamento por família, selo no frontend, chave vazia nos testes). Os testes não foram rodados pelo revisor; o dev reportou gates verdes.

## 2026-12-14 · Revisor (agente)

Status: PASS · etapa: implementacao · commit: 4abbd93

Rodada 2, só o que mudou desde 48fe362: dois merges do develop, que não tocam arquivos da 037 (só as aspas do `-javaagent` no `pom.xml` e a regra de prints no `orquestrador.md`). Testes citados nas tasks e no Solutions continuam versionados (`GeminiDescriptionNormalizerTest`, `ReceiptImportIntegrationTest`, `receipt-description-normalization.spec.ts`). Suíte local neste HEAD: backend 230, Playwright 142, lint, build, Spotless e Checkstyle verdes. Sem achados.

## 2026-12-14 · Revisor (agente)

Status: PASS · etapa: implementacao · commit: 62b6cbc

Correção depois do merge, a partir do teste do Rafael com cupom real: modelo padrão `gemini-3.5-flash-lite` (o `gemini-2.5-flash` responde 404 para contas novas e os Flash não-Lite passam do limite de 8 s) e nome sugerido com inicial maiúscula, com teste. A ligação por `NameKey` ignora maiúsculas e acentos, a validação de tamanho roda antes, o frontend não depende da caixa do nome e os testes não chamam o Google. Sem achados.
