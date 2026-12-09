# Grill: Feature 012 - Shopping List Foundation

**Feature Branch**: `spec/012-shopping-list-foundation`

**Status**: Ready for Solutions

**Base da análise**: `spec.md`, AI Handbook, Project Constitution, Workflow, Product Vision, ADR-001, Architecture Vision e decisões das Features 003, 004, 006 e 011.

## 1. Limites e Regras Já Documentados

- **D1 - Critical**: A lista pertence à família atual e toda consulta ou alteração exige autenticação e uma família associada. Nenhum dado ou operação pode atravessar o boundary da família.
- **D2 - Critical**: O item da lista referencia exclusivamente um produto existente no catálogo da mesma família. Esta feature não cria produtos novos nem reutiliza registros de outra família.
- **D3 - Critical**: Um produto possui no máximo um item ativo na lista da família. Alternar entre necessário e concluído altera o status do mesmo item e não cria um segundo registro.
- **D4 - Critical**: Os únicos status disponíveis são necessário e concluído. Concluir um item representa tratativa da lista, não uma compra registrada.
- **D5 - Important**: Remoção exclui o item da lista sem alterar o produto do catálogo, criar histórico de compra ou movimentar a despensa.
- **D6 - Critical**: O resultado da interface deve distinguir sucesso confirmado, rejeição confirmada e resultado desconhecido. Após resultado desconhecido, a interface consulta o estado atual sem repetir automaticamente a operação.
- **D7 - Important**: Falha de consulta deve ser apresentada como erro ou estado desconhecido, nunca como lista vazia.
- **D8 - Critical**: Quantidade adquirida, preço, mercado, data de compra, histórico de compra, estoque, múltiplas listas, listas pessoais, compartilhamento público e reordenação estão fora do escopo.
- **D9 - Critical**: A implementação futura deve possuir testes automatizados adequados e executar os quality gates aplicáveis; fluxos de interface devem possuir cobertura Playwright.

## 2. Questões Resolvidas

- **Q1 - Critical - Identidade do item**: O item é único por produto dentro da lista da família. Alterar necessário para concluído e de volta para necessário preserva o mesmo item. Resolvida por FR-004, FR-005 e FR-006 da Spec.
- **Q2 - Critical - Significado de concluir**: Concluir não cria compra, despensa ou histórico; apenas muda o estado operacional da lista. Resolvida nas decisões de escopo, FR-007 e FR-014 da Spec.
- **Q3 - Important - Quantidades**: A feature não registra quantidade. A unidade do produto permanece uma informação do catálogo, sem uso como quantidade adquirida nesta fundação. Resolvida nas decisões de escopo e FR-014 da Spec.
- **Q4 - Critical - Associação por família**: O produto escolhido deve pertencer à família autenticada. Identificadores fornecidos pela pessoa cliente não podem substituir a associação derivada da sessão e da família atual. Resolvida por FR-002, FR-003 e FR-009 da Spec.
- **Q5 - Critical - Falhas e resultado desconhecido**: A interface não presume sucesso ou rejeição quando não recebe uma confirmação. Ela consulta o estado atual sem repetir automaticamente e mantém a incerteza se a consulta falhar. Resolvida por FR-012 e FR-013 da Spec.
- **Q6 - Important - Lista vazia**: Catálogo vazio e lista vazia são estados válidos independentes. Falha técnica não pode ser convertida em lista vazia. Resolvida por FR-008 e FR-011 da Spec.

## 3. Premissas e Dependências

- **P1 - Critical**: A Feature 011 fornece o catálogo necessário e garante que produtos pertencem a uma família.
- **P2 - Critical**: As fundações de autenticação e família fornecem a identidade da conta e localizam a família atual.
- **P3 - Important**: A interface existente fornece componentes e padrões visuais da Feature 006.
- **P4 - Important**: Os nomes de produtos podem se repetir no catálogo da mesma família, pois a Feature 011 permite registros distintos. Identificação inequívoca do item exige preservar a identidade do produto em cada operação.
- **P5 - Important**: Uma família possui uma única lista nesta fundação; não existe uma lista criada explicitamente pela pessoa usuária.

## 4. Riscos de Implementação e Aceitação

- **R1 - Critical**: Confiar em família ou produto fornecido pela pessoa cliente pode permitir acesso a dados de outra família.
- **R2 - Critical**: Permitir simultaneamente dois registros do mesmo produto pode violar a unicidade definida pela Spec.
- **R3 - Important**: Operações concorrentes podem alternar o status várias vezes ou remover um item em paralelo com outra alteração.
- **R4 - Critical**: Concluir um item antes da persistência confirmada pode fazer a interface apresentar uma compra ou despensa que não existe.
- **R5 - Important**: Produtos com nomes iguais podem levar à alteração do item incorreto quando a interface não preservar a identidade do registro.
- **R6 - Important**: Consultar a lista após resultado desconhecido não prova o resultado da operação original; apresentar o estado atual como prova pode induzir conclusões incorretas.
- **R7 - Important**: Tratar erro temporário como lista vazia pode fazer o usuário perder confiança ou repetir uma operação indevidamente.
- **R8 - Important**: Antecipar quantidade, preço, mercado ou despacho de compra ampliaria o escopo e criaria dependências das Features 013 a 015.

## 5. Itens para Solutions

- Definir o menor fluxo de adicionar, consultar, alterar status e remover itens, reutilizando autenticação, família e catálogo existentes.
- Definir como derivar a família atual no backend e validar que o produto e o item pertencem exclusivamente a essa família.
- Definir o tratamento de unicidade por família e produto, incluindo a prevenção de duplicatas em operações concorrentes.
- Definir como o status necessário/concluído é representado e como o mesmo item é reutilizado ao alternar estados.
- Definir a apresentação de lista vazia, falha de consulta, cancelamento e resultado desconhecido sem inferir sucesso ou rejeição.
- Definir como identificar inequívoca e apresentar produtos repetidos no catálogo sem permitir associação ao registro errado.
- Planejar testes de isolamento, validação, duplicatas, alternância de status, remoção, falhas e concorrência.
- Planejar cenários Playwright para os fluxos críticos da interface, sem antecipar recursos de compras ou despensa.

## Recommendation

**Ready for Solutions**

As decisões relevantes da Spec estão resolvidas. Os mecanismos de implementação, contrato, persistência e apresentação permanecem para Solutions.
