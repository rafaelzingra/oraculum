# Tasks: Language Selection

**Input**: Documentos em `specs/044-language-selection/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras, decisões e contrato ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/044-language-selection`, criada a partir da `spec/044-language-selection` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO: não há insumo externo.

## Phase 1: Backend (US1, US2)

- [ ] T001 [US2] **Idioma na conta**: migration `V13`, `User`/`UserRepository`/`AuthDtos`, `GET /auth/me` e `POST /auth/register` com `language` (`pt` em conta nova) e `PUT /auth/me/language`, com o matcher `HttpMethod.PUT, "/auth/me/language"` como `authenticated()` no `SecurityConfig`, antes do `denyAll` ([Solutions, Contrato e Backend](solutions.md#contrato-de-api)). Ponto de entrada 401 (`HttpStatusEntryPoint`) para `/auth/me/language`, como o calendário e as fotos. Testes de integração, incluindo 401 sem sessão.
- [ ] T002 [US1] **Idioma da requisição e mensagens**: `LocaleResolver`, `messages_pt`/`messages_en`, componente `Messages`; mover as mensagens de erro de todos os módulos para os pacotes, mantendo `code` e status; testes de idioma e de paridade de chaves.
- [ ] T003 [US1] **Feriados e aniversários**: títulos por chave e idioma em `BrazilianHolidays` e `SpecialDatesService`, com o aniversário em `birthday.title` com nome e idade ([Solutions](solutions.md)); ajustar os testes da 029 e do painel (031), que hoje esperam "{nome}'s birthday (turns N)".

## Phase 2: Base do frontend (US2)

- [ ] T004 [US2] **i18n e seletor**: `src/i18n` (dicionários tipados, provedor, `translate`, `format.ts`), `installApiLanguage`, `LanguageSwitch` no cabeçalho e no login, `<html lang>`, `PUT` ao trocar com aviso de falha, descarte de avisos na troca; resposta sem `language` mantém o idioma local; helper Playwright que grava `en` no `localStorage` nos testes atuais ([Solutions, Frontend](solutions.md#frontend)).

## Phase 3: Telas em PT e EN (US1)

- [ ] T005 [US1] **Login, layout e Família**: `App.tsx`, `Layouts.tsx`, `FamilyPage`, `FamilyAccess`, `InvitationScreen`, serviços `auth`, `family`, `member`, `invitation`, `federatedAuth`.
- [ ] T006 [US1] **Catálogo e Compras**: `ProductCatalog`, `CategorySelect`, categorias da 019, `PurchaseList`, `PurchaseRegistration`, `PurchaseFormFields`, `ReceiptImport`, `ShoppingList`, `ShoppingMenu`, `ProductPhotoDialog`, `ProductCard`, `ProductActions` (grade da 042: "Close" e os `aria-label` com nome, como `Actions for ${name}`, usam `t` com parâmetro), `StorePage` e serviços relacionados; valores com `formatMoney`.
- [ ] T007 [US1] **Calendário e contas**: `FamilyCalendar`, `CalendarEventForm`, `CalendarEventItem`, `BillReminder*`, `calendarDates`; relê feriados e aniversários na troca (Q5).
- [ ] T008 [US1] **Painel, Despensa, Receitas, Insights**: `DashboardPage`, `PantryPage`, `RecipesPage`, `InsightsPage` e serviços; datas e números por idioma. Textos de receita do catálogo ficam como estão.

## Phase 4: Fechamento

- [ ] T009 **Testes Playwright**: por tela no padrão `pt`, troca para EN sem recarregar e sem perder formulário ou seleção, `Accept-Language`, `PUT` e falha, conta vence `localStorage`, datas e valores nos dois formatos (Solutions, Validação).
- [ ] T010 **Texto restante**: teste que falha com literal visível fora dos dicionários, com lista de exceções.
- [ ] T011 **Celular e gates**: 360 px nos dois idiomas, sem rolagem horizontal, alvos de 44 px, prints de uma tela nos dois idiomas no PR, suítes do backend e do frontend verdes.

## Dependências

T001 antes de T004; T002 antes de T003; T004 antes de T005 a T008 (que podem seguir em qualquer ordem); T009 a T011 por último.
