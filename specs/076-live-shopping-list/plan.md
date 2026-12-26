# Plan: 076 - Live Shopping List

- **Ordem:** primeiro `mergeItems` (função pura, sem dependência), depois `useLiveList`, depois a ligação em `ShoppingList`, por fim os testes de ponta a ponta. Cada peça é testável sozinha.
- **Integração:** `ShoppingList` entrega ao hook a leitura, o contador de mutações e os callbacks; o hook só chama `onItems` e `onAuthExpired`. Contrato e comportamento em [Solutions](solutions.md).
- **Riscos técnicos:** (1) resposta atrasada desfazendo marcação: contador de mutações e descarte (Solutions, Componentes). (2) Piscar ou mexer itens: `mergeItems` devolve o mesmo estado se nada mudou. (3) `busy` velho em callback: ref; `scroll` não borbulha: captura em `window`. (4) Chamada dobrada no StrictMode: consulta periódica só depois da primeira carga e uma por vez. (5) Teste lento: usar relógio simulado (`vi.useFakeTimers`, `page.clock`).
- **Validação:** duas sessões da mesma família no Playwright; à mão, dois celulares com a lista aberta: marcar, adicionar, remover, fixar e finalizar em um e ver no outro em até uns 10 s; bloquear e desbloquear o celular; deixar 10 min parado e tocar.
