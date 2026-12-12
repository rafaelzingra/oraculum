# Solutions: Feature 034 - Receipt Product Auto-Registration

**Feature Branch**: `spec/034-receipt-product-auto-registration`

**Base**: [spec.md](spec.md) e [grill.md](grill.md) (Q1 a Q6 decididas).

## Objetivo

Fazer a revisão do cupom (017) começar com os itens sem associação já marcados para virar produtos novos, com nome, unidade e categoria sugeridos e até 3 produtos parecidos por item. A solução fica toda no frontend, na tela `ReceiptImport`, mais um módulo novo de sugestões, sem dependências. O backend não muda: a confirmação da 017 já grava produtos novos, compra, itens e associações numa transação só.

## Decisões Técnicas

### Onde roda: frontend, sem mudança de contrato

- **As sugestões são calculadas no navegador**, sobre o rascunho (`ReceiptDraft`) e a lista de produtos da família que a revisão já recebe (`products`, carregada pela `PurchaseRegistration`). A comparação roda uma vez ao abrir a revisão e de novo quando a lista de produtos novos do rascunho muda. São centenas de produtos por família e dezenas de linhas por cupom, ou seja, poucos milhares de comparações de conjuntos pequenos (K4).
- **O backend não muda.** O `POST /families/me/purchases` da 017 já aceita `newProducts` com `key` e itens com `newProductKey`, várias linhas podem apontar para o mesmo `newProductKey`, e tudo é gravado numa transação, com rollback em qualquer recusa (FR-007). O `ProductService.create` já valida nome, unidade e categoria (FR-004). Quando duas linhas da mesma descrição apontam para produtos diferentes, vale a última linha da compra para a associação (regra já existente em `PurchaseService.create`). O teste `createsStoreAndProductsInsideThePurchaseTransaction` já cobre duas linhas com o mesmo `newProductKey`.
- **Isolamento (FR-010):** a lista `products` vem de `GET /families/me/products`, já filtrada pela família da sessão. A revisão não consulta outra fonte.
- **Por que não no backend:** a Q5 exige comparar também com os produtos novos do próprio rascunho, que existem só no navegador e mudam enquanto a pessoa revisa. No backend, a mesma comparação teria de existir duas vezes (uma no rascunho e outra no navegador), e o contrato do rascunho mudaria sem necessidade.

### Módulo de sugestões

Arquivo novo `frontend/src/services/receiptSuggestions.ts`, só com funções puras. Ele importa apenas `types/product.ts` e não importa `services/receipt.ts`, que carrega o leitor de QR. Assim, os testes unitários importam o módulo direto, sem navegador.

Funções:

- `suggestProductName(description)`: nome sugerido (Q2, Q3).
- `significantWords(text)`: conjunto de palavras que contam na comparação (Q4).
- `similarProducts(description, candidates)`: até 3 parecidos, ordenados (Q4, Q5).
- `suggestCategory(description, similar)`: categoria sugerida ou `null` (Q1).

#### Nome sugerido (Grill Q2, Q3)

1. Espaços como na `normalizeReceiptDescription` da 017: sequências de espaço viram um espaço só, sem espaços nas pontas.
2. Cada palavra sem dígito vai para minúsculas (`toLocaleLowerCase('pt-BR')`). Palavras com dígito ficam como no cupom ("1L", "500G", "2X").
3. A primeira letra do resultado vai para maiúscula.
4. Se passar de 50 caracteres (contados por code point, como `validLength` da 017), o nome termina na última palavra inteira que cabe. Se a primeira palavra sozinha passar de 50, ela é cortada em 50 caracteres, para nunca sugerir nome vazio.

Exemplos: "LEITE UHT INTEGRAL PIRACANJUBA 1L" → "Leite uht integral piracanjuba 1L"; "LTE INT PIRACANJ 1L" → "Lte int piracanj 1L".

A criação manual de produto da 017 ("Create new product...") passa a usar `suggestProductName` no lugar de `nameSuggestion`, que hoje corta seco em 50 caracteres (revisão do Grill). O nome sugerido do mercado continua com `nameSuggestion`, porque mercado está fora desta feature.

#### Palavras que contam (Grill Q4)

`significantWords(text)`:

1. Separa os acentos (`normalize('NFD')`) e remove as marcas combinantes (`\p{M}`).
2. Passa para maiúsculas.
3. Quebra em palavras por qualquer caractere que não seja letra ou dígito (`[^\p{L}\p{N}]+`), então "LEITE.INT" vira duas palavras.
4. Descarta palavras com algum dígito e palavras com menos de 3 caracteres.
5. Devolve um `Set`, então uma palavra repetida conta uma vez.

O nome de produto ("Leite Integral") e a descrição do cupom ("LEITE INTEGRAL UHT 1L") passam pela mesma função, então maiúsculas e acentos não importam.

#### Produtos parecidos (Grill Q4, Q5)

`similarProducts(description, candidates)`:

- **Candidatos:** os produtos da família (`products`) e os produtos novos do rascunho que pertencem a outra linha (Q5), cada um com o tipo (`existing` ou `new`).
- **Pontuação:** número de palavras de `significantWords(description)` que também estão em `significantWords(nome do candidato)`. Pontuação 0 não entra.
- **Ordem:** maior pontuação primeiro; em empate, nome com `localeCompare(..., 'pt-BR', { sensitivity: 'base' })`; persistindo o empate, os produtos existentes antes dos novos.
- **Limite:** os 3 primeiros.

A comparação usa a descrição do item, não o nome sugerido. A descrição contém todas as palavras do nome sugerido e também as que o corte de 50 caracteres tirou (Spec FR-005).

#### Categoria sugerida (Grill Q1)

`suggestCategory(description, similar)`, nesta ordem:

1. **Produto parecido:** a categoria do primeiro produto **existente** da lista de parecidos cuja categoria não é `other`. Produtos novos do rascunho não contam, porque a categoria deles também é sugestão. `other` não conta, porque não informa nada: é para onde a 019 levou as categorias antigas que não casavam.
2. **Dicionário:** cada palavra de `significantWords(description)` é comparada com o dicionário abaixo. Uma entrada que termina em `*` casa por prefixo ("DETERG*" casa com "DETERGENTE" e "DETERG"). As outras casam só com a palavra inteira, para "MACA" não casar com "MACARRAO". Cada categoria soma o número de palavras da descrição que casaram com alguma entrada dela. Vence a categoria com a maior soma. Se houver empate na maior soma, não há sugestão (Spec, Edge Cases; Grill K2: melhor não sugerir do que sugerir errado).
3. **Nada:** `null`, e o campo fica vazio.

O dicionário nunca sugere `other`.

#### Dicionário de categorias

Constante `categoryWords` em `receiptSuggestions.ts`, com os códigos da 019. As palavras já estão sem acento e em maiúsculas, como as que saem de `significantWords`. A lista cobre termos e abreviações comuns de cupom de supermercado, sem marcas. O Rafael pode corrigi-la na revisão deste Solutions.

| Código | Palavras |
|---|---|
| `produce` | BANANA, MACA, LARANJA, LIMAO, TOMATE, BATATA, CEBOLA, ALHO, ALFACE, CENOURA, MAMAO, ABACAXI, UVA, MORANGO, MELANCIA, MELAO, ABOBRINHA, BROCOLIS, PIMENTAO, PEPINO, HORTIFRUTI |
| `meat_seafood` | CARNE, FRANGO, BOVIN\*, SUIN\*, PATINHO, ACEM, ALCATRA, PICANHA, FRALDINHA, COXA, SOBRECOXA, LINGUICA, BACON, PEIXE, TILAPIA, SALMAO, CAMARAO |
| `dairy_eggs_deli` | LEITE, IOG\*, QUEIJO, QJO, MUSSARELA, MUCARELA, REQUEIJAO, REQ, MANTEIGA, MARGARINA, OVO, OVOS, PRESUNTO, APRESUNTADO, MORTADELA, SALAME, PERU |
| `bakery` | PAO, PAES, BISNAGUINHA, BAGUETE, BOLO, TORRADA, CROISSANT |
| `pantry_staples` | ARROZ, FEIJAO, MACARRAO, ESPAGUETE, FARINHA, FUBA, ACUCAR, OLEO, AZEITE, CAFE, MOLHO, EXTRATO, MILHO, ERVILHA, ATUM, SARDINHA, AVEIA, VINAGRE |
| `beverages` | AGUA, REFRIG\*, REFRI, SUCO, CERV\*, VINHO, ENERGETICO, ISOTONICO, CHA |
| `frozen` | CONGEL\*, CONG, SORVETE, PIZZA, LASANHA, NUGGETS, HAMBURGUER, POLPA |
| `snacks_sweets` | BISC\*, BOLACHA, CHOC\*, SALGADINHO, CHIPS, BALA, PIRULITO, WAFER, AMENDOIM, PIPOCA |
| `cleaning` | DETERG\*, SABAO, AMAC\*, DESINF\*, SANITARIA, ALVEJANTE, ESPONJA, LIMPADOR, MULTIUSO, LIXO |
| `personal_care` | SABONETE, SHAMPOO, XAMPU, CONDICIONADOR, DENTAL, ESCOVA, DESOD\*, HIGIENICO, ABSORVENTE, BARBEADOR |
| `baby` | FRALDA, UMEDECIDO, PAPINHA, MAMADEIRA, CHUPETA |
| `pet` | RACAO, PETISCO, CAES, GATOS |

Casos conhecidos:
- "AGUA SANITARIA" empata entre Beverages e Cleaning e fica vazio, como previsto.
- "LEITE CONDENSADO" sugere Dairy, Eggs & Deli, embora o produto costume ficar em Pantry Staples. A pessoa troca a categoria à vista antes de confirmar (Q6).

### Estado da revisão

O `ReceiptImport` ganha, para cada grupo de linhas com a mesma descrição normalizada (`normalizeReceiptDescription`), um produto novo automático:

- **Ao abrir a revisão (`startReview`):** linhas com `suggestedProduct` da 017 seguem como hoje. As demais são agrupadas por descrição normalizada. Cada grupo recebe um `NewProductInput` com `key` `auto-<n>`, nome de `suggestProductName`, unidade de `equivalentUnit` (ou vazia) e categoria de `suggestCategory` (ou vazia). Todas as linhas do grupo apontam para ele (`productRef = n:auto-<n>`), com quantidade e preço pela regra `withProduct` da 017 (FR-001, FR-002, FR-012).
- **Marcado** é um estado do grupo: o produto automático do grupo existe e as linhas do grupo apontam para ele. A marcação e os campos do produto novo valem para todas as linhas do grupo, o que resolve o risco K3 (apontado pela revisão da spec): duas linhas da mesma descrição nunca ficam uma marcada e outra não.
- **Campos do produto automático** (nome, categoria, unidade) ficam no cartão da primeira linha do grupo. As outras linhas do grupo mostram "Same new product as item N". Trocar a unidade recalcula quantidade e preço de todas as linhas que apontam para o produto, pela `withProduct`.
- **Usar parecido (US2):** todas as linhas do grupo passam a apontar para o produto escolhido, existente (`p:<id>`) ou novo de outro grupo (`n:<key>`), pela `withProduct`. O grupo fica desmarcado.
- **Desmarcar (US3):** todas as linhas do grupo ficam sem produto (`productRef = ''`). Daí em diante, cada linha escolhe o produto como na 017, uma por vez. Se a pessoa escolher produtos diferentes para linhas da mesma descrição, vale a última linha na associação, como já acontece na 017.
- **Marcar de novo:** o produto automático do grupo é recriado a partir das sugestões (nome, unidade e categoria recalculados), e todas as linhas do grupo voltam a apontar para ele (Spec US3-2).
- **Um produto novo só existe enquanto seu grupo está marcado.** Ao desmarcar um grupo, as linhas de outros grupos que tinham escolhido o produto novo dele (Q5) também ficam sem produto e aparecem destacadas na próxima tentativa de confirmar. Assim, nunca é criado um produto que não aparece em nenhum cartão.
- **Linha removida:** sai do grupo. Se o grupo ficar vazio, o produto automático some e as linhas de outros grupos que o usavam ficam sem produto, pela mesma regra.
- **Confirmação:** igual à 017. `newProducts` leva só os produtos novos usados por alguma linha (a filtragem por `usedKeys` já existe). Antes de enviar, além das validações da 017, cada produto novo usado precisa de nome com 2 a 50 caracteres, categoria da lista e unidade (FR-003, FR-004). Se faltar algo, a confirmação é impedida com a mensagem atual ("Review the highlighted fields before confirming.") e os campos destacados.
- **Resultado:** sem mudança, segue o "Resultado do Registro" da 014 pela `createImportedPurchase` (FR-009). O aviso de produtos criados só aparece no sucesso, e `onCatalogChanged` recarrega o catálogo, como hoje.

### Interface

Textos em inglês, como o resto das telas.

**Cartão de um item marcado** (primeira linha do grupo):
- Caixa de seleção "Create new product" marcada, com área de toque de 44 px.
- "Receipt item N name for new product" (campo de texto).
- "Receipt item N category for new product" (`CategorySelect`, que ganhou o destaque de campo inválido). Quando o valor é o sugerido e a pessoa não o trocou, aparece ao lado o selo "Suggested category" (Q6). Categoria vazia mostra a opção "Select a category".
- "Receipt item N unit for new product" (`select` das unidades da 011).

Os rótulos seguem o padrão "Receipt item N ..." da 017 e não contêm os rótulos do formulário manual ("New product name" e afins), para não colidirem na busca por rótulo dos testes.
- "Similar products": até 3 botões "Use <nome>", com a categoria e a unidade do produto. Os produtos novos do rascunho mostram "(new)". Sem parecidos, a seção não aparece.

**Outras linhas do mesmo grupo:** "Same new product as item N", sem campos.

**Linha desmarcada:** a caixa "Create new product" desmarcada e o `select` de produto da 017, que já lista os produtos novos do rascunho com "(new)" e mantém "Create new product...".

**Antes de confirmar:** "N new products will be created." acima de "Confirm purchase", contando os produtos novos distintos usados por alguma linha (automáticos e manuais). Com zero, a linha não aparece.

**Estados:** os campos inválidos usam o `aria-invalid` e o destaque já usados na 017. A falha ao carregar produtos já impede a revisão de abrir (a `PurchaseRegistration` só mostra o `ReceiptImport` com o catálogo carregado), então ela nunca aparece como "nenhum parecido".

**Celular:** cartão em uma coluna a partir de 360 px, botões "Use" com altura mínima de 44 px e quebra de linha no nome, sem rolagem horizontal.

## Validação

- **Unitários** (`frontend/tests/receipt-suggestions.spec.ts`): testes do Playwright sem `page`, que importam o módulo direto e não abrem navegador. O projeto não tem outro runner de testes de frontend, e um novo seria dependência sem necessidade.
  - Nome: maiúsculas, palavras com número, corte na última palavra inteira, primeira palavra com mais de 50 caracteres, espaços.
  - Palavras: acentos, separadores, palavras com dígito e com menos de 3 caracteres descartadas, repetição.
  - Parecidos: pontuação, ordem, empate por nome, limite de 3, pontuação 0 fora, produto novo do rascunho entre os candidatos.
  - Categoria: parecido existente com prioridade sobre o dicionário, `other` e produtos novos ignorados, entrada com `*` por prefixo e sem `*` só por palavra inteira, empate sem sugestão, sem acerto `null`.
- **Playwright com mocks** (viewport de 360 px), arquivo novo `frontend/tests/receipt-auto-registration.spec.ts`:
  - **US1:** todos os itens sem associação marcados com nome, unidade e categoria; categoria vazia e unidade sem equivalência impedem a confirmação; edição dos campos; corpo enviado com `newProducts` e uma linha por item; duas linhas com a mesma descrição criam um único produto; cancelar sem gravar; SC-001 (cupom todo no dicionário confirmado só com o toque em confirmar); resultado desconhecido sem repetir o envio.
  - **US2:** parecidos ordenados e limitados a 3; usar um parecido envia `productId` e nenhum `newProducts` para a linha; palavras com número não geram parecido; produto novo de outra linha entre os parecidos, com um único produto no corpo enviado.
  - **US3:** desmarcar e associar manualmente; marcar de novo com as sugestões; desmarcar um grupo cujo produto novo era usado por outra linha deixa essa linha sem produto.
  - Sem rolagem horizontal.
  - **Ajuste dos testes da 017** (`receipt-import.spec.ts`): os que esperam itens sem produto (US1 e US4 da 017) passam a desmarcar o cadastro automático antes de associar ou criar à mão, sem mudar o que verificam.
- **Playwright com backend real** (`receipt-import-integration.spec.ts`): importar um cupom com uma descrição repetida, um item que usa um produto parecido existente e um item novo; confirmar e ver na lista de compras e no catálogo um único produto por descrição repetida, nenhum produto novo para o parecido e a categoria escolhida.
- **Backend:** sem mudança de código e sem teste novo. Os testes da 017 já cobrem a transação com produtos novos, várias linhas com o mesmo `newProductKey` e a última linha valendo para a associação.

## Alternativas

- **Sugestões no backend, no rascunho:** dariam testes em Java, mas a comparação com os produtos novos do rascunho (Q5) teria de existir também no navegador, e o contrato do rascunho mudaria. Descartada.
- **Dicionário no banco:** permitiria mudar sem deploy, mas abriria caminho para um cadastro pela pessoa, que não foi pedido. A lista muda por nova versão (Spec, Assumptions). Descartada.
- **Busca aproximada (trigramas, Levenshtein):** proibida pelo guardrail da feature (Spec FR-005).
- **Vitest para os unitários:** seria uma dependência nova só para um módulo. O Playwright já roda testes sem navegador. Descartada.

## Riscos Técnicos

- **Testes da 017 que esperam itens sem produto:** a marcação automática muda o ponto de partida da revisão e quebra esses testes. Ajustá-los faz parte da task da marcação, sem mudar o que eles verificam.
- **Dicionário com acerto errado:** a pessoa confirma a categoria à vista (Q6) e pode corrigir depois pela 019. O empate sem sugestão e as entradas exatas sem `*` reduzem acertos errados.
- **Estado da revisão mais complexo:** os grupos e os produtos novos compartilhados entre linhas aumentam os caminhos possíveis. As regras de "Estado da revisão" são testadas uma a uma no Playwright com mocks.
