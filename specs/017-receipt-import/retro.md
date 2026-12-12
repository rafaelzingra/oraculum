# Retrospectiva — Feature 017 (Receipt Import)

Fontes: `git log`, PRs #73, #74, #75 e #76, `gh pr checks`, relatórios do Surefire, saída do Playwright e o transcript da sessão (horários das mensagens e das ferramentas). Horários em BRT (12/12/2026). Os tokens por fase **não têm dado confiável**: o transcript repete o `usage` em cada bloco transmitido. Por isso o desperdício é medido em chamadas de ferramenta, tamanho das saídas e tempo de espera.

## 1. Linha do tempo

| Fase | Início–fim | Duração | Rodadas de correção | Evidência |
|---|---|---|---|---|
| Leitura de docs + Spec | 02:58–03:07 | 9 min | 1 (revisão de arquitetura: dependências 019/021, câmera ou galeria) | msgs 05:58Z e 06:07Z |
| Grill | 03:07–03:12 | 5 min | 0 | |
| Decisões Q1–Q6 aplicadas | 03:12–03:15 | 3 min | 0 (1 comando rejeitado pela ferramenta) | |
| Solutions | 03:15–03:18 | 4 min | 1 (em #74) | |
| Plan | 03:18–03:22 | 4 min | 1 (em #74: remover a etapa 0) | |
| Tasks | 03:22–03:25 | 3 min | 1 (em #74: remover T000 e o bloqueio) | |
| PR #73 | 03:25–03:26 (merge) | 1 min | 1 incidente: o último commit ficou fora, force-push negado | c4993e3, bf0d1e9 |
| Correção dos docs + PR #74 | 03:31–03:36 | 5 min | — | 95e56fc, 5406357 |
| Implementação T001–T012 | 03:37–04:05 | 28 min | ver §3 | 5 commits, todos às 04:05 |
| ↳ backend (T001, T002, T007, T010) | 03:37–03:48 | ~11 min | 2 rodadas de testes vermelhos | `mvn test` às 03:43 e 03:47 |
| ↳ frontend (T003, T005, T008, T011) | 03:48–03:56 | ~8 min | 1 (ESLint) | |
| ↳ compactação do contexto | 03:56 | — | — | |
| ↳ Playwright (T004, T006, T009, T012) | 03:56–04:03 | ~7 min | 1 (10/10 falharam por causa do menu mobile) | |
| ↳ gates, limpeza, PR #76 | 04:03–04:06 | 3 min | 0 | CI do #76 todo verde |

Duração de cada task isolada: **sem dado**, porque os commits foram feitos todos no fim. Total de 02:58 a 04:06: cerca de 68 min, com 9 mensagens do Rafael, 3 delas de correção ou destrave (03:07, 03:31, 03:35).

## 2. O que foi bem

- **Solutions, Plan e Tasks saíram sem rodada de conteúdo** (3–4 min cada). O Grill fechou todas as decisões de produto antes (Q1–Q6), e as instruções do Rafael já traziam as escolhas técnicas: ADR-002, QR lido no navegador, reutilizar a 014.
- **O backend ficou verde em duas rodadas.** Os padrões já existentes ajudaram: `schema.sql` idempotente, `hasFields` e testes com tag.
- **O CI por área funcionou:** os PRs só de docs rodaram só a validação de docs (4–12 s), e o #76 rodou todos os gates, todos verdes de primeira.
- **O fluxo foi validado de ponta a ponta no Playwright,** com o QR decodificado de verdade pelo `zxing-wasm`, não simulado.

## 3. O que foi mal

| Problema | Custo | Causa |
|---|---|---|
| PR #74 para tirar as dependências 019/021 e a etapa 0/T000 | 1 PR extra, ~6 min, intervenção do Rafael | **Decisão tardia e doc ambígua.** A Product Vision dizia "Depende de: 019, 021", e o próprio pedido do Plan exigiu uma etapa 0. As duas coisas foram revertidas depois. Ainda gerou o #75 no roadmap. |
| #73 mergeado sem o último commit, force-push negado | 1 handoff ("o PR 73 já foi mergeado") | **Ferramenta e processo.** Tentei reescrever um commit já publicado (soft reset) em vez de criar um commit novo. |
| T001 continua aberta | Feature não fechada | **Doc.** Tasks exige QR real e página real anonimizada, mas ninguém foi designado para fornecê-los antes da implementação. As fixtures são sintéticas. |
| 10/10 Playwright falharam na 1ª execução | 280 s de espera | **Ambiente de teste.** `openShopping` não abre o menu em viewport de celular, e eu não olhei os specs mobile existentes antes de escrever. |
| ESLint com `no-irregular-whitespace`, NBSP literal em 2 arquivos Java | 2 passadas de correção | **Ferramenta.** A ferramenta Write gravou os escapes `\u00A0` como caractere literal. |
| Spotless reclamou de fim de linha | 1 passada | **Ambiente.** `autocrlf=true` local contra arquivos LF gerados. |
| Postgres do compose sem porta exposta no host | Container temporário + religar o do compose | **Ambiente.** Não há receita local documentada para rodar os testes. |
| `spring-boot:run` sobreviveu ao TaskStop | 2 comandos extras para matar o processo filho | **Ferramenta (Windows).** |
| Compactação do contexto no meio da implementação | Releitura de 24 KB de código próprio | Sessão longa: docs + spec + implementação na mesma conversa. |

## 4. Testes

| Suíte | Criados | Local | CI |
|---|---|---|---|
| Unitários backend | 15 (`QrCodeTest` 4, `SaoPauloSefazHostPolicyTest` 2, `SefazClientTest` 5, `SefazSpReceiptParserTest` 4) | 0,12 s de execução; `mvn test` completo 31–36 s de parede | 29 s (job) |
| Integração backend | 8 (`ReceiptImportIntegrationTest`, 0,8 s) | soma do Surefire de todo o backend: 25 s | 1m16s (job) |
| Playwright | 10 (9 com mock + 1 com backend real) | 9,7 s os novos; 23 s a suíte inteira (101) | 3m0s (job, quase tudo é setup) |

**O que pegou bug de verdade:**
- `QrCodeTest` e a integração: `java.net.URI` rejeita `|` no QR.
- `ProductSchemaIntegrationTest`, que já existia: a FK nova impedia o drop de `product`.

**O que só deu falha por infraestrutura de teste:** as falhas do Playwright (menu mobile) e o https obrigatório contra o stub http. **Nenhum teste pegou bug de regra de negócio.**

**Pode ser removido ou fundido sem perder segurança:**
- Spec de integração Playwright: tirar a chamada direta à API com descrição de 121 caracteres (é o mesmo caso de `rollsBackCreatedRecords…` no backend). Tirar também o trecho final de sugestão, que usa rascunho simulado e repete o teste da US3.
- `keeps repeated lines as separate items`: fundir no teste principal da US1, que já tem a linha repetida.
- `QrCodeTest`: os testes de `ReceiptDescription` estão no lugar errado. Mover para uma classe própria, sem mudar a cobertura.
- A negação de host fora da allowlist aparece em `SaoPauloSefazHostPolicyTest` e na integração. Manter os dois: um testa a política de produção, o outro o fluxo com o perfil de teste.

## 5. Desperdício de tokens e tempo

- **Leitura inicial grande:** handbook, workflow, constituição e context-policy de uma vez (19,9 KB), Product Vision (20,2 KB, lida 2×), specs 014 e 016 (26,1 KB) e um mock PNG (115 KB na resposta), com a 017 tendo pouca UI própria nova.
- **Aplicar Q1–Q6** custou 17 chamadas, a maior fase de docs, editando spec e grill por partes. **Corrigir os docs no #74** custou 29 chamadas para remover 019/021 e a etapa 0, que não deveriam ter entrado.
- **Comandos repetidos:** depois do `mvn test` completo verde, rodei `-P unit-tests` e `-P integration-tests` em separado (~48 s sem informação nova).
- **Esperas:** Playwright travando no menu (280 s). O backend em background exigiu polling de saúde porque não havia script de ambiente.
- **Duplicação nos docs:** o contrato da API aparece na Interface da spec, em Solutions e de novo em Tasks e Plan. Isso é custo de escrita e de leitura em toda revisão.

## 6. Recomendações (ordem de impacto)

| # | Mudança | Onde | Esforço |
|---|---|---|---|
| 1 | Pergunta obrigatória no Grill: "dependências da Product Vision são reais?" e "insumos externos (dados reais, credenciais, fixtures): quem fornece e até quando". Teria evitado o #74, o #75 e a T001 aberta. | template do grill | baixo |
| 2 | Um commit por task durante a implementação, com push no fim. Permite medir, fazer bisect e revisar por partes. | handbook / workflow | baixo |
| 3 | Tasks referencia seções de Solutions em vez de reescrever o contrato. A Interface da spec fica só com o comportamento visível, e o contrato entra uma vez só, em Solutions. | templates spec / solutions / tasks | médio |
| 4 | Juntar Solutions, Plan e Tasks numa só parada de revisão quando o Grill fecha sem pendências (0 rodadas aqui, 3 idas e voltas). | workflow | baixo |
| 5 | `openShopping` (e similares) abrindo o menu em viewport estreita, mais uma nota em `frontend/tests/helpers.ts`. | testes | baixo |
| 6 | Script local `scripts/dev/test-env` que sobe o Postgres com porta, roda o backend e o derruba ao sair. Ou expor a porta no compose. | repo / handbook | médio |
| 7 | Playwright no CI: cache dos browsers e do Maven, backend iniciado a partir do jar. Os testes levam 23 s, e o job leva 3 min. | CI | médio |
| 8 | Context-policy: ler a Product Vision só na seção da feature e mocks só quando há tela nova. Não rodar perfis de teste já cobertos pelo `mvn test`. | handbook | baixo |
| 9 | Aplicar os cortes de testes da §4. | testes | baixo |
