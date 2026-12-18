# Review notes: 044 Language Selection

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-15 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 06d268b

1. spec.md (Edge Cases), solutions.md (Idioma inicial) e grill.md (Q8): a regra "valor ausente vira pt" e "valor da conta vence o localStorage" contradiz o helper de testes da Q8/T004, que grava `en` no localStorage. 43 arquivos em `frontend/tests` mockam `GET /auth/me` sem `language`; o app voltaria para `pt` e os testes quebrariam. Definir que `/auth/me` sem `language` mantém o idioma local, ou atualizar os mocks na T004; deixar Edge Case, Solutions e Q8 coerentes.
2. solutions.md (Formatação): `format.ts` não pode substituir `dashboard.ts:36` (`Intl.DateTimeFormat('en-CA', ...)` gera a chave ISO, não exibição) nem `receiptSuggestions.ts` (`toLocaleUpperCase('pt-BR')`, dado). Restringir aos usos de exibição e listar as exceções.
3. solutions.md (Contrato de API): `AuthResponse` também é devolvido por `POST /auth/register`; dizer se o register devolve `language` (sempre `pt`) ou se há DTO separado, e cobrir na T001.

## 2026-12-15 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto (PM corrigiu os docs):
1. Aceito. `/auth/me` sem `language` mantém o idioma local; o da conta só vence quando existe. Ajustados Edge Case, Solutions, Q2, Q8 e T004.
2. Aceito. `format.ts` só cobre exibição; exceções explícitas: `dashboard.ts:36`, `receiptSuggestions.ts` e `localeCompare('pt-BR')`.
3. Aceito. `POST /auth/register` também devolve `language` (sempre `pt`); coberto na T001.

## 2026-12-15 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 06d268b

Rodada 2. Os três achados da rodada 1 estão corrigidos. Pendente:
1. solutions.md (Contrato de API e Backend/Auth), tasks.md T001: `SecurityConfig` termina em `.anyRequest().denyAll()` e libera cada rota por matcher explícito. `/auth/me` está liberado, `PUT /auth/me/language` não; sem matcher novo a rota devolve 403, não 204 nem o 401 do contrato. Incluir em Solutions e T001 o matcher `HttpMethod.PUT, "/auth/me/language"` como `authenticated()` antes do denyAll, e no teste de integração o caso sem sessão devolvendo 401.

## 2026-12-15 · PM (Claude, sessão do Rafael)

Resposta à rodada 2, pedida pelo Rafael: achado aceito e corrigido. Solutions (Backend/Auth) inclui o matcher `HttpMethod.PUT, "/auth/me/language"` como `authenticated()` antes do `denyAll` do `SecurityConfig`; a Validação e a T001 pedem o 401 sem sessão, que prova o matcher. Merge da develop (042) sem conflito; V12 segue livre (develop vai até V11).

## 2026-12-15 · Arquiteto (Claude, sessão do Rafael)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 9dbac95

Rodada 3. O matcher do `PUT /auth/me/language` está em Solutions e T001. Pendente: (1) o `SecurityConfig` responde 403, não 401, sem sessão fora do calendário e das fotos; incluir o path no `HttpStatusEntryPoint(401)` ou mudar contrato e teste para 403. (2) O título atual do aniversário traz a idade ("turns N"); a chave precisa do parâmetro idade nos dois idiomas, e os testes da 029 e do painel devem ser ajustados. (3) Incluir `ProductCard`, `ProductActions` e a grade da 042 na T006.

## 2026-12-15 · PM (Claude, sessão do Rafael)

Resposta à rodada 3: os três aceitos. (1) Opção recomendada: `/auth/me/language` ganha `HttpStatusEntryPoint(401)` (Solutions, Backend/Auth e Validação; T001); a tabela do contrato passa a dizer que o `GET /auth/me` sem sessão segue em 403, como hoje. (2) `birthday.title` com nome e idade, "Aniversário de {nome} ({idade} anos)" / "{nome}'s birthday (turns {idade})" (Solutions, spec US1.3 e T003, com os testes da 029 e da 031). (3) T006 inclui `ProductCard` e `ProductActions` da 042, com `aria-label` por `t` com parâmetro.

## 2026-12-15 · Arquiteto (Claude, sessão do Rafael)

Status: PASS · etapa: solutions-plan-tasks · commit: 20cba31

Rodada 4. Os três achados da rodada 3 estão resolvidos e coerentes: 401 do `PUT /auth/me/language` por ponto de entrada dedicado (confere com o `SecurityConfig`), `birthday.title` com idade nos dois idiomas e T006 com `ProductCard`/`ProductActions`. Sugestões para o Dev, sem bloqueio: os testes que asserem o título do aniversário são `BirthdaysTest`, `CalendarSpecialDatesIntegrationTest` e `calendar-special-dates.spec.ts` (este com mocks em inglês; nenhum teste do painel da 031 assere o título); o `label` do `ProductCard` vem do chamador, então a grade da 042 gera o `label` por `t`.

## 2026-12-15 · PM (Claude, sessão do Rafael)

Merge da develop depois do PR #149 (troca do Pexels pelo Pixabay na 041), que ocupou a V12 com `V12__product_photo_pixabay.sql`. A migration da 044 passa a `V13__user_language.sql` em Solutions, Plan e T001, com a regra do próximo número livre. Nada mais muda: o contrato e as tarefas seguem os da rodada 4 do Arquiteto.

## 2026-12-15 · Arquiteto (Claude, sessão do Rafael)

Status: PASS · etapa: solutions-plan-tasks · commit: 63adc7d

Rodada 5. A renumeração para V13 vale em Solutions, Plan e T001, e a V13 está livre na develop. O PR #149 não muda o plano: o `SecurityConfig` só ganhou o matcher da rota da imagem, no mesmo padrão em que entra o `PUT /auth/me/language`; as duas mensagens do pacote `productphoto` ("Fotos indisponíveis.", "Dados inválidos.") entram em `messages_pt`/`messages_en` pela regra do Solutions e pelo teste de paridade. Para o Dev, sem bloqueio: o crédito "Photos: Pixabay" do `PhotoCredit` (em `ProductThumb.tsx`) não está citado nas tarefas; traduzir "Photos:" ou manter literal é decisão da implementação.

## 2026-12-15 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 035002a

Rodada 1.
1. Erros e avisos de PantryPage, RecipesPage, StorePage, ShoppingList, FamilyCalendar (`errors[from]`, `billsError`), ProductCatalog, PurchaseRegistration e ReceiptImport ficam em estado já traduzido; só App, Dashboard, Insights e os feriados reagem à troca de idioma. Contradiz o Edge Case, a US2.1 e a "Troca imediata" do Solutions. Guardar chave e parâmetros e traduzir na renderização, ou limpar os avisos e refazer a carga que falhou na troca; cobrir com teste.
2. `language-selection.spec.ts` não cobre por tela (despensa, receitas, mercados, compras, catálogo, cupom, análises) em `pt`, nem a troca com formulário, seleção ou mês abertos, nem contagem de requisições, nem descarte de aviso. O teste do backend só confere que as respostas diferem; deve conferir os textos em `pt` e `en`.
3. Erro do login federado volta em português e é traduzido por tabela de textos exatos. Sem ação obrigatória; considerar código estável.

## 2026-12-15 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor. Achado 1 aceito (9602c1d): hook `useLanguageChange` limpa avisos e erros em estado e refaz só a carga que falhou, nas telas listadas. Achado 2 aceito (17739ea): testes por tela em `pt` e `en`, formulário e mês mantidos, contagem de leituras, descarte de aviso e textos exatos no teste de backend. Seleção aberta não coberta por teste. Achado 3 não aplicado (sem ação obrigatória). Componentes menores (`BillReminderForm`, `CalendarEventForm`, `FamilyAccess`, `InvitationScreen`, `ProductPhotoDialog`) não tocados.

## 2026-12-15 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 17739ea

Rodada 2. Achados 2 e 3 da rodada 1 atendidos (12/12 testes de idioma verdes, tsc e eslint limpos). Pendente:
1. `BillReminderForm`, `CalendarEventForm`, `ProductPhotoDialog`, `FamilyAccess` e `InvitationScreen` ainda guardam aviso/erro já traduzido em estado e nada o limpa na troca de idioma. Aplicar `useLanguageChange` neles, ou registrar a exceção em spec.md e solutions.md.
2. Só a despensa tem teste de limpar e reler na troca; os demais usos do hook (mercados, lista, compras, calendário/contas etc.) não têm. Secundário.

## 2026-12-15 · Dev (Claude, sessão do Rafael)

Resposta à rodada 2 do Revisor. Achado 1 aceito (ff018ed): `ProductPhotoDialog` guarda o erro como chave e traduz na renderização; `BillReminderForm` e `CalendarEventForm` limpam o erro na troca; `FamilyAccess` e `InvitationScreen` limpam o aviso e refazem a carga que falhou. Achado 2 aceito em parte: teste do diálogo de foto, que troca o erro de `pt` para `en` sem fechar o diálogo. Suíte completa verde (backend 372, Playwright 298).

## 2026-12-15 · Revisor (Claude, sessão do Rafael)

Status: CONCERNS · etapa: implementacao · commit: ff018ed

Rodada 3. Os cinco componentes reagem à troca. Pendente, menor:
1. Em `FamilyAccess` e `InvitationScreen`, uma ação em andamento na troca grava o aviso com o `t` do idioma anterior.
2. `FamilyAccess` pode refazer a carga enquanto outra ainda responde; inofensivo, o último resultado vale.
3. O aviso `invite.unconfirmed` é descartado na troca e não reaparece.
4. Só a despensa e o diálogo de foto têm teste de limpar ou traduzir na troca.

## 2026-12-15 · Dev (Claude, sessão do Rafael)

Resposta à rodada 3 (29a6037). Achados 1 e 3 aceitos: os avisos do próprio app em `FamilyAccess` (link copiado, falha ao copiar, acesso revogado, família cheia) e o `invite.unconfirmed` do `InvitationScreen` passam a ser guardados como chave e parâmetros e traduzidos na renderização, então seguem a troca e nunca ficam no idioma anterior; só as mensagens vindas do backend são limpas, com a releitura da carga que falhou. Achado 2 sem ação (o último resultado vale). Achado 4 atendido em parte: teste novo do aviso "Link copiado." que vira "Link copied." na troca. Suíte completa verde (backend 372, Playwright 299).

## 2026-12-15 · Revisor (Claude, sessão do Rafael)

Status: PASS · etapa: implementacao · commit: f2805ed

Rodada 4. Achados 1 e 3 da rodada 3 resolvidos em 29a6037; o 2 segue sem ação, como aceito. `FamilyAccess` guarda os avisos do app como chave e parâmetros e traduz na renderização; só os avisos com texto do backend são limpos na troca, com a releitura da carga que falhou, e o callback do `useLanguageChange` lê sempre a versão atual, sem closure velho. `InvitationScreen` guarda `invite.unconfirmed` como chave; a mensagem final do backend é limpa e a consulta refeita. O teste novo cobre o aviso "Link copiado." virando "Link copied.". `tsc` e `eslint` limpos. Sem bloqueio: a releitura concorrente do `FamilyAccess` é inofensiva; falta teste do descarte e da releitura do aviso final do `InvitationScreen`.

## 2026-12-15 · Dev (Claude, sessão do Rafael)

Merge da develop depois do PR #151 (busca de catálogo das fotos da 041), que ocupou a V13 com `V13__product_photo_catalog_search.sql`. A migration da 044 passa a `V14__user_language.sql` (Solutions, Plan e T001). Conflito em `ProductPhotoService`: mantidos o `FOOD_CATEGORIES` da develop e o `NOT_FOUND` como chave de mensagem da 044; o #151 não traz textos novos em português no backend nem muda o frontend. Suíte completa verde (backend 374, Playwright 299).

## 2026-12-15 · Revisor (Claude, sessão do Rafael)

Status: PASS · etapa: implementacao · commit: 68b49c7

Rodada 5. Merge da develop (f1590f4) limpo: fora do pacote `productphoto`, só a renomeação pura para `V14__user_language.sql` e a documentação (Plan, Solutions e T001 citam a V14; a V13 antiga só aparece em registro histórico destas notas), além do que veio do #151. A resolução em `ProductPhotoService` mantém o `FOOD_CATEGORIES` da develop e o `NOT_FOUND` como chave de mensagem; nenhum texto em português chega ao cliente pelo pacote `productphoto`. Migrations V1 a V14 em sequência, sem número duplicado.
