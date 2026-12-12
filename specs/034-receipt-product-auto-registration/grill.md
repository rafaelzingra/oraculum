# Grill: Feature 034 - Receipt Product Auto-Registration

**Feature Branch**: `spec/034-receipt-product-auto-registration`

**Status**: Aguardando decisões (Q1 a Q6)

**Base da análise**: [spec.md](spec.md) (PASS na revisão, commit 26c9fe1), [review-notes.md](review-notes.md), Product Vision (Feature 034, Guardrails), `docs/ui-guidelines.md`, a tela de revisão da 017 (`ReceiptImport.tsx`) e o esquema atual de `product` e `receipt_description_mapping`.

## Perguntas obrigatórias

- **Dependências reais**: 017 (Receipt Import) e 019 (Catalog & Store Management) estão em `develop`. A 017 já grava produtos novos, compra, itens e associações numa transação só (`newProducts` + `newProductKey`), e a 019 já fornece a lista padronizada de categorias. A feature é implementável agora, sem depender de feature posterior.
- **Insumos externos**: nenhum serviço ou dado externo. Se a Q1 ficar com o dicionário de palavras por categoria, ele é escrito pelo dev no Solutions, a partir de termos comuns de cupom, sem depender do Rafael. O Rafael pode corrigi-lo na revisão do Solutions.

## Limites Já Documentados

- **D1 - Critical**: Família é o boundary de segurança. Parecidos e produtos criados só da família atual (Spec FR-010).
- **D2 - Critical**: Tudo numa única confirmação, atômica. Antes dela nenhum produto existe (Spec FR-007, Decisões de Escopo).
- **D3 - Important**: Sem categoria nem unidade padrão provisória. Sem sugestão, o campo fica vazio e impede a confirmação (Product Vision, Decisões tomadas; Spec FR-003).
- **D4 - Important**: Itens sem associação vêm marcados, com opção de desmarcar e associar a um produto existente (Product Vision, Decisões tomadas; Spec FR-001, FR-006).
- **D5 - Important**: Parecidos por comparação simples das palavras do nome normalizado, sem biblioteca de busca aproximada nem extensão nova no PostgreSQL (Product Vision; Spec FR-005).
- **D6 - Important**: Reenvio segue o "Resultado do Registro" da 014, como na 017, sem deduplicação nova (Spec FR-009).
- **D7 - Important**: Linhas com a mesma descrição marcadas para cadastro criam um único produto (Spec FR-012).
- **D8 - Minor**: Base externa, XML da NFC-e, mercado + código interno, mescla de duplicados e associação entre famílias ficam fora.

## Questões em Aberto

Recomendação marcada em cada uma (A).

### Q1 - De onde vem a categoria sugerida

A primeira importação é o caso principal da feature, e nela a família ainda não tem produtos. A fonte precisa funcionar sem eles.

- **A (recomendada)**: as duas fontes, em ordem. Primeiro, a categoria do produto parecido da família com mais palavras em comum (Q4). Sem parecido, um dicionário pequeno no código que liga palavras comuns de cupom às 13 categorias da 019 (por exemplo, LEITE, IOGURTE, QUEIJO → Dairy, Eggs & Deli; DETERG, AMAC, DESINF → Cleaning; CERV, REFRIG, SUCO → Beverages). Sem acerto, o campo fica vazio. O dicionário é escrito pelo dev no Solutions.
- **B**: só o dicionário, sem olhar os produtos da família.
- **C**: só a categoria do produto parecido. Na primeira importação nenhum item vem com categoria, e a pessoa escolhe as 30.

### Q2 - Descrição maior que 50 caracteres

A descrição do cupom pode ter até 120 caracteres, e o nome do produto aceita no máximo 50 (011).

- **A (recomendada)**: o nome sugerido é cortado no fim da última palavra inteira que cabe em 50 caracteres. A pessoa pode editar antes de confirmar.
- **B**: o nome vem completo, marcado como inválido, e a pessoa corrige antes de confirmar, como os valores com casas decimais demais na 017.
- **C**: corte seco em 50 caracteres, mesmo no meio de uma palavra.

### Q3 - Maiúsculas do nome sugerido

O cupom vem em maiúsculas e abreviado (por exemplo, "LEITE UHT INTEGRAL PIRACANJUBA 1L").

- **A (recomendada)**: só a primeira letra maiúscula e o resto em minúsculas, mantendo como no cupom as palavras com número: "Leite uht integral piracanjuba 1L".
- **B**: primeira letra de cada palavra maiúscula: "Leite Uht Integral Piracanjuba 1l".
- **C**: como no cupom, em maiúsculas.

Nenhuma opção expande abreviações: isso exigiria um dicionário de abreviações por varejista, fora do tamanho da feature.

### Q4 - Quantos parecidos mostrar e em que ordem

- **A (recomendada)**: até 3 por item, do que tem mais palavras em comum para o que tem menos, e em empate por nome. Palavras com número ("1L", "500G") e com menos de 3 letras ("UN", "DE") não contam como palavra em comum.
- **B**: até 5 por item, com os mesmos critérios.
- **C**: todos os que tiverem pelo menos uma palavra em comum, numa lista rolável.

### Q5 - Produto novo do rascunho como opção para outras linhas

O mesmo produto pode vir com descrições diferentes no mesmo cupom (por exemplo, "LEITE INT 1L" e "LEITE INTEGRAL 1L"). A 017 já permite várias linhas apontando para o mesmo produto novo; falta decidir o que a tela oferece.

- **A (recomendada)**: os produtos marcados para criação no rascunho aparecem na escolha manual de produto das outras linhas e também entre os parecidos, identificados como "new". Escolher um deles desmarca a linha e a associa ao produto novo, e na confirmação é criado um produto só.
- **B**: aparecem só na escolha manual de produto, não entre os parecidos.
- **C**: não aparecem. Cada linha marcada cria o próprio produto.

### Q6 - Como a pessoa confirma a categoria sugerida

O Product Vision diz "categoria sugerida e confirmada pela pessoa".

- **A (recomendada)**: a categoria sugerida aparece já escolhida no item, identificada como sugestão. Confirmar a compra confirma as categorias à vista, e a pessoa troca a que estiver errada antes disso. Com isso, um cupom com todas as categorias sugeridas é confirmado sem nenhum toque por item.
- **B**: cada categoria sugerida precisa de um toque de "OK" no item antes da confirmação. São até 30 toques a mais num cupom de 30 itens.
- **C**: como A, mas o resumo antes de confirmar lista os produtos novos com a categoria de cada um, para uma última conferência numa tela só.

## Riscos

- **K1 - Critical**: Duplicação de produtos. Se os parecidos acharem pouco (Q4) ou a pessoa não olhar, o cadastro automático cria produtos repetidos, e a mescla está fora de escopo. A US2, a Q5 e o resumo de produtos a criar são as defesas.
- **K2 - Important**: Categoria errada sugerida e aceita sem olhar (Q6 A). O custo é baixo, porque a 019 permite editar a categoria depois. Ainda assim, o dicionário precisa preferir não sugerir a sugerir errado.
- **K3 - Important**: Linhas de mesma descrição com ações diferentes. Se a pessoa desmarcar só uma delas e associar a um produto existente, as duas disputam a mesma associação de descrição (chave `(family_id, normalized_description)`). O Solutions decide a regra (apontado pelo Revisor).
- **K4 - Minor**: Desempenho da comparação de nomes. São centenas de produtos por família, e a comparação roda uma vez por rascunho. O Solutions decide se ela roda no backend, junto com o rascunho, ou no frontend, sobre a lista de produtos que a revisão já carrega.

## Itens para Solutions

- Fonte da categoria e o dicionário, se a Q1 ficar com ele (lista de palavras por categoria, normalização, palavras que não sugerem nada).
- Regra de normalização e de palavras que não contam, usada pelos parecidos e pela categoria (Q4).
- Geração do nome sugerido (Q2, Q3).
- Regra das linhas de mesma descrição quando uma é desmarcada ou associada a outro produto (K3).
- Onde roda a comparação (K4) e o que muda no contrato do rascunho da 017, se mudar.
- Testes: unitários para nome sugerido, palavras em comum, ordem e limite dos parecidos e sugestão de categoria. Integração para a confirmação atômica com produtos novos, uma descrição repetida criando um único produto e o isolamento entre famílias. Playwright com viewport de celular para o rascunho marcado, campo vazio impedindo a confirmação, uso de parecido, desmarcar e associar, e cancelar sem gravar.

## Recommendation

**Aguardando decisões do Rafael (Q1 a Q6).** Depois delas, as decisões entram na spec, o SC-001 é reescrito com um critério verificável e o Grill fica pronto para o Solutions.
