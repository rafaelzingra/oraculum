# Grill: Feature 029 - Birthdays & Holidays

**Feature Branch**: `spec/029-birthdays-holidays`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 029, Guardrails, Family Members), specs 004, 010 e 028 (spec, solutions e código `calendar`), `FamilyMember*`, `V1__baseline.sql` e o mock `calendar.png`.

## Perguntas obrigatórias

- **Dependências reais**: 004 e 028 estão concluídas. Mas a 004 não guarda data de nascimento (`family_member` tem só nome e responsável; a 010 também a deixou fora). A Feature precisa, portanto, acrescentar o campo opcional (Q1); não depende de feature posterior.
- **Insumos externos**: nenhum. Feriados são calculados no código e nada novo é pedido ao Google. Sem BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: Sem datas comemorativas personalizadas além dos aniversários dos membros (Product Vision).
- **D2 - Critical**: O app não guarda eventos; o Google Calendar é o armazenamento da 028 (Product Vision, 028).
- **D3 - Important**: Todo acesso é filtrado pela família do JWT; membros não têm conta (Family Members).

## Questões Resolvidas

- **Q1 - Data de nascimento**: Decidido no modo autônomo (2026-12-14), revisar: opção A, coluna opcional `birth_date` em `family_member`, editada na tela da família junto do membro, com ano completo (permite mostrar a idade). Alternativas: B) só dia e mês (sem idade); C) tela própria de aniversários (fora do pedido).
- **Q2 - Como aparecem**: Decidido no modo autônomo (2026-12-14), revisar: opção A, aniversários e feriados são derivados a cada leitura por um endpoint próprio, só leitura, sem gravar nada e sem escrever no Google. Alternativas: B) criar eventos no calendário do Google (duplica dado, exige sincronizar quando a data ou o nome muda, e cada edição vira escrita no Google); C) incluir na resposta de `events` da 028 (acopla os dois e uma falha do Google esconderia feriados).
- **Q3 - Sem conexão com o Google**: Decidido no modo autônomo (2026-12-14), revisar: opção A, a tela segue a 028: sem conexão, só o convite de conexão; com conexão, a grade mostra eventos, aniversários e feriados. Alternativas: B) mostrar a grade com aniversários e feriados mesmo sem conexão (muda o estado "sem conexão" da 028).
- **Q4 - Quais feriados**: Decidido no modo autônomo (2026-12-14), revisar: opção A, os feriados nacionais do Brasil (fuso e famílias da 028): 1 jan, Sexta-feira Santa, 21 abr, 1 mai, 7 set, 12 out, 2 nov, 15 nov, 20 nov e 25 dez, calculados no código (a Sexta-feira Santa a partir da Páscoa). Alternativas: B) incluir Carnaval e Corpus Christi (pontos facultativos); C) feriados estaduais e municipais (exigem cadastro por cidade); D) API externa de feriados (dependência e risco de indisponibilidade).
- **Q5 - Quem edita**: Decidido no modo autônomo (2026-12-14), revisar: opção A, quem já edita o nome do membro (010) edita a data. Alternativas: B) só o responsável principal.
- **Q6 - Fevereiro 29**: Decidido no modo autônomo (2026-12-14), revisar: opção A, em ano não bissexto o aniversário aparece em 28 de fevereiro. Alternativas: B) 1º de março.
- **Q7 - Apresentação**: Decidido no modo autônomo (2026-12-14), revisar: opção A, no painel do dia, itens "All day" só de leitura, com rótulo próprio: "Ana's birthday (turns 8)" e o nome do feriado; marcas de cor distinta por tipo na grade, como no mock. Alternativas: B) só marca na grade, sem item no painel.

## Riscos

- **K1 - Minor**: Feriados móveis errados em algum ano. Tratado: teste com a Páscoa de vários anos conhecidos.
- **K2 - Minor**: Dado de nascimento é pessoal, inclusive de crianças. Tratado: opcional, só da própria família, sem log.
- **K3 - Minor**: Feriados mudam por decreto (ex.: 20 de novembro virou nacional em 2024). Tratado: lista no código; mudança vira ajuste simples. Antes de 2024 o 20 nov não aparece.

## Itens para Solutions

- Migration, campo no membro e endpoint de datas.
- Cálculo da Páscoa e dos feriados.
- Marcas e painel no frontend a 360 px.

## Recommendation

**Ready for Solutions**

Q1 a Q7 decididas no modo autônomo para revisão do Rafael. Sem BLOQUEIO.
