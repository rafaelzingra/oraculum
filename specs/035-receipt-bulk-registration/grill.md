# Grill: Feature 035 - Receipt Bulk Registration

**Feature Branch**: `spec/035-receipt-bulk-registration`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 035, Guardrails), specs 017 e 034, `ReceiptImport.tsx`, `services/receipt.ts` (`equivalentUnit`), `services/receiptSuggestions.ts`, `types/product.ts` e `docs/ui-guidelines.md`.

## Perguntas obrigatórias

- **Dependências reais**: 017, 019 e 034 estão em `develop` (a 034 entregou grupos por descrição, produto automático por grupo, `CategorySelect` e confirmação atômica). A 021 (celular) também. Implementável agora, sem feature posterior.
- **Insumos externos**: nenhum (sem conta, credencial ou dado real). Os códigos de unidade vêm do Product Vision (PC, PCT, CX, LT, FD, DZ); não é preciso cupom real para escrever a spec. Não há BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: Sem conversão de unidade (caixa com 12 unidades), base externa, código de barras, IA ou aprendizado (Product Vision).
- **D2 - Critical**: A sugestão de parecidos da 034 não muda; edição em lote só na tela de revisão do cupom.
- **D3 - Critical**: Nenhuma compra é criada sem a confirmação única da 034; categoria "Other" e unidade "unidade" não bloqueiam.
- **D4 - Important**: Backend e contrato da 017 não mudam (a 034 já enviou `newProducts` com categoria e unidade válidas).

## Questões Resolvidas

- **Q1 - Unidade de código não reconhecido**: Decidido no modo autônomo (2026-12-13), revisar: opção A, tabela única de códigos em `equivalentUnit`, com as variações comuns, e qualquer outro código vira "unidade". A quantidade e o preço do cupom ficam preenchidos, como nos códigos reconhecidos. Efeito aceito e declarado (achado do Arquiteto): a regra vale também para produto existente e criação manual da 017, onde código desconhecido com produto em "unidade" passa a copiar quantidade e preço e o aviso de unidade diferente deixa de aparecer; item pesável com código desconhecido pode entrar com valores a corrigir, sem aviso. Alternativas: B) fallback só em `newAuto`, mantendo a 017 manual como está (duas regras para o mesmo código, menos risco no fluxo manual; escolha do Rafael se preferir); C) deixar a unidade vazia mas sem bloquear (a compra não grava sem unidade).
- **Q2 - Variações aceitas**: Decidido no modo autônomo (2026-12-13), revisar: opção A, as do Product Vision mais aliases óbvios: unidade (UN, UND, UNID, PC, PCT, CX, FD, DZ), quilograma (KG, KGS), grama (G, GR), litro (L, LT, LTS), mililitro (ML). Sem conversão: "DZ" ou "CX" viram "unidade" com a quantidade do cupom. Alternativas: B) só as seis do Product Vision (mais itens caem no fallback, com o mesmo resultado para os que mapeiam a unidade); C) converter DZ em 12 unidades (fora de escopo).
- **Q3 - Categoria padrão**: Decidido no modo autônomo (2026-12-13), revisar: opção A, quando a 034 não sugere nada (sem parecido e sem acerto único no dicionário), a categoria é "Other", sem o selo "Suggested category" e com o selo "Category not identified" enquanto o valor continuar "Other". Alternativas: B) "Other" sem selo (a pessoa não distingue o que foi identificado do que caiu no padrão, e o filtro não teria apoio visual); C) manter vazio (contraria a decisão do Product Vision).
- **Q4 - Forma da edição em lote**: Decidido no modo autônomo (2026-12-13), revisar: opção A, caixa "Select" em cada item marcado para cadastro, "Select all shown" e "Clear selection", e uma barra com "Bulk category", "Bulk unit" e o botão "Apply to N selected items". Alternativas: B) aplicar ao escolher no menu, sem botão (um toque errado altera dezenas de itens sem volta); C) selecionar por intervalo com gesto (precisa de alternativa acessível, mais código).
- **Q5 - Filtro**: Decidido no modo autônomo (2026-12-13), revisar: opção A, caixa "Show only items in Other" que esconde os itens cuja categoria não é "Other" ou que não estão marcados para cadastro, com o texto "Showing M of N items". Os itens escondidos continuam na compra. Alternativas: B) filtro por qualquer categoria (mais controles, o guardrail só cita "Other"); C) ordenar "Other" primeiro (muda a ordem do cupom e confunde a conferência).
- **Q6 - Escopo da edição em lote**: Decidido no modo autônomo (2026-12-13), revisar: opção A, só categoria e unidade, só dos produtos novos marcados (um por grupo de descrição); nome, quantidade e preço seguem por item. Alternativas: B) também aplicar um produto existente a vários itens (muda a associação, hoje item a item na 017; não pedido); C) também a quantidade (sem sentido em lote).
- **Q7 - Seleção ao filtrar ou aplicar**: Decidido no modo autônomo (2026-12-13), revisar: opção A, a seleção é limpa ao ligar ou desligar o filtro e depois de aplicar, para o lote nunca atingir itens escondidos. Alternativas: B) manter a seleção entre filtros (altera itens fora da vista).

## Riscos

- **K1 - Important**: Quantidade e preço esvaziam quando a unidade do produto difere da do cupom (`withProduct` da 017). Trocar a unidade em lote para uma diferente da do cupom deixa esses itens sem quantidade e preço, a preencher. Mitigação: o lote serve para corrigir a unidade inferida, e esses itens ficam destacados ao confirmar. A aplicação em lote mostra quantos itens ficaram sem quantidade.
- **K2 - Important**: 200 cartões na tela. Mitigação: o filtro e a confirmação fixa da 021; sem virtualização (cabe no navegador do celular, e a 034 já renderiza todos).
- **K3 - Minor**: "UNIDADE" para um código desconhecido pode errar para itens pesáveis. Aceito: a pessoa corrige em lote (Q4).
- **K4 - Important**: Os testes da 017 e da 034 que esperam unidade vazia ou categoria vazia mudam de expectativa. São ajustados sem mudar o que verificam.

## Itens para Solutions

- Tabela de códigos de unidade e o fallback em `equivalentUnit`.
- Estado de seleção e filtro no `ReceiptImport`.
- Como o lote reaproveita `updateAuto`/`withProduct`.
- Layout da barra de lote a 360 px, com a confirmação fixa da 021.

## Recommendation

**Ready for Solutions**

Sem pontos em aberto nem bloqueio. Q1 a Q7 decididas no modo autônomo, para revisão do Rafael.
