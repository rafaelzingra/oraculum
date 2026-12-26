# Spec: 077 - Offline Shopping List

**Branch:** `spec/077-offline-shopping-list` · **Data:** 2026-12-26 · **Origem:** Feature 077 da visão do produto

## Contexto e limites

Muitos mercados não têm sinal. Hoje o app não abre sem internet e, com sinal ruim, cada toque na lista espera o servidor e trava os outros botões. O objetivo é a lista de compras abrir e funcionar sem sinal (marcar, desmarcar e adicionar produtos do catálogo), guardar o que foi feito e enviar quando o sinal voltar.

**Fora de escopo:** as outras telas sem sinal (elas dizem que precisam de internet); sem sinal, finalizar a compra, remover, fixar, sugestões, ler cupom, registrar compra e cadastrar produto; envio com o app fechado; push; app nativo, loja de aplicativos e ícone na tela inicial.

**Decisões:** as do roadmap (pedido do Rafael, 2026-12-26; revoga, só para a lista de compras, o "uso offline" que a 021 deixou de fora). O [Grill](grill.md) resolveu o resto (ver Regras).

## Histórias

### US1 - Abrir e usar a lista sem sinal (P1)

Como adulto da família, quero abrir o app no mercado sem sinal e marcar o que já peguei, para não depender da internet.

1. **Dado** que a lista já foi aberta naquele celular com sinal e a sessão estava ativa, **quando** abro o app sem sinal, **então** caio direto na lista, com os itens da última vez, sem esperar resposta do servidor.
2. **Dado** a lista aberta sem sinal, **quando** marco, desmarco ou adiciono um produto do catálogo, **então** a tela muda na hora e os outros botões continuam livres.
3. **Dado** mudanças feitas sem sinal, **quando** fecho o app e abro de novo, **então** elas continuam na tela e na fila para enviar.
4. **Dado** sinal fraco (o servidor não responde), **então** o comportamento é o mesmo de sem sinal: a lista guardada aparece sem esperar.
5. **Dado** sem sinal, **quando** abro outra tela do app, **então** ela diz que precisa de internet.

### US2 - Enviar quando o sinal volta (P1)

Como quem marcou itens sem sinal, quero que as mudanças cheguem à família sozinhas, para o outro celular ver o que eu fiz.

1. **Dado** mudanças por enviar e o sinal de volta com o app aberto, **então** elas são enviadas sozinhas e o aviso some.
2. **Dado** mudanças por enviar e o app aberto depois, **então** elas são enviadas na abertura.
3. **Dado** que o outro adulto mudou a lista nesse meio-tempo, **então** as mudanças dele continuam, e as minhas valem item por item (ver R6 a R9).
4. **Dado** com sinal, **quando** toco em "finalizar", **então** as mudanças guardadas são enviadas antes.

### US3 - Aviso claro e seguro (P1)

1. **Dado** sem sinal, **então** uma linha de texto diz que está sem sinal e quantas mudanças faltam enviar, e some quando tudo foi enviado.
2. **Dado** sem sinal, **então** os botões que precisam de sinal ficam desligados e a linha diz por quê.
3. **Dado** a sessão vencida (dura 4 horas) e o sinal de volta, **então** a tela pede para entrar, e as mudanças só são enviadas depois, se for a mesma conta na mesma família; com outra conta, são apagadas sem enviar.
4. **Dado** mudanças por enviar, **quando** toco em sair da conta, **então** o app avisa antes; sair apaga tudo o que ficou no celular.

### Casos de borda

- Primeira vez no celular, sem sinal e sem lista guardada: o app se comporta como hoje (não abre sem internet).
- O outro removeu o item ou finalizou a compra: a marcação antiga é descartada em silêncio e nunca traz o item de volta nem marca como comprado um item fixo da lista nova. Produto adicionado sem sinal entra na lista nova.
- Os dois adicionaram o mesmo produto: não duplica.
- Item adicionado sem sinal e depois marcado sem sinal: viram uma mudança só (adiciona já no estado final).
- A mesma pessoa marca e desmarca o mesmo item sem sinal: vale só o estado final.
- Versão nova do app publicada: com sinal abre a última; a cópia guardada só serve sem sinal; as mudanças por enviar não se perdem.

## Regras

- **R1:** só marcar, desmarcar (inclui "voltar para Falta comprar") e adicionar funcionam sem sinal. Finalizar, remover, fixar e as ações das sugestões ficam desligados sem sinal.
- **R2:** "sem sinal" é a última chamada ao servidor ter falhado por rede ou demora (mais de 8 s) ou o navegador avisar que está offline. Qualquer chamada bem-sucedida volta ao normal. Isso vale também para remover, fixar, finalizar e as ações das sugestões, que desistem em 8 s, e para as leituras depois delas: a falha mostra a linha de aviso e nunca troca a lista por um erro. O erro no lugar da lista fica só para sessão vencida ou para quando ainda não há lista.
- **R3:** cada toque de marcar, desmarcar e adicionar vale na hora, com ou sem sinal, e vai para uma fila guardada no celular; o envio acontece em segundo plano e não trava nenhum botão. Marcar, desmarcar e adicionar também não esperam as outras ações. Toque feito enquanto a compra é finalizada: se finalizou, o produto adicionado entra na lista nova e a marcação, que era da lista antiga, não passa para a nova; se não finalizou, tudo é enviado.
- **R4:** a fila guarda no máximo uma entrada por produto, com o estado final desejado. O número do aviso é o número de entradas.
- **R5:** o aviso aparece sem sinal, e com sinal enquanto o envio falhar com mudanças na fila; some quando a fila esvazia e há sinal.
- **R6:** o app envia só o que a pessoa fez, item por item, nunca a lista inteira. No mesmo item vale a última mudança que chegar ao servidor. Adicionar produto que o outro já pôs não duplica.
- **R7:** mudança de marcação feita antes de um item ser removido ou de a compra ser finalizada pelo outro é descartada sem aviso; o item removido não volta.
- **R8:** enquanto há mudanças na fila, a atualização automática da 076 não desfaz o que a pessoa fez: a lista mostrada é a do servidor com as mudanças da fila por cima.
- **R9:** mudança com 4xx do servidor (item sumiu, ciclo mudou) é descartada; com erro de rede, 5xx ou 401/403, fica na fila para tentar de novo.
- **R10:** o que fica no celular: a lista, os nomes dos produtos do catálogo, a fila e o mínimo para saber de quem são (ids da conta e da família e o e-mail, para o menu). Nunca senha, sessão, compras, gastos ou calendário. Sem sair da conta, quem pegar o celular desbloqueado vê a lista.
- **R11:** sair da conta, ou entrar com outra conta ou família, apaga tudo isso. Antes de sair com fila não vazia, o app avisa e pede confirmação. Exceção: sem sinal a saída falha com o erro de hoje e nada local é apagado (a sessão continua ativa, consistente com os dados guardados). Decidido no modo autônomo, revisar; alternativa no [Grill](grill.md) (K3).
- **R12:** a lista guardada abre mesmo com a sessão vencida; ao voltar o sinal, a tela pede para entrar (texto de sessão vencida de hoje) e nada é enviado até a pessoa entrar de novo com a mesma conta e família.
- **R13:** com sinal, o app abre sempre a última versão publicada; a cópia do aplicativo guardada só serve quando não há sinal ou o servidor não responde em 4 s.
- **R14:** na abertura e ao entrar, com lista guardada da mesma conta, se a sessão ou a família não responder em 4 s ou a rede falhar, o app abre no modo sem sinal, e só sai dele depois que a sessão e a família responderem. Sem lista guardada não há limite: o app espera a resposta.

## Interface

- **Referência:** sem mock; mesma tela da 058, com o aviso como uma linha de texto no topo da lista. Sem elemento novo além disso.
- **Ações principais:** nenhuma nova; os botões que precisam de sinal ficam desligados, e a linha de aviso diz por quê.
- **Vazio, carregando e erro:** sem estado novo na lista. Outra tela sem sinal mostra um texto de que precisa de internet. Textos novos em pt e en.
- **No celular:** vale em 360 px, nos dois temas. O PR traz prints: lista aberta sem sinal, com mudanças por enviar, e outra tela sem sinal.

## Como saber que ficou certo

- **C1:** com a lista aberta uma vez e o navegador offline, recarregar a página abre a lista guardada, sem esperar o servidor.
- **C2:** offline, marcar, desmarcar e adicionar mudam a tela na hora, o contador do aviso sobe, e finalizar, remover, fixar e sugestões ficam desligados.
- **C3:** fechar e abrir offline mantém lista e fila; com o sinal de volta, tudo é enviado e o outro contexto vê as mudanças e o aviso some.
- **C4:** o outro removeu um item ou finalizou a compra; a marcação antiga é descartada e não ressuscita o item, nem marca um fixo da lista nova; o produto adicionado offline entra. Se ele já estava na lista nova (fixo mantido) e foi marcado offline, o produto fica e a marcação é descartada.
- **C5:** o mesmo produto adicionado pelos dois não duplica; mudanças em itens diferentes se somam.
- **C6:** sessão vencida: lista guardada abre, volta o sinal, aparece o pedido de entrar, nada é enviado antes; mesma conta envia, outra conta apaga sem enviar.
- **C7:** sair da conta com fila avisa antes; depois de sair, nada da lista fica guardado no celular. Sem sinal a saída falha e o guardado fica (exceção da R11).
- **C8:** nada de senha, sessão, compras ou calendário no armazenamento do navegador.
- **C9:** com sinal, o servidor é consultado primeiro e vale a versão publicada; sem sinal, a cópia guardada serve.
- **C10:** chamadas com sinal fraco (sem resposta) não travam marcar, desmarcar nem adicionar, inclusive durante remover, fixar, finalizar e as ações das sugestões, que desistem em 8 s.
- **C11:** sem serviço novo e sem mudança em `infra/`; a única mudança no backend é a da 077 em Solutions.
- **C12:** o sinal cai e a pessoa toca em remover, fixar, finalizar ou numa sugestão: a lista continua na tela e dá para marcar.
- **C13:** a sessão responde e a família não: a lista guardada abre, e o app só sai do modo sem sinal quando a família responder. Sem lista guardada, uma sessão que demora mais de 4 s não mostra a tela de login.
