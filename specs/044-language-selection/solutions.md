# Solutions: Feature 044 - Language Selection

**Feature Branch**: `spec/044-language-selection`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q9).

## Objetivo

Idioma `pt`/`en` por pessoa, guardado em `app_user`; backend responde mensagens no idioma da requisição; frontend com dicionários tipados e formatação por `Intl`. Sem biblioteca nova.

## Contrato de API

| Rota | Entrada | Sucesso | Erros |
|---|---|---|---|
| `GET /auth/me` (existente) | cookie de sessão | 200 `{id, email, language}` (`language`: `"pt"` ou `"en"`) | 403 sem sessão, como hoje (o frontend já trata 401 e 403 em `sessionStatus`) |
| `POST /auth/register` (existente) | corpo atual | resposta atual mais `language` (sempre `pt` em conta nova) | inalterados |
| `PUT /auth/me/language` | `{ "language": "pt" \| "en" }` | 204 sem corpo | 400 (valor ausente ou diferente de `pt`/`en`, mensagem em `{error}` no idioma da requisição); 401 sem sessão |
| Todas as rotas | cabeçalho opcional `Accept-Language: pt` ou `en` | textos de `error` (e títulos de feriados e aniversários em `GET /families/me/calendar/special-dates`) no idioma pedido | contratos existentes inalterados (campos, códigos e status) |

Regra do cabeçalho: valor que comece com `en` vale `en`; qualquer outro, inclusive ausente, vale `pt`. Os códigos (`code`) nunca mudam com o idioma. O idioma gravado pertence ao usuário do JWT; a rota não recebe id.

## Decisões Técnicas

### Backend

- **Migration** `V14__user_language.sql` (a V12 e a V13 são da 041: troca de provedor de fotos e busca de catálogo; se outra feature ocupar a V14 antes, usar o próximo número livre): `ALTER TABLE app_user ADD COLUMN IF NOT EXISTS language VARCHAR(2) NOT NULL DEFAULT 'pt'` com `CHECK (language IN ('pt','en'))`. Contas existentes ficam `pt`.
- **Auth**: `User` ganha `language`; `UserRepository` lê a coluna e ganha `updateLanguage(id, language)`; `AuthDtos.AuthResponse` ganha `language`; `AuthController` expõe `PUT /auth/me/language`. O `SecurityConfig` termina em `.anyRequest().denyAll()` e libera cada rota por matcher explícito: ganha `.requestMatchers(HttpMethod.PUT, "/auth/me/language").authenticated()` antes do `denyAll`, senão a rota devolve 403 em vez de 204. O ponto de entrada padrão do `exceptionHandling` é o `Http403ForbiddenEntryPoint`; para o 401 do contrato, `/auth/me/language` entra num `HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)`, como as rotas do calendário (028) e das fotos (041). A coluna é lida só em `/auth/me`, nunca por requisição.
- **Idioma da requisição**: um `LocaleResolver` (`AcceptHeaderLocaleResolver` configurado) aplica a regra do cabeçalho acima e deixa o `Locale` em `LocaleContextHolder`.
- **Mensagens**: `messages_pt.properties` e `messages_en.properties` em `src/main/resources` (base `messages`), com chaves por módulo (`calendar.not_connected`, `auth.invalid_credentials`...) e um componente `Messages` (`MessageSource` + locale atual). Exceções de negócio passam a carregar a chave (e argumentos) em vez do texto; os `ExceptionHandler` e os `ErrorResponse` resolvem o texto na hora de responder. Os `code` atuais ficam como estão. Falta de chave em um idioma falha em teste (paridade de chaves, ver Validação).
- **Feriados e aniversários**: `BrazilianHolidays` guarda a chave do feriado (`holiday.independence_day`...) e `SpecialDatesService` resolve o título pelo `Messages` ("Dia da Independência" / "Independence Day"; aniversário com dois parâmetros, como o título atual da 029, que traz a idade: chave `birthday.title`, "Aniversário de {nome} ({idade} anos)" / "{nome}'s birthday (turns {idade})"). Nome do membro vai como digitado.
- Textos que não são de interface (logs, nomes de coluna, exceções internas) ficam como estão.

### Frontend

- **`src/i18n/`**: `pt.ts` (fonte das chaves) e `en.ts` tipado com `Record<keyof typeof pt, string>` (o `tsc -b` falha se faltar chave); `I18nProvider` com `language`, `setLanguage` e `t(chave, params)` (substitui `{param}`); `translate(chave, params)` fora do React (serviços), lendo o idioma atual de um módulo `currentLanguage`. Chaves por área (`login.*`, `family.*`, `calendar.*`...).
- **Idioma inicial**: `localStorage['oraculum.language']` se for `pt`/`en`, senão `pt`. Depois de `GET /auth/me` (ou do `POST /auth/register`), o valor `language` da conta vence e atualiza o `localStorage`, só quando a resposta o traz; sem `language`, o idioma local é mantido. `<html lang>` acompanha (Q9).
- **Cabeçalho da API**: um único ponto (`installApiLanguage`, chamado em `main.tsx`) envolve `fetch` e acrescenta `Accept-Language` nas chamadas de mesma origem; nenhuma chamada precisa ser editada.
- **Seletor**: componente `LanguageSwitch` ("PT | EN", dois botões com `aria-pressed`) usado em `Layouts.tsx` (cabeçalho) e na tela de login. Ao escolher: muda o estado e o `localStorage` na hora e, se houver sessão, chama `PUT /auth/me/language`; falha mostra o aviso "não foi guardado" sem desfazer a troca.
- **Formatação** (`src/i18n/format.ts`): `formatDate`, `formatTime`, `formatMonthYear`, `formatWeekday`, `formatNumber` e `formatMoney` com `pt-BR` / `en-US`; `formatMoney` sempre com prefixo "R$". Substitui só os usos de exibição de `Intl`/`toLocale*` (`dashboard.ts`, `insights.ts`, `invitation.ts`, `calendarDates.ts`, `FamilyCalendar.tsx`). Exceções explícitas, que não mudam: `dashboard.ts:36` (`Intl` com `en-CA` só para gerar a chave de data ISO), `receiptSuggestions.ts` (`toLocaleUpperCase`/`toLocaleLowerCase` sobre dado importado) e a ordenação `localeCompare('pt-BR')` por nome.
- **Categorias da 019** (`types/product.ts`): o rótulo vira chave do dicionário; código desconhecido aparece como veio.
- **Textos dos serviços**: `services/*.ts` usam `translate` em vez de literais; mensagens vindas de `{error}` do backend já chegam no idioma.
- **Troca imediata**: os componentes leem `t` do provedor e re-renderizam sem remontar; formulários e seleções ficam. Na troca, o `App` limpa avisos e erros em estado e recarrega os de carregamento; o calendário descarta o cache de `byMonth` dos feriados e aniversários e relê os meses visíveis (Q5, Q6).
- **Cadastro (ajuste da implementação)**: depois de `POST /auth/register` o idioma escolhido na tela vale e é gravado pelo `PUT` no primeiro login, em vez de a conta (ainda `pt`) vencer e desfazer a escolha.
- **Dashboard e Insights (ajuste)**: o texto desses blocos nasce nos serviços; por isso o painel recarrega e as análises recalculam quando o idioma muda.
- **Datas e valores (ajuste)**: em `en` a data curta é `MM/DD/YYYY` e valor com `.` decimal (`R$ 152.40`); quantidades de texto (`1.500`) trocam só o separador (`formatDecimalText`) e preço unitário de cupom mostra até 4 casas (`formatMoneyPrecise`). Campos de edição seguem aceitando vírgula.
- **Login federado (ajuste)**: o redirecionamento do backend continua com o texto em português; `services/federatedAuth.ts` o mapeia para chaves do dicionário.
- **Testes e2e existentes**: `playwright.config.ts` fixa `oraculum.language='en'` no `storageState` e os testes de integração gravam `en` na conta por `PUT /auth/me/language`; testes em `pt` sobrescrevem o `storageState`.
- **Estilos**: `App.css` dá ao seletor alvos de 44 px; rótulos mais longos quebram linha a 360 px.

## Validação

- **Backend (integração):** `GET /auth/me` traz `language` (`pt` em conta nova); `PUT /auth/me/language` grava e `GET` devolve; 400 para valor inválido; 401 sem sessão no `PUT` (prova o matcher e o ponto de entrada 401 do `SecurityConfig`; sem eles seria 403); idioma de uma pessoa não afeta outra (SC-003). Erro de um endpoint (ex.: login inválido, calendário não conectado) em `pt` sem cabeçalho e em `en` com `Accept-Language: en`, com o mesmo `code` (SC-004). Títulos de feriado e aniversário nos dois idiomas. Teste de paridade: `messages_pt` e `messages_en` têm exatamente as mesmas chaves, e toda chave usada no código existe.
- **Frontend (Playwright com mocks, 360 px):** por tela (login, família, compras, despensa, calendário, receitas, insights, mercados, catálogo e importação de cupom), padrão `pt` sem texto em inglês (SC-001); troca para EN na hora, sem perder formulário nem seleção, com contagem de requisições de carregamento (SC-002); `Accept-Language` enviado; `PUT` ao trocar e aviso na falha; idioma da conta vence o `localStorage`; datas e valores nos dois formatos; sem rolagem horizontal e alvos de 44 px nos dois idiomas (SC-006). Os testes atuais seguem válidos com o helper que grava `en` no `localStorage` (Q8).
- **Verificação de texto restante (SC-005):** teste que percorre `src/**/*.tsx` e `src/services/*.ts` e falha se houver literal visível fora dos dicionários (JSX com texto solto, `aria-label`, `placeholder` e `title` literais), com lista curta e explícita de exceções (dados, unidades, símbolos).
- **Regressão:** suítes do backend e do frontend verdes.

## Alternativas

- **Só `localStorage`:** não acompanha a pessoa; descartado (Grill Q1).
- **Traduzir erros por `code` no frontend:** muitas mensagens não têm `code`; descartado (Grill Q3).
- **`react-i18next`:** dependência sem necessidade; descartado (Grill Q4).
- **Campo `key` nos feriados:** muda o contrato da 029; descartado (Grill Q5).

## Riscos Técnicos

- Texto fixo esquecido: coberto pelo teste de SC-005 e pelas telas nos dois idiomas (Grill K1).
- Testes de backend que comparam texto de erro em português continuam válidos (padrão `pt`); os que comparam texto em inglês de feriado passam a usar o idioma explícito.
