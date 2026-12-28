# Solutions: Feature 081 - Grouped Notifications

**Feature Branch**: `spec/081-grouped-notifications`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Só frontend. Sem endpoint, migration ou dependência. O contrato de leituras da 047 (`GET` e `PUT /users/me/notification-reads`) não muda: as chaves gravadas continuam por item.

## Modelo

`AppNotification` (em `services/notifications.ts`) ganha `keys?: string[]`, as chaves de leitura que o aviso cobre. Os demais tipos têm só `key` e tratam `keys` como `[key]`. Para `list`, `key` é a identidade do aviso (usada como chave React): `list-group:<email>:<dia>`, para um item ou mais; as chaves gravadas ficam em `keys`. A identidade `list-group` nunca é gravada.

## Agrupamento (`buildNotifications`)

1. Mantém o filtro de hoje: item com `addedAt`, `addedByMe === false`, `addedByEmail` e dentro dos 7 dias.
2. Agrupa por `addedByEmail` (minúsculo) e `todayKey(addedAt)` (Q1).
3. Cada grupo vira um aviso `list`:
   - `keys`: `list:<id>:<addedAt>` de todos os itens do grupo.
   - `read`: todas as chaves de `keys` estão em `readKeys`.
   - `count` (declarado no tipo `AppNotification` como `count?: number`, só em `list`): itens não lidos; se o grupo está todo lido, o total (Q3).
   - `day` e `when`: dia do grupo e rótulo relativo existente (`ago_*`); `addedAt`: o do item mais recente, para o desempate (Q6).
   - Título (nome curto, Q4): `notifications.list` (1 item, texto de hoje com `{name}` de quem adicionou trocando `{email}`) ou `notifications.list_many` com `{who}` e `{count}`, para 2 ou mais (Q5). Contagem do grupo parcial usa só os não lidos, então um grupo de 8 com 3 novos mostra "3 itens".
4. Quando `count` é 1 num grupo maior (só 1 não lido), usa o texto de um item com o nome desse produto (Q7).
5. A ordenação existente (distância do dia, tipo, `addedAt`, título) não muda.

Chaves acima de `MAX_KEY_LENGTH` seguem cortadas como hoje (`slice`) em cada item.

## Nome curto

Função `shortName(email)` em `services/notifications.ts`: parte antes do primeiro "@"; corta no primeiro `.`, `_`, `+` ou `-`; primeira letra maiúscula, resto como veio. Fallback único: se o resultado não tem nenhuma letra (vazio, só números ou símbolos), devolve o e-mail inteiro. Exemplos: `marina.silva@x.com` vira "Marina"; `joao_pedro@x.com` vira "Joao"; `+@x.com` e `123@x.com` viram o e-mail inteiro. É o único caso em que o e-mail aparece.

## Leitura (sino e hook)

- `markRead(keys: string[])` não muda de assinatura. `markTapped` passa a `markTapped(keys: string[], read: boolean)`: sem nenhuma das chaves em `saving`, grava `read ? [] : keys não lidas` (só as que ainda não estão em `pending`/lidas, para não regravar o grupo parcialmente lido); se alguma já está gravando, espera todas as promessas distintas de `saving` das chaves do grupo (`Promise.all`, `true` só se todas deram `true`) e grava as restantes. O desfazer e o `markFailed` da 060 valem para todas as chaves.
- `NotificationBell` passa `notice.keys ?? [notice.key]` nos dois pontos: no toque (`openNotice` e `onAuxClick`) em `markTapped`, e em "Marcar todos como lidos" como `markRead(unread.flatMap((notice) => notice.keys ?? [notice.key]))`, em lotes como hoje. `notice.key` de grupo nunca vai ao `PUT`.
- O selo (`unread.length`) conta avisos, então o grupo conta um (FR-001), sem mudança no cálculo.
- `NotificationBell`: sem mudança visual; o `key` React e o destino (`#shopping-list`) vêm do aviso.
- Marcação otimista: os `keys` do grupo entram em `pending`; um item que chega depois, com chave fora de `keys`, deixa o grupo não lido na releitura (US2).

## Textos

`i18n/pt/shell.ts` e `en/shell.ts`: `notifications.list` passa a usar `{who}` no lugar de `{email}` ("{who} adicionou {name} à lista de compras"); novo `notifications.list_many` ("{who} adicionou {count} itens à lista" / "{who} added {count} items to the list"). Paridade pt/en e `no-literal-text`.

## Testes

- Unitários (`buildNotifications`): 8 itens da mesma pessoa e dia viram 1 aviso com `keys` de 8; duas pessoas e dois dias dão avisos separados; todos lidos mostra o total e `read`; 5 lidos e 3 novos mostra "3" e não lido; item da própria pessoa e antigo fora; 1 item mantém o nome do produto; 8 itens com 1 novo mostra o nome do produto novo e não lido; `shortName` (pontos, underscore, mais, vazio, `123@x.com`); `markTapped` com várias chaves (grava só as não lidas; espera gravação em andamento do grupo).
- Playwright com simulação (`notifications-bell.spec.ts`): grupo de 8 com selo 1; tocar grava as 8 chaves no `PUT` e abre a lista; itens novos depois trazem de volta o não lido com a contagem dos novos; "Marcar todos"; falha do `PUT` mantém o painel aberto (060); e-mail inteiro ausente; pt e en; 360 px e 1440 px nos dois temas.
- Ajustar os specs da 047 e 060 que esperam o e-mail ou um aviso por item.
