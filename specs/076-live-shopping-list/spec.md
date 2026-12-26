# Spec: 076 - Live Shopping List

**Branch:** `spec/076-live-shopping-list` · **Data:** 2026-12-25 · **Origem:** Feature 076 da visão do produto

## Contexto e limites

Hoje cada adulto vê a lista de quando abriu a tela. O que o outro marca, adiciona, remove, fixa ou finaliza só aparece depois de recarregar, e a família compra em dobro ou esquece item. O objetivo é a lista aberta se atualizar sozinha, em até uns 10 segundos, sem atrapalhar quem está usando.

**Fora de escopo:** uso sem sinal (077); aviso, som ou destaque dizendo quem mudou; mostrar quem está com a lista aberta; atualização sozinha em Painel, Despensa e Compras feitas; conexão permanente (WebSocket ou SSE); push.

**Decisões:** as do roadmap (pedido do Rafael, 2026-12-26; revoga o "tempo real" da 047 e da 049 só para a lista de compras):

- consulta ao servidor a cada 10 segundos, só com a lista aberta, visível e em uso;
- depois de 10 minutos sem toque, para; volta com atualização imediata no primeiro toque (ADR-002: lista esquecida aberta não mantém o banco acordado; custo dentro do teto);
- sugestões só são relidas quando a lista muda;
- falha de atualização: a lista fica na tela, a próxima tentativa segue sozinha, sem mensagem; sessão vencida: a tela pede para entrar;
- mesmo item mudado pelos dois: vale a última mudança.

O [Grill](grill.md) resolveu o resto (ver Regras).

## Histórias

### US1 - Ver a mudança do outro sozinha (P1)

Como adulto da família, quero que a lista aberta mostre o que o outro fez, para não comprar em dobro nem esquecer item.

1. **Dado** a lista aberta nos dois celulares, **quando** um marca, desmarca, adiciona, remove ou fixa um item, **então** o outro vê a mudança em até uns 10 segundos sem tocar em nada.
2. **Dado** o mesmo cenário, **quando** um finaliza a compra, **então** o outro vê a lista pós-ciclo no mesmo prazo.
3. **Dado** o celular bloqueado ou o app em segundo plano, **quando** a pessoa desbloqueia ou volta para o app, **então** a lista se atualiza na hora.
4. **Dado** a lista parada por 10 minutos sem toque, **quando** a pessoa toca de novo, **então** a lista se atualiza na hora e as consultas voltam.

### US2 - A atualização não atrapalha (P1)

Como quem está usando a lista, quero que a atualização passe despercebida, para não perder o que estava fazendo.

1. **Dado** uma atualização que traz mudança, **quando** ela chega, **então** a tela não pisca, não mostra "carregando", não rola e os itens que continuam não mudam de lugar.
2. **Dado** o menu de um item aberto, a confirmação de finalizar aberta ou texto na busca, **quando** a atualização chega, **então** nada disso fecha ou apaga (salvo o que depende de item que sumiu, ver bordas).
3. **Dado** uma consulta em andamento, **quando** a pessoa marca um item, **então** a resposta atrasada não desfaz a marcação.

### Casos de borda

- O outro removeu o item cujo menu está aberto: o menu some com o item. O outro finalizou com a confirmação aberta: a confirmação some se a lista ficar vazia; senão continua.
- Falha de rede, 5xx ou resposta inválida: lista e sugestões ficam como estão, sem mensagem; nova tentativa no próximo ciclo. Vale também para a releitura de sugestões disparada pela atualização: sua falha não mostra mensagem.
- Primeira carga falhou por motivo que não é sessão (mensagem de erro no lugar da lista): a consulta periódica roda mesmo assim; a primeira resposta aceita limpa o erro e mostra a lista.
- 401 ou 403: a tela mostra o pedido de entrar de novo (mesmo texto de hoje).
- Pessoa sem família, lista ainda carregando pela primeira vez ou erro de sessão: não há consulta periódica.
- Troca de aba ou de tela do app: a consulta para ao sair da lista.
- Uma mutação da própria pessoa em andamento: a consulta periódica daquele ciclo é pulada.
- Resposta idêntica ao que está na tela: nada é re-renderizado.

## Regras

- **R1:** consulta a cada 10 s, só com a lista montada, `document.visibilityState === 'visible'` e atividade nos últimos 10 min. Atividade é toque, clique, tecla ou rolagem na página.
- **R2:** ao voltar a ficar visível, ou no primeiro toque depois da pausa por inatividade, a consulta é imediata e o ciclo de 10 s recomeça. Só uma consulta vale por vez: a que passa de 8 s sem resposta é abandonada, e a pendente na volta da pessoa é trocada por uma nova. A resposta de consulta abandonada é sempre descartada.
- **R3:** resposta atrasada é descartada se, depois de a consulta sair, houve mutação da própria pessoa (iniciada ou concluída). Vale o que a pessoa acabou de fazer; o próximo ciclo traz o estado do servidor.
- **R4:** a atualização é silenciosa: sem estado de carregando, sem mensagem de sucesso e sem mensagem de falha. Só a falha de sessão (R5) aparece.
- **R5:** 401 ou 403 na consulta mostra o pedido de entrar de novo e para as consultas; falha de rede ou outra não mostra nada.
- **R6:** os itens que continuam na lista mantêm a posição atual na tela (inclusive os adicionados localmente no fim); itens novos vindos do servidor entram no fim, na ordem em que o servidor os mandou; removidos saem. Itens sem mudança mantêm a mesma identidade para não re-renderizar.
- **R7:** as sugestões só são relidas quando a lista mudou na atualização (item novo, removido ou com status ou fixação diferente).
- **R8:** mudança do mesmo item pelos dois: vale a última que chegar ao servidor (comportamento do backend de hoje, sem versionamento).
- **R9:** só a lista de compras consulta sozinha; Painel, Despensa e Compras feitas continuam como são.

## Interface

- **Referência:** sem mock; a tela é a da 058 e da 075, sem elemento novo.
- **Ações principais:** nenhuma nova.
- **Vazio, carregando e erro:** nenhum estado novo; a atualização nunca mostra carregando. O pedido de entrar de novo reaproveita o texto atual.
- **No celular:** vale em 360 px; nada muda de tamanho ou posição.

## Como saber que ficou certo

- **C1:** com duas sessões da mesma família, o que a primeira faz (marcar, desmarcar, adicionar, remover, fixar, finalizar) aparece na segunda sem ação dela, em até 12 s.
- **C2:** voltar a aba ou o app a visível atualiza em menos de 2 s; aba oculta não faz chamadas.
- **C3:** após 10 min sem atividade (tempo simulado), não há chamadas; o primeiro toque dispara uma na hora e retoma o ciclo.
- **C4:** com menu de item, confirmação de finalizar e texto de busca abertos, uma atualização com mudança não os fecha nem apaga, não rola e não mexe nos itens que ficam, inclusive um item adicionado localmente que ainda não está na ordem do servidor.
- **C5:** resposta atrasada de uma consulta anterior à marcação não desfaz a marcação.
- **C6:** consulta com falha (e releitura de sugestões com falha) não muda a tela nem mostra mensagem; a seguinte funciona; 401 mostra o pedido de entrar; após falha não-auth na primeira carga, a consulta seguinte bem-sucedida limpa o erro e mostra a lista.
- **C7:** sugestões não são consultadas quando a lista não mudou.
- **C8:** não há duas consultas válidas ao mesmo tempo nem consulta depois de sair da lista; uma consulta sem resposta não impede a próxima nem a atualização na volta ao app.
- **C9:** diff sem arquivos de backend, infraestrutura ou i18n; lista parada por 10 min fica no teto de cerca de 60 chamadas (testado na T004).
