# Grill: Feature 075 - Product Search Box

**Feature Branch**: `spec/075-product-search-box`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 075, Guardrails), `ShoppingList.tsx`, `PurchaseFormFields.tsx`, `ReceiptImport.tsx`, `types/shoppingList.ts`, testes do backend de duplicidade na lista, `i18n/{pt,en}`.

## Perguntas obrigatórias

- **Dependências reais**: 021, 034, 035, 036, 058 e 062 estão concluídas e anteriores no roadmap. Sem BLOQUEIO.
- **Insumos externos**: nenhum. Sem API, banco, AWS ou Google.

## Limites Já Documentados

- **D1 - Critical**: busca no navegador, sem servidor de busca nem chamada por letra; nada aparece com a caixa vazia; até 8 resultados.
- **D2 - Critical**: componente único nas três telas; menus de mercado, categoria e unidade ficam.
- **D3 - Critical**: texto digitado sem escolha não vale como produto.
- **D4 - Important**: teclado (setas, Enter, Esc), anúncio ao leitor de tela, alvos de 44 px, teclado do celular sem cobrir a caixa.
- **D5 - Important**: o cupom continua achando produtos novos não salvos e oferecendo cadastro.

## Questões Resolvidas

- **Q1 - Sem resultado**: Decidido no modo autônomo (2026-12-24), revisar: opção A, mostrar "Nenhum produto encontrado" e, na lista de compras e no registro, um atalho "Cadastrar em Produtos" (link para a tela Produtos); no cupom, mostrar o aviso e manter a opção "Cadastrar produto" da linha, que já existe. Alternativas: B) só o aviso, sem atalho; C) cadastrar o produto ali mesmo (muda escopo, fora do guardrail).
- **Q2 - Tocar em item já comprado**: Decidido no modo autônomo (2026-12-24), revisar: opção A, o item volta para "Falta comprar" (reusa a troca de status existente, sem API nova). Alternativas: B) só avisar "já na lista" sem mexer; C) criar outro item (o backend não duplica).
- **Q3 - Onde fica o cálculo da busca**: Decidido no modo autônomo (2026-12-24), revisar: opção A, função pura `searchProducts` com índice normalizado calculado uma vez por lista de produtos (`useMemo`), e resultados só na caixa em foco. Alternativas: B) filtrar a cada render em cada linha (200 linhas x 1000 produtos trava); C) Web Worker (complexidade sem ganho).
- **Q4 - Ordenação**: Decidido no modo autônomo (2026-12-24), revisar: opção A, nomes que começam com o texto primeiro, depois os que têm o texto em outra palavra, cada grupo em ordem alfabética (`localeCompare` pt-BR). Alternativas: B) só alfabética.
- **Q5 - Aparência do resultado**: Decidido no modo autônomo (2026-12-24), revisar: opção A, nome em destaque e, abaixo e discretos, categoria e unidade (como `productLabel` hoje); "já na lista" e "novo" como selo de texto. Alternativas: B) uma linha só com tudo (quebra em 360 px).
- **Q6 - Padrão de acessibilidade**: Decidido no modo autônomo (2026-12-24), revisar: opção A, padrão combobox com lista (`role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, `role="listbox"` e `option`) e região `role="status"` com "N resultados". Alternativas: B) lista de botões sem combobox (pior para leitor de tela).
- **Q7 - Fechar a lista no celular**: Decidido no modo autônomo (2026-12-24), revisar: opção A, os resultados ficam no fluxo da página, abaixo da caixa (não flutuam), e a caixa chama `scrollIntoView({ block: 'nearest' })` ao focar; assim o teclado não cobre. Alternativas: B) popup flutuante (cobre o conteúdo e briga com o teclado).

- **Q8 - Atalho "Cadastrar em Produtos" sem perder o rascunho**: Decidido no modo autônomo (2026-12-24), revisar: opção A, na lista o link abre Produtos na mesma aba (não há rascunho); no registro e edição o link abre Produtos em nova aba (`target="_blank"`, `rel="noopener"`), preservando o `draft` (`useState`), e a tela recarrega os produtos quando a aba volta ao foco. Alternativas: B) mesma aba e guardar o rascunho em `sessionStorage` (mais código e estado a limpar); C) sem atalho no registro (o usuário fica sem saída).
- **Q9 - Detalhes de interação**: Decidido no modo autônomo (2026-12-24), revisar: (a) tocar em "já na lista" fecha e limpa a caixa sem chamada; alternativa: manter o texto aberto. (b) selo "novo" só no cupom, em texto, para produtos locais e automáticos; alternativa: sem selo. (c) o botão "Cadastrar produto" do cupom fica ao lado da caixa e a `<option>` `CREATE` sai; alternativa: manter um item fixo no fim dos resultados (some quando a lista é cortada em 8). (d) digitar com produto escolhido chama `onClear` e zera o produto; alternativa: manter o produto até nova escolha (risco de salvar produto diferente do texto, fere D3).

## Riscos

- **K1 - Important**: os testes atuais usam `selectOption` nos menus de produto (lista, registro, cupom). Serão reescritos para digitar e tocar, mantendo as asserções de resultado.
- **K2 - Minor**: `ReceiptImport` já é grande; só a troca do `<select>` de produto muda, sem refatorar o resto.
- **K3 - Minor**: no cupom, o valor do item usa `p:<id>` ou `n:<key>` (`productRef`); a caixa devolve o mesmo formato, então `selectProduct` e o resto não mudam.
