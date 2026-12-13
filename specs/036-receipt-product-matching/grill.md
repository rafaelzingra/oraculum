# Grill: Feature 036 - Receipt Product Matching

**Feature Branch**: `spec/036-receipt-product-matching`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 036, Guardrails), specs 017, 034 e 035, `ReceiptImportService`, `SefazSpReceiptParser`, `ReceiptMappingRepository`, `PurchaseService`, `ReceiptImport.tsx`, migrations V1 a V3 e a fixture `sefaz-sp-nfce.html`.

## Perguntas obrigatórias

- **Dependências reais**: 017, 034 e 035 estão em `develop` (a 035 consta como concluída no Product Vision). Implementável agora, sem feature posterior.
- **Insumos externos**: nenhum. O código do item já aparece na fixture de testes (`span.RCod`) e nenhuma conta, credencial ou dado real é necessário. Risco declarado em K1. Não há BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: Sem base externa, XML, código interno do mercado, mescla de duplicados, mudança no cadastro manual, IA ou busca aproximada.
- **D2 - Critical**: GTIN identifica a variante e nunca cria produto; produto é genérico e reúne vários GTINs, descrições e marcas.
- **D3 - Critical**: Nenhuma compra sem a confirmação única da 034; associações por família.
- **D4 - Important**: Hoje o banco não tem unicidade de nome de produto (a 011 aceita nomes repetidos), então a regra vale só para a importação.

## Questões Resolvidas

- **Q1 - Onde roda o reconhecimento**: Decidido no modo autônomo (2026-12-13), revisar: opção A, no backend, ao montar o rascunho, que devolve a ligação e a origem; a descrição já é consultada ali (017) e o GTIN precisa de tabela. Alternativas: B) GTIN no backend e semelhança no navegador, reusando `receiptSuggestions.ts` (dois lugares, e a 034 compara palavras exatas, sem as abreviações pedidas); C) tudo no navegador (exigiria enviar o catálogo e as associações inteiras).
- **Q2 - De onde vem o GTIN**: Decidido no modo autônomo (2026-12-13), revisar: opção A, o parser passa a ler também o código do item (`span.RCod`); ausente ou ilegível vira "sem código", sem falhar a leitura. Alternativas: B) falhar a página sem código (quebra cupons que hoje funcionam); C) pedir o código à pessoa (fora do objetivo).
- **Q3 - O que é GTIN válido**: Decidido no modo autônomo (2026-12-13), revisar: opção A, só dígitos, 8, 12, 13 ou 14, dígito verificador GS1 correto, tudo zero recusado, e 8 ou 13 dígitos com prefixo 2 recusados (uso interno, itens pesados). Guardado em 14 dígitos, então o GTIN-12 e o GTIN-13 equivalentes coincidem. Alternativas: B) aceitar qualquer sequência numérica (códigos internos curtos ligariam produtos diferentes); C) só 13 dígitos (perde GTIN-8 e GTIN-14 válidos).
- **Q4 - Semelhança alta**: Decidido no modo autônomo (2026-12-13), revisar: opção A, as palavras que contam de 034 (sem acento, maiúsculas, sem dígitos, 3 letras ou mais). Uma palavra do nome casa com uma da descrição se for igual, se a da descrição (3 letras ou mais) for prefixo dela ("INTEG" casa "integral") ou se a dela (3 letras ou mais) for prefixo da da descrição com até 2 letras a mais ("OVO" casa "OVOS"). Semelhança alta é todas as palavras do nome casarem. Alternativas: B) percentual de palavras (liga "Arroz integral" a "ARROZ TIO JOAO"); C) só palavras iguais (perde "INTEG" e plurais). Efeito aceito: abreviações sem prefixo ("LT" para "Leite") não ligam e caem no produto novo com parecidos; depois da primeira confirmação, descrição e GTIN resolvem.
- **Q5 - Mais de um candidato**: Decidido no modo autônomo (2026-12-13), revisar: opção A, só liga com exatamente um produto totalmente coberto; com dois ou mais, não liga e o item segue como produto novo com parecidos (regra do Product Vision). Alternativas: B) escolher o de mais palavras que contam (liga "Arroz integral" entre "Arroz" e "Arroz integral", mas muda a regra do Vision); C) escolher o primeiro por nome (liga errado em silêncio).
- **Q6 - Nomes repetidos**: Decidido no modo autônomo (2026-12-13), revisar: opção A, nome comparado sem maiúsculas, acentos e espaços repetidos. O backend recusa a compra inteira se um produto novo repete nome da família ou de outro novo do mesmo cupom (defesa de API). O navegador resolve antes: grupo com nome sugerido igual ao de produto existente vem ligado a ele, e grupo com nome igual ao de outro grupo do cupom usa o produto novo do primeiro (reaproveitando o "usar parecido" da 034); nome editado para um já usado fica destacado ao confirmar. Assim a meta de confirmar 200 itens sem ação por item continua. Alternativas: B) índice único no banco (quebra a migration com duplicados existentes e muda o cadastro manual, fora de escopo); C) só destacar, sem ligar sozinho (exigiria ação por item, contra a 035).
- **Q7 - Identificação na revisão**: Decidido no modo autônomo (2026-12-13), revisar: opção A, o selo existente "Product from a previous import" para descrição, e novos selos "Matched by barcode", "Matched by similar name" e "Same name as existing product". A troca é a mesma lista de produtos da 017. Alternativas: B) um selo único "Auto-matched" (a pessoa não sabe o quanto confiar); C) ligar sem selo (erro silencioso).
- **Q8 - O que é gravado e quando**: Decidido no modo autônomo (2026-12-13), revisar: opção A, na confirmação, para cada item com descrição válida e para cada item com GTIN válido, a associação aponta para o produto escolhido (a última linha vale quando há conflito, como na 017). Mesma transação da compra. Tabela nova por migration V4. Alternativas: B) gravar só o que foi ligado automaticamente (perde o que a pessoa escolheu); C) gravar ao importar o rascunho (cria associação sem confirmação, contra a 034).
- **Q9 - Contrato**: Decidido no modo autônomo (2026-12-13), revisar: opção A, o item do rascunho ganha `gtin` e `matchSource`; o item da compra ganha `receiptGtin` opcional, revalidado no servidor. `suggestedProduct` não muda de forma. Alternativas: B) o servidor guardar o rascunho e dispensar `receiptGtin` (estado novo, sem necessidade); C) rota nova de associação (duas chamadas, sem atomicidade).
- **Q10 - Reprocessar compras antigas**: Decidido no modo autônomo (2026-12-13), revisar: opção A, não; só importações novas. Alternativas: B) associar GTIN retroativamente (a página original não é guardada).

## Riscos

- **K1 - Important**: A leitura de `span.RCod` vem da fixture, não de um cupom real recente; se o markup real diferir, o GTIN fica ausente e só descrição e semelhança funcionam, sem erro. Mitigação: parser tolerante e teste com a fixture; o Rafael confirma no primeiro cupom real.
- **K2 - Important**: Ligação errada por semelhança (por exemplo "Leite" com "LEITE CONDENSADO"). Mitigação: só nome totalmente coberto e único, selo visível e troca na revisão (FR-004).
- **K3 - Important**: A fixture atual tem códigos que não são GTIN válidos; os testes ganham códigos válidos e um de prefixo 2.
- **K4 - Minor**: Nomes duplicados já existentes: a ligação por nome igual usa o primeiro produto por ordem de nome; não há mescla.

## Itens para Solutions

- Migration V4, `Gtin`, `ProductMatcher` e a ordem no `ReceiptImportService`.
- Contrato do rascunho e da compra.
- Regras de nome único no backend e no `ReceiptImport`.
- Selos e trocas na revisão.

## Recommendation

**Ready for Solutions**

Sem pontos em aberto nem bloqueio. Q1 a Q10 decididas no modo autônomo, para revisão do Rafael.
