# Grill: Feature 020 - Purchase Management

**Feature Branch**: `spec/020-purchase-management`

**Status**: Ready for Solutions

**Base da análise**: [spec.md](spec.md), Product Vision (Feature 020, Guardrails), spec da 014, Solutions da 019 (padrão de PUT e DELETE), `PurchaseService`, `PurchaseRepository`, `PurchaseList.tsx` e `docs/ui/mocks/purchases.png`.

## Perguntas obrigatórias

- **Dependências reais**: a 014 (única dependência listada) está em `develop`, e a 017 e a 019 também. A feature usa só tabelas e telas existentes. Implementável agora.
- **Insumos externos**: nenhum. Sem credencial, serviço ou dado do Rafael.

## Limites Já Documentados

- **D1 - Critical**: Família é o boundary de segurança; compra de outra família responde como inexistente (Spec FR-006).
- **D2 - Critical**: Edição e exclusão atômicas (FR-004, FR-005).
- **D3 - Important**: Total é derivado, sem persistência (Product Vision, Decisões tomadas).
- **D4 - Important**: Resultado seguindo o "Resultado do Registro" da 014 (FR-010).
- **D5 - Minor**: Descontos, formas de pagamento e impostos fora de escopo.

## Questões Resolvidas

Decidido no modo autônomo (2026-12-13), revisar:

- **Q1 - Arredondamento do total**: opção A. Cada subtotal (quantidade × preço) é arredondado para centavos, meio para cima, e depois somado. Alternativas: B, somar sem arredondar e arredondar o total (pode divergir da soma dos subtotais que a pessoa vê); C, truncar. A é a regra de um cupom fiscal e faz o total bater com os itens.
- **Q2 - Exclusão**: opção A. Exclusão definitiva com confirmação no próprio item (Delete/Keep), sem desfazer. Alternativas: B, lixeira com restauração (a 019 já recusou soft delete); C, sem confirmação.
- **Q3 - O que a edição altera**: opção A. Data, mercado e itens (trocar, remover, acrescentar), só com mercado e produtos existentes. Alternativas: B, só corrigir quantidade e preço dos itens atuais (não corrige mercado ou produto errado); C, permitir criar mercado e produto na edição (duplica o fluxo da 017 e da 034).
- **Q4 - Itens e unidade na edição**: opção A. Itens substituídos em bloco, unidade igual à do produto hoje; se a unidade do produto mudou desde o registro, o formulário limpa quantidade e preço desse item e exige os dois de novo. Alternativas: B, manter a unidade gravada no item (a 014 exige a unidade do cadastro e o item ficaria em unidade diferente da do produto); C, converter a quantidade (conversão de unidade é vedada pela 014).
- **Q5 - Ordem da lista**: opção A. Data mais recente primeiro, como no mock. Alternativa: B, ordem de registro.
- **Q6 - Paginação e busca do mock**: opção A. Fora; uma família tem dezenas de compras. Alternativa: B, paginar a lista (item novo não pedido no resultado esperado).
- **Q7 - Compra importada**: opção A. Editar e excluir como as demais; excluir libera o cupom para reimportar e mantém as associações de descrição. Alternativas: B, bloquear a edição de compras importadas (deixa erro de cupom sem correção); C, excluir também as associações (perde conhecimento do catálogo).
- **Q8 - Concorrência**: opção A. A compra é bloqueada durante a edição, e vale a última gravação, como na 010 e na 019. Alternativa: B, controle de versão (complexidade sem requisito).

## Riscos

- **K1 - Important**: Edição com unidade trocada entre o registro e a edição levaria quantidade antiga a uma unidade nova. A Q4 e o aviso no formulário são a defesa.
- **K2 - Important**: Exclusão por engano, sem desfazer (Q2). Confirmação no item reduz o risco; a pessoa pode registrar de novo.
- **K3 - Minor**: Exclusão de mercado ou produto concorrente com a edição. A FK recusa e a edição vira rejeição sem alterar a compra.

## Itens para Solutions

- Contrato de PUT e DELETE e dos campos novos da lista.
- Cálculo do total e da contagem; ordem da lista.
- Transação da edição (bloqueio, validação, substituição).
- Estado e componentes do formulário de edição.
- Testes de backend e Playwright.

## Recommendation

**Ready for Solutions**

Sem bloqueio: nenhuma credencial ou dado externo é necessário. As decisões Q1 a Q8 foram tomadas pelo PM no modo autônomo e estão marcadas para revisão.
