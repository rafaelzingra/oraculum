# Feature Specification: Product Photos

**Feature Branch**: `spec/041-product-photos`

**Created**: 2026-12-14

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 041 do Product Vision: foto ilustrativa por produto, buscada pelo nome no Pexels, com ícone da categoria quando não há foto.


## Mudança de provedor: Pexels para Pixabay (2026-12-15)

O Pexels parou de emitir chaves novas e o Rafael aprovou trocar para a API do Pixabay (Product Vision, Feature 041). O que muda nesta spec, por cima do texto abaixo, que fica como registro:

- **Fonte**: Pixabay (`lang=pt`, `image_type=photo`, `safesearch=true`), chave em `PIXABAY_API_KEY` (FR-009). Onde o texto diz Pexels, vale Pixabay.
- **FR-003**: teto de 45 buscas de produto por minuto (cada uma faz até 2 chamadas; o Pixabay permite 100), no lugar de 150 por hora.
- **Cara de catálogo** (pedido do Rafael, 2026-12-15): a busca tenta primeiro `<nome> isolado` com `colors=white` e, se vier vazia, só `<nome>`. Produtos das categorias de comida e bebida (produce, meat_seafood, dairy_eggs_deli, bakery, pantry_staples, beverages, frozen, snacks_sweets) usam `category=food`; limpeza, higiene, bebê, pet e outros buscam sem categoria. A migration V13 limpa o cache e volta para pendente as fotos automáticas e os "sem foto"; a escolha da pessoa e a remoção ficam.
- **Cache de 24 h** (termos do Pixabay): o resultado da busca por termo fica guardado 24 h e vale para todas as famílias; busca em cache não conta no teto.
- **FR-007**: o Pixabay proíbe hotlink permanente. A miniatura escolhida (`previewURL`, até 150 px) é baixada e guardada no banco, e `photoUrl` passa a ser a rota do backend `GET /families/me/products/{id}/photo/image?v=...`. Só as opções do diálogo "Photo" vêm direto do Pixabay.
- **Crédito**: "Photos: Pixabay" com link, também no diálogo enquanto ele mostra opções.
- **Contrato**: `pexelsId` e `pexelsUrl` viraram `sourceId` e `sourceUrl`. A migration V12 volta para pendente as fotos e os "sem foto" do Pexels (a remoção pela pessoa continua valendo).

## Mudança de provedor: Pixabay para Open Food Facts (2026-12-16)

O Rafael pediu fotos reais das embalagens (Product Vision, Feature 041, PR #154). Vale por cima da seção anterior e do texto abaixo:

- **Fonte**: Open Food Facts (busca textual com `cc=br` e `lc=pt`, foto da frente de 200 px), sem chave. Onde o texto diz Pexels ou Pixabay, vale Open Food Facts.
- **FR-003**: teto de 8 buscas de produto por minuto, uma chamada por produto (a política do Open Food Facts permite 10 por minuto por IP).
- **FR-009**: não há chave. O ambiente traz `OFF_CONTACT` (contato no User-Agent, como pede a política) e `PHOTOS_ENABLED` (desliga a busca; os testes usam `false`).
- **Categorias**: higiene busca no Open Beauty Facts, pet no Open Pet Food Facts e limpeza no Open Products Facts (projetos irmãos, mesma API, mesma cota; pedido do Rafael, 2026-12-16); as demais no Open Food Facts. V16 volta para pendente os "sem foto" dessas três categorias. A busca "com cara de catálogo" do Pixabay saiu.
- **Crédito**: "Fotos: Open Food Facts · CC BY-SA", com links (fotos sob CC BY-SA 3.0). No diálogo, cada opção mostra nome e marca do produto.
- **Migration V15**: limpa o cache e volta para pendente todas as fotos do Pixabay, inclusive as escolhidas pela pessoa, e os "sem foto". A remoção pela pessoa continua valendo.

## Contexto e Limites

As telas de produtos são só texto. Cada produto passa a ter uma miniatura: foto genérica do nome (Pexels) ou, sem foto, o ícone da categoria (lista da 019). Fora de escopo, como no Product Vision: URL de imagem pedida a modelo de IA, busca por código de barras, foto enviada pela pessoa, cópia das imagens, outros bancos, dados nutricionais, grade (042), serviços pagos.

### Decisões de Escopo

- **Fonte única**: API do Pexels, só com o nome do produto (Product Vision).
- **Uma busca por produto**, com resultado guardado (achou ou não); a escolha da pessoa nunca é refeita (Grill Q1, Q2).
- Só a URL da foto é guardada, mais o crédito do fotógrafo.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver a foto do produto (Priority: P1)

Como usuário, quero ver uma miniatura em cada produto, para achá-lo de relance.

**Independent Test**: Com Pexels simulado, criar um produto e ver a miniatura nas quatro telas.

**Acceptance Scenarios**:

1. **Given** um produto recém-criado (manual, cupom ou normalização da 037), **When** a tela é aberta, **Then** ele aparece de imediato com o ícone da categoria e, depois da busca, com a foto.
2. **Given** a busca sem resultado, sem chave ou com o Pexels fora do ar, **Then** o ícone permanece e nada quebra.
3. **Given** produtos que já existiam, **Then** cada um tem uma busca concluída (com resultado ou sem), sem ultrapassar o limite por hora; buscas que falham são refeitas só após uma espera.
4. **Given** a miniatura no catálogo, na despensa, na lista de compras e na revisão do cupom, **Then** é a mesma imagem, em tamanho fixo, com texto alternativo vazio (o nome já está na linha).
5. **Given** qualquer tela com fotos, **Then** "Fotos: Pexels" com link aparece visível (crédito exigido).

### User Story 2 - Trocar ou remover a foto (Priority: P2)

**Independent Test**: Abrir "Foto" no produto, escolher outra opção, depois remover.

**Acceptance Scenarios**:

1. **Given** o catálogo, **When** abre "Photo" num produto, **Then** vê até 8 opções da busca pelo nome atual e a opção "Use icon".
2. **Given** uma opção escolhida, **Then** ela vira a foto do produto e não é mais trocada automaticamente.
3. **Given** "Use icon" ou "Remove photo", **Then** o produto volta ao ícone e a busca automática não roda de novo.
4. **Given** um produto renomeado, **Then** a foto escolhida se mantém.
5. **Given** o Pexels indisponível, **When** abre "Photo", **Then** vê "Could not load photos. Try again." e as demais ações continuam.

### Edge Cases

- Produto excluído leva a foto junto; produto de outra família nunca é lido nem alterado.
- Foto removida pela pessoa não volta com a carga inicial nem com nova criação de produto de mesmo nome (cada produto tem a sua linha).
- Imagem que falha ao carregar no navegador cai para o ícone.

## Interface

- **Referência**: sem mock; miniatura nas linhas atuais, seguindo `docs/ui-guidelines.md`; textos em inglês.
- **Ações principais**: "Photo" (trocar) por produto no catálogo; crédito "Photos: Pexels".
- **Estados**: ícone (padrão e enquanto busca), foto, erro de opções.
- **Celular** (021): miniatura de 40 px, alvo do botão "Photo" de 44 px, sem rolagem horizontal a 360 px.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Todo produto novo DEVE ganhar um registro de foto pendente na mesma transação da criação, sem chamar o Pexels nela.
- **FR-002**: A busca DEVE ser feita uma vez por produto, fora da criação e da importação, e o resultado (foto ou "sem foto") DEVE ser guardado.
- **FR-003**: O sistema NÃO DEVE passar de 150 buscas por hora ao Pexels, somando todas as tentativas (automáticas, opções pedidas pela pessoa e buscas que falharam).
- **FR-004**: Só o nome do produto DEVE ser enviado ao Pexels.
- **FR-005**: O usuário DEVE poder trocar a foto por uma das opções da busca ou remover a foto; a escolha DEVE prevalecer sobre a busca automática.
- **FR-006**: Renomear o produto NÃO DEVE alterar a foto.
- **FR-007**: Só a URL da foto, o fotógrafo e os links de crédito DEVEM ser guardados; a imagem não é copiada.
- **FR-008**: Sem chave ou com falha do Pexels, o app DEVE funcionar com ícones, sem erro para a pessoa.
- **FR-009**: A chave DEVE vir do ambiente (`PEXELS_API_KEY`), nunca do código, do log ou de resposta da API.
- **FR-010**: Toda leitura e escrita DEVE ser restrita à família do usuário.

### Key Entities

- **Foto do produto** (uma por produto): estado (pendente, com foto, sem foto, removida), URL da miniatura, crédito, se foi escolhida pela pessoa.

## Success Criteria *(mandatory)*

- **SC-001**: Criar um produto (manual, cupom) não faz nenhuma chamada ao Pexels e responde no mesmo tempo de antes (teste de backend com Pexels simulado).
- **SC-002**: Com N produtos pendentes e limite de 150, nenhuma janela de uma hora recebe mais de 150 tentativas, contando `photo-options` repetidos e buscas que falharam (teste com relógio simulado).
- **SC-003**: Com Pexels simulado, a miniatura aparece nas quatro telas e o ícone aparece quando não há foto (testes Playwright).
- **SC-004**: Trocar e remover a foto persistem e não são desfeitos por nova rodada de busca (teste de backend).
- **SC-005**: A 360 px não há rolagem horizontal (teste Playwright).

## Assumptions

- As Features 019 e 037 estão em `develop`.
- A chave gratuita do Pexels é fornecida pelo Rafael; sem ela a validação real fica pendente (Grill).
