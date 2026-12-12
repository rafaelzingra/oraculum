# Feature Specification: Receipt Import

**Feature Branch**: `spec/017-receipt-import`

**Created**: 2026-12-12

**Status**: Draft

**Input**: Feature 017 do Product Vision (revisão): registrar a compra a partir da foto do cupom, lendo o QR code da NFC-e e consultando a página pública da SEFAZ-SP. Substitui integralmente a spec anterior baseada em OCR.

## Contexto e Limites

Uma pessoa autenticada poderá tirar uma foto do cupom fiscal no celular. O sistema lê o QR code da NFC-e, consulta a página pública da SEFAZ-SP indicada por ele e monta um rascunho de compra com data, estabelecimento e itens. A pessoa revisa, associa cada item a um produto da família (ou cria o produto no próprio fluxo), escolhe ou cria o estabelecimento e confirma. A compra confirmada segue as regras da Feature 014. Se o QR não puder ser lido ou a consulta falhar, a pessoa registra a compra manualmente pela Feature 014.

### Decisões de Escopo

- Origem dos dados: somente o QR code da NFC-e de São Paulo e a página pública de consulta da SEFAZ-SP para a qual ele aponta (Decisões tomadas no Product Vision). Não há leitura do texto impresso, digitação da chave de acesso, PDF, XML, cupons de outros estados ou serviços pagos.
- Um cupom por operação. Ler o QR, consultar a SEFAZ ou montar o rascunho não cria compra, produto, estabelecimento nem associação; tudo só é gravado na confirmação.
- O rascunho contém, do cupom: data de emissão, nome do estabelecimento emitente e, para cada item, descrição, quantidade, unidade e preço unitário como impressos. Totais, descontos, tributos, forma de pagamento e dados do consumidor (CPF, nome) não entram no rascunho nem na compra.
- A data da compra é a data de emissão do cupom, sem horário, editável na revisão.
- Cada item incluído precisa estar associado a um produto da família antes da confirmação. A quantidade e o preço unitário confirmados seguem os formatos e limites da Feature 014, na unidade cadastrada do produto, sem conversão automática.
- Unidade: quando a unidade do cupom equivale à unidade do produto associado (UN→unidade, KG→quilograma, G→grama, L→litro, ML→mililitro), quantidade e preço unitário vêm preenchidos com os valores do cupom. Sem equivalência, os dois campos ficam vazios para a pessoa informar na unidade do produto, com quantidade, unidade e preço do cupom à vista como referência.
- Casas decimais: quantidade ou preço do cupom com mais casas que o aceito pela Feature 014 vêm como no cupom, marcados como inválidos, e a pessoa corrige antes de confirmar. Não há arredondamento automático.
- Cupom já importado: a compra criada pela importação guarda a chave de acesso da NFC-e. Se a família já tiver compra com a mesma chave, a revisão avisa que o cupom já foi importado e permite continuar; a nova compra também guarda a chave.
- Associação de descrições: ao confirmar, cada descrição do cupom fica associada ao produto escolhido para ela. Nas importações seguintes da mesma família, itens com a mesma descrição vêm com esse produto preenchido, ainda sujeito à revisão. A pessoa pode trocar o produto; a associação passa a apontar para o último produto confirmado.
- Produtos e estabelecimentos novos podem ser criados no próprio fluxo, com as regras de cadastro das Features 011/019 e 013/019; a descrição ou o nome do cupom servem só como sugestão de nome. Ao criar um produto, a unidade vem sugerida a partir da unidade do cupom quando houver equivalência.
- Linhas do cupom podem ser removidas antes da confirmação. Linhas repetidas permanecem itens distintos, sem deduplicação.
- Nada do cupom é persistido além da compra confirmada com sua chave de acesso, seus itens, os cadastros criados no fluxo e as associações de descrição: a imagem, a página consultada e o rascunho são descartados.
- Se o QR não for lido, não for de uma NFC-e de SP ou a consulta falhar, nenhum dado parcial é apresentado como lido; a pessoa é encaminhada ao registro manual da Feature 014.
- Fora do escopo: OCR, outros estados, chave de acesso manual, PDF/XML, vários cupons por operação, persistência da imagem ou da página, dados do consumidor, edição ou exclusão posterior da compra (Feature 020), alteração de lista de compras ou despensa.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Importar compra pela foto do cupom (Priority: P1)

Como pessoa autenticada, quero fotografar o cupom fiscal, revisar o rascunho montado a partir da NFC-e e confirmar, para registrar a compra sem digitar cada item.

**Why this priority**: É o valor central da feature: registrar a compra com o mínimo de digitação.

**Independent Test**: Com uma família que já tenha produtos e estabelecimentos, enviar a foto de um cupom com QR válido, uma vez pela câmera e outra escolhendo uma foto salva (com a consulta da SEFAZ simulada), revisar o rascunho, associar os itens, confirmar e consultar a compra registrada; verificar que nada foi criado antes da confirmação.

**Acceptance Scenarios**:

1. **Given** uma pessoa autenticada com família e a foto de um cupom com QR de NFC-e de SP, **When** a leitura e a consulta forem concluídas, **Then** verá um rascunho com a data de emissão, o nome do estabelecimento e cada item com descrição, quantidade, unidade e preço unitário do cupom, sem que nenhum registro tenha sido criado.
2. **Given** um rascunho, **When** a pessoa escolher o estabelecimento, revisar a data, associar cada item a um produto da família, ajustar quantidades e preços e confirmar com dados válidos, **Then** uma compra será registrada conforme a Feature 014, com um item por linha incluída.
3. **Given** um rascunho com linhas repetidas ou várias linhas associadas ao mesmo produto, **When** a pessoa confirmar, **Then** cada linha incluída será um item distinto.
4. **Given** um rascunho, **When** a pessoa remover linhas e confirmar, **Then** as linhas removidas não farão parte da compra.
5. **Given** um item sem produto associado, ou quantidade, preço ou data inválidos pelas regras da Feature 014, **When** a pessoa tentar confirmar, **Then** a compra não será criada e os campos a corrigir serão indicados.
6. **Given** um rascunho, **When** a pessoa cancelar ou sair da tela antes de confirmar, **Then** nenhuma compra, item, cadastro ou associação será criado.
7. **Given** o envio da confirmação, **When** a resposta for de sucesso, rejeição ou resultado desconhecido, **Then** a interface se comportará como em "Resultado do Registro" da Feature 014, sem repetir o envio automaticamente.
8. **Given** um item cuja unidade do cupom equivale à unidade do produto associado, **When** o rascunho for apresentado ou o produto for associado, **Then** quantidade e preço unitário virão preenchidos com os valores do cupom.
9. **Given** um item cuja unidade do cupom não equivale à unidade do produto associado (ex.: KG no cupom, unidade no produto), **When** o produto for associado, **Then** quantidade e preço unitário ficarão vazios, com quantidade, unidade e preço do cupom à vista como referência, e a confirmação ficará impedida até a pessoa preenchê-los.
10. **Given** quantidade ou preço do cupom com mais casas decimais que o aceito pela Feature 014, **When** o rascunho for apresentado, **Then** o valor aparecerá como no cupom, sem arredondamento, marcado como inválido, e a confirmação ficará impedida até a correção.
11. **Given** uma compra da família já registrada com a mesma chave de acesso, **When** o rascunho for apresentado, **Then** a pessoa verá o aviso de que o cupom já foi importado e poderá continuar; confirmar criará outra compra, que também guardará a chave.
12. **Given** o mesmo cupom importado por outra família, **When** a pessoa importar o cupom, **Then** não haverá aviso de cupom já importado nem divulgação de dados da outra família.

---

### User Story 2 - Registro manual quando a importação falha (Priority: P1)

Como pessoa autenticada, quero ser encaminhada ao registro manual quando o cupom não puder ser importado, para não perder a compra.

**Why this priority**: Garante que a compra sempre possa ser registrada; é a Decisão tomada do Product Vision para falhas.

**Independent Test**: Enviar uma imagem sem QR, um QR que não seja de NFC-e de SP e simular a SEFAZ indisponível; verificar para cada caso a mensagem específica, a ausência de registros e o acesso ao registro manual.

**Acceptance Scenarios**:

1. **Given** uma imagem em que não se encontra QR legível, **When** a leitura terminar, **Then** a pessoa será informada de que o QR não foi lido, poderá tentar outra foto ou abrir o registro manual.
2. **Given** um QR que não aponta para a consulta pública de NFC-e da SEFAZ-SP, **When** a leitura terminar, **Then** a pessoa será informada de que o cupom não é suportado, nenhuma consulta externa será feita a esse endereço e poderá abrir o registro manual.
3. **Given** um QR válido, **When** a SEFAZ estiver indisponível, a nota ainda não estiver disponível para consulta ou a página não puder ser interpretada, **Then** a pessoa será informada de que a consulta falhou, poderá tentar novamente ou abrir o registro manual, e nenhum item parcial será apresentado como lido.
4. **Given** qualquer falha de importação, **When** a pessoa abrir o registro manual, **Then** usará o fluxo da Feature 014 sem nenhuma compra ter sido criada pela tentativa de importação.

---

### User Story 3 - Itens já conhecidos vêm preenchidos (Priority: P2)

Como pessoa autenticada, quero que descrições de cupom que já associei a produtos venham com o produto preenchido, para revisar em vez de associar de novo a cada compra.

**Why this priority**: Reduz o trabalho a partir da segunda importação; a primeira importação já entrega valor sem isso.

**Independent Test**: Importar e confirmar um cupom associando descrições a produtos; importar outro cupom com as mesmas descrições e verificar o preenchimento; verificar que outra família não recebe o preenchimento.

**Acceptance Scenarios**:

1. **Given** uma descrição associada a um produto em importação confirmada anteriormente pela família, **When** um novo rascunho trouxer a mesma descrição, **Then** o item virá com esse produto preenchido e poderá ser trocado.
2. **Given** um item preenchido, **When** a pessoa trocar o produto e confirmar, **Then** importações seguintes trarão o novo produto para essa descrição.
3. **Given** um rascunho cancelado, **When** a pessoa importar o mesmo cupom de novo, **Then** as associações feitas no rascunho cancelado não terão sido gravadas.
4. **Given** associações de outra família, **When** a pessoa importar um cupom com a mesma descrição, **Then** nenhum produto de outra família será sugerido.

---

### User Story 4 - Criar produto ou estabelecimento no fluxo (Priority: P2)

Como pessoa autenticada, quero criar um produto ou estabelecimento que ainda não existe sem sair da revisão, para concluir a importação de uma vez.

**Why this priority**: Evita abandonar a importação quando o cupom traz algo novo; sem isso, a pessoa precisa cadastrar antes e importar de novo.

**Independent Test**: Importar um cupom de estabelecimento e produtos não cadastrados, criá-los na revisão, confirmar e verificar compra, cadastros e associações.

**Acceptance Scenarios**:

1. **Given** um item sem produto correspondente, **When** a pessoa criar um produto na revisão, **Then** o nome virá sugerido a partir da descrição e a unidade a partir do cupom, quando houver equivalência, ambos ajustáveis às regras de cadastro, e o novo produto ficará associado ao item.
2. **Given** um estabelecimento não cadastrado, **When** a pessoa criá-lo na revisão, **Then** o nome virá sugerido a partir do cupom, ajustável às regras da Feature 013, e o estabelecimento ficará selecionado para a compra.
3. **Given** dados de cadastro inválidos, **When** a pessoa tentar criar o produto ou estabelecimento, **Then** o cadastro será rejeitado com indicação do que corrigir e o rascunho será preservado.

### Edge Cases

- QR cortado, desfocado ou com reflexo é tratado como QR não lido; nada é presumido.
- QR de link curto que redireciona: a consulta só segue para endereços da SEFAZ-SP; qualquer redirecionamento para outro destino é tratado como cupom não suportado.
- NFC-e emitida em contingência pode ainda não estar disponível na consulta pública; é tratada como falha de consulta, com opção de tentar mais tarde.
- Nota cancelada ou página que não identifique itens: falha de consulta, sem rascunho parcial.
- Descrição do cupom ou nome do emitente maior que o limite de cadastro: a sugestão de nome precisa ser ajustada antes de criar o cadastro.
- Unidade do cupom sem equivalência (KG no cupom e unidade no produto é o caso comum) ou unidade de embalagem (PCT, CX): campos vazios com o cupom como referência (US1-9).
- Casas decimais acima do limite da Feature 014: valor como no cupom, marcado inválido, sem arredondamento (US1-10).
- Mesmo cupom importado duas vezes, inclusive por adultos diferentes da família: aviso sem bloqueio (US1-11). Compras registradas manualmente não têm chave de acesso e não geram aviso.
- Falha na consulta de produtos ou estabelecimentos da família durante a revisão é apresentada como falha, não como lista vazia.
- Produto associado a uma descrição que foi excluído (após a Feature 019) não é sugerido.

## Interface

- **Referência**: sem mock. A ação "Foto do cupom" fica na tela de compras (`docs/ui/mocks/purchases.png`), ao lado de "Registrar compra", em destaque no celular.
- **Ações principais**: tirar foto do cupom pela câmera do navegador ou escolher uma foto já salva na galeria do celular; revisar o rascunho (data, estabelecimento, itens); associar item a produto, criar produto ou estabelecimento sem sair da revisão; remover linha; confirmar; cancelar; abrir o registro manual após falha.
- **Estados**:
  - Carregando: "lendo cupom" e "consultando SEFAZ" visíveis enquanto ocorrem; confirmação bloqueada durante o envio.
  - Erro: mensagens distintas para QR não lido, cupom não suportado e falha de consulta, cada uma com acesso ao registro manual; falha de consulta de produtos ou estabelecimentos distinta de lista vazia.
  - Vazio: cupom sem itens identificáveis é erro de consulta, não rascunho vazio.
  - Revisão: itens sem produto e campos inválidos destacados; itens com produto preenchido por associação anterior identificáveis; valores do cupom à vista nos itens sem equivalência de unidade; aviso de cupom já importado, quando houver.
- **Celular**: revisão em uma coluna com itens em cartões; teclado numérico para quantidade e preço; botão de confirmar alcançável; alvos de toque de 44 px (`docs/ui-guidelines.md`).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE permitir que uma pessoa autenticada com família envie a foto de um cupom, tirada na hora pela câmera do navegador ou escolhida entre as fotos já salvas na galeria do celular, um cupom por operação.
- **FR-002**: O sistema DEVE ler o QR code da imagem e aceitar somente QR de NFC-e que aponte para a consulta pública da SEFAZ-SP; o sistema NÃO DEVE fazer requisições a endereços fora da SEFAZ-SP, inclusive após redirecionamentos.
- **FR-003**: Com QR aceito, o sistema DEVE consultar a página pública e montar um rascunho com data de emissão, nome do emitente e, por item, descrição, quantidade, unidade e preço unitário. Totais, descontos, tributos, pagamento e dados do consumidor NÃO DEVEM ser apresentados nem persistidos.
- **FR-004**: Ler, consultar e montar o rascunho NÃO DEVE criar compra, item, produto, estabelecimento ou associação, nem gravar chave de acesso. Cancelar ou sair antes da confirmação NÃO DEVE gravar nada.
- **FR-005**: Na revisão, a pessoa DEVE poder editar a data, escolher ou criar o estabelecimento, associar cada item a um produto da família ou criar um produto, editar quantidade e preço unitário e remover linhas.
- **FR-006**: A confirmação DEVE registrar a compra pelas regras da Feature 014 (validação, atomicidade, isolamento e "Resultado do Registro"), com um item por linha incluída, sem deduplicação. Itens sem produto ou com valores inválidos DEVEM impedir a confirmação.
- **FR-007**: Ao confirmar, o sistema DEVE gravar, para a família, a associação entre a descrição de cada item incluído e o produto confirmado, substituindo associação anterior da mesma descrição.
- **FR-008**: Ao montar um rascunho, o sistema DEVE preencher o produto de itens cuja descrição tenha associação na família atual, sem preencher com produtos de outra família ou indisponíveis.
- **FR-009**: Criar produto ou estabelecimento na revisão DEVE seguir as regras de cadastro vigentes (Features 011, 013 e 019), usando descrição ou nome do cupom apenas como sugestão; falha nesse cadastro NÃO DEVE descartar o rascunho.
- **FR-010**: Em QR não lido, cupom não suportado ou falha de consulta, o sistema DEVE informar a causa de forma distinta, NÃO DEVE apresentar dados parciais como lidos e DEVE oferecer acesso ao registro manual da Feature 014.
- **FR-011**: A imagem, a página consultada e o rascunho NÃO DEVEM ser persistidos.
- **FR-012**: Todas as operações DEVEM exigir autenticação e família associada, determinada pela sessão; nenhuma associação, produto ou estabelecimento de outra família pode ser usado ou divulgado.
- **FR-013**: Esta feature NÃO DEVE implementar OCR, cupons de outros estados, chave de acesso manual, PDF/XML, vários cupons por operação, edição ou exclusão posterior de compras, nem alterar lista de compras ou despensa.
- **FR-014**: Quando a unidade do cupom equivaler à unidade do produto associado (UN→unidade, KG→quilograma, G→grama, L→litro, ML→mililitro), o sistema DEVE preencher quantidade e preço unitário com os valores do cupom; sem equivalência, DEVE deixá-los vazios e apresentar quantidade, unidade e preço do cupom como referência. O sistema NÃO DEVE converter unidades. Ao criar produto no fluxo, DEVE sugerir a unidade equivalente à do cupom, quando houver.
- **FR-015**: Valores do cupom com mais casas decimais que o aceito pela Feature 014 DEVEM ser apresentados como no cupom e marcados como inválidos, impedindo a confirmação até a correção. O sistema NÃO DEVE arredondá-los.
- **FR-016**: A compra criada pela importação DEVE guardar a chave de acesso da NFC-e. Se a família atual já tiver compra com a mesma chave, a revisão DEVE avisar que o cupom já foi importado e permitir continuar. A verificação NÃO DEVE considerar compras de outra família.

### Key Entities

- **Rascunho de importação**: dados lidos de um cupom (chave de acesso, data, emitente, itens) e a indicação de cupom já importado; existe só durante a revisão, não é persistido.
- **Linha do rascunho**: descrição, quantidade, unidade e preço unitário como no cupom (mantidos como referência), mais o produto associado e os valores revisados.
- **Compra importada**: compra da Feature 014 criada pela importação, que guarda a chave de acesso da NFC-e; a chave não é única, pois a mesma família pode importar o cupom de novo após o aviso.
- **Associação de descrição**: pertence à família; liga uma descrição de cupom a um produto da família; criada ou atualizada na confirmação.
- **Compra, item de compra, produto e estabelecimento**: registros existentes das Features 011, 013, 014 e 019.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Nos cenários 1 a 4 da US1, 100% das linhas incluídas são registradas como itens com produto, quantidade e preço confirmados, recuperáveis na consulta de compras.
- **SC-002**: Nos cenários 5 e 6 da US1, 3 da US3 e em todas as falhas da US2, nenhuma compra, item, cadastro ou associação é criado.
- **SC-003**: Nos cenários 1 a 3 da US2, cada causa de falha tem mensagem distinta e acesso ao registro manual; nenhum dado parcial é apresentado como lido.
- **SC-004**: No cenário 2 da US2 e nos redirecionamentos dos Edge Cases, nenhuma requisição é feita a endereço fora da SEFAZ-SP.
- **SC-005**: Na segunda importação com as mesmas descrições (US3), 100% dos itens já associados vêm com o produto preenchido; nenhum produto de outra família é sugerido.
- **SC-006**: Após uma importação confirmada, a imagem, a página consultada e o rascunho não estão persistidos, e a lista de compras e a despensa permanecem inalteradas.
- **SC-007**: O fluxo completo (foto, revisão e confirmação) é executável no celular a partir de 360 px, sem rolagem horizontal.
- **SC-008**: Nos cenários 8 a 10 da US1, nenhum valor é convertido ou arredondado: unidades equivalentes vêm preenchidas, as não equivalentes vêm vazias com o cupom como referência, e valores acima do limite da Feature 014 impedem a confirmação até a correção.
- **SC-009**: Nos cenários 11 e 12 da US1, o aviso de cupom já importado aparece só quando a própria família tem compra com a mesma chave e não impede a confirmação.

## Assumptions

- Features 002, 003, 011, 013 e 014 fornecem autenticação, família, catálogo, estabelecimentos e registro de compra.
- O Product Vision define a 017 como dependente da 014, da 019 e da 021. A 019 (categorias padronizadas, edição e exclusão) e a 021 (experiência no celular) ainda não foram implementadas; a 017 só será implementada depois delas, e as referências a elas nesta spec valem a partir dessa implementação.
- Todo cupom do varejo de SP emitido a partir de 01/01/2026 é NFC-e com QR para a consulta pública (Decisões tomadas no Product Vision).
- A página pública da SEFAZ-SP é HTML sem contrato e pode mudar; quando não puder ser interpretada, aplica-se a falha de consulta da US2.
- A data de emissão do cupom é interpretada no horário de São Paulo.
- Os testes automatizados usam páginas e respostas da SEFAZ simuladas; não dependem da SEFAZ real.
