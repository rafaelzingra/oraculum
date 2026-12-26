# Solutions: 076 - Live Shopping List

## Decisão

Só frontend. Um hook novo repete `GET /families/me/shopping-list` a cada 10 s enquanto a lista está visível e em uso, e `ShoppingList` aplica o resultado sem piscar. Reaproveita `listShoppingList`, `fetchSuggestions`, `recoverList` e o padrão de `useNotifications` (`visibilitychange` mais `setInterval`). Descartado: endpoint de "mudou desde" e conexão permanente (Grill Q1, fora de escopo).

## Contrato de API

Sem mudança. Usa o `GET /families/me/shopping-list` de hoje (200 com a lista; 401 ou 403 sessão vencida). Sem parâmetros.

## Dados

Sem mudança.

## Segurança

Sem mudança: o endpoint já filtra pela família da sessão. A consulta periódica só roda com sessão ativa; 401 ou 403 para o ciclo.

## Componentes

`frontend/src/components/useLiveList.ts`:

```ts
useLiveList({
  enabled: boolean,                 // primeira carga concluída (com ou sem erro não-auth), sem erro de sessão
  read: (signal) => Promise<Result>, // listShoppingList
  mutationCount: () => number,      // contador de mutações do componente
  busy: () => boolean,              // mutação em andamento; lê o ref `pending.current`, nunca estado React
  onItems: (items) => void,         // aplica a resposta aceita
  onAuthExpired: () => void,
})
```

- **Ciclo (R1, R2):** `setInterval` de 10 s que só consulta com `visibilityState === 'visible'` e `Date.now() - lastActivity < 10 min`. Listeners de `visibilitychange` (consulta imediata ao ficar visível, se ativo) e de atividade (`pointerdown`, `keydown`, `touchstart` em `window`, passivos; `scroll` em `window` com captura, pois não borbulha), que atualizam `lastActivity`; o primeiro toque depois da pausa consulta na hora e reinicia o intervalo. Cleanup remove tudo.
- **Uma válida por vez:** cada consulta tem um `AbortController`, passado a `read(signal)`. Com uma em curso, o ciclo não abre outra. Ela é cancelada depois de 8 s (`LIVE_LIST_TIMEOUT_MS`), ao voltar à aba e no primeiro toque depois da pausa, que consultam na hora. Resposta que não é da consulta atual é descartada.
- **Descarte (R3, Q3):** ao sair, guarda `mutationCount()`; ao chegar, descarta se mudou, se `busy()` (lido do ref na hora, não de closure) ou se o componente desmontou.
- **Silêncio (R4, R5):** falha de rede, 5xx ou formato inválido: não faz nada. `authExpired`: chama `onAuthExpired` e para.

`ShoppingList.tsx`:

- `mutationCount` é um `useRef` incrementado no início e no fim de `runMutation`.
- `onItems` usa `setItems((current) => mergeItems(current, incoming))`: se iguais campo a campo devolve `current` (sem re-render, R6); senão: itens que continuam mantêm a posição atual (objeto reaproveitado se idêntico, valor do servidor na mesma posição se mudou), removidos saem e novos entram no fim na ordem do servidor (R6). `mergeItems` é função pura em `frontend/src/utils/mergeItems.ts`.
- A decisão "mudou?" precisa sair do updater (que deve ser puro); por isso `ShoppingList` mantém `itemsRef` espelhando `items` (atualizado em effect) e `onItems` faz `merged = mergeItems(itemsRef.current, incoming)` e `setItems(merged)` só se mudou. Leitura velha do ref é inofensiva: toda mutação incrementa o contador e a resposta que chega durante ou depois dela é descartada. Lista que esvazia zera `confirmingFinish`.
- Quando `mergeItems` muda o conjunto, chama `refreshSuggestions({ silent: true })` (R7); sem mudança, não chama. A variante silenciosa não faz `setSuggestionError` nem mostra `<Message tone="error">` na falha; só a atualização periódica a usa, as chamadas de hoje seguem como estão.
- `onItems` aceito também faz `setLoadError(null)` se havia erro não-auth da primeira carga; `enabled` fica falso só com erro de sessão (flag própria, não o texto de `loadError`). Nenhuma outra tela muda.
- `onAuthExpired` define `loadError` com `translate('app.state_unknown_sign_in')`, como `recoverList`.
- Sem estado de carregando, sem `notice`, sem texto novo em i18n. `openMenuId`, `confirmingFinish` e a caixa de busca ficam intactos; item que sumiu leva o menu junto.

## Testes

- **"Unitário" (specs Playwright sem `page`, pois o projeto não tem Vitest):** `merge-items.spec.ts` cobre `mergeItems`; o `useLiveList` é testado pelos testes de tela de `shopping-live.spec.ts` com relógio simulado (`page.clock`). Cobertura: `mergeItems` (igual devolve a mesma referência, ordem, item novo, removido, status e fixação); `useLiveList` (10 s só visível e ativo, pausa aos 10 min e retomada imediata no toque, visibilitychange, uma por vez, descarte por mutação, falha silenciosa, 401, cleanup).
- **Playwright (uma página a 360 px sobre um servidor simulado; a mudança "da outra sessão" é feita no estado do servidor; um teste usa dois contextos do navegador sobre o mesmo servidor, em que um marca e o outro vê):** marcar, adicionar, remover, fixar e finalizar aparecem na página sem ação, em até 12 s; menu aberto, confirmação de finalizar e texto de busca sobrevivem a uma atualização; sem consulta com aba oculta; sugestões só relidas com mudança; nenhuma chamada fora da tela da lista; com a lista parada por 10 min (relógio simulado), as chamadas ficam em cerca de 60 (C9).
- Gates: `tsc`, lint e suítes; backend sem mudança, mas a suíte roda.
