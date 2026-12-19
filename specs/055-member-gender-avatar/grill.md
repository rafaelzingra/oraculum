# Grill: Feature 055 - Member Gender Avatar

**Feature Branch**: `spec/055-member-gender-avatar`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 055, Guardrails), `specs/053-cozy-visual-refresh`, `avatars.ts`, `Avatar.tsx`, `FamilyPage.tsx`, `App.tsx` (`handleCreateMember`, `handleUpdateMember`), `services/member.ts`, `types/member.ts`, pacote `member` do backend, migrations (última: V19).

## Perguntas obrigatórias

- **Dependências reais**: 004, 010 e 053 estão concluídas (campos e rotas de membro, nascimento da 010, `Avatar` da 053). Sem BLOQUEIO.
- **Insumos externos**: nenhum (sem conta, credencial ou dado real).

## Limites Já Documentados

- **D1 - Critical**: gênero opcional, padrão não informado; existentes mantêm o sorteio atual (Product Vision).
- **D2 - Critical**: bonequinhos são pessoas com tons de pele variados, como na 053 (Product Vision).
- **D3 - Critical**: nada de emoji à mão, foto, idade, ou outro uso do gênero (Product Vision).
- **D4 - Important**: dois temas, dois idiomas, 360 px (`docs/ui-guidelines.md`).

## Questões Resolvidas

- **Q1 - Emojis de cada grupo**: Decidido no modo autônomo (2026-12-19), revisar: opção A, masculino `👨🏻 👨🏼 👨🏽 👨🏾 👨🏿 👨🏽‍🦱`, feminino `👩🏻 👩🏼 👩🏽 👩🏾 👩🏿 👱🏻‍♀️`, e não informado mantém exatamente a lista atual da 053 (inclusive crianças e idosos). Assim o bonequinho de quem já existe não muda sem o Rafael editar. Alternativas: B) não informado só com 🧑 em tons de pele (neutro, mas muda o bonequinho de todos os membros atuais, contra a decisão do Product Vision); C) incluir meninos, meninas, idosos nos grupos (a idade fica fora de escopo).
- **Q2 - Cor pastel**: Decidido no modo autônomo (2026-12-19), revisar: opção A, a cor continua vindo só do id, igual hoje; trocar o gênero muda só o emoji. Alternativas: B) cor por gênero (azul e rosa: estereótipo e perde a variedade).
- **Q3 - Onde se informa e quantas chamadas**: Decidido no modo autônomo (2026-12-19), revisar: opção A, lista de seleção no formulário de novo membro (vai no `POST`) e na edição (rota própria `PATCH .../gender`, chamada só se o valor mudou, no mesmo padrão do nascimento da 010). Alternativas: B) alterar o `PATCH` de nome para receber tudo (muda contrato existente e seus testes); C) só na edição (cadastro exigiria editar depois).
- **Q4 - Valor inválido**: Decidido no modo autônomo (2026-12-19), revisar: opção A, 400 com código `INVALID_GENDER`, sem gravar; gênero ausente no `POST` vira `UNSPECIFIED`, mas `null` ou ausente no `PATCH /gender` é inválido. Alternativas: B) tratar inválido como não informado (esconde erro do cliente).
- **Q5 - Rótulos**: Decidido no modo autônomo (2026-12-19), revisar: opção A, "Gênero": Não informado / Masculino / Feminino (en: Gender: Not specified / Male / Female). Alternativas: B) "Homem / Mulher" (menos preciso e exclui crianças).
- **Q6 - Migration**: Decidido no modo autônomo (2026-12-19), revisar: opção A, `V20__member_gender.sql` (a última migration do repositório é a V19; o "022" do Product Vision era estimativa e nenhuma feature reserva V20 ou V21), coluna `NOT NULL DEFAULT 'UNSPECIFIED'` com `CHECK`. Alternativas: B) V22, como no Product Vision (deixaria buraco na numeração sem motivo).

## Riscos

- **K1 - Minor**: se outra feature em andamento também usar a V20, quem mergear depois renumera a sua para a próxima livre (o Flyway sem `outOfOrder` recusa migration mais antiga que a aplicada).
- **K2 - Minor**: emoji com sequência ZWJ (`👨🏽‍🦱`, `👱🏻‍♀️`) pode aparecer como dois símbolos em aparelho antigo; o nome ao lado basta (já era assim na 053).
