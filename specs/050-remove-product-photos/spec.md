# Feature Specification: Remove Product Photos

**Feature Branch**: `spec/050-remove-product-photos`

**Created**: 2026-12-16

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 050 do Product Vision: as fotos de produto (041) saem por inteiro e todos os produtos passam a aparecer só com o ícone da categoria (019).

## Contexto e Limites

As fotos não ficaram boas (muitas não parecem o produto genérico da família) e o Rafael desistiu delas (2026-12-16): "tira tudo e deixa a foto da categoria". Fora de escopo, como no Product Vision: novos ícones de categoria, outra fonte de imagens e foto enviada pela pessoa. A grade da 042 continua, com o ícone no lugar da foto. As fotos guardadas são apagadas, sem cópia. A "foto do cupom" (leitura do QR, 021) não tem relação com isto e fica.

### Decisões de Escopo (Grill)

- **Remoção completa**, não só desligar: código, rotas, tabelas, colunas, textos, variáveis e documentação da 041 saem (Q1).
- **Contrato**: os campos de foto saem das respostas da API (Q2).
- **Ícone** é o mesmo `categoryEmoji` que já é o reserva hoje (Q3).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ícone da categoria em todas as telas (Priority: P1)

Como pessoa da família, quero ver o ícone da categoria em cada produto, sem foto, sem espera e sem créditos.

**Independent Test**: Com respostas simuladas sem campos de foto, abrir catálogo, despensa, lista de compras e revisão do cupom a 360 px e a 1280 px.

**Acceptance Scenarios**:

1. **Given** um produto, **Then** o catálogo (lista e grade da 042), a despensa, a lista de compras e a revisão do cupom mostram o ícone da categoria.
2. **Given** qualquer tela, **Then** não há imagem de produto, botão ou diálogo de foto, nem o crédito "Fotos: Open Food Facts".
3. **Given** o catálogo, **Then** a grade da 042 mantém busca, ordenação e cartões, com o ícone grande no lugar da foto.
4. **Given** um produto novo (cadastro, compra ou cupom), **Then** ele aparece de imediato com o ícone, sem estado de "buscando foto".

### User Story 2 - Backend e dados sem foto (Priority: P1)

Como mantenedor, quero que o sistema não busque, guarde nem sirva fotos.

**Acceptance Scenarios**:

1. **Given** o backend, **Then** não há chamada ao Open Food Facts nem aos projetos irmãos, nem cache de buscas, nem rotas de foto.
2. **Given** a migration, **Then** as tabelas e colunas de foto são removidas, as fotos guardadas são apagadas sem cópia, e o restante dos dados fica intacto.
3. **Given** `.env.example`, `compose.yaml`, `application.properties` e a documentação, **Then** `OFF_CONTACT`, `PHOTOS_ENABLED` e as demais variáveis de foto não existem mais.

### Edge Cases

- Banco com produtos sem linha de foto, com `REMOVED` ou escolhidos pela pessoa: tudo é apagado do mesmo jeito.
- Aba aberta com o frontend antigo contra o backend novo: o frontend antigo ignora a ausência dos campos e mostra o ícone; as rotas de foto somem (403, pelo `denyAll` do `SecurityConfig`), sem tela quebrada.
- Reaplicar a migration (testes) não pode falhar.

## Interface

- **Tela de referência**: sem mock; segue `docs/ui-guidelines.md`.
- **Estados**: sem estado de foto (pendente, falha, sem foto); só o ícone.
- **Celular** (021): a partir de 360 px, sem rolagem horizontal; a grade da 042 sem regressão.
- **Textos**: as chaves `photo.*`, `catalog.photo*` e o crédito saem dos dois idiomas (044).
- **PR**: prints de celular da grade de produtos e da lista de compras com ícones.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Todo produto DEVE aparecer com o ícone da categoria em catálogo, grade, despensa, lista de compras e revisão do cupom.
- **FR-002**: NÃO DEVE existir busca de fotos, cache de buscas, foto guardada, diálogo de troca ou remoção, nem crédito de fotos.
- **FR-003**: Uma migration DEVE remover as tabelas e colunas de foto, apagando os dados sem cópia.
- **FR-004**: As variáveis `OFF_CONTACT`, `PHOTOS_ENABLED` e as demais `app.photos.*` e suas menções em documentação DEVEM ser removidas.
- **FR-005**: NÃO DEVE haver regressão nos demais fluxos de produto, despensa, lista e cupom.

### Key Entities

- **Foto de produto** (`product_photo`, `photo_search_cache`, `photo_search_attempt`): removida.
- **Produto**: sem campos de foto na resposta.

## Success Criteria *(mandatory)*

- **SC-001**: Busca por `product_photo`, `PhotoView`, `photoUrl`, `OFF_CONTACT`, `PHOTOS_ENABLED` não encontra nada em `backend/src`, `frontend/src`, `frontend/e2e`, `compose.yaml`, `.env.example`, `scripts/`, `README.md` e `docs/`, exceto: `backend/src/main/resources/db/migration/` (V11 a V16 imutáveis e V18), o teste da V18 (ausência das tabelas e reaplicação), `.agents/`, `specs/` e o Product Vision.
- **SC-002**: Teste de integração confirma que a migration remove as tabelas e colunas e que reaplicá-la não falha.
- **SC-003**: Playwright confirma o ícone nas cinco telas e a ausência de botão de foto e de crédito.
- **SC-004**: Suíte do backend, `tsc`, lint e Playwright verdes; 360 px nos dois idiomas.

## Assumptions

- 041 e 042 estão em `develop`. O banco está na V17 (047); a migration desta feature é a V18.
- Migrations antigas (V11 a V16) não são editadas; a V18 desfaz o efeito delas.
