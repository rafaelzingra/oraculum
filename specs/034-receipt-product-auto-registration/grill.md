# Grill: Feature 034 - Receipt Product Auto-Registration

**Feature Branch**: `spec/034-receipt-product-auto-registration`

**Status**: Ready for Solutions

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

## Questões Resolvidas

Rafael aprovou a recomendação (A) em todas (Q1 a Q6), incorporadas à spec:

- **Q1 - Fonte da categoria**: primeiro a categoria do produto parecido da família com mais palavras em comum; sem parecido, o dicionário fixo de palavras de cupom por categoria, escrito pelo dev no Solutions; sem acerto, campo vazio (Spec: Decisões de Escopo; FR-002).
- **Q2 - Descrição maior que 50 caracteres**: corte no fim da última palavra inteira que cabe em 50 caracteres, editável (Spec: Decisões de Escopo; US1-8).
- **Q3 - Maiúsculas**: só a primeira letra maiúscula, o resto em minúsculas, palavras com número como no cupom; sem expandir abreviações (Spec: Decisões de Escopo; Edge Cases).
- **Q4 - Parecidos**: até 3, por número de palavras em comum e, em empate, por nome; palavras com número ou com menos de 3 letras não contam (Spec: Decisões de Escopo; FR-005; US2-1 e US2-4).
- **Q5 - Produto novo do rascunho para outras linhas**: aparece na escolha de produto e entre os parecidos das outras linhas, identificado como novo; um único produto criado (Spec: Decisões de Escopo; FR-013; US2-6).
- **Q6 - Confirmação da categoria**: a sugestão aparece já escolhida e identificada como sugestão; confirmar a compra confirma as categorias à vista (Spec: Decisões de Escopo; Interface; SC-001).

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

**Ready for Solutions**

Q1 a Q6 foram decididas pelo Rafael e incorporadas à spec, que não tem mais pontos em aberto. O SC-001 foi reescrito com um critério verificável, como pediu a revisão.
