# Solutions: Feature 053 - Cozy Visual Refresh

**Feature Branch**: `spec/053-cozy-visual-refresh`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend. Primeiro os tokens e a fonte (base), depois shell, Dashboard e demais telas usando-os. Nada de backend, banco ou rota.

## Contrato de API

Nenhuma mudança. As telas continuam lendo os serviços atuais (`dashboard.ts`, `member.ts`, `calendar.ts`, `billReminders.ts`, `shoppingList.ts`). Leituras novas no Dashboard, todas de endpoints existentes: `listFamilyMembers`, `listSpecialDates` e `listBillReminders`.

## Tokens e fonte

- `styles/tokens.css`: novos tokens nos dois temas (046): `--bg-cozy` (creme / roxo-acinzentado escuro), `--pastel-lilac|mint|peach|yellow|pink|blue` e seus `-ink` de texto, `--radius-card` (20-24 px), `--radius-pill`, `--shadow-soft`. Cartões e cor principal roxa mantêm os tokens atuais.
- Fonte: dependência `@fontsource-variable/nunito` (subsets latin e latin-ext, `font-display: swap`) declarada em `@font-face` no `index.css` (só os arquivos latin e latin-ext do pacote); `index.css` passa a `"Nunito Variable", "Segoe UI", Tahoma, sans-serif`. Sem CDN.
- Emojis: texto Unicode na fonte do aparelho; `aria-hidden` quando só decorativos, com o texto ao lado como nome acessível.

## Componentes novos (só apresentação)

- `Avatar` (bonequinho): recebe `id` e `name`; escolhe, por hash simples do `id`, um emoji de pessoa e uma cor pastel de listas fixas (`avatars.ts`); usado só na fileira do Dashboard. O avatar do cabeçalho (inicial do e-mail) não muda.
- `greeting.ts`: função pura do horário local (`Date`) para a chave de tradução e o emoji (Q5), sem nome; testável com horário simulado.
- `eventEmoji.ts`: `AgendaKind = 'event' | 'bill' | 'birthday' | 'holiday'` para emoji (📌, 💡, 🎂, 🎄). O tipo não existe em `CalendarEvent` nem em `NextEvent`: vem da fonte (`CalendarEvent` é `event`, `BillReminder` é `bill`, `SpecialDate.kind` `BIRTHDAY`/`HOLIDAY` é `birthday`/`holiday`).
- `AgendaItem`: `{ kind, id, title, day (YYYY-MM-DD), timeLabel? }`, montado por funções puras em `dashboard.ts` (Hoje na família) e em `FamilyCalendar` (Vem aí).
- `services/agenda.ts`: casa das funções puras compartilhadas `effectiveDay`, `agendaOrder`, `eventItem`, `specialItem`, `billItem`, `nextBillDay` e `buildUpcoming`; `dashboard.ts` e `FamilyCalendar` só as usam.
- `ProgressBar`: valor e total, com texto "N de M no carrinho" e porcentagem.
- `StatCard`: emoji, número grande, linha curta e cor pastel.

## Por tela

- **Shell** (`Layouts.tsx`): barra inferior flutuante e arredondada com emoji e destino atual destacado; sidebar em cartão no desktop; emojis nos itens (Q10); cabeçalho com os botões da 048.
- **Dashboard**: saudação e data; quatro `StatCard` dos blocos de `dashboard.ts` (cada bloco mantém erro e reconexão); mais dois blocos independentes, no padrão `useBlock` (carregando, erro com "Tentar de novo", vazio) dos cartões:
  - Bonequinhos: `listFamilyMembers`, fileira de `Avatar` com rolagem horizontal interna; vazio não mostra a fileira.
  - "Hoje na família" (`loadToday`): `listCalendarEvents(hoje, depois de amanhã)`, `listSpecialDates` no mesmo intervalo e `listBillReminders` com vencimento hoje ou amanhã, calculado por `billDay(ano, mês, dueDay)` (`calendarDates.ts`) para o mês de cada uma das duas datas: `dueDay` 29 a 31 vence no último dia de meses curtos, como na agenda e em `notifications.ts`, e a data de amanhã cobre a virada do mês. Calendar desconectado ou a reconectar é ignorado; erro só se as três leituras falharem; falha parcial mostra o que veio. Ordem: hoje antes de amanhã, dia inteiro antes de com horário.
- **Lista de compras**: `ProgressBar`, `ProductThumb` com emoji (já vindo de `categoryEmoji` em `types/product.ts`) e fundo pastel por categoria (mapa categoria para token, no mesmo arquivo), mensagem "Tudo pronto! 🎉"; subtítulos repetidos saem.
- **Agenda**: emoji nos dias com item (`FamilyCalendar`) e lista "Vem aí ✨": até 5 `AgendaItem` de hoje em diante, tirados só do que o componente já tem em `byMonth`, `specialByMonth` e `bills` (sem leitura nova); conta entra na próxima ocorrência do vencimento, calculado por `billDay`. Não busca o mês seguinte: perto do fim do mês pode haver menos de 5 (Grill Q12).
- **Demais telas** (Despensa, Compras Realizadas, Mercados, Análises, Receitas, Família, Notificações, login e convite): fundo, cartões, títulos com emoji e remoção de subtítulos redundantes; sem mudar campos nem fluxos.
- **`ProductThumb`**: só acrescenta o fundo pastel por categoria (Q9); a tabela de emojis não muda.

## Textos

Chaves novas e alteradas nos dicionários pt e en (saudações sem nome, "no carrinho", "Tudo pronto!", "Hoje na família", "Nada marcado por hoje", "Vem aí", nomes do menu). Chaves de subtítulos removidos saem dos dois. Paridade e `no-literal-text` continuam valendo.

## Validação

- Playwright (mocks): saudação com relógio simulado (manhã, tarde, noite), Dashboard completo e com bloco em erro, fileira de bonequinhos carregando, com erro e vazia, "Hoje na família" com os quatro tipos, amanhã na virada do mês, vazia, com falha parcial e com erro total, família de 1 e de 8 pessoas (bonequinho estável entre recargas), progresso 0%, parcial e "Tudo pronto!", agenda com emojis e "Vem aí" vazio, cheio e com menos de 5, pt e en, 360 px e 1280 px, claro e escuro.
- Teste unitário: toda categoria de `productCategories` tem emoji e fundo pastel definidos.
- Contraste (axe ou checagem de cores) nas telas principais nos dois temas.
- Ajustar os specs existentes cujos seletores dependiam de subtítulos ou do menu sem emoji.
- Prints de celular nos dois temas para o PR.
