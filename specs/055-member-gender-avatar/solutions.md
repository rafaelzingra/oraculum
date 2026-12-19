# Solutions: Feature 055 - Member Gender Avatar

**Feature Branch**: `spec/055-member-gender-avatar`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Coluna nova em `family_member`, campo `gender` nas respostas e rotas de membro, e o frontend passa o gênero ao `Avatar`. Sem serviço novo.

## Banco

`V20__member_gender.sql`: `ALTER TABLE family_member ADD COLUMN gender VARCHAR(12) NOT NULL DEFAULT 'UNSPECIFIED' CHECK (gender IN ('MALE','FEMALE','UNSPECIFIED'))`. Linhas existentes ficam `UNSPECIFIED`.

## Contrato de API

Rotas em `/families/me/members`, autenticadas, sempre escopadas à família do usuário.

- `FamilyMemberResponse` ganha `gender` (`"MALE" | "FEMALE" | "UNSPECIFIED"`, nunca nulo) em todas as respostas de membro (`GET`, `POST`, `PATCH`, `PUT primary` e `DELETE /families/me/primary-responsible`, a de `FamilyController.clearPrimary`).
- `POST /families/me/members`: corpo `{ name, gender? }`; `CreateMemberRequest.gender` é `String`, convertido para o enum `Gender` em `FamilyMemberService.create`, que lança `InvalidGenderException` se não for um dos três valores. Ausente ou nulo vira `UNSPECIFIED`. `201` com o membro.
- `PATCH /families/me/members/{memberId}/gender`: corpo `{ "gender": "MALE" | "FEMALE" | "UNSPECIFIED" }`. `200` com o membro; membro inexistente ou de outra família segue o padrão atual (`member.not_found`, 400).
- Gênero fora dos três valores, ausente ou nulo no `PATCH`, ou JSON malformado: `400` `{ error, code: "INVALID_GENDER" }` com `member.invalid_gender` (pt: "Gênero inválido."; en: "Invalid gender."), nada gravado. No `POST`, gênero inválido também é `400 INVALID_GENDER`, e o membro não é criado.
- Mapper único: `FamilyMemberDtos.FamilyMemberResponse.from(FamilyMember)` (com `gender`) substitui a montagem manual em `FamilyMemberController` e em `FamilyController.clearPrimary`; nenhuma resposta de membro é montada à mão.
- Backend: `Gender` (enum) em `FamilyMember`, `FamilyMemberRepository` (insert, selects, `updateGender`), `FamilyMemberService.updateGender`, `InvalidGenderException` e o tratamento do `HttpMessageNotReadableException` para `/gender` no controller, como no nascimento.

## Frontend

- `types/member.ts`: `MemberGender` e `gender` em `FamilyMember`; `isMember` em `services/member.ts` aceita só os três valores.
- `services/member.ts`: `createFamilyMember(name, gender)` e `updateMemberGender(id, gender)`.
- `avatars.ts`: `avatarFor(id, gender = 'UNSPECIFIED')`. O hash continua o mesmo; a cor é `pastelTones[floor(hash / 12) % 6]` para qualquer gênero (constante 12, o tamanho da lista atual, para a cor nunca mudar). Emoji: `MALE` usa `maleAvatarEmojis[hash % 6]`, `FEMALE` usa `femaleAvatarEmojis[hash % 6]` (listas na Q1 do Grill), `UNSPECIFIED` usa a lista atual.
- `Avatar` recebe `gender` e o `DashboardPage` o passa de `member.gender`.
- `FamilyPage` e `App.tsx`: lista de seleção "Gênero" (componente de seleção existente, senão `<select>` no padrão dos formulários) no novo membro e na edição; `handleUpdateMember` chama `updateMemberGender` depois do nascimento só se mudou, com as mesmas regras de rejeitado e desconhecido (recarrega a lista).
- Textos pt e en: `family.gender`, `family.gender_unspecified`, `family.gender_male`, `family.gender_female`.

## Validação

- Backend (integração e unidade): migration deixa existentes `UNSPECIFIED`; `POST` com gênero válido, ausente, inválido (`"X"`: 400 `INVALID_GENDER`, membro não criado) e com JSON malformado (400); `PATCH /gender` válido, inválido, nulo, JSON malformado e de outra família; `DELETE /families/me/primary-responsible` devolvendo `gender` em cada membro; todas as respostas de membro com `gender`.
- Unitário do frontend: mesmo id e gênero dão o mesmo emoji e cor; `MALE` e `FEMALE` só dão emojis dos seus grupos para centenas de ids; `UNSPECIFIED` dá o resultado de antes (regressão da 053); trocar o gênero muda o emoji e mantém a cor.
- Playwright: cadastrar com gênero, editar, erro ao gravar, fileira do Dashboard com os grupos certos, claro e escuro, pt e en, 360 px.
