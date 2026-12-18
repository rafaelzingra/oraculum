# Solutions: Feature 050 - Remove Product Photos

**Feature Branch**: `spec/050-remove-product-photos`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md)

## Decisão

Remoção completa, de fora para dentro: frontend e rotas deixam de usar fotos, depois o backend, a migration e a configuração. Nada novo é criado; só `ProductThumb` encolhe para o ícone.

## Banco

`V18__remove_product_photos.sql`, idempotente:

```sql
DROP TABLE IF EXISTS product_photo;
DROP TABLE IF EXISTS photo_search_cache;
DROP TABLE IF EXISTS photo_search_attempt;
```

Sem cópia dos dados. `ProductSchemaIntegrationTest` e os testes que conferem `product_photo` mudam para conferir a ausência das tabelas e que a V18 reaplicada não falha.

## Contrato de API

Saem as rotas (e as regras de `SecurityConfig`, inclusive a exceção de CSRF):

| Rota removida |
|---|
| `POST /families/me/product-photos/sync` |
| `GET /families/me/products/{id}/photo-options` |
| `PUT /families/me/products/{id}/photo` |
| `DELETE /families/me/products/{id}/photo` |
| `GET /families/me/products/{id}/photo/image` |

Saem os campos `photoUrl`, `photoPending`, `photographer`, `photographerUrl` de:

- `ProductResponse` (`ProductDtos`; `GET`, `POST` e `PUT` de produtos);
- item da despensa (`PantryDtos`), item da lista de compras (`ShoppingListDtos`) e `ProductDraft` do cupom (`ReceiptImportService`).

Nenhum campo novo. Os demais campos e códigos de erro ficam iguais.

## Backend

- Apagar o pacote `productphoto` (controller, service, repository, clientes Open Food Facts, `PhotoUrls`) e `product/PhotoView`.
- `ProductRepository`: remover o insert em `product_photo`, `WithPhoto`, `findWithPhotosByFamilyId`, `findPhotoView(s)`; voltar a leituras simples de `product`. `ProductService`: remover `listWithPhotos` e `photoView`; `ProductController` responde sem foto.
- `PantryRepository`/`PantryService`, `ShoppingListItem`/`Repository`/`Controller` e `ReceiptImportService`: remover o `LEFT JOIN product_photo` e os campos de foto (K2: o insert some antes de a V18 valer).
- `application.properties`, `config/application.properties` de teste, `messages_pt/en.properties` (`photo.*`) e `MessagesParityTest` (padrão de prefixos, se citar `photo`).
- Apagar `backend/src/test/.../productphoto/`; ajustar `ReceiptImportIntegrationTest` e demais que usam `FakePhotoSearchClient`.

## Frontend

- Apagar `ProductPhotoDialog.tsx`, `usePhotoSync.ts`, `services/productPhoto.ts` e `PhotoCredit`.
- `ProductThumb`: só o ícone (`categoryEmoji`, `small` 40 px e `large` da grade da 042), sem `photoUrl`, sem estado de falha de imagem.
- `ProductCard`, `ProductCatalog` (botão "Foto", diálogo, sync), `PantryPage`, `ShoppingList` e `ReceiptImport`: remover `photoUrl`, `photoPending`, sync e crédito.
- Tipos `product.ts`, `pantry.ts`, `shoppingList.ts`: remover os campos.
- Dicionários pt/en (`catalog.ts`): remover `catalog.photo*` e `photo.*`. `receipt.take_photo` (foto do cupom) é mantido, assim como `services/receipt.ts` no que for do cupom.
- `App.css`: remover `.photo-credit` e estilos de diálogo e de imagem de foto.

## Configuração e documentação

- Remover `OFF_CONTACT`, `PHOTOS_ENABLED` e as `*_BASE_URL` de foto de `.env.example`, `compose.yaml` e `scripts/dev/test.mjs`.
- Remover menções a fotos de produto em `README.md` e docs fora de `specs/` e do Product Vision (a busca do SC-001 confirma; não há menção em `docs/ui-guidelines.md`). `specs/041-*` fica como histórico.

## Validação

- Backend: V18 remove as tabelas e reaplica sem erro; produto, despensa, lista e cupom respondem sem campos de foto; rotas removidas dão 403 (`denyAll` do `SecurityConfig`), coberto por `ProductPhotoRemovalIntegrationTest`.
- Playwright: ícone de categoria em catálogo (lista e grade), despensa, lista de compras e revisão do cupom; sem botão "Foto" e sem crédito; apagar `product-photos.spec.ts` e `product-photo-dialog.spec.ts` e ajustar `product-grid`, `long-lists`, `receipt-*`, `purchase-management-integration`, `shopping-menu`, `language-selection`, `dark-theme`, `no-literal-text`.
- Busca do SC-001 sem resultados, no escopo e com as exceções listadas no próprio SC-001.
- 360 px nos dois idiomas, tema claro e escuro.
