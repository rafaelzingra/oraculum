# Tasks: Birthdays & Holidays

**Input**: Documentos em `specs/029-birthdays-holidays/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras, decisões e contrato ficam na Spec e no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/029-birthdays-holidays`, criada a partir da `spec/029-birthdays-holidays` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO: não há insumo externo.

## Phase 1: Backend

- [x] T001 [US1] **Data de nascimento do membro**: migration `V10__member_birth_date.sql` (próximo número livre), `birthDate` em `FamilyMember`, repositório e `FamilyMemberResponse`, `PATCH .../members/{memberId}/birth-date` e `birthDate` no `GET members` ([Solutions, Dados e Contrato](solutions.md#dados-migration-v10__member_birth_datesql)). `Clock` injetável (America/Sao_Paulo). Testes de integração: data válida, nula, futura (Clock fixo), anterior a 1900, formato inválido ("2020-13-40", texto) com `INVALID_BIRTH_DATE`, membro de outra família ou inexistente com 400 `MUTATION_REJECTED`.
- [x] T002 [US2] **Feriados e aniversários**: `BrazilianHolidays` (Páscoa, Sexta-feira Santa, 20 nov a partir de 2024) e a regra de aniversários (29/02, ano de nascimento, "turns") ([Solutions, Backend](solutions.md#backend)). Testes unitários, incluindo o SC-003 (2024 a 2030).
- [x] T003 [US2] **Endpoint `special-dates`** com validação de intervalo, isolamento por família e 401 sem cookie ([Solutions, Contrato](solutions.md#contrato-de-api)). Testes, incluindo o SC-002: nada é gravado.

## Phase 2: Frontend

- [x] T004 [US1] **Campo "Birth date"** na edição do membro, com "Clear" e erro de validação; `types/member.ts` e `services/member.ts` ([Solutions, Frontend](solutions.md#frontend)). Teste Playwright com mocks.
- [ ] T005 [US2] **Marcas e painel do dia** em `FamilyCalendar.tsx`: uma chamada `special-dates` por mês em paralelo com `events`, marcas por tipo, itens "All day" de leitura, falha parcial nos dois sentidos (e independência das contas da 030), `aria-label` do dia e estado vazio com datas especiais, rota padrão de `special-dates` (`[]`) e gancho `onSpecialDates` em `frontend/tests/calendar-support.ts`, a partir de `calendar.png` ([Solutions, Convivência com as contas da 030](solutions.md#frontend)). Teste Playwright, incluindo a asserção do SC-002, o SC-001 e um dia com conta, evento, aniversário e feriado que afirma a ordem do painel e as quatro marcas.

## Phase 3: Fechamento

- [ ] T006 **Celular e gates**: 360 px sem rolagem horizontal, alvos de 44 px, screenshots no PR, suítes do backend e do frontend verdes.

## Dependências

T001 e T002 antes de T003; backend (T001 a T003) antes de T004 e T005. T006 por último.
