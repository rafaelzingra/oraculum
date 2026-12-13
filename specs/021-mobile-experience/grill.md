# Grill: Feature 021 - Mobile Experience

**Feature Branch**: `spec/021-mobile-experience`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 021, Guardrails), `docs/ui-guidelines.md`, mocks de celular, `Layouts.tsx`, `App.css`, `ShoppingList.tsx`, `PurchaseRegistration.tsx`, `PurchaseList.tsx`, `ReceiptImport.tsx` e `frontend/tests/helpers.ts`.

## Perguntas obrigatórias

- **Dependências reais**: 006 (shell), 012 (lista), 014 (compra) e a 017 (entrada do cupom, já usada na tela) estão em `develop`. Implementável agora, sem feature posterior.
- **Insumos externos**: nenhum (sem conta, credencial ou dado real). Não há BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: Só apresentação; sem mudança de backend, contrato ou regra (Spec FR-009).
- **D2 - Important**: Uso pelo navegador do celular; sem app nativo, offline ou push (Product Vision).
- **D3 - Important**: A partir de 360 px, sem rolagem horizontal, alvos de 44 px (`ui-guidelines`).
- **D4 - Important**: Ciclo da lista é da 025; edição de compra é da 020.

## Questões Resolvidas

Decididas no modo autônomo (2026-12-13), sem acesso ao Rafael, e confirmadas por ele na revisão do PR #97 (2026-12-13). Cada uma segue a opção recomendada:

- **Q1 - Navegação no celular**: Decidido no modo autônomo (2026-12-13), confirmado pelo Rafael (2026-12-13): opção A, barra inferior com Family, Shopping, Pantry e Markets. Alternativas: B) manter o menu colapsável atual (exige dois toques por troca, e o mock de celular mostra barra inferior); C) barra inferior com Dashboard e Calendar desabilitados (ocuparia espaço com destinos que não existem).
- **Q2 - Barra superior**: Decidido no modo autônomo (2026-12-13), confirmado pelo Rafael (2026-12-13): opção A, só marca e menu da conta; busca e sino (só visuais) ficam ocultos no celular. Alternativas: B) manter tudo em duas linhas como hoje (a barra ocupa muita altura).
- **Q3 - Remover item da lista**: Decidido no modo autônomo (2026-12-13), confirmado pelo Rafael (2026-12-13): opção A, menu do item com "Remove". Alternativas: B) deslizar (precisa de gesto e alternativa acessível, mais código e risco de tocar sem querer); C) manter o botão em cada linha (contraria a ui-guidelines).
- **Q4 - Ação principal**: Decidido no modo autônomo (2026-12-13), confirmado pelo Rafael (2026-12-13): opção A, botão flutuante "Read receipt" que leva à entrada do cupom, escondido durante a revisão. Alternativas: B) sem botão flutuante, só o painel do cupom onde está (a entrada fica abaixo de catálogo e lista, longe do polegar); C) botão que já abre a câmera (exigiria levar o `input` de arquivo para fora do `ReceiptImport`).
- **Q5 - Registro de compra**: Decidido no modo autônomo (2026-12-13), confirmado pelo Rafael (2026-12-13): opção A, mesmo formulário em uma coluna, itens em cartões, "Purchases" em cartões, sem mudar textos. Alternativas: B) assistente em passos (muda o fluxo da 014, fora do guardrail); C) rótulos mais curtos (quebra os testes e a 014).
- **Q6 - Outras telas**: Decidido no modo autônomo (2026-12-13), confirmado pelo Rafael (2026-12-13): opção A, só a nova navegação e a garantia de não rolar na horizontal. Alternativas: B) redesenhar Family, Pantry, Markets e catálogo (o guardrail cita só navegação, lista e registro; a Pantry será substituída na 026).
- **Q7 - Breakpoint**: Decidido no modo autônomo (2026-12-13), confirmado pelo Rafael (2026-12-13): opção A, reutilizar 720 px. Alternativas: B) 600 px ou 768 px (um segundo breakpoint sem ganho).

## Riscos

- **K1 - Important**: Quebrar testes existentes. O `openSection` de `helpers.ts` já aceita link visível ou botão "Navigation menu". A barra inferior mantém o `nav` "Main navigation" com os mesmos links, então os testes seguem funcionando.
- **K2 - Important**: A barra fixa e o botão flutuante cobrirem conteúdo ou a confirmação fixa da 017 (`.receipt-confirm`, hoje `bottom: 0`). Mitigação: espaço inferior no conteúdo e deslocamento da confirmação (Solutions).
- **K3 - Minor**: Menu do item da lista exige abrir e escolher (dois toques). Aceito: remover é raro, e evita remoção acidental.
- **K4 - Minor**: Texto "Oraculum" duplicado (marca na sidebar e na barra superior) pode colidir com seletores de testes. Verificar por Grep antes de implementar.

## Itens para Solutions

- Como a mesma marcação serve sidebar no desktop e barra inferior no celular (CSS).
- Menu do item da lista sem perder os nomes acessíveis atuais.
- Botão flutuante e o `:has()` para escondê-lo na revisão.
- Layout dos cartões de compra e de item.
- Testes de viewport de 360 px.

## Recommendation

**Ready for Solutions**

Sem pontos em aberto nem bloqueio. As escolhas Q1 a Q7 foram confirmadas pelo Rafael.
