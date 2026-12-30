# Spec: 086 - Known Market on Receipt

**Branch:** `spec/086-known-market-on-receipt` · **Data:** 2026-12-30 · **Origem:** Feature 086 da visão do produto

## Contexto e limites

Na revisão da nota (017, 080) a pessoa sempre escolhe ou cria o mercado (017, Q5). Esta feature substitui essa regra: a nota traz a chave de acesso, que contém o CNPJ de quem emitiu (posições 7 a 20), e as compras importadas da família já guardam essa chave. Com isso o mercado já vem escolhido.

**Fora de escopo:** consultar CNPJ em serviço externo; endereço ou dados fiscais no mercado; juntar mercados repetidos; reconhecer o mercado na compra manual; guardar o CNPJ no mercado.

**Decisões:** as do roadmap (vale a escolha mais recente da família para o CNPJ; busca só dentro da família). O [Grill](grill.md) resolveu o resto.

## Histórias

### US1 - Mercado conhecido já escolhido (P1)

Como pessoa da família, quero que a nota de um mercado onde já comprei venha com o mercado escolhido, para não escolher toda vez.

1. **Dado** uma nota cujo CNPJ aparece na chave de uma compra importada da família, **então** a revisão abre com o mercado dessa compra selecionado.
2. **Dado** várias compras importadas com o mesmo CNPJ e mercados diferentes, **então** vem o mercado da compra mais recente.
3. **Dado** compras importadas antes desta feature, **então** elas valem igual (a chave já estava gravada).
4. **Dado** o mercado escolhido, **então** a pessoa pode trocá-lo por outro ou criar um, como hoje.
5. **Dado** compra manual (sem chave) ou de outra família, **então** ela nunca influencia a sugestão.

### US2 - Mercado novo já com "criar mercado" (P1)

Como pessoa da família, quero que, numa nota de mercado desconhecido, o formulário de criar mercado já venha aberto com o nome da nota, para só ajustar e seguir.

1. **Dado** uma nota sem mercado reconhecido, **então** a revisão abre com "criar mercado" aberto e o nome sugerido da nota preenchido (mesma regra de nome de hoje).
2. **Dado** o formulário aberto, **então** a pessoa pode ajustar o nome e criar, cancelar e escolher um mercado existente, ou trocar a seleção.
3. **Dado** a confirmação sem concluir "criar mercado", **então** a confirmação segue bloqueada como hoje (mercado inválido).

### US3 - Outra loja da mesma rede (P2)

1. **Dado** uma nota sem CNPJ igual, mas com a mesma raiz (8 primeiros dígitos do CNPJ) de compras da família que apontam para um mercado só, **então** esse mercado vem escolhido.
2. **Dado** compras da mesma raiz que apontam para mais de um mercado, **então** nada é sugerido e vale a US2.

## Regras

- **R1:** o CNPJ exato tem prioridade sobre a raiz da rede (US3 só vale sem CNPJ exato).
- **R2:** "mais recente" é a compra de maior data; empate pela hora de criação.
- **R3:** o mercado sugerido é o atual da compra (se a pessoa trocou o mercado depois, vale o atual).
- **R4:** a sugestão é só um preenchimento. Nada é gravado até a confirmação; o payload de confirmação não muda.
- **R5:** se o mercado sugerido não estiver na lista de mercados da tela, vale a US2.
- **R6:** nota já importada (`alreadyImported`) recebe a sugestão do mesmo jeito.

## Interface

- **Referência:** sem protótipo; tela de revisão da 080, campo do mercado.
- **Ações principais:** as de hoje (trocar mercado, criar mercado, confirmar).
- **Vazio, carregando e erro:** como hoje; falha na busca do mercado nunca derruba a leitura da nota (cai na US2).
- **No celular:** 360 px. O PR traz prints em 360 px com mercado reconhecido e com mercado novo.

## Como saber que ficou certo

- **C1:** nota de CNPJ já importado abre com o mercado selecionado, trocável; vale para compras antigas.
- **C2:** com dois mercados para o mesmo CNPJ, vem o da compra mais recente.
- **C3:** nota de CNPJ desconhecido abre com "criar mercado" e o nome da nota; criar e confirmar grava o mercado novo.
- **C4:** mesma raiz com um mercado só sugere; com dois, não sugere; CNPJ exato vence a raiz.
- **C5:** compra manual e compra de outra família não influenciam; falha na sugestão não impede a leitura.
- **C6:** sem dependência nova, sem migração, sem mudança em `infra/`; testes existentes da importação seguem passando (ajustados onde presumiam o campo vazio).
