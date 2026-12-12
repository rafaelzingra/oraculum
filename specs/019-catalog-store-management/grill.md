# Grill: Feature 019 - Catalog & Store Management

**Feature Branch**: `spec/019-catalog-store-management`

**Status**: Aguardando decisões do Rafael (Q1 a Q4)

**Base da análise**: [spec.md](spec.md) (PASS na revisão), [review-notes.md](review-notes.md), Product Vision (Feature 019, Guardrails), `docs/ui-guidelines.md` e o esquema atual de `product`, `store`, `purchase`, `purchase_item`, `pantry_entry`, `shopping_list_item` e `receipt_description_mapping`.

## Perguntas obrigatórias

- **Dependências reais**: 011 (Product Catalog), 013 (Store) e 017 (Receipt Import, onde também se cria produto) estão em `develop`. A 022 (migrações) vem depois na ordem do roadmap, então a conversão das categorias que já existem não pode depender dela: segue o padrão idempotente do `schema.sql`. A feature é implementável agora.
- **Insumos externos**: nenhum.

## Limites Já Documentados

- **D1 - Critical**: Família é o boundary de segurança. Produto ou mercado de outra família é tratado como inexistente (Spec FR-009).
- **D2 - Critical**: Nenhuma exclusão deixa compra, despensa, lista de compras ou associação do cupom apontando para item inexistente (Spec FR-006, SC-003).
- **D3 - Important**: Categoria só da lista padronizada, igual para todas as famílias, sem categoria personalizada (Product Vision, Fora de escopo; Spec FR-003).
- **D4 - Important**: Edição com as mesmas regras de validação da criação; nomes repetidos continuam permitidos (Spec, Decisões de Escopo).
- **D5 - Important**: Telas mostram o nome e a categoria atuais; corrigir vale também para o que já foi registrado (Spec FR-008).
- **D6 - Minor**: Mescla de produtos duplicados, dados fiscais do mercado e cadastro automático pelo cupom (034) ficam fora.

## Questões em Aberto

Recomendação marcada em cada uma (A, alinhada com a revisão).

### Q1 - Quais categorias e em que idioma

- **A (recomendada)**: lista curta de 13 categorias de supermercado, em inglês como o resto das telas:
  - Produce (hortifruti)
  - Meat & Seafood (açougue e peixaria)
  - Dairy, Eggs & Deli (laticínios, ovos e frios)
  - Bakery (padaria)
  - Pantry Staples (mercearia: arroz, feijão, massas, óleo, enlatados)
  - Beverages (bebidas)
  - Frozen (congelados)
  - Snacks & Sweets (salgadinhos, biscoitos e doces)
  - Cleaning (limpeza)
  - Personal Care (higiene e beleza)
  - Baby (bebê)
  - Pet (pet)
  - Other (outros)
- **B**: a mesma lista em português, só nas categorias, com o resto das telas em inglês.
- **C**: lista menor, com cerca de 8 grupos (por exemplo, juntar Bakery com Pantry Staples, Baby e Pet com Other).

### Q2 - O que acontece com as categorias que já existem

- **A (recomendada)**: conversão automática e idempotente no `schema.sql`. Quando o texto bate com uma categoria da lista, sem diferenciar maiúsculas e acentos, em inglês ou no equivalente em português da Q1 (por exemplo, "limpeza" vira Cleaning e "hortifruti" vira Produce), o produto recebe essa categoria. O resto vai para "Other", e a pessoa corrige pela edição (US1).
- **B**: todos os produtos existentes vão para "Other", sem tentativa de conversão.
- **C**: os produtos existentes ficam "sem categoria", e a escolha passa a ser exigida na próxima edição. Isso cria um estado a mais em todas as telas que mostram a categoria.

### Q3 - Excluir produto ou mercado em uso

- **A (recomendada)**: recusar a exclusão de produto usado em compra, despensa ou lista de compras, e de mercado usado em compra, com uma mensagem que diz onde ele está em uso (por exemplo, "Used in 3 purchases and the shopping list"). A associação de descrição do cupom (017) é removida junto com o produto, sem impedir a exclusão.
- **B**: arquivar em vez de excluir. O item em uso some do catálogo e das escolhas, mas o histórico continua mostrando o nome.
- **C**: como A, mas a lista de compras não impede a exclusão: o item da lista sai junto com o produto, e só compras e despensa impedem.

### Q4 - Trocar a unidade de um produto em uso

- **A (recomendada)**: recusar a troca só se o produto tiver entradas na despensa, porque a quantidade da despensa está na unidade do produto. Compras não impedem, porque cada item de compra guarda a própria unidade (017).
- **B**: recusar a troca se o produto foi usado em qualquer lugar (compra, despensa ou lista).
- **C**: permitir sempre. Entradas antigas da despensa passam a ser lidas na unidade nova, o que pode mudar o saldo mostrado.

## Riscos

- **K1 - Critical**: Integridade das referências. Exclusão ou troca de unidade não pode deixar compra, despensa ou lista inconsistentes (D2). As chaves estrangeiras atuais já impedem apontar para produto inexistente. A regra de negócio (Q3, Q4) precisa de uma resposta clara antes de a FK recusar com erro genérico.
- **K2 - Important**: Conversão das categorias que já existem. Precisa ser idempotente no `schema.sql` (roda em todo start) e não pode falhar nem deixar produto sem categoria válida (Q2).
- **K3 - Important**: Corrida entre a verificação de uso e a exclusão. Outro usuário (018) pode usar o produto entre a checagem e o `DELETE`. Solutions decide como manter isso atômico.
- **K4 - Minor**: Pontos de criação de produto. O catálogo (011) e a revisão do cupom (017) precisam trocar o campo de texto pela lista ao mesmo tempo, e o contrato da API passa a recusar categoria fora da lista.

## Itens para Solutions

- Como a categoria é guardada (código estável e rótulo na tela) e a restrição no banco.
- Conversão idempotente das categorias que já existem (Q2, K2).
- Contrato da API: editar e excluir produto e mercado, com as recusas da Q3 e da Q4, e a lista de categorias disponível para o frontend.
- Atomicidade da verificação de uso com a exclusão e com a troca de unidade (K3).
- Testes: integração para edição, validação, categoria fora da lista, exclusão em uso e sem uso, troca de unidade, conversão das categorias e isolamento entre famílias. Playwright com viewport de celular para editar, cancelar, excluir com confirmação, recusa de exclusão em uso e escolha de categoria no catálogo e na revisão do cupom.

## Recommendation

**Aguardando Rafael**: Q1 a Q4 mudam o produto e precisam de decisão antes do Solutions.
