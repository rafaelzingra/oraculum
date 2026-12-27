# Grill: Feature 079 - Shopping List First

**Feature Branch**: `spec/079-shopping-list-first`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 079), `ShoppingList.tsx` (`renderSuggestions`, `renderProgress`), `ShoppingPage.tsx` (botão flutuante), `App.css` (`.receipt-fab`), `i18n/{pt,en}/shopping.ts`, specs 075 e 077.

## Perguntas obrigatórias

- **Dependências reais**: 021, 027, 058, 062, 064, 076 e 077 estão concluídas e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos**: nenhum. Sem API, banco, AWS ou Google.

## Limites Já Documentados

- **D1 - Critical**: sugestões acima dos itens, recolhidas; abrem sozinhas com a lista vazia.
- **D2 - Critical**: botão flutuante sai da Lista e da Compra manual; fica no menu e no Histórico.
- **D3 - Important**: não mudar quais produtos são sugeridos, a linha do item, a ordem ou o menu de Compras.

## Questões Resolvidas

- **Q1 - Lembrar sugestões abertas**: Decidido no modo autônomo (2026-12-27), revisar: opção A, não lembrar; ao abrir a tela vêm recolhidas (ou abertas se a lista estiver vazia). Alternativas: B) lembrar no aparelho (`localStorage`, estado a limpar e comportamento surpreendente ao voltar); C) lembrar só na sessão.
- **Q2 - "Lista vazia" abre sozinha, até quando**: Decidido no modo autônomo (2026-12-27), revisar: opção A, o estado inicial é definido uma vez, quando a lista termina de carregar (aberto se não há itens; recolhido se houve erro ao carregar); depois só o toque da pessoa muda. Assim adicionar o primeiro item não recolhe a área na hora. Alternativas: B) recolher sozinho quando entra o primeiro item; C) abrir sempre que a lista esvaziar de novo.
- **Q3 - Textos dos botões**: Decidido no modo autônomo (2026-12-27), revisar: opção A, visível "Adicionar", "Adicionar todas" e "Dispensar" (en: "Add", "Add all", "Dismiss"); nomes acessíveis com o efeito completo. "Remover" do menu do item fica, pois outra ação usa a chave. Alternativas: B) "Pôr na lista"; C) só ícones (pior no mercado).
- **Q4 - Linha recolhida**: Decidido no modo autônomo (2026-12-27), revisar: opção A, um botão de largura total, 44 px, com "Sugeridos (7)" e seta que gira; "Adicionar todas" fica dentro da área aberta, não na linha, para a linha ter um só alvo. Alternativas: B) "Adicionar todas" também na linha recolhida (dois alvos lado a lado em 360 px e risco de adicionar sem ver).
- **Q5 - Onde fica o botão flutuante**: Decidido no modo autônomo (2026-12-27), revisar: opção A, só `section` `menu` e `history` (hoje é todo menos `receipt`; a regra de esconder durante a revisão do cupom continua). Alternativas: B) manter na Lista e subir acima dos controles (continua cobrindo conteúdo); C) mover para o cabeçalho da lista.
- **Q6 - Dica das sugestões**: Decidido no modo autônomo (2026-12-27), revisar: opção A, a dica fica só na área aberta. Alternativas: B) tirar a dica; C) mantê-la sempre visível (gasta altura).

## Riscos

- **K1 - Important**: testes atuais procuram "Manter" e "Remover" das sugestões e a existência do botão flutuante na Lista; serão atualizados.
- **K2 - Minor**: criar chaves novas para as sugestões e remover as sem uso: `shopping.keep`, `shopping.keep_aria`, `shopping.keep_all`, `shopping.keep_all_aria`, `shopping.suggested`, `shopping.remove_suggestion_aria`. `shopping.keep_shopping` e `shopping.remove` ficam. Paridade pt/en.
- **K3 - Minor**: estado inicial das sugestões só com a lista carregada com sucesso (servidor ou cópia da 077); `loadError` recolhe (ver Q2 e Solutions).
