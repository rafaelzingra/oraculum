# Spec: 087 - Generic Product Names

**Branch:** `spec/087-generic-product-names` · **Data:** 2026-12-30 · **Origem:** Feature 087 da visão do produto

## Contexto e limites

Ao importar uma nota, itens sem produto viram produtos novos com nome da IA (037) ou, sem IA, da própria descrição. Os nomes saem específicos demais: "Asinha de frango", "Pack de refrigerante". A instrução da IA não fala do corte da carne, e nada confere a resposta depois. O Rafael quer "carne é carne, frango é frango", sem registro de corte, e nunca embalagem ou quantidade no nome. A regra deve valer também quando a IA não responde.

**Fora de escopo:** juntar ou renomear produtos já cadastrados; multiplicar a quantidade do pack pelas unidades de dentro; mudar o cadastro manual; IA paga.

**Decisões:** pedido do Rafael (2026-12-30). Resolvidas no [Grill](grill.md): Q1 (alcance do genérico), Q2 (produto em quilo e nota por unidade), Q3 (ligação errada por uma palavra).

## Histórias

### US1 - Nome genérico de carnes e sem embalagem (P1)

Como quem importa a nota, quero que cortes de carne virem o nome da carne e que embalagem nunca entre no nome, para não ter um produto por corte nem por pack.

1. **Dado** itens "PEITO FRANGO BDJ", "ASINHA FRANGO KG" e "COXA SOBRECOXA", **quando** o rascunho abre, **então** os três têm o nome "Frango".
2. **Dado** cortes bovinos como "PATINHO KG", "PICANHA" e "ACEM BOVINO", **então** o nome é "Carne"; suíno ("LOMBO SUINO", "BISTECA PORCO") é "Carne de porco"; peixe ("FILE TILAPIA", "SALMAO") é "Peixe".
3. **Dado** "PACK REFRIGERANTE COLA 12X350ML", **então** o nome não tem "Pack", "Fardo", "Caixa", "Bandeja", "Pacote" nem quantidade; a IA que devolva "Pack de refrigerante" tem a embalagem tirada depois da resposta.
4. **Dado** que a IA não responde ou está sem chave, **então** a regra vale do mesmo jeito, ao menos para carnes e embalagens.
5. **Dado** o nome sugerido, **quando** a pessoa troca o produto ou edita o nome antes de confirmar, **então** isso continua possível, como na 017 e na 037.

### US2 - Itens parecidos num produto só (P1)

Como quem importa, quero que vários itens da mesma nota com o mesmo nome fiquem num produto só, para não criar duplicados.

1. **Dado** "PEITO FRANGO" e "ASA FRANGO" na mesma nota, **quando** a revisão abre, **então** os dois estão ligados a um único produto "Frango", cada um com sua quantidade e seu preço.
2. **Dado** que já existe o produto "Frango", **então** os dois ligam a ele, sem produto novo.

### US3 - Palavra solta não liga errado (P1)

Como quem importa, quero que "Caldo de frango" e "Ração sabor carne" não virem "Frango" nem "Carne", para o catálogo não misturar produtos.

1. **Dado** "CALDO GALINHA FRANGO" ou "RACAO SABOR CARNE", **então** o item não vira "Frango" nem "Carne" e não liga ao produto existente de mesmo nome pela semelhança da 036; segue como produto novo com nome da descrição ou da IA.

### US4 - Valor pago não se perde (P2)

Como quem importa, quero que o item em unidade de um produto em quilo traga valor, para não digitar tudo e não perder o gasto.

1. **Dado** o item "BANDEJA FRANGO", 1 UN, R$ 24,00, ligado a "Frango" em quilograma, **quando** a revisão abre, **então** quantidade "1" e preço "24,00" (total do item) vêm preenchidos, com o aviso de unidade diferente já existente, e a confirmação não trava.

### Casos de borda

- Item já ligado por descrição, GTIN ou nome mantém o produto; a regra só nomeia itens sem produto.
- Descrição com mais de um grupo ("FRANGO E CARNE"): vale a ordem frango, porco, peixe, carne.
- Nome que fica vazio ou com menos de 2 caracteres depois de tirar a embalagem: a sugestão da IA é descartada e vale o nome da descrição.
- Linguiça, queijo, leite, bacon e embutidos não têm regra: seguem a IA (037) e a descrição.

## Regras

- **R1:** o grupo vem das palavras inteiras da descrição, sem acento e em maiúsculas, em ordem: frango, porco, peixe, carne. Palavras: [Solutions](solutions.md#regra-de-nome).
- **R2:** descrição com palavra de exclusão (lista exata no Solutions: caldo, tempero, sabor, ração, empanado, hambúrguer, linguiça, pizza, lasanha, pastel, torta, empada, coxinha, salgado e as demais listadas) não recebe grupo, não liga por semelhança a produto de nome genérico e perde sugestão da IA igual a nome genérico.
- **R3:** palavras de embalagem e quantidade de embalagem ("12X350ML", "C/6", "12UN") nunca ficam no nome sugerido, venha ele da IA ou da descrição. Medidas do produto ("1KG", "1L") e números do nome ("tipo 1") ficam. O nome sai com a primeira letra maiúscula e as palavras sem número em minúsculas; palavras com número ("1KG") ficam como no cupom.
- **R4:** o nome genérico dá a categoria "Carnes e peixes" quando a IA não traz outra.
- **R5:** item com unidade do produto diferente da do cupom vem com quantidade 1 e preço igual ao total do item (quantidade x preço do cupom, 2 casas); a pessoa pode corrigir.
- **R6:** a regra nunca altera produto já cadastrado nem a descrição, quantidade e preço do cupom.

## Interface

- **Referência:** sem protótipo; a revisão da 080 não muda de desenho.
- **Ações principais:** as da 080 e da 037; só mudam o nome sugerido e os valores preenchidos.
- **Vazio, carregando e erro:** sem mudança.
- **No celular:** sem tela nova; o aviso de unidade mantém a quebra de linha, sem rolagem lateral.

## Como saber que ficou certo

- **C1:** os exemplos de US1 e US2 geram os nomes e a ligação descritos, com IA simulada e sem IA.
- **C2:** a IA devolvendo exatamente "Pack de refrigerante" chega como "Refrigerante".
- **C3:** os exemplos de US3 não ligam a "Frango" nem a "Carne".
- **C4:** o item de US4 abre com valores preenchidos e confirma sem digitar.
- **C5:** a confirmação cria um produto novo só para itens de mesmo nome.
- **C6:** prints em 360 px da revisão com cortes de frango e carne (antes e depois) no PR.
