# Solutions: 083 - Readability Polish

## Decisão

Ajustes só no front-end: tokens e CSS para contraste, fonte e zoom; um ponto de tradução de unidade; frases e botões nas telas vazias; reordenação da entrada. Reaproveita os tokens da 046/053, o i18n da 044 e a caixa de busca da 075. Descartado escurecer o lilás (muda a paleta, fora de escopo).

## Contrato de API

Sem mudança. Os valores gravados de unidade seguem `unidade`, `grama`, `quilograma`, `mililitro`, `litro`.

## Dados

Sem mudança.

## Segurança

Sem dado novo, rota nova ou permissão nova. Sem dependência nova.

## Componentes

- **Contraste (`tokens.css`, `App.css`):** hora e vencimento da janela do dia e de Contas usam o token de tinta que passa sobre o lilás; novo `--color-placeholder` (claro e escuro) aplicado a `::placeholder`; dia do mês vizinho usa `--color-muted` sem `opacity`.
- **Letra aumentada (`App.css`):** cabeçalho permite quebra e o nome não é coberto; barra inferior com rótulos que quebram e altura por `min-height`; `min-width: 0` e `overflow-wrap` onde faltar, sem rolagem lateral em 200%.
- **Fonte:** `select` (e `option`) com `font: inherit`.
- **Unidades (`types/product.ts`):** `unitLabel(unit)` devolve a tradução curta pela chave `unit.<valor>` (pt: g, kg, ml, L, un.; en: g, kg, ml, L, ea); desconhecida volta como veio. Usada em `labels.ts`, `ProductCatalog`, `ReceiptImport` (texto e `option`) e nas linhas de compra e análise que hoje mostram `{unit}`.
- **Telas vazias:** nova chave de frase e de botão por tela (pt e en), nos componentes de Análises, Histórico, Produtos e Lista: "Ler cupom" (Análises, Histórico), "Cadastrar produto", "Adicionar produto" (foca a busca). Navegação pelos meios que o app já usa.
- **Entrada (`shell.ts` e tela de login):** `login.title` = "Entre no Oraculum" (en "Sign in to Oraculum"); botão do Google primeiro e com o estilo principal; formulário de e-mail e senha abaixo, com "Entrar" secundário e "Cadastrar" mantido.

## Testes

- **Contraste (`theme-contrast.spec.ts`):** novos pares de tokens (placeholder, tinta sobre lilás) nos dois temas, mais teste na tela que mede a cor computada contra o fundo real de hora, vencimento, placeholder e dia do mês vizinho.
- **Zoom:** Playwright a 360 px com a raiz em 130% (cabeçalho e barra inferior inteiros) e 200% (`scrollWidth <= clientWidth` nas telas principais).
- **Fonte e unidades:** `select` com a mesma família do corpo; unidades curtas em compras e catálogo; teste de unidade de `unitLabel` em pt e en.
- **Vazios e entrada:** cada tela vazia com frase e botão que leva ao passo; entrada com Google primeiro e título novo; login local ainda funciona.
- Testes existentes que esperam "grama"/"quilograma" ou o título antigo são atualizados.
