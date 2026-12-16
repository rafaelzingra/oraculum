# Grill: Feature 038 - Shopping Menu

**Feature Branch**: `spec/038-shopping-menu`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 038, Guardrails), `ui-guidelines.md`, `ShoppingPage.tsx`, `App.tsx` e `Layouts.tsx` (navegação por hash), `ProductCatalog.tsx`, `PurchaseRegistration.tsx`, `App.css` (`receipt-fab`).

## Perguntas obrigatórias

- **Dependências reais**: 017, 019, 020, 021 e 025 estão em `develop`. Implementável agora.
- **Insumos externos**: nenhum. Sem credencial, dado real ou serviço externo.

## Limites Já Documentados

- **D1 - Critical**: Só Shopping ganha submenu; o cadastro de produto fica dentro de Products, sem quadradinho próprio (Vision).
- **D2 - Critical**: Sem mudança no conteúdo e nas regras das seções; sem paginação, fotos ou grade de produtos.

## Questões Resolvidas

- **Q1 - Endereço das seções**: Decidido no modo autônomo (2026-12-14), revisar: opção A, hash `#shopping-list` para o menu (já existe) e `#shopping-list/<seção>` para cada seção, mantendo a navegação por hash do app. Alternativas: B) biblioteca de rotas (dependência e reescrita da navegação inteira); C) estado interno sem endereço (não atende ao botão voltar nem a link direto).
- **Q2 - Voltar**: Decidido no modo autônomo (2026-12-14), revisar: opção A, mudança de hash cria uma entrada de histórico (o botão voltar chega ao menu) e cada tela traz o link "Back to Shopping". Alternativas: B) só o botão do navegador (quem usa o app como atalho no celular fica sem caminho visível); C) substituir a entrada de histórico (quebra o voltar).
- **Q3 - Botão flutuante**: Decidido no modo autônomo (2026-12-14), revisar: opção A, aparece no menu e em todas as seções de Shopping, menos em Read receipt, e abre essa seção. Alternativas: B) só no menu (some justo na lista de compras, dentro do mercado); C) em todas as telas do app (muda escopo fora de Shopping).
- **Q4 - Seções, nomes e ordem**: Decidido no modo autônomo (2026-12-14), revisar: opção A, na ordem do Vision, com os títulos em inglês que o app já usa: Shopping list, Read receipt, Products, Manual purchase, Purchase history. Alternativas: B) agrupar Manual purchase e Purchase history (contraria o Vision, que lista cinco).
- **Q5 - Cadastro de produto**: Decidido no modo autônomo (2026-12-14), revisar: opção A, botão "Add product" no topo da lista de Products abre o formulário atual na mesma tela e o fecha ao cadastrar com sucesso; as regras e os campos não mudam. Alternativas: B) formulário sempre visível acima da lista (a ação deixa de ser "da lista" e a tela abre longa); C) tela separada (mais um endereço e quadradinho, contra o Vision).
- **Q6 - Carga do catálogo**: Decidido no modo autônomo (2026-12-14), revisar: opção A, `ShoppingPage` passa a carregar o catálogo uma vez, para qualquer seção, e o entrega a Products, à lista, ao cupom e à compra manual, que dependem dele; sem isso só Products carregaria o catálogo. Alternativas: B) cada seção carrega o próprio catálogo (várias requisições iguais ao trocar de tela).
- **Q7 - Estado entre seções**: Decidido no modo autônomo (2026-12-14), revisar: opção A, cada seção carrega os próprios dados ao abrir e o que fica na tela é descartado ao sair, como já acontece ao trocar de aba do app; um rascunho de cupom não sobrevive à saída da tela. Alternativas: B) manter tudo montado e esconder (a página volta a ser pesada e o rascunho de cupom de 200 itens fica na memória).
- **Q8 - Endereço desconhecido**: Decidido no modo autônomo (2026-12-14), revisar: opção A, mostra o menu, sem erro. Alternativas: B) página de erro (ruído para um link velho).
- **Q9 - Foco**: Decidido no modo autônomo (2026-12-14), revisar: opção A, ao abrir uma seção o foco vai ao título, como o botão "Read receipt" já faz com o título do cupom. Alternativas: B) sem gestão de foco (leitor de tela não percebe a troca).

## Riscos

- **K1 - Important**: Muitos testes Playwright assumem tudo numa página (`#products`, `#shopping-list`, `#receipt-import`, `#register-purchase`). Mitigação: ajustar só a navegação até a seção, sem mudar o que verificam (SC-003).
- **K2 - Important**: `#shopping-list` é comparado por igualdade em `App.tsx` e `Layouts.tsx`; esquecer um ponto deixa o item lateral inativo ou abre a tela errada. Mitigação: uma função única de leitura do hash.
- **K3 - Minor**: Rascunho de cupom é perdido ao sair da seção (Q7). Mitigação: igual ao comportamento atual ao trocar de aba; sem persistência nova.

## Itens para Solutions

- Esquema de endereços e leitura do hash; estrutura da página e carga do catálogo; divisão do `PurchaseRegistration`; botão flutuante.

## Recommendation

**Ready for Solutions**

Sem pontos em aberto nem bloqueio. Q1 a Q9 decididas no modo autônomo, para revisão do Rafael.
