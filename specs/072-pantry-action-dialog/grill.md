# Grill: Feature 072 - Pantry Action Dialog

**Feature Branch**: `spec/072-pantry-action-dialog`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 072, Guardrails), `specs/057-*`, `specs/042-*`, `specs/068-*`, `PantryPage.tsx`, `ProductActions.tsx` (usado também por `ProductCatalog.tsx`), `CalendarDayDialog.tsx`, `App.css` (`.day-dialog*`, `.product-actions`, `.pantry-actions`), `i18n/{pt,en}/pantry.ts`.

## Perguntas obrigatórias

- **Dependências reais**: 026, 040, 057 e 068 estão concluídas e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos**: nenhum. Sem API, banco, AWS ou Google.

## Limites Já Documentados

- **D1 - Critical**: ações, "Desfazer", status, filtros e cartão ficam como estão; só muda onde e como as ações aparecem.
- **D2 - Critical**: a janela só tem título e botões; categoria, unidade, última compra e selo de ajustado saem da Despensa.
- **D3 - Important**: botões de 44 px no mínimo, foco entra na janela e volta ao produto (ou ao título da página), dois temas e idiomas.
- **D4 - Important**: a tela Produtos continua com `ProductActions` e seu formulário.

## Questões Resolvidas

- **Q1 - Reaproveitar ou criar a janela**: Decidido no modo autônomo (2026-12-24), revisar: opção A, reusar `CalendarDayDialog` (foco preso, Esc, fundo, "✕", "voltar") com uma propriedade `compact`, que só muda o tamanho. Alternativas: B) componente novo (duplica o tratamento de foco e histórico); C) renomear para `Dialog` genérico (refatoração fora do pedido).
- **Q2 - Posição e tamanho**: Decidido no modo autônomo (2026-12-24), revisar: opção A, janela pequena centralizada em todas as larguras (largura máxima de cerca de 320 px). Alternativas: B) folha ancorada embaixo no celular, como a janela do dia (cobre mais tela e destoa de "janela pequena"); C) ancorada ao produto tocado (posicionamento frágil).
- **Q3 - Durante a ação**: Decidido no modo autônomo (2026-12-24), revisar: opção A, botões desabilitados até a resposta; fecha só no sucesso (hoje o quadro também desabilita). Alternativas: B) fechar na hora e mostrar o erro fora da janela (contraria "se falhar, continua aberta").
- **Q4 - Fechar com ação em andamento**: Decidido no modo autônomo (2026-12-24), revisar: opção A, fechar é permitido; a ação em andamento termina e atualiza a lista sem reabrir a janela. Alternativas: B) bloquear o fechamento (a pessoa fica presa se a rede travar).
- **Q5 - Hierarquia dos botões**: Decidido no modo autônomo (2026-12-24), revisar: opção A, "Acabou" e "Ainda tenho" com o estilo primário lado a lado, "Remover" em estilo secundário e linha própria. Alternativas: B) "Remover" como link de texto (alvo de toque menor que 44 px).
- **Q6 - Erro ao reabrir**: Decidido no modo autônomo (2026-12-24), revisar: opção A, o erro é limpo ao fechar a janela. Alternativas: B) manter até a próxima ação (erro velho aparece em outra abertura).
- **Q7 - Textos sem uso**: Decidido no modo autônomo (2026-12-24), revisar: opção A, remover `pantry.last_purchase` e `pantry.adjusted` (pt e en) se não restarem usos; a data segue no histórico de compras. Alternativas: B) manter as chaves (texto morto, o teste de paridade não acusa).

## Riscos

- **K1 - Minor**: muitos specs abrem o quadro por `getByRole('dialog', { name: 'Actions for …' })` ou pelo botão "Close"; devem ser ajustados para a nova janela (nome e botão "✕"), sem enfraquecer o que verificam.
- **K2 - Minor**: `CalendarDayDialog` guarda estado de histórico no módulo; abrir e fechar a janela da Despensa usa a mesma lógica da 057, sem mudança.
