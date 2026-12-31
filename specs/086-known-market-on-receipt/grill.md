# Grill: 086 - Known Market on Receipt

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 013 (mercados), 017 (importação e chave de acesso gravada), 019 (gestão de mercados) e 080 (revisão compacta) estão entregues e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos:** nenhum. Sem conta, credencial, serviço ou mudança na AWS. O CNPJ vem da chave já gravada; nada é consultado fora.

## Perguntas

### Q1 - Outra loja da mesma rede (mesma raiz de CNPJ) vem preenchida?

- **A (recomendada):** sim, quando as compras da raiz apontam para um mercado só; com mais de um, não sugere. O CNPJ exato sempre vence.
- **B:** só CNPJ exato. Cada filial nova cai em "criar mercado" e a família acaba com filiais repetidas.
- **C:** sugerir o mais recente da rede mesmo ambígua. Erra sem avisar.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B, C.

### Q2 - Onde a sugestão é calculada?

- **A (recomendada):** no servidor, como campo novo `suggestedStore` do rascunho. A tela não tem as chaves das compras e o rascunho já é a resposta da leitura.
- **B:** endpoint separado chamado pela tela. Mais uma chamada e um estado de carregamento sem ganho.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q3 - O que é "mais recente" quando há várias compras do mesmo CNPJ?

- **A (recomendada):** maior data da compra, empate pela hora de criação; vale o mercado atual da compra (a 020 permite trocá-lo).
- **B:** só a hora de criação. Uma nota antiga lançada depois passaria na frente.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q4 - Como o "criar mercado" já vem na tela para mercado novo?

- **A (recomendada):** o formulário de criar mercado (o mesmo de hoje) abre sozinho com o nome sugerido da nota; cancelar volta à lista. Nada de mercado fantasma no seletor.
- **B:** criar o mercado já como selecionado ("novo") com o nome da nota, sem formulário. A pessoa não vê nem ajusta o nome antes de confirmar.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

### Q5 - Compras sem chave (manuais) entram na busca?

- **A (recomendada):** não; só compras com chave de acesso ("nota importada"), como diz o roadmap.
- **B:** tentar casar por nome do mercado. Fora do escopo e impreciso.
- **Resposta:** Decidido no modo autônomo (2026-12-30), revisar: opção A. Alternativas: B.

## Riscos

- **K1:** mercado sugerido ausente da lista da tela (lista desatualizada). Mitigação: a tela só preenche se o id existir em `stores`; senão abre "criar mercado" (R5).
- **K2:** consulta lenta em famílias grandes. Mitigação: filtra por família pelo índice `(family_id, access_key)` já existente; sem índice novo.
- **K3:** falha na busca derrubar a leitura. Mitigação: erro vira `suggestedStore: null`, sem quebrar o rascunho.
