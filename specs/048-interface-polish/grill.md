# Grill: Feature 048 - Interface Polish

**Feature Branch**: `spec/048-interface-polish`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 048, Guardrails), `docs/ui-guidelines.md`, `layout/Layouts.tsx` (Brand, topbar), `LanguageSwitch.tsx`, `StorePage.tsx`, `PurchaseList.tsx` (padrão recolhido da 045), `BillReminderList.tsx` e `App.css`.

## Perguntas obrigatórias

- **Dependências reais**: nenhuma pendente. 016, 030, 044, 045 e 046 estão concluídas. Sem BLOQUEIO.
- **Insumos externos**: nenhum. O logo é desenhado nesta feature, sem arquivo ou fonte do Rafael.

## Limites Já Documentados

- **D1 - Critical**: só visual; nada de tela, ação ou mudança de função de botão (Product Vision).
- **D2 - Critical**: logo funciona nos dois temas (046); excluir conta continua pedindo confirmação.
- **D3 - Important**: alvos de 44 px e 360 px sem rolagem horizontal (`ui-guidelines.md`, 021).

## Questões Resolvidas

- **Q1 - Como entregar o logo**: Decidido no modo autônomo (2026-12-16), revisar: opção A, componente React com SVG inline (marca em forma de casa com olho/estrela simples e o nome "Oraculum" em traço), usando `currentColor` e variáveis do tema, então vale nos dois temas sem arquivo duplicado. Alternativas: B) arquivo `.svg` em `<img>` (não acompanha o tema sem duas versões); C) pedir arte ao Rafael (bloquearia a feature).
- **Q2 - Seletor de idioma compacto**: Decidido no modo autônomo (2026-12-16), revisar: opção A, um botão 44x44 igual ao de tema que mostra o código do idioma atual ("PT"/"EN") e troca para o outro ao toque, com `aria-label` "Idioma: Português; trocar para English". Alternativas: B) manter os dois botões menores (ainda ocupa o dobro); C) ícone de globo (perde a indicação do idioma atual).
- **Q3 - Agrupar controles**: Decidido no modo autônomo (2026-12-16), revisar: opção A, os quatro controles ficam no mesmo grupo à direita, todos 44 px e com o mesmo espaço entre eles; o avatar mostra só o círculo (sem e-mail ao lado nem seta) em qualquer largura; o botão de menu do celular segue à esquerda, pois é navegação. Alternativas: B) mover o menu do celular para a direita (muda a navegação, fora de escopo).
- **Q4 - Compras recolhidas nos mercados**: Decidido no modo autônomo (2026-12-16), revisar: opção A, reaproveitar o padrão do histórico da 045 (botão resumo com data e total, `aria-expanded`, itens abaixo, zera na troca de página); a linha mostra a data e o total, e o rótulo da compra continua acessível. Alternativas: B) `<details>` nativo (outro padrão, outro estilo); C) recolher o mercado inteiro (esconderia também as compras).
- **Q5 - Botões da conta**: Decidido no modo autônomo (2026-12-16), revisar: opção A, botões só com ícone (lápis e X), sem borda de botão cheio, cor secundária e a de perigo só no X ao focar/passar o mouse; área de toque de 44 px com ícone de 18 px; `aria-label` e `title` mantidos. Alternativas: B) mostrar os ícones só ao passar o mouse (inacessível no celular).
- **Q6 - Cards menores**: Decidido no modo autônomo (2026-12-16), revisar: opção A, reduzir padding e espaço (sem mexer na fonte) dos cards de compromisso e conta (`calendar-event`), só com CSS: o "Excluir" próprio do compromisso (`CalendarEventItem.tsx`), sua confirmação e os 44 px ficam intactos (mudar suas ações é fora de escopo). Alternativas: B) cards em duas colunas no desktop (muda o layout da tela).
- **Q7 - Logo em tela pública**: Decidido no modo autônomo (2026-12-16), revisar: opção A, o mesmo componente, sem link (como hoje), nos dois contextos. Alternativas: B) logo clicável também no login (não há destino).

## Riscos

- **K1 - Minor**: testes existentes que buscam o texto "Oraculum", os botões PT/EN ou os botões "Editar/Excluir" da conta precisam mudar.
- **K2 - Minor**: botão de idioma único exige que o nome acessível diga o estado e a ação, para leitores de tela.
- **K3 - Minor**: logo é decisão estética do agente; fica para revisão do Rafael.

## Itens para Solutions

- Componente do logo, CSS do cabeçalho e botão de idioma.
- Compras recolhidas em `StorePage`.
- Botões de ícone e cards do calendário.

## Recommendation

**Ready for Solutions**

Q1 a Q7 decididas no modo autônomo para revisão do Rafael. Sem BLOQUEIO.
