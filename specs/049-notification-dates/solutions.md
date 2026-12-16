# Solutions: Feature 049 - Notification Dates

**Feature Branch**: `spec/049-notification-dates`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q4).

## Objetivo

Corrigir a data e a ordem dos avisos e fazer o sino reler sozinho. Só frontend; sem biblioteca nova.

## Contrato de API

Nenhuma mudança. Backend, rotas, banco e chaves de "lido" ficam como na 047.

## Decisões Técnicas

### Avisos (`frontend/src/services/notifications.ts`)

- `AppNotification` troca `at` (epoch) e `ago` por:
  - `day: string`: dia de referência `YYYY-MM-DD` em `America/Sao_Paulo`. Compromisso, data especial e conta: o dia do fato (o primeiro dia da janela, hoje para evento em curso). Item da lista: o dia em que foi adicionado. Estoque baixo e sugestão: hoje.
  - `when?: string`: rótulo de data; `undefined` para `pantry` e `suggestion`.
  - `addedAt?: number`: epoch do item da lista, só para o desempate dentro do tipo.
- Remover `windowStart` e `agoLabel` do uso de ordenação. O rótulo vem de uma função `whenLabel(day, today, past)`:
  - fato futuro ou de hoje: `notifications.when_today`, `notifications.when_tomorrow`, `notifications.when_days` ("em {count} dias");
  - item da lista (passado): as chaves `notifications.ago_*` existentes.
- Títulos sem o dia: `notifications.event` e `notifications.special` viram `{title}`; `notifications.bill` vira "Conta {name}: vencimento" / "Bill {name}: due". Os rótulos novos vão em `i18n/pt/shell.ts` e `i18n/en/shell.ts` ("hoje", "amanhã", "em {count} dias"; "today", "tomorrow", "in {count} days"). Chaves de aviso e `read` não mudam.

### Ordem

`distance = |dias entre day e hoje|`. Ordenar por `distance` crescente; empate por índice em `notificationTypes` (o tipo `special` cobre aniversário e feriado); empate seguinte: item da lista por `addedAt` decrescente, demais por `title.localeCompare`. Assim todo aviso de hoje (inclusive estoque baixo e sugestão) fica acima de qualquer aviso de outro dia.

### Releitura (`frontend/src/components/useNotifications.ts`)

- `setInterval` de 5 minutos (`NOTIFICATION_REFRESH_MS = 300000`, exportada) no mesmo `useEffect` da escuta de `visibilitychange`; a cada disparo chama `refresh()` só se `document.visibilityState === 'visible'`. Limpa o intervalo na desmontagem.
- `refresh` ganha o parâmetro `silent` (o intervalo chama `refresh({ silent: true })`). A releitura periódica não passa o estado para `loading` e, se falhar com avisos já exibidos, mantém `ready` e os dados anteriores. Nos demais disparos (`visibilitychange`, `retry`, abertura) o comportamento da 047 não muda: qualquer falha vai a `error`.
- O `now` de cada carga é o da releitura, o que recalcula "hoje" na virada do dia.

## Validação

- Unidade (`notifications`): rótulos "hoje", "amanhã", "em 3 dias"; item da lista "ontem"; despensa e sugestão sem rótulo; compromisso de hoje acima de conta em 5 dias; despensa acima de conta de amanhã; empate por tipo; chaves iguais às da 047.
- Playwright (`notifications-bell.spec.ts`), com `page.clock` e respostas mockadas (o frontend não tem teste de unidade de hook e não ganha biblioteca): releitura aos 5 minutos com aba visível, nenhuma com aba oculta, sem "carregando", falha silenciosa mantém a lista.
- Playwright (`notifications-bell.spec.ts`): lista a 360 px, PT e EN, com avisos de hoje e de dias seguintes na ordem esperada; ajustar os testes da 047 afetados (K2).
