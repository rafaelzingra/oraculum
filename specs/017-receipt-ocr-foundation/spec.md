# Feature Specification: Receipt OCR Foundation

**Feature Branch**: `spec/017-receipt-ocr-foundation`

**Created**: 2026-12-09

**Status**: Draft

**Input**: Feature 017 do Product Vision: upload de foto, leitura automática de cupom fiscal e extração de itens e preços.

## Contexto e Limites

Uma pessoa autenticada poderá usar uma foto de cupom fiscal para preencher uma compra da família com menos digitação. O sistema apresentará os itens e valores monetários reconhecidos como um rascunho; a pessoa deverá revisar os dados e confirmar a compra usando o fluxo e as regras existentes da Feature 014.

### Decisões de Escopo

- Esta feature aceita a foto de um cupom por operação e apresenta a leitura como rascunho. Fazer upload ou concluir a leitura não cria uma compra.
- A leitura automática tenta reconhecer descrições, valores monetários associados aos itens e quantidades explicitamente impressas no cupom. Uma quantidade identificada é apenas uma sugestão não confirmada; se estiver ausente, ilegível ou não for identificada, permanece sem valor para preenchimento manual. O texto reconhecido não é, por si só, um produto do catálogo da família.
- A pessoa deve revisar cada item que deseja incluir, associá-lo a um produto existente da família e confirmar os dados necessários para a Feature 014. Produto, estabelecimento, data e quantidade continuam sujeitos às regras dessa feature; a pessoa seleciona o estabelecimento, informa a data e confirma ou corrige a quantidade sugerida, ou a informa manualmente se não foi reconhecida.
- Um valor só pode ser apresentado como preço unitário reconhecido quando o cupom identificar essa relação. Valores ambíguos devem permanecer sujeitos à revisão e confirmação da pessoa; subtotal, desconto, imposto e total do cupom não são preços de itens.
- Itens repetidos no cupom permanecem linhas distintas. A pessoa pode corrigir ou remover linhas reconhecidas antes da confirmação.
- Apenas a compra confirmada e seus itens são persistidos conforme a Feature 014. A imagem enviada e o rascunho de leitura não são mantidos após o fluxo.
- PDF, múltiplos cupons por operação, cadastro automático de produtos ou estabelecimentos, alteração posterior da compra, despensa, análise de gastos e comparação de preços permanecem fora do escopo.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Registrar compra com auxílio de foto de cupom (Priority: P1)

Como pessoa autenticada, quero enviar uma foto de um cupom fiscal, revisar os itens e valores reconhecidos e confirmar os dados para registrar uma compra da minha família com menos digitação.

**Why this priority**: A leitura do cupom é o valor central da Feature 017 e complementa o registro manual de compras já disponível.

**Independent Test**: Enviar uma foto legível de um cupom para uma família autenticada, revisar o rascunho, associar os itens a produtos existentes, completar os dados exigidos pela Feature 014 e confirmar; verificar a compra registrada e que nenhuma compra foi criada antes da confirmação.

**Acceptance Scenarios**:

1. **Given** uma pessoa autenticada com família e uma foto de cupom, **When** a leitura identificar linhas de itens, valores monetários e quantidades explicitamente impressas, **Then** a interface apresentará cada linha reconhecida em um rascunho separado e cada quantidade identificada como sugestão não confirmada, sem criar uma compra.
2. **Given** uma linha, valor ou quantidade que não possa ser reconhecida com segurança, **When** a leitura for apresentada, **Then** a informação ficará explicitamente pendente de revisão; quantidade não identificada permanecerá sem valor para preenchimento manual.
3. **Given** um rascunho de leitura, **When** a pessoa revisar, corrigir ou remover linhas, associar cada linha incluída a um produto existente da família, informar estabelecimento e data, confirmar ou corrigir cada quantidade sugerida (ou informá-la manualmente quando ausente) e confirmar preços unitários válidos antes de confirmar a compra, **Then** o sistema registrará uma compra conforme as regras da Feature 014 e apresentará os dados confirmados.
4. **Given** linhas repetidas no cupom ou linhas associadas ao mesmo produto, **When** a pessoa confirmar a compra, **Then** cada linha incluída permanecerá como item distinto, sem deduplicação.
5. **Given** um rascunho ainda não confirmado, **When** a pessoa cancelar, **Then** nenhuma compra ou item será criado.
6. **Given** dados obrigatórios ausentes ou inválidos, **When** a pessoa tentar confirmar, **Then** a compra não será criada e os dados que precisam de correção serão indicados.
7. **Given** uma imagem inválida, ilegível ou sem itens reconhecíveis, ou uma falha durante a leitura, **When** o sistema processar o envio, **Then** informará que a leitura não foi concluída e não criará uma compra.
8. **Given** uma pessoa não autenticada, sem família ou pertencente a outra família, **When** tentar enviar ou consultar dados de um cupom, **Then** o acesso será rejeitado sem divulgar dados de outra família.

### Edge Cases

- Uma foto pode conter reflexo, baixa iluminação, texto cortado ou caracteres ilegíveis; a interface não deve apresentar conteúdo incerto como confirmado.
- O cupom pode repetir o mesmo produto em linhas distintas ou apresentar quantidade e valor por linha; o rascunho deve preservar as linhas sem assumir que um valor total da linha é preço unitário. Quantidades reconhecidas permanecem sugestões até a pessoa confirmá-las ou corrigi-las; quantidades ausentes ou ilegíveis precisam ser informadas manualmente.
- Subtotal, desconto, imposto, pagamento e total do cupom não devem ser incluídos como itens.
- Uma descrição reconhecida pode não corresponder inequivocamente a um produto existente; a pessoa deve selecionar a identidade correta ou remover a linha.
- Uma falha de leitura ou de confirmação da compra não pode ser apresentada como compra criada.
- Cancelar ou sair antes da confirmação não deve persistir imagem, rascunho, compra ou itens.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE permitir que uma pessoa autenticada com família envie uma foto de um cupom fiscal para leitura, limitada a um cupom por operação.
- **FR-002**: O sistema DEVE apresentar como rascunho as descrições de itens e os valores monetários reconhecidos que possam ser associados a cada linha, mantendo linhas repetidas separadas. A leitura DEVE tentar reconhecer quantidades explicitamente impressas e, quando as identificar, apresentá-las como sugestões não confirmadas; quantidade ausente, ilegível ou não identificada DEVE permanecer sem valor para preenchimento manual.
- **FR-003**: A interface DEVE distinguir informação reconhecida de informação não reconhecida ou ambígua e NÃO DEVE tratar quantidades reconhecidas como confirmadas sem revisão da pessoa, nem afirmar como confirmado um preço unitário que o cupom não identifique claramente.
- **FR-004**: A pessoa DEVE poder revisar, corrigir e remover linhas do rascunho antes da confirmação; descrições reconhecidas NÃO DEVEM ser tratadas automaticamente como produtos do catálogo.
- **FR-005**: Para confirmar a compra, a pessoa DEVE associar cada linha incluída a um produto existente da família e completar ou confirmar os dados exigidos pela Feature 014. Toda quantidade sugerida pela leitura DEVE ser confirmada ou corrigida pela pessoa; se não houver quantidade reconhecida, a pessoa DEVE informá-la manualmente. Estabelecimento, data, quantidade e preço unitário DEVEM ser válidos.
- **FR-006**: Uma compra e seus itens SÓ DEVEM ser criados após confirmação explícita da pessoa e DEVEM cumprir todas as regras de validação, resultado e propriedade familiar da Feature 014.
- **FR-007**: Cancelar antes da confirmação, enviar uma imagem, concluir a leitura ou falhar durante o processamento NÃO DEVE criar compra nem itens.
- **FR-008**: Imagem inválida, ilegível, sem itens reconhecíveis ou falha de leitura DEVE ser comunicada como tal, distinta de uma leitura bem-sucedida; nenhum desses estados DEVE criar uma compra.
- **FR-009**: O acesso à leitura e à compra resultante DEVE exigir autenticação e família associada; a família DEVE ser determinada pela sessão e dados de outra família NÃO DEVEM ser divulgados.
- **FR-010**: A imagem do cupom e o rascunho de leitura NÃO DEVEM ser mantidos após o fluxo; somente a compra confirmada e seus itens permanecem conforme a Feature 014.
- **FR-011**: Esta feature NÃO DEVE criar ou alterar produtos e estabelecimentos, editar compras já registradas, alterar listas ou despensa, nem calcular gastos agregados ou comparar preços.
- **FR-012**: PDF, leitura de múltiplos cupons por operação e outros meios de entrada além de foto NÃO fazem parte desta feature.

### Key Entities

- **Foto de cupom**: Imagem enviada para uma operação de leitura; não é mantida após o fluxo.
- **Rascunho de leitura**: Descrições de itens e valores reconhecidos, passíveis de revisão e correção, ainda não associados de forma definitiva aos produtos da família.
- **Compra e item de compra**: Registros persistidos somente após confirmação explícita e conforme definidos pela Feature 014.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em 100% dos cenários testados de leitura bem-sucedida, os itens reconhecidos são apresentados como linhas separadas em um rascunho antes de qualquer compra ser criada.
- **SC-002**: Em 100% dos cenários testados de cancelamento, leitura incompleta, imagem inválida ou falha, nenhuma compra ou item é criado.
- **SC-003**: Em 100% dos cenários testados de confirmação, os dados persistidos correspondem aos valores revisados e confirmados pela pessoa e respeitam as validações da Feature 014.
- **SC-004**: Em 100% dos cenários testados com linhas repetidas, cada linha incluída permanece distinta na compra registrada.
- **SC-005**: Em 100% das tentativas testadas sem autenticação, sem família ou com dados de outra família, nenhuma informação de cupom ou compra alheia é divulgada.
- **SC-006**: Em 100% dos cenários testados, toda quantidade identificada é apresentada como sugestão até confirmação ou correção da pessoa; quando ausente, ilegível ou não identificada, a interface solicita preenchimento manual.

## Assumptions

- As Features 002, 003, 011, 013 e 014 fornecem autenticação, família, catálogo de produtos, estabelecimentos e registro de compras.
- A Feature 014 permanece a fonte oficial dos campos, validações e resultado do registro de compra; esta feature oferece uma forma assistida de preencher esse fluxo, sem substituí-lo.
- A pessoa informa ou confirma manualmente o estabelecimento e a data. A leitura tenta identificar quantidades explicitamente impressas; a pessoa deve confirmar ou corrigir cada sugestão e informar manualmente a quantidade que não for identificada.
- A associação entre descrição lida e produto do catálogo requer revisão e seleção da pessoa; a Feature 017 não cria produtos nem presume correspondência entre nomes.
