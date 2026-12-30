# Grill: 085 - Reliable Item Removal

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 025, 027, 058, 076, 077 e 079 estão entregues e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos:** nenhum. Sem conta, credencial, serviço ou mudança na AWS.

## Perguntas

### Q1 - Como permitir remoções em sequência?

- **A (recomendada):** remover sai da trava `runMutation`; cada remoção é um pedido independente, com o item escondido na tela na hora (otimista) e um contador de remoções em andamento que só pausa a leitura automática.
- **B:** manter a trava e só encurtar a espera (não esperar as sugestões). Ainda obriga a esperar cada resposta.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q2 - O que fazer com 409 em remover e em fixar?

- **A (recomendada):** 409 é "o item já não existe": sai da tela sem mensagem de erro. Só vale para essas duas chamadas (nelas o 409 só significa item inexistente, `shopping.item_not_found`).
- **B:** mostrar aviso neutro ("já tinha sido removido"). O pedido diz sem erro; o aviso incomoda sem ajudar.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q3 - Falha de verdade: como recuperar?

- **A (recomendada):** o item volta e a tela relê a lista (se o item já não existe no servidor, some sem erro). Para rede, tempo esgotado, 5xx e 4xx diferente de 409, a mensagem diz o nome e "Toque em Remover para tentar de novo". Com sessão expirada (401/403), a mensagem é a de entrar de novo do `mutate` (`authExpired`), pois tocar de novo não resolve. Com várias falhas, vale a última mensagem.
- **B:** repetir o envio sozinho. Esconde o problema e foge da regra de "precisa de sinal" (077).
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q4 - Produto removido pode reaparecer na hora em "Sugeridos"?

- **A (recomendada):** não, só na tela: os produtos removidos nesta sessão da tela ficam fora de "Sugeridos" até finalizar a compra ou recarregar. Sem API nem mudança da regra 027/064.
- **B:** gravar a dispensa da sugestão no servidor ao remover. Persiste, mas muda quais produtos são sugeridos (fora de escopo).
- **C:** deixar como está (reaparece), o que parece que não saiu.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B, C.

### Q5 - "Finalizar compra" e "Fixo" durante uma remoção em andamento?

- **A (recomendada):** ficam desligados até a última remoção terminar, com o motivo na faixa de aviso (R7). Conservador: finalizar e fixar dependem da lista já ter assentado.
- **B:** Finalizar roda junto com as remoções. Pode finalizar uma lista que ainda vai mudar e o item removido pode voltar.
- **C:** Finalizar espera as remoções terminarem sozinho depois do toque. Mais código e a espera pode chegar a 8 s sem aviso.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B, C.

## Riscos

- **K1:** a leitura automática ou a releitura de uma recuperação trazer o item de volta no meio da remoção. Mitigação: o contador de remoções pausa a leitura e invalida a que já estava em voo (`mutations`).
- **K2:** esconder o item na hora e a falha chegar depois de o item sumir do menu aberto. Mitigação: o item volta à posição da lista e o foco não é movido.
