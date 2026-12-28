# Grill: 083 - Readability Polish

**Status:** pronto para o Solutions

## Perguntas obrigatórias

- **Dependências reais:** 005 (login), 044 (idioma), 046 (tokens e teste de contraste), 053 (estilo), 057 (janela do dia) e 062 (revisão) estão entregues e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos:** nenhum. Sem conta, credencial, serviço ou mudança na AWS.

## Perguntas

### Q1 - Como corrigir o contraste de hora e vencimento sobre o lilás?

- **A (recomendada):** o texto passa a usar o token de tinta que já existe e passa (`--pastel-lilac-ink`/`--color-text`), sem mexer no fundo. Respeita "não mudar cores".
- **B:** escurecer o lilás de fundo. Muda a paleta da 053.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

### Q2 - Como deixar os dias do mês vizinho discretos e legíveis?

- **A (recomendada):** tom de texto próprio (token `--color-muted`, que já passa 4,5:1), sem `opacity`. A diferença para o mês atual vem do tom e do peso.
- **B:** manter `opacity` e subir o valor até passar. Frágil: depende do fundo de cada tema.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

### Q3 - Texto de exemplo (placeholder) dos campos?

- **A (recomendada):** um token `--color-placeholder` no tema, com valor que passa 4,5:1 nos dois fundos, usado em todos os campos.
- **B:** reutilizar `--color-muted`. Menos código, mas acopla duas funções.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

### Q4 - Como tratar a letra aumentada?

- **A (recomendada):** corrigir o layout (quebra de linha, `min-width: 0`, alturas por `min-height`, cabeçalho que permite quebrar) e medir no Playwright com o tamanho da fonte da raiz em 130% e 200% a 360 px.
- **B:** esconder botões do cabeçalho com letra grande. Perde função.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

### Q5 - Unidade abreviada: só no rótulo ou também nos `option`?

- **A (recomendada):** um ponto de tradução (`unitLabel`) com chaves i18n (pt: g, kg, ml, L, un.; en: g, kg, ml, L, ea), usado em textos e nos `option` dos selects; o `value` gravado não muda.
- **B:** só nos textos. Os selects ficariam com palavra por extenso, inconsistente.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

### Q6 - Qual o botão de cada tela vazia?

- **A (recomendada):** Análises e Histórico: "Ler cupom"; Produtos: "Cadastrar produto" (abre o formulário já existente); Lista: "Adicionar produto" (foca a caixa de busca da 075). Reaproveita o que existe, sem tela nova.
- **B:** um único botão "Registrar compra" em todas. Não serve à Lista nem a Produtos.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

### Q7 - O que acontece com "Cadastrar" na entrada?

- **A (recomendada):** continua, como ação secundária junto de e-mail e senha, pois remover o login local está fora de escopo.
- **B:** esconder o cadastro. Muda quem pode entrar.
- **Resposta:** Decidido no modo autônomo (2026-12-27), revisar: opção A. Alternativas: B.

## Riscos

- **K1:** corrigir o zoom em uma tela quebrar outra. Mitigação: o teste de 200% percorre todas as telas principais.
- **K2:** `scrollWidth` acusar rolagem de elementos propositalmente roláveis (tabelas). Mitigação: o teste mede a página, e esses elementos rolam dentro do próprio contêiner.
- **K3:** teste de contraste só de tokens não pega uso errado. Mitigação: C1 mede o estilo renderizado.
