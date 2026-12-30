# Spec: 085 - Reliable Item Removal

**Branch:** `spec/085-reliable-item-removal` · **Data:** 2026-12-30 · **Origem:** Feature 085 da visão do produto

## Contexto e limites

Na lista de compras (058), remover vários itens um depois do outro falha: o servidor responde 409 quando o item já não existe, a tela mostra "Item da lista não encontrado." e o item fica, com o mesmo erro a cada toque, até a leitura automática de 10 s (076). Com rede lenta, os botões de remover ficam desligados até a remoção anterior e a releitura das sugestões terminarem. Esta feature só muda a remoção de item (e o "Marcar como fixo" num item que já não existe) em `ShoppingList.tsx`. Só front-end; sem API, banco ou infra.

**Fora de escopo:** remover sem sinal (077: continua exigindo sinal); desfazer a remoção; mudar quais produtos são sugeridos (027, 064); a causa exata no celular do Rafael não foi confirmada, e o 409 é o caminho reproduzido.

**Decisões:** as do roadmap e o [Grill](grill.md).

## Histórias

### US1 - Remover vários itens em sequência (P1)

Como pessoa da família, quero tocar em "Remover" em vários itens seguidos sem esperar, para limpar a lista rápido.

1. **Dado** quatro itens e a lista em dia, **quando** toco em "Remover" em cada um, um depois do outro, **então** os quatro saem, mesmo com a resposta do servidor lenta, e nenhum botão de remover fica desligado por causa de remoção anterior.
2. **Dado** uma remoção em andamento, **quando** toco em remover em outro item, **então** o pedido sai na hora, sem esperar o anterior.

### US2 - Item que já não existe sai sem erro (P1)

1. **Dado** itens removidos em outro celular ou lista zerada por compra registrada, **quando** removo um deles, **então** o servidor responde 409, o item sai da tela e nenhum erro aparece.
2. **Dado** o mesmo caso em "Marcar como fixo" / "Tirar de fixo", **então** o item sai da tela, sem erro.

### US3 - Falha de verdade devolve o item (P1)

1. **Dado** uma remoção sem resposta, com tempo esgotado, erro 5xx ou 4xx diferente de 409, **então** o item volta à lista e aparece uma mensagem com o nome dele e o que fazer ("Não foi possível remover «Leite». Toque em Remover para tentar de novo.").
2. **Dado** sessão expirada (401/403), **então** o item volta e a mensagem é a de entrar de novo que o `mutate` já devolve, não a de tentar de novo.
3. **Dado** que o item já tinha sido removido de fato (a resposta se perdeu), **então** a releitura o mostra ausente e não há erro.

### US4 - Removido não reaparece em "Sugeridos" na hora (P2)

1. **Dado** um item removido por mim, **então** ele não aparece em "Sugeridos" na mesma tela, mesmo que a regra de sugestão (027, 064) o indicasse; volta a valer depois de finalizar a compra ou de recarregar a página.

## Regras

- **R1:** remover não usa a trava das demais ações (`runMutation`/`busy`); cada remoção é independente, e o botão fica desligado só sem sinal (077) ou para item ainda não enviado.
- **R2:** ao tocar, o item some da tela na hora; a remoção segue em segundo plano.
- **R3:** resposta 409 (recusada) vale como removido: o item sai e não há mensagem de erro. Outros erros devolvem o item e dizem o nome.
- **R4:** enquanto houver remoção em andamento, a leitura automática (076) espera e a resposta velha de uma leitura não traz de volta o item removido.
- **R5:** a releitura das sugestões após remover não bloqueia nada.
- **R6:** textos novos em pt e en.
- **R7:** enquanto houver remoção em andamento, "Finalizar compra" e "Fixo" ficam desligados, com o motivo na faixa de aviso ("Aguarde as remoções terminarem."), ligado por `aria-describedby`. Finalizar com remoção no ar apagaria ou fixaria uma lista que ainda vai mudar, e a fila do 077 só enxerga o que já foi aplicado; "Fixo" entra pelo mesmo motivo e porque o finalizar depende dele. Voltam sozinhos quando a última remoção termina.

## Interface

- **Referência:** sem protótipo; a lista da 058 não muda de desenho.
- **Ações principais:** as de hoje (menu do item com "Fixo" e "Remover").
- **Vazio, carregando e erro:** como hoje; a mensagem de falha usa a faixa de aviso já existente.
- **No celular:** 360 px. O PR traz prints de quatro itens e de uma falha de remoção.

## Como saber que ficou certo

- **C1:** com mocks, quatro remoções seguidas com resposta normal, lenta (cada uma com atraso) e 409: nos três casos a lista termina vazia e sem mensagem de erro; as lentas partem sem esperar umas às outras.
- **C2:** remoção com erro 500 ou sem resposta: o item volta, a mensagem traz o nome do item. Com 401/403: o item volta e a mensagem é a de entrar de novo.
- **C3:** "Marcar como fixo" num item inexistente (409): o item sai, sem erro.
- **C4:** produto removido não aparece em "Sugeridos" até finalizar a compra ou recarregar.
- **C5:** sem backend, `infra/` ou dependência nova; testes existentes da lista (077, 076, 027, 064) seguem passando, exceto os reescritos para os novos comportamentos, listados no [Solutions](solutions.md#testes) e no T003.
- **C6:** com uma remoção sem resposta, "Finalizar compra" e "Fixo" ficam desligados com o motivo visível, e voltam a ligar quando a remoção termina (sucesso, 409 ou falha).
