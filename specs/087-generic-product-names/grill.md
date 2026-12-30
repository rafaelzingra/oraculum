# Grill: 087 - Generic Product Names

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 035, 036, 037 e 080 estão entregues e anteriores no roadmap. O código confere: `ProductMatcher`, `GeminiDescriptionNormalizer`, `ReceiptImportService` e `startReview`. Sem BLOQUEIO.
- **Insumos externos:** nenhum. A chave da IA (037) segue opcional; sem ela a regra local funciona. Sem conta, credencial ou mudança na AWS.

## Perguntas

### Q1 - Até onde vai o genérico fora de frango e carne bovina?

- **A (recomendada):** regra local para frango ("Frango"), bovino ("Carne"), suíno ("Carne de porco") e peixe ("Peixe"). Linguiça, queijo, leite, bacon e embutidos ficam como estão (037 e descrição), e os exemplos "Linguiça toscana" e "Queijo coalho" continuam aceitos.
- **B:** também linguiça, queijo e leite genéricos. Perde diferenças que importam na compra ("Queijo coalho" x "Queijo ralado").
- **C:** só frango e carne bovina. Deixa porco e peixe com nome de corte.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B, C.

### Q2 - Produto em quilo e nota com a bandeja por unidade?

- **A (recomendada):** quantidade "1" e preço igual ao total do item (quantidade x preço do cupom, 2 casas), com o aviso de unidade diferente. Não perde o gasto, não trava, não inventa peso. O preço por quilo fica impreciso, o que a pessoa corrige se quiser.
- **B:** deixar vazio como hoje. A pessoa digita tudo, e é o caso mais comum com nomes genéricos.
- **C:** trocar a unidade do produto novo para a do cupom. Contraria o "Frango" em quilo.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B, C.

### Q3 - Como evitar "Caldo de frango" virar "Frango"?

- **A (recomendada):** lista de exclusão local (caldo, tempero, sabor, ração, empanado e afins). Com palavra de exclusão, a descrição não recebe grupo, a semelhança da 036 não liga a produto de nome genérico e a sugestão da IA igual a nome genérico é descartada. Palavras inteiras, não pedaços.
- **B:** exigir que a palavra de grupo seja a primeira da descrição. Falha em "ASINHA DE FRANGO" e "BANDEJA FRANGO".
- **C:** deixar a ligação como está, confiando no selo e na troca. Cria produtos errados em silêncio.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B, C.

### Q4 - Onde mora a regra (backend ou frontend)?

- **A (recomendada):** só no backend, numa classe pura, aplicada ao montar o rascunho; um campo novo `genericName` leva o nome da regra ao frontend quando a IA não responde. Uma implementação só, testada em Java.
- **B:** duplicar no frontend. Duas listas para manter.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q5 - A regra vale para itens já ligados por descrição, GTIN ou nome?

- **A (recomendada):** não. Esses itens já têm produto, e a feature não renomeia nem religa o catálogo.
- **B:** reavaliar tudo. Contraria o fora de escopo.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q6 - Como tratar números na limpeza e pratos prontos (revisão do Arquiteto)?

- **A (recomendada):** tirar só quantidade de embalagem (`12X350ML`, `C/6`, `12UN`), manter medidas do produto ("1KG", "tipo 1"); incluir pratos prontos (pizza, lasanha, pastel, torta, empada, coxinha, salgado) na exclusão; caixa como a 034 (primeira letra maiúscula, palavras sem número em minúsculas, "1KG" como vem do cupom); `genericCategory` vem do backend.
- **B:** tirar toda palavra com dígito. Quebra "Açúcar refinado 1KG" (034).
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

## Riscos

- **K1:** palavra de grupo ambígua ("coxa", "peito"). Mitigação: "peito" não conta sozinho; só "frango" ou palavra exclusiva de frango (asinha, sobrecoxa); testes com os casos limites.
- **K2:** a IA devolver "Frango" para "Caldo de frango". Mitigação: R2 descarta; a regra roda sobre a descrição, não sobre a IA.
- **K3:** total do item (US4) com preço por quilo errado alimentar estimativas da 026. Mitigação: o aviso de unidade permanece e a pessoa corrige; aceito, de baixo impacto.
- **K4:** testes antigos da 037 e 080 esperam nomes específicos. Mitigação: ajustar expectativas sem mudar o que verificam.
