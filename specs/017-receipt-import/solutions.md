# Solutions: Feature 017 - Receipt Import

**Feature Branch**: `spec/017-receipt-import`

**Inputs**: [spec.md](spec.md), [grill.md](grill.md), [ADR-002](../../docs/adr/ADR-002-serverless-low-cost-hosting.md) e [Solutions da Feature 014](../014-purchase-registration/solutions.md).

## Objetivo

Definir como ler o QR, consultar a SEFAZ-SP, montar o rascunho e confirmar a compra importada reutilizando o registro de compra da Feature 014. As regras de negócio estão na Spec e não são repetidas aqui.

## Decisões Técnicas

### Hospedagem e limites (ADR-002)

- O backend roda em Lambda com SnapStart, atrás da Function URL e do CloudFront, na mesma origem do frontend. A requisição da Lambda tem limite de 6 MB, por isso a imagem não sai do navegador: só o texto do QR é enviado ao backend (FR-011 atendido por construção).
- Os endpoints novos ficam sob `/families/me/*`. Esse prefixo já tem comportamento no CloudFront, então não é preciso um comportamento novo (o limite do plano Free é 5).
- A consulta à SEFAZ sai de uma Lambda própria em São Paulo (ver "Consulta à SEFAZ"), sem VPC (ADR-002). O tempo total da consulta, incluindo redirecionamentos, fica abaixo dos timeouts da Lambda e da origem do CloudFront definidos nas Features 023 e 024, somado ao cold start e ao despertar do Neon.
- SnapStart: o cliente HTTP pode ser criado na inicialização, mas nenhuma conexão é aberta antes do snapshot e nenhum valor aleatório é gerado nesse momento.

### Leitura do QR no navegador

- Duas entradas `input type="file" accept="image/*"`: "Tirar foto" com `capture="environment"` e "Escolher da galeria" sem `capture` (FR-001). O arquivo é decodificado num canvas em memória, primeiro reduzido (lado maior até cerca de 2000 px) e, se não houver leitura, na resolução original. A imagem é descartada ao sair da tela.
- Decodificador: `zxing-wasm` (MIT, só a leitura), carregado sob demanda apenas na tela de importação. O arquivo `.wasm` é servido pela própria origem (asset do Vite no S3), e não pelo CDN padrão da biblioteca.
- "QR não lido" (US2-1) é decidido só no navegador, sem chamada ao backend.

### Validação do QR e chave de acesso (backend)

- Entrada: texto do QR com até 1.000 caracteres. Precisa ser uma URL `https` cujo host esteja na allowlist da consulta pública de NFC-e da SEFAZ-SP (ex.: `www.nfce.fazenda.sp.gov.br`). A lista exata é definida na implementação, a partir da documentação pública da SEFAZ-SP e de um QR real fornecido pelo Rafael, fixada no código e não vem de variável de ambiente.
- A chave de acesso é o primeiro campo do parâmetro `p`. Os formatos de QR aceitos são definidos na implementação, pela mesma documentação pública e pelo QR real. Ela é aceita só com 44 dígitos, UF `35`, modelo `65` (posições 21-22) e dígito verificador módulo 11 correto. Qualquer falha resulta em "cupom não suportado" (US2-2), sem requisição externa.

### Consulta à SEFAZ (K1, K3)

- `java.net.http.HttpClient` com redirecionamento automático desligado. Os redirecionamentos são seguidos manualmente, até 3, e cada `Location` é validado contra a mesma regra (`https` e host da allowlist). Um destino fora da regra resulta em "cupom não suportado" (FR-002, SC-004).
- Antes de cada conexão, o host é resolvido e são rejeitados endereços de loopback, link-local e privados. A Runtime API da Lambda escuta em localhost. Em produção a conexão é aberta pela função de São Paulo, então essa checagem é só complementar: lá, a proteção é a allowlist fixa dos dois hosts da SEFAZ, só `https` na porta 443 e com certificado válido para o host, o que um endereço interno não tem.
- **Origem no Brasil (2026-12-21):** a SEFAZ-SP derruba no TLS as conexões de fora do Brasil. Medido com 16 sondas em 4 países (todas falharam) e com a AWS em São Paulo (funcionou); por isso toda importação falhava em produção, em `us-east-1`, com qualquer timeout. O GET passa por `SefazTransport`: em produção, `LambdaSefazTransport` chama `oraculum-sefaz-fetch` em `sa-east-1` (`infra/sefaz-fetch`); sem `SEFAZ_FETCH_FUNCTION_ARN`, `DirectSefazTransport` acessa direto (desenvolvimento e testes).
- A função faz um GET por chamada, só nos hosts da allowlist, sem seguir redirecionamento, e devolve `{ status, location, contentType, body }` (corpo em base64) ou `{ error }` (`NETWORK`, `TIMEOUT`, `NOT_ALLOWED`). Não tem URL pública: só a role do backend a invoca. Não registra URL nem corpo (K5). Allowlist, redirecionamentos, limites e repetição continuam no `SefazClient`.
- **Repetição:** mesmo do Brasil, a SEFAZ derruba boa parte das conexões (de 30% a 70% nas medições de 2026-12-21), em milissegundos, em rajadas e mais quando chegam seguidas. Erro de rede é repetido com espera de 250 ms que dobra até 2 s, enquanto couber no orçamento. Falha passageira ao chamar a função (rede, 429 ou 5xx) é repetida do mesmo jeito; timeout, permissão negada e função quebrada, não.
- Orçamento total de 14 s por importação; somado aos 8 s da IA (037), cabe nos 30 s da Lambda e do CloudFront. A resposta precisa ser `200` com `text/html`, e a leitura é interrompida acima de 2 MB. O charset vem do cabeçalho.
- Timeout, erro de rede, status diferente de 200, corpo grande demais ou HTML que não possa ser interpretado resultam em "falha de consulta" (US2-3). Esgotadas as repetições acima, quem decide tentar de novo é a pessoa.
- Logs registram só o resultado (sucesso, não suportado, falha e motivo técnico) e o host. Nunca registram query string, chave, HTML ou dados do consumidor (K5).

### Interpretação da página (K2)

- Uma classe dedicada (`SefazSpReceiptParser`) usa Jsoup (MIT), uma dependência nova que se justifica pelo HTML sem contrato. Ela lê só o nome do emitente, a data de emissão e, por item, descrição, quantidade, unidade e preço unitário. A seção do consumidor não é lida (FR-003, K5).
- Tudo ou nada: se faltar um campo obrigatório em qualquer item, se houver número ilegível ou se não houver item, a consulta falha, sem rascunho parcial (FR-010).
- Números com vírgula viram strings decimais com ponto, exatas, com todas as casas do cupom e sem arredondar, o que vale também para valores acima do limite da 014 (FR-015). A data de emissão é convertida para o fuso `America/Sao_Paulo` e só o dia é mantido.
- As fixtures são geradas a partir de uma página real salva do navegador pelo Rafael e anonimizada (sem CPF, sem nome do consumidor e com chave sintética de DV válido), e ficam em `src/test/resources`. Uma mudança no layout da SEFAZ aparece como teste falhando com fixture nova, não como dado errado em produção.

### Contrato do rascunho

- `POST /families/me/receipt-imports`, corpo `{ "qrCode": "<texto>" }`, com campos extras rejeitados como na 014. Não grava nada (FR-004).
- `200`: `{ accessKey, issueDate, issuerName, alreadyImported, items: [{ description, quantity, unit, unitPrice, suggestedProduct }] }`. `quantity` e `unitPrice` são strings exatas do cupom, `unit` é o código do cupom e `suggestedProduct` é `{ id, name, category, unit }` ou `null`.
- `suggestedProduct` vem da associação de descrição da família atual, junto com o produto existente na mesma família (FR-008). `alreadyImported` indica se existe compra da família atual com a mesma chave (FR-016).
- Erros: `422 { code: "RECEIPT_UNSUPPORTED" }` e `502 { code: "RECEIPT_LOOKUP_FAILED" }`, com mensagens genéricas. Autenticação e família ausente seguem os estados existentes.

### Confirmação: extensão do registro da Feature 014

- O mesmo `POST /families/me/purchases` e o mesmo `PurchaseService`, sem fluxo paralelo. O contrato da 014 ganha só campos opcionais, e o registro manual continua igual com eles ausentes:
  - `accessKey`: validada como na seção de chave de acesso e gravada na compra (FR-016).
  - Em cada item, `receiptDescription`: de 1 a 120 caracteres após a normalização. Ela cria ou atualiza a associação (FR-007).
  - `newStore: { name }` como alternativa a `storeId` (exatamente um dos dois), e `newProducts: [{ key, name, category, unit }]`, com o item podendo usar `newProductKey` em vez de `productId` (exatamente um dos dois). A `key` é gerada pelo cliente e permite que várias linhas usem o mesmo produto novo.
- Produtos e estabelecimentos novos são criados na transação da compra, reutilizando a validação e a gravação de `ProductService` e `StoreService` vigentes (011/013), e não pelos endpoints de cadastro. Assim, cancelar não deixa cadastro órfão (FR-004, US1-6). A US4-3 é atendida pela mesma validação no frontend no momento da criação e repetida no backend na confirmação.
- Compra, itens, cadastros novos e associações são gravados numa transação só. Qualquer rejeição desfaz tudo, com a resposta `400 MUTATION_REJECTED` da 014 (FR-006). O `201` responde no formato de consulta da 014, sem `accessKey`, e a comparação de "Resultado do Registro" usa nome, categoria e unidade para os itens de produto novo.
- O upsert da associação usa `INSERT ... ON CONFLICT (family_id, normalized_description) DO UPDATE`. Itens repetidos com a mesma descrição na mesma compra ficam com o produto da última linha.
- Confiar na `accessKey` enviada pelo cliente afeta só o aviso da própria família, por isso não há token de rascunho assinado.

### Persistência

- `schema.sql`, ou migration se a Feature 022 já estiver concluída, de modo idempotente e preservando os dados:
  - `purchase.access_key CHAR(44) NULL`, com `CHECK (access_key ~ '^[0-9]{44}$')` e índice não único `(family_id, access_key)`. A chave não é única (Spec, Key Entities).
  - `receipt_description_mapping (family_id, normalized_description VARCHAR(120), product_id)`, com PK `(family_id, normalized_description)` e FK `(family_id, product_id)` para `product(family_id, id)` com `ON DELETE CASCADE`, para que a associação nunca aponte para produto inexistente.
- Normalização da descrição (Q6): remover espaços externos, reduzir espaços internos a um e converter para maiúsculas com `Locale.ROOT`. Acentos e pontuação são mantidos, para não juntar descrições diferentes (K4).

### Interface

- Ações "Tirar foto" e "Escolher da galeria" ao lado do registro manual existente, na tela de compras. A revisão é uma tela própria, com o estado só em memória no React, sem `localStorage` (FR-011).
- A equivalência de unidade (Q1) fica num mapa único no frontend: `UN→unidade`, `KG→quilograma`, `G→grama`, `L→litro`, `ML→mililitro`, após trim e maiúsculas. Ela é aplicada ao associar ou trocar o produto e ao sugerir a unidade de um produto novo (FR-014).
- Os valores do cupom aparecem nos campos convertidos para vírgula. A validação de formato e limite da 014 que já existe marca o que excede (FR-015), sem uma regra nova.
- Os campos de produto e estabelecimento reutilizam as listas e os seletores da 014, com a opção "criar novo" que abre o formulário de cadastro existente em modo local (sem gravar). O resultado da confirmação reutiliza o tratamento de mutação da 014.
- As falhas oferecem "Registrar manualmente", que abre o formulário da 014 vazio. O layout de celular segue `docs/ui-guidelines.md`.

## Validação

- Testes unitários no backend: validação do QR e da chave (DV, UF, modelo e formatos definidos na implementação), allowlist e redirecionamentos (permitido, para fora da allowlist, excesso de saltos, endereço privado), parser com fixtures (página válida, item incompleto, sem itens, layout desconhecido, campos do consumidor ignorados), conversão decimal sem arredondamento e normalização da descrição.
- Testes de integração em PostgreSQL: consulta simulada com `com.sun.net.httpserver.HttpServer` do JDK (sem dependência nova), usando a allowlist substituída só pela configuração de teste. Cobrem rascunho com `suggestedProduct` e `alreadyImported` por família, confirmação com `accessKey`, associações, produto e estabelecimento novos, rollback total quando um item é inválido (nenhum cadastro nem associação criado), isolamento entre famílias e o registro manual da 014 inalterado.
- Playwright, com viewport de celular: fixtures de imagem com QR gerado e o rascunho simulado por `page.route`, no padrão das specs atuais. Cobrem importação pela câmera e pela galeria, as três falhas com "Registrar manualmente", unidade sem equivalência, casas decimais excedentes, aviso de cupom já importado, criação de produto e estabelecimento no fluxo e cancelamento. Uma spec de integração com o backend real confirma uma compra importada e verifica que ela aparece na consulta.

## Alternativas

- **Ler o QR no backend** foi rejeitado: obriga a enviar a imagem e esbarra no limite de 6 MB da Lambda, além de aumentar custo e latência. Também contradiz o objetivo de não persistir nem trafegar a imagem.
- **Usar só a `BarcodeDetector` nativa** foi rejeitado porque não está disponível em todos os navegadores de celular. `jsQR` foi preterida por estar sem manutenção e ler pior fotos de cupom.
- **Ler o QR na câmera em tempo real** foi rejeitado: a Spec define foto.
- **Montar a URL da SEFAZ a partir da chave** foi rejeitado: a consulta por QR depende dos demais parâmetros do QR (hash). A URL do QR é usada com allowlist.
- **Endpoint de confirmação próprio da importação** foi rejeitado, porque duplicaria a validação e o "Resultado do Registro" da 014.
- **Criar produto e estabelecimento pelos endpoints de cadastro na hora** foi rejeitado: gravaria antes da confirmação e deixaria cadastros após o cancelamento, contra a FR-004.
- **Fazer o parsing por regex** foi rejeitado por ser mais frágil diante de mudanças de layout do que um parser HTML.
- **Persistir o rascunho ou a página** foi rejeitado por contrariar a FR-011.
- **Ter chave de acesso única ou bloquear duplicidade** foi rejeitado porque a Q3 decidiu avisar sem bloquear.
- **Usar token assinado do rascunho para provar a chave** foi rejeitado: o único efeito da chave é o aviso da própria família.
- **Expor a SEFAZ por um comportamento do CloudFront** foi rejeitado: a saída pelo Brasil não é garantida, e o backend teria que confiar na página enviada pelo navegador.
- **Mover todo o backend para São Paulo** foi rejeitado: afastaria a Lambda do Neon, que fica em `us-east-1`.

## Riscos Técnicos

- **Mudança de layout, captcha ou bloqueio de IPs de nuvem pela SEFAZ:** tudo vira falha de consulta com registro manual (K2, K3). Isso é detectado por fixture nova ou por erro relatado no uso, e o ajuste fica restrito ao `SefazSpReceiptParser` e à allowlist.
- **Leitura de QR em foto ruim ou cupom amassado:** há uma nova tentativa em resolução original e, depois, as opções de outra foto ou registro manual (K6).
- **Cold start, despertar do Neon e SEFAZ lenta somam latência na importação:** a interface mostra os estados "lendo cupom" e "consultando SEFAZ" (Spec, Interface).
