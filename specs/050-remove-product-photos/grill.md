# Grill: Feature 050 - Remove Product Photos

**Feature Branch**: `spec/050-remove-product-photos`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 050, Guardrails), migrations V11 a V17, pacote `productphoto`, `ProductRepository`/`ProductController`, `PantryRepository`, `ShoppingListRepository`, `ReceiptImportService`, `ProductThumb`, `ProductCatalog`, `PantryPage`, `ShoppingList`, `ReceiptImport`, `.env.example`, `compose.yaml`, `scripts/dev/test.mjs`.

## Perguntas obrigatórias

- **Dependências reais**: nenhuma pendente. 041 e 042 estão concluídas; a V17 é da 047. Sem BLOQUEIO.
- **Insumos externos**: nenhum. A feature só remove. A aceitação real pendente da 041 (issue #144, Pexels) deixa de existir com a remoção.

## Limites Já Documentados

- **D1 - Critical**: nada de novos ícones, outra fonte de imagens ou foto enviada pela pessoa (Product Vision).
- **D2 - Critical**: a grade da 042 continua; fotos apagadas sem cópia (Product Vision).
- **D3 - Important**: textos nos dois idiomas (044); celular a 360 px (021).

## Questões Resolvidas

- **Q1 - Remover ou só desligar**: Decidido no modo autônomo (2026-12-16), revisar: opção A, remoção completa (código, rotas, tabelas, colunas, textos, variáveis e docs), como o Product Vision pede. Alternativas: B) manter o código atrás de `PHOTOS_ENABLED=false` (código morto e dados parados; contradiz o pedido).
- **Q2 - Contrato das respostas**: Decidido no modo autônomo (2026-12-16), revisar: opção A, os campos `photoUrl`, `photoPending`, `photographer`, `photographerUrl` saem das respostas de produto, despensa, lista de compras e rascunho do cupom; o frontend deixa de ler. Alternativas: B) manter os campos sempre nulos (lixo de contrato sem uso).
- **Q3 - Qual ícone**: Decidido no modo autônomo (2026-12-16), revisar: opção A, o `categoryEmoji` atual (019), que já é o reserva da foto, sem mudar tamanhos (40 px na lista, grande na grade da 042). `ProductThumb` fica só com o ícone. Alternativas: B) redesenhar ícones (fora de escopo).
- **Q4 - Como apagar os dados**: Decidido no modo autônomo (2026-12-16), revisar: opção A, V18 com `DROP TABLE IF EXISTS` das três tabelas (`product_photo`, `photo_search_cache`, `photo_search_attempt`), idempotente; sem cópia. As V11 a V16 não são editadas (já aplicadas em produção). Alternativas: B) só limpar os dados e manter as tabelas (resto inútil no esquema).
- **Q5 - Rotas removidas**: Decidido no modo autônomo (2026-12-16), revisar: opção A, somem sem substituto `POST /families/me/product-photos/sync`, `GET .../products/{id}/photo-options`, `PUT` e `DELETE .../photo` e `GET .../photo/image`, e suas regras em `SecurityConfig` (incluindo CSRF). Alternativas: B) responder 410 por um tempo (nenhum cliente além do próprio frontend).
- **Q6 - Variáveis e docs**: Decidido no modo autônomo (2026-12-16), revisar: opção A, saem `OFF_CONTACT`, `PHOTOS_ENABLED`, `OFF_BASE_URL`, `OBF_BASE_URL`, `OPFF_BASE_URL`, `OPF_BASE_URL` e `app.photos.*` de `application.properties`, testes, `.env.example`, `compose.yaml`, `scripts/dev/test.mjs` e documentação; mensagens `photo.*` do backend saem e a paridade pt/en é mantida. Specs antigas (`specs/041-*`) ficam como histórico. Alternativas: B) manter as variáveis ignoradas (confunde quem configura).
- **Q7 - Testes da 041**: Decidido no modo autônomo (2026-12-16), revisar: opção A, apagar os testes só de foto (pacote `productphoto`, `product-photos.spec.ts`, `product-photo-dialog.spec.ts`) e ajustar os que citam foto de passagem (cupom, grade, listas, tema escuro, idioma, `no-literal-text`). Alternativas: B) manter testes desativados (ruído).

## Riscos

- **K1 - Minor**: muitos arquivos tocados; mitigado por busca do SC-001 no fechamento.
- **K2 - Minor**: `ProductRepository` cria a linha `product_photo` ao inserir produto; remover antes de dropar a tabela, senão o insert falha.
- **K3 - Minor**: `DROP TABLE` é irreversível; é o pedido do Rafael (sem cópia).

## Itens para Solutions

- Migration V18 e mapa do que sai em backend, frontend, configuração e docs.
- Contrato das respostas depois da remoção.

## Recommendation

**Ready for Solutions**

Q1 a Q7 decididas no modo autônomo para revisão do Rafael. Sem BLOQUEIO.
