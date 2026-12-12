# Grill: Feature 019 - Catalog & Store Management

**Feature Branch**: `spec/019-catalog-store-management`

**Status**: Ready for Solutions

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

## Questões Resolvidas

Rafael aprovou a recomendação (A) em todas (Q1 a Q4), incorporadas à spec:

- **Q1 - Categorias e idioma**: 13 categorias em inglês, como o resto das telas. Cada uma com o equivalente em português usado na conversão (Q2):
  - Produce (hortifruti)
  - Meat & Seafood (açougue e peixaria)
  - Dairy, Eggs & Deli (laticínios, ovos e frios)
  - Bakery (padaria)
  - Pantry Staples (mercearia)
  - Beverages (bebidas)
  - Frozen (congelados)
  - Snacks & Sweets (salgadinhos, biscoitos e doces)
  - Cleaning (limpeza)
  - Personal Care (higiene e beleza)
  - Baby (bebê)
  - Pet (pet)
  - Other (outros)

  Spec: Decisões de Escopo; FR-003.
- **Q2 - Categorias que já existem**: conversão automática e idempotente no `schema.sql`. O texto que bate com uma categoria, em inglês ou no equivalente em português da Q1, sem diferenciar maiúsculas e acentos, recebe essa categoria; o resto vai para Other (Spec: Decisões de Escopo; FR-007; US2-3).
- **Q3 - Excluir em uso**: recusar a exclusão de produto usado em compra, despensa ou lista de compras e de mercado usado em compra, dizendo onde está em uso. A associação de descrição do cupom cai junto com o produto (Spec: Decisões de Escopo; FR-006; US4-3 a US4-5).
- **Q4 - Trocar unidade em uso**: recusar só quando o produto tem entradas na despensa. Compras não impedem (Spec: Decisões de Escopo; FR-004; US1-4 e US1-5).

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

**Ready for Solutions**

Q1 a Q4 foram decididas pelo Rafael e incorporadas à spec, que não tem mais pontos em aberto.
