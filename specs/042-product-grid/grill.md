# Grill: Feature 042 - Product Grid

**Feature Branch**: `spec/042-product-grid`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 042 e Guardrails), `ProductCatalog.tsx`, `PantryPage.tsx`, `ProductThumb.tsx`, `ProductPhotoDialog.tsx`, `pagination.ts` e `App.css`.

## Perguntas obrigatórias

- **Dependências reais**: 038 (tela Produtos), 039 (paginação e busca), 040 (remover da despensa) e 041 (imagem) concluídas e em `develop`. Implementável agora.
- **Insumos externos**: nenhum. Sem conta, credencial ou dado real novo. Sem BLOQUEIO. Com fotos reais (chave do Pexels, aceite T009 da 041) a grade só fica mais bonita; sem elas o ícone da categoria aparece.

## Limites Já Documentados

- **D1 - Critical**: Fora de escopo: grade na lista de compras, revisão do cupom e histórico; alternar grade e linhas; reordenar; ações novas (Product Vision).
- **D2 - Critical**: Um toque no cartão abre as ações (Product Vision); a lista de compras e a revisão continuam em linhas.
- **D3 - Important**: Paginação, busca, filtros e "não mostrar ID" da 039 valem na grade; 44 px de alvo e 360 px sem rolagem horizontal (`docs/ui-guidelines.md`, 021).

## Questões Resolvidas

- **Q1 - Backend**: Decidido no modo autônomo (2026-12-15), revisar: opção A, só frontend; nenhuma API, migration ou campo novo, porque `Product` e `PantryItem` já trazem nome, categoria, foto e status. Alternativas: B) endpoint de produtos com contagem para a grade (sem necessidade); C) imagem maior vinda do Pexels (muda 041).
- **Q2 - Onde ficam as ações**: Decidido no modo autônomo (2026-12-15), revisar: opção A, um painel de ações do produto, aberto abaixo da grade, no fluxo da página, ao tocar no cartão; mantém "Photo" (já existente na 041) junto de "Edit" e "Delete". Alternativas: B) modal sobreposto com bloqueio de foco (mais código de acessibilidade, sem ganho); C) painel dentro do próprio cartão (cartão deixa de ser quadrado e a grade quebra); D) tirar "Photo" do catálogo (perde ação da 041).
- **Q3 - Cartão da despensa e "More"**: Decidido no modo autônomo (2026-12-15), revisar: opção A, o menu "More" some: "Ran out", "Still have" e "Remove" ficam todos no painel, porque o toque no cartão já é o menu. O cartão só mostra imagem, nome e status; categoria, unidade e última compra vão para o painel. Alternativas: B) manter "Ran out" e "Still have" no cartão (cartão deixa de ser quadrado e o toque duplica ações); C) manter "More" dentro do painel (menu dentro de menu).
- **Q4 - Tamanho da imagem**: Decidido no modo autônomo (2026-12-15), revisar: opção A, o cartão usa a mesma `photoUrl` da 041 (`small`, ~130 px) preenchendo a largura (~140 px no catálogo e ~160 px na despensa a 360 px), em `object-fit: cover`. Alternativas: B) pedir `medium` ao Pexels (migration e mudança na 041); C) manter 40 px e só reorganizar (não atende o resultado esperado).
- **Q5 - Largura mínima do cartão**: Decidido no modo autônomo (2026-12-15), revisar: opção A, `repeat(auto-fill, minmax(130px, 1fr))` com lacuna de 12 px: 2 colunas a 360 px nas duas telas (largura útil do catálogo ~294 px, cada coluna ~140 px) e mais colunas em telas largas. Alternativa 150 px descartada: dá 1 coluna no catálogo. Alternativas: B) número de colunas por breakpoint (mais CSS, mesmo efeito); C) 120 px (3 colunas no celular, nomes truncados).
- **Q6 - Painel e paginação**: Decidido no modo autônomo (2026-12-15), revisar: opção A, o painel guarda só o ID do produto aberto (em memória, sem aparecer na tela) e fecha ao mudar página, busca ou filtro (como o menu "More" da 040). Alternativas: B) o painel sobrevive à troca de página (mostra produto que não está na página); C) um painel por cartão (várias abertas).
- **Q7 - Mesmo componente**: Decidido no modo autônomo (2026-12-15), revisar: opção A, um componente `ProductCard` (botão com imagem, nome e selo opcional) e um `ProductActions` (painel) compartilhados; a grade é só CSS (`product-grid`). Alternativas: B) duplicar nas duas telas; C) biblioteca de grade (dependência nova).

## Riscos

- **K1 - Important**: Os testes Playwright da 038, 040 e 041 acham os botões "Edit", "Photo", "Ran out" direto na linha; agora precisam abrir o painel antes. Tratado: as tasks atualizam esses testes e o SC-002 exige que continuem cobrindo as mesmas ações.
- **K2 - Important**: A recarga de fotos da 041 e o painel da 040 usam `version` e `pending`; o painel não deve perder o formulário de edição. Tratado: o estado do painel e do rascunho vive no pai, não no cartão.
- **K3 - Minor**: Foto de 130 px ampliada pode ficar suave. Aceito; a pessoa pode trocar a foto.

## Itens para Solutions

- Componentes `ProductCard` e `ProductActions`, CSS da grade e o que muda em cada tela e nos testes.

## Recommendation

**Ready for Solutions**

Q1 a Q7 decididas no modo autônomo para revisão do Rafael. Sem BLOQUEIO.
