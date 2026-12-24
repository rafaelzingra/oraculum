# Grill: Feature 069 - Settings Products Tab

**Feature Branch**: `spec/069-settings-products-tab`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 069, Guardrails), `services/settingsRoute.ts`, `pages/SettingsPage.tsx`, `pages/ShoppingPage.tsx`, `components/ShoppingMenu.tsx`, `components/ProductCatalog.tsx`, `shoppingRoute.ts`, `App.css`, specs 038 e 067.

## Perguntas obrigatórias

- **Dependências reais**: 019, 038, 042, 061 e 067 estão concluídas (a tela Configurações com abas e a barra rolável do rodapé existem). Sem BLOQUEIO.
- **Insumos externos**: nenhum (sem conta, credencial ou dado real).

## Limites Já Documentados

- **D1 - Critical**: só interface; sem backend, rota de API ou mudança nas regras do catálogo.
- **D2 - Important**: nenhuma outra aba, opção de Compras ou o menu principal muda.
- **D3 - Important**: padrão acessível de abas da 067, alvo de 44 px, 360 px sem rolagem horizontal da página, dois temas e idiomas.

## Questões Resolvidas

- **Q1 - Endereço**: Decidido no modo autônomo (2026-12-24), revisar: opção A, `#settings/products`, com `#shopping-list/products` como alias trocado por `replaceState` (igual à 067 com `#family`). Alternativas: B) manter `#shopping-list/products` como endereço da aba (a aba de Configurações viveria sob o endereço de Compras); C) remover o antigo (quebra favoritos).
- **Q2 - Sem família**: Decidido no modo autônomo (2026-12-24), revisar: opção A, Produtos só aparece com família, como Mercados (decisão do Product Vision); a regra de carregamento e erro de carga é a mesma de Mercados. Alternativas: B) aba desabilitada (ruído); C) sempre visível (a API de produtos exige família).
- **Q3 - Quem carrega o catálogo**: Decidido no modo autônomo (2026-12-24), revisar: opção A, a aba Produtos busca o catálogo ao montar e guarda no mesmo estado do `App.tsx` (`updateProducts`), como a `ShoppingPage` já faz; os dois não dependem um do outro. Alternativas: B) subir o carregamento para o `App.tsx` (mais mudança, carrega até quem não abre Produtos); C) a aba só lê o estado do `App.tsx` (vazia se o usuário nunca abriu Compras).
- **Q4 - Menu de Compras**: Decidido no modo autônomo (2026-12-24), revisar: opção A, quatro opções (Lista, Ler cupom, Compra manual, Histórico), mantendo a grade de 2 colunas (fica 2 por 2 no celular, sem tile sozinho). Alternativas: B) deixar um tile "Produtos" que leva a Configurações (contraria o pedido); C) lista vertical (muda a 038 além do pedido).
- **Q5 - Textos que citam Produtos**: Decidido no modo autônomo (2026-12-24), revisar: opção A, trocar o texto de `purchase.selection_unavailable` para citar "Produtos em Configurações" (sem link, para não criar componente novo). Alternativas: B) link para `#settings/products` (útil, mas o texto é traduzido e o ganho é pequeno); C) não mexer (contraria a decisão).
- **Q6 - Sinal de que há mais abas**: Decidido no modo autônomo (2026-12-24), revisar: opção A, sem sombra, seta nem rolagem visível: a aba cortada na borda é o sinal, como a barra do rodapé (061). Alternativas: B) degradê nas bordas (elemento novo, cor por tema); C) setas nas pontas (alvos extras, duplicam o teclado).
- **Q7 - Foco ao abrir a aba**: Decidido no modo autônomo (2026-12-24), revisar: opção A, a aba Produtos não move o foco (o foco fica na aba, como nas outras abas); o título do catálogo segue o `h2` atual. Alternativas: B) levar o foco ao título como a `SectionShell` fazia (tira o foco da aba, ruim no teclado).

## Riscos

- **K1 - Minor**: testes Playwright existentes (`shopping-menu`, `interface-review`, `language-selection`) usam o tile Produtos e `#shopping-list/products`; precisam ser ajustados.
- **K2 - Minor**: `scrollIntoView` na faixa pode rolar a página na vertical; usar `block: 'nearest'` e só rolar a faixa.
