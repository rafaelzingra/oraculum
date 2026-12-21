# Grill: Feature 059 - Event Icons

**Feature Branch**: `spec/059-event-icons`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 059, Guardrails), `specs/057-calendar-day-window`, `eventEmoji.ts`, `AgendaItem.tsx`, `FamilyCalendar.tsx`, `agenda.ts`, `dashboard.ts`, `BrazilianHolidays.java`, `SpecialDatesService.java`, `GoogleCalendarRestClient` (`extendedProperties.shared.done`).

## Perguntas obrigatórias

- **Dependências reais**: 028, 029, 053 e 057 estão concluídas (a 057 já grava `extendedProperties.shared.done`, edita com `events.patch` e tem o formulário na janela). Sem BLOQUEIO.
- **Insumos externos**: nenhuma conta nova; usa a conexão Google existente. Só o Google real confirma que a propriedade `emoji` persiste e é lida por outra conta: aceite do Rafael (SC-004), não bloqueia.

## Limites Já Documentados

- **D1 - Critical**: emoji guardado em `extendedProperties.shared`, sem banco próprio (Product Vision).
- **D2 - Critical**: sem escolha, fica 📌; aniversário 🎂 e conta 💡 não mudam.
- **D3 - Important**: `docs/ui-guidelines.md`, estilo da 053, dois temas e idiomas, alvo mínimo e nome acessível por opção.

## Questões Resolvidas

- **Q1 - Quais emojis**: Decidido no modo autônomo (2026-12-19), aprovado pelo Rafael (2026-12-21): opção A, lista curta e fixa de 24 emojis em cinco grupos (saúde, escola, festa, viagem, dia a dia), mais "padrão"; o servidor valida contra a mesma lista. Alternativas: B) teclado de emoji do aparelho (sem nome acessível, aceita qualquer texto no evento, difere entre aparelhos); C) lista maior (grade longa no celular).
- **Q2 - Emoji dos feriados**: Decidido no modo autônomo (2026-12-19), aprovado pelo Rafael (2026-12-21): opção A, tabela fixa no backend por chave do feriado (Solutions), genérico 🎉. Alternativas: B) tabela no frontend pelo título (quebra com o idioma); C) deixar 🎄 para todos (é o problema).
- **Q3 - Dia com vários compromissos**: Decidido no modo autônomo (2026-12-19), aprovado pelo Rafael (2026-12-21): opção A, um emoji de compromisso no dia: o do primeiro não feito por horário (dia inteiro antes); se todos feitos, o primeiro. Alternativas: B) vários emojis na célula (estoura a célula a 360 px); C) sempre 📌 quando houver emojis diferentes (perde a informação).
- **Q4 - Carnaval**: Decidido no modo autônomo (2026-12-19), aprovado pelo Rafael (2026-12-21): opção A, não entra: o Carnaval não está na lista atual de feriados e a feature não muda quais feriados existem; o exemplo do Product Vision era ilustrativo. Alternativas: B) incluir o Carnaval (muda a lista da 029, fora de escopo).
- **Q5 - Onde validar**: Decidido no modo autônomo (2026-12-19), aprovado pelo Rafael (2026-12-21): opção A, o backend recusa emoji fora da lista (400 `INVALID_REQUEST`) e ignora na leitura valor desconhecido, tratando como sem emoji. Alternativas: B) só validar no frontend (qualquer cliente gravaria texto livre no evento da família).
- **Q6 - Editar sem tocar no emoji**: Decidido no modo autônomo (2026-12-19), aprovado pelo Rafael (2026-12-21): opção A, `emoji` é campo do corpo do `POST` e do `PUT`; `""` ou ausente remove a chave. O formulário de edição sempre reenvia o emoji atual. Alternativas: B) rota separada para o emoji (mais um endpoint por um campo do mesmo formulário).
- **Q7 - Emoji e "feito"**: Decidido no modo autônomo (2026-12-19), aprovado pelo Rafael (2026-12-21): opção A, o "feito" continua riscado e não troca o emoji. Alternativas: B) trocar por ✅ (perde a informação do emoji escolhido).

## Riscos

- **K1 - Minor**: o `events.patch` mescla `extendedProperties.shared` por chave; se o Google não mesclar, o "feito" seria perdido ao editar. Coberto por teste do cliente REST (corpo enviado só com as chaves tocadas) e verificado no aceite real (SC-004).
- **K2 - Minor**: emojis com seletor de variação (✏️, ✈️, ❤️) têm que casar byte a byte entre front e back; a lista única é copiada nos dois lados e um teste de cada lado confere a mesma lista.
- **K3 - Minor**: compromissos antigos não têm a propriedade: mostram 📌.
