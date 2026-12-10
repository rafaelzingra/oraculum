# Solutions: Feature 017 - Receipt OCR Foundation

**Feature Branch**: `spec/017-receipt-ocr-foundation`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md) e [Solutions da Feature 014](../014-purchase-registration/solutions.md).

## Objetivo

Usar uma foto de cupom para produzir um rascunho revisável de itens, quantidades e valores, aproveitando o fluxo de compra da Feature 014 somente após confirmação explícita da pessoa.

## Decisões Técnicas

### OCR e interpretação

- Processar a imagem no backend com Tesseract e dados de idioma português, sem enviar conteúdo do cupom a um serviço externo. Esta opção evita custo por uso e compartilhamento de dados com terceiros, mantendo OCR e regras de interpretação em um único ponto.
- Limitar a primeira versão a imagens JPEG ou PNG de até 10 MB por operação. Validar formato e tamanho antes do processamento e rejeitar outros arquivos com erro explícito.
- Fazer a leitura de uma imagem por requisição, sem fila ou processamento assíncrono. Erros do mecanismo ou ausência de linhas reconhecíveis resultam em falha explícita, nunca em rascunho apresentado como compra concluída.
- Interpretar as linhas de forma conservadora. O OCR retorna descrições e valores observados; somente classificar um valor como preço unitário quando o layout ou texto do cupom indicar essa relação. Não calcular preço unitário a partir de total da linha, quantidade, subtotal, desconto, imposto ou total do cupom.
- Quando uma quantidade estiver explicitamente impressa e for identificada, retorná-la como sugestão não confirmada. Quantidade ausente ou não identificada permanece nula para preenchimento manual. A aplicação não valida nem confirma automaticamente sugestões OCR.
- Manter linhas repetidas separadas e associar sugestões à posição da linha na resposta. A identificação de produto do catálogo e qualquer correção permanecem sob responsabilidade da pessoa.

### Contrato e boundary familiar

- Adicionar `POST /families/me/purchases/receipt-draft`, protegido por autenticação JWT em cookie HttpOnly. A família é resolvida pela sessão; não aceitar ID de família no formulário nem em parâmetros.
- Receber o arquivo como `multipart/form-data`. Validar a existência de família antes de processar OCR. A rota não cria compra, item, produto ou estabelecimento e não altera o contrato de `POST /families/me/purchases`.
- Retornar um rascunho transitório com linhas independentes, texto/descrição reconhecida, sugestão de quantidade opcional e valores monetários reconhecidos com seu contexto (`preço unitário`, `total da linha` ou `não identificado`). Somente valores classificados como preço unitário podem preencher a sugestão de preço unitário; demais valores ficam visíveis para revisão, sem conversão automática.
- Distinguir arquivo inválido ou acima do limite de falha/ausência de leitura. Não incluir imagem, OCR bruto completo ou mensagem interna em logs ou respostas de erro.
- Adicionar a nova rota à regra de autenticação explícita da `SecurityConfig`; manter o restante do sistema em `denyAll` por padrão.

### Imagem, rascunho e persistência

- Processar a imagem somente durante a requisição, sem gravá-la em PostgreSQL, armazenamento de objetos ou diretório permanente. Liberar recursos temporários após sucesso, cancelamento ou falha; não persistir o rascunho.
- Não criar tabela nem entidade durável para OCR. A compra e seus itens são persistidos somente pelo serviço existente da Feature 014, após confirmação.
- Tratar exceções do OCR no limite do serviço, retornando estados de erro explícitos sem converter falhas em resultado vazio. Não registrar bytes da imagem, texto integral do cupom ou dados de pagamento.

### Integração com o registro de compras

- Reutilizar o componente e estado do formulário de registro existente em `frontend/src/components/PurchaseRegistration.tsx`, os catálogos já carregados e `createPurchase` de `frontend/src/services/purchase.ts`.
- Adicionar seleção de foto e apresentação do rascunho no formulário atual. Para cada linha, exibir a descrição reconhecida e manter seleção de produto inicialmente vazia; a pessoa escolhe o produto pelo identificador existente.
- Pré-preencher quantidade e preço unitário somente com sugestões classificadas para esses campos. Marcar sugestões como não confirmadas e exigir confirmação explícita ou edição antes de registrar. Para campos sem sugestão válida, deixar o valor vazio e exigir entrada manual.
- Estabelecimento e data permanecem informados pela pessoa. Validar produto, unidade, quantidade, preço e data pelas regras já existentes da Feature 014; enviar a compra pelo `POST /families/me/purchases` sem alterar seu payload.
- Usar o tratamento atual de sucesso, rejeição e resultado desconhecido de `createPurchase`. Cancelar ou reiniciar o formulário descarta o rascunho e qualquer estado local da imagem, sem enviar mutações.

## Validação

- Testar o parser com imagens sintéticas sem dados pessoais: quantidade legível, ausente e ilegível; preço unitário explícito; valor identificado apenas como total de linha; subtotal e total; itens repetidos; descrição incompleta.
- Testar a rota com sessão válida, sessão ausente, família ausente, formato não suportado, arquivo acima do limite, imagem ilegível e falha do mecanismo. Confirmar que não há escrita, arquivo persistente ou exposição de dados entre famílias.
- Em Playwright, validar upload, leitura pendente, revisão de quantidade e preço, associação manual a produto, preenchimento de quantidade ausente, cancelamento e confirmação pelo fluxo existente. Verificar que nenhum `POST /families/me/purchases` ocorre antes da confirmação explícita.
- Reutilizar testes e validações da Feature 014 para limites de quantidade/preço, identidade de produto e estabelecimento, atomicidade e resultado de gravação. Cobrir separadamente a autenticação da nova rota.
- Executar os quality gates obrigatórios do AI Handbook: Frontend Build, Backend Build, Unit Tests, Integration Tests, Playwright, ESLint, Checkstyle e Spotless.

## Alternativas

- OCR em serviço externo foi rejeitado nesta fundação por custo variável e envio de imagens familiares a terceiros.
- OCR no navegador foi rejeitado para manter o processamento e as regras de interpretação no backend atual, evitando distribuir runtime e dados de idioma no frontend.
- Criar uma compra automaticamente ao enviar ou concluir a leitura foi rejeitado: a Spec exige rascunho e confirmação explícita, e o registro existente já valida os dados e trata resultados incertos.
- Deduzir preço unitário de valor total de linha ou preencher quantidade não reconhecida foi rejeitado para não introduzir valores que o cupom não confirma.
- Persistir imagem, texto OCR ou rascunho foi rejeitado por não ser necessário para registrar a compra e por exceder os limites de retenção da Spec.
