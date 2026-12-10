# Grill: Feature 017 - Receipt OCR Foundation

**Feature Branch**: `spec/017-receipt-ocr-foundation`

**Status**: Ready for Solutions

**Base da análise**: [spec.md](spec.md), AI Handbook, Project Constitution, Workflow, Product Vision, Architecture Vision e ADR-001.

## Limites Já Documentados

- **D1 - Critical**: Leitura e compra resultante pertencem à família autenticada; a família é determinada pela sessão e dados de outra família não podem ser divulgados.
- **D2 - Important**: Uma operação recebe a foto de um cupom e produz um rascunho. Upload e leitura não criam compra; a compra só é registrada após confirmação explícita, conforme Feature 014.
- **D3 - Important**: A leitura tenta reconhecer descrições, valores monetários associados aos itens e quantidades explicitamente impressas. Quantidades identificadas são sugestões não confirmadas; quantidades ausentes, ilegíveis ou não identificadas permanecem para preenchimento manual.
- **D4 - Important**: Um valor só é apresentado como preço unitário reconhecido se o cupom identificar essa relação. Valores ambíguos exigem revisão; subtotal, desconto, imposto, pagamento e total não são itens.
- **D5 - Important**: Linhas repetidas permanecem distintas. Descrições lidas não são produtos do catálogo; a pessoa seleciona um produto existente da família.
- **D6 - Important**: Imagem e rascunho não são mantidos após o fluxo. Apenas a compra confirmada e seus itens são persistidos segundo Feature 014.
- **D7 - Important**: A feature não altera Feature 014, não cria produtos ou estabelecimentos e não modifica lista de compras ou despensa; PDFs, múltiplos cupons e análises também estão fora do escopo.

## Questões Resolvidas

- **Q1 - Tratamento da quantidade**: Resolvido na Spec: a leitura tenta reconhecer quantidades explicitamente impressas; qualquer quantidade identificada é uma sugestão e precisa ser confirmada ou corrigida pela pessoa. Se não for identificada, a pessoa a informa manualmente.
- **Q2 - Relação entre valores do cupom e preço unitário**: Resolvido na Spec: somente valores identificados como preço unitário podem ser apresentados como tal; valores ambíguos não são confirmados automaticamente e totais ou encargos não são tratados como itens.
- **Q3 - Momento de criação da compra**: Resolvido na Spec: a leitura produz um rascunho e não cria compra; a gravação só ocorre após confirmação explícita e segue as regras da Feature 014.
- **Q4 - Correspondência com o catálogo**: Resolvido na Spec: a pessoa revisa cada linha incluída e associa-a a um produto existente; não há criação automática nem deduplicação de linhas.

## Riscos

- **R1 - Critical**: A imagem, os dados extraídos e a compra precisam respeitar a família da sessão; qualquer escopo derivado do cliente pode expor dados familiares indevidos.
- **R2 - Important**: Erros de leitura podem transformar descrição, quantidade ou valor em dado incorreto; sugestões precisam permanecer distinguíveis de dados revisados e confirmados.
- **R3 - Important**: Um valor por linha pode representar total da linha, não preço unitário; interpretar um como outro pode registrar dados de compra incorretos.
- **R4 - Important**: Falhas durante processamento ou confirmação não podem ser apresentadas como compra criada; o resultado da confirmação deve seguir a Feature 014.
- **R5 - Important**: A regra de não retenção da imagem e do rascunho precisa valer também para cancelamento, saída e falhas do fluxo.

## Dependências

- Features 002 e 003: autenticação e família atual.
- Feature 011: produtos e identidades do catálogo familiar.
- Feature 013: estabelecimentos da família.
- Feature 014: campos, validações e resultado do registro de compra.

## Itens para Solutions

- Definir como reconhecer e apresentar descrições, quantidades e valores incertos sem convertê-los em dados confirmados; manter a regra de quantidade como sugestão revisável.
- Definir os formatos e limites de imagem aceitos e o comportamento para arquivo inválido, ilegível ou sem itens reconhecíveis.
- Integrar o rascunho ao registro existente da Feature 014, preservando linhas repetidas, associação manual por identidade de produto e confirmação explícita.
- Preservar o boundary familiar e não manter a imagem nem o rascunho após o fluxo, inclusive nos caminhos de cancelamento e falha.
- Planejar testes para quantidade identificada, ausente e corrigida; preço unitário versus total de linha; itens repetidos; cancelamento; falha de leitura ou gravação; e isolamento familiar.

## Recommendation

**Ready for Solutions**

A Spec define o fluxo de rascunho e confirmação, o tratamento de quantidade como sugestão revisável e os limites de leitura e persistência. As decisões técnicas de OCR e de aceitação de imagem podem ser tratadas em Solutions sem ampliar o escopo funcional.
