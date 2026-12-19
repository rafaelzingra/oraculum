# Tasks: Member Gender Avatar

**Input**: Documentos em `specs/055-member-gender-avatar/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [grill.md](grill.md), [solutions.md](solutions.md)

**Organization**: Tarefas por user story. Regras ficam na Spec e o desenho no Solutions; as tarefas só os referenciam.

**Bloqueio**: as tasks são feitas na `feat/055-member-gender-avatar`, criada a partir da `spec/055-member-gender-avatar` sem esperar merge, com PR único de docs e código (modo autônomo, `docs/workflow.md`), um commit por task citando o ID. Sem BLOQUEIO: não há insumo externo.

## Phase 1: Backend (US1)

- [x] T001 [US1] **Banco e modelo**: `V20__member_gender.sql`, enum `Gender`, `FamilyMember`, `FamilyMemberRepository`, `gender` em `FamilyMemberResponse` e mapper único usado também por `FamilyController.clearPrimary` ([Solutions, Banco](solutions.md#banco)).
- [x] T002 [US1] **Rotas**: `gender` no `POST`, `PATCH /{memberId}/gender`, `InvalidGenderException`, mensagens pt/en e testes de integração e unidade, incluindo gênero inválido, JSON malformado e `DELETE /families/me/primary-responsible` devolvendo `gender` ([Solutions, Contrato de API](solutions.md#contrato-de-api)).

## Phase 2: Frontend (US1, US2)

- [ ] T003 [US1] **Tipos, serviço e formulário**: `MemberGender`, `isMember`, `createFamilyMember`, `updateMemberGender`, seleção "Gênero" no novo membro e na edição, textos pt/en ([Solutions, Frontend](solutions.md#frontend)).
- [ ] T004 [US2] **Bonequinho**: `avatarFor(id, gender)`, `Avatar` e `DashboardPage`, com testes unitários da estabilidade, dos grupos e da regressão do não informado ([Solutions, Validação](solutions.md#validação)).

## Phase 3: Fechamento

- [ ] T005 **Testes e gates**: Playwright dos casos do Solutions e ajuste dos specs que mockam membros (agora com `gender`); paridade pt/en e `no-literal-text`; contraste e 360 px nos dois temas; prints de celular do cadastro de membro e do Dashboard no PR; suíte do backend, `tsc`, lint e Playwright verdes.

## Dependências

T001 antes de T002; T002 antes de T003; T003 antes de T004; T005 por último.
