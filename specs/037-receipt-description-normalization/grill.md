# Grill: Feature 037 - Receipt Description Normalization

**Feature Branch**: `spec/037-receipt-description-normalization`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 037, Guardrails, Non Goals), specs 034 a 036, `ReceiptImportService`, `SefazClient`, `ProductService` (categorias e nome), `ReceiptImport.tsx`, `receiptSuggestions.ts`, `application.properties`.

## Perguntas obrigatórias

- **Dependências reais**: 017, 019, 034, 035 e 036 estão em `develop`. A referência à 023 (SSM) é só para produção: a 023 ainda não existe, então a feature lê a chave de variável de ambiente e a 023 fará a injeção. Implementável agora.
- **Insumos externos**: a chave do Google AI Studio (free tier) é do Rafael e não está no repositório. Os testes usam um servidor HTTP falso, sem rede e sem chave. Sem chave a feature fica desligada por desenho (Decisões tomadas do Vision), então o código e a spec não dependem dela. Não há BLOQUEIO; a chave só é necessária para usar a IA de verdade.

## Limites Já Documentados

- **D1 - Critical**: Só IA gratuita (Gemini Flash), uma chamada por cupom, sem CPF, valores, estabelecimento ou dados de pessoas; sem conversa; sugestão revisada, nada grava sem a confirmação (Vision).
- **D2 - Critical**: Sem renomear ou mesclar produtos existentes, sem base externa, sem aprendizado do modelo.
- **D3 - Important**: Itens já ligados pela 036 não vão para a IA.

## Questões Resolvidas

- **Q1 - Onde chama a IA**: Decidido no modo autônomo (2026-12-14), revisar: opção A, no backend, dentro de `ReceiptImportService.draft`, depois da 036; a chave não pode ir ao navegador e o servidor já tem os produtos. Alternativas: B) no navegador (expõe a chave); C) rota separada chamada depois do rascunho (duas chamadas, a tela abre sem os nomes e a revisão pisca).
- **Q2 - Quais itens e quanto**: Decidido no modo autônomo (2026-12-14), revisar: opção A, descrições distintas (normalizadas) sem produto sugerido, até 100 por cupom; o excedente segue como na 036. Alternativas: B) todos os itens (gasta cota e contraria o Vision); C) sem limite (prompt e custo imprevisíveis).
- **Q3 - O que vai no prompt**: Decidido no modo autônomo (2026-12-14), revisar: opção A, as descrições, e nome e categoria de até 500 produtos da família, por ordem de nome, para a IA reaproveitar nomes existentes. Alternativas: B) só as descrições (a IA inventa "Leite" e "Leite integral" e quebra a ligação); C) incluir unidade e GTIN (dado a mais sem ganho).
- **Q4 - Formato da resposta**: Decidido no modo autônomo (2026-12-14), revisar: opção A, JSON com saída estruturada (`responseSchema`), um objeto por descrição, com índice, nome e categoria; o servidor valida tudo (FR-003). Alternativas: B) texto livre interpretado por regex (frágil); C) uma chamada por item (viola "uma por cupom").
- **Q5 - Quando liga a produto existente**: Decidido no modo autônomo (2026-12-14), revisar: opção A, só se o nome devolvido tiver a mesma chave de nome (`NameKey`) de um produto da família; com chaves repetidas, o primeiro por nome (K4 da 036). Alternativas: B) a IA devolver o id do produto (inventa ids; exige confiar na IA para ligar); C) semelhança da 036 sobre o nome da IA (muda a regra da 036, ambígua).
- **Q6 - Falha e tempo**: Decidido no modo autônomo (2026-12-14), revisar: opção A, limite de 8 s na chamada (a SEFAZ já usa até 10 s; o cupom pode levar cerca de 18 s no pior caso); qualquer falha, inclusive 429 do free tier, vira "sem sugestão", sem mensagem na tela e sem nova tentativa; o servidor registra só o motivo (código HTTP ou tipo da falha). Alternativas: B) tentar de novo (gasta cota e demora); C) avisar a pessoa (ruído; a revisão segue como sempre).
- **Q7 - Categoria**: Decidido no modo autônomo (2026-12-14), revisar: opção A, a categoria da IA vale se estiver na lista da 019 e não for `other`; senão, a regra da 034. Para item ligado a produto existente, vale a categoria do produto. Alternativas: B) sempre a categoria da IA (aceita `other` e perde o dicionário da 034); C) ignorar a da IA (perde o ganho pedido).
- **Q8 - Selo**: Decidido no modo autônomo (2026-12-14), revisar: opção A, "Suggested by AI" no item ligado (origem `ai`) e no produto novo cujo nome veio da IA; some quando a pessoa troca o produto ou edita o nome. Alternativas: B) sem selo no produto novo (a pessoa não sabe de onde veio o nome); C) selos separados por origem (ruído).
- **Q9 - Modelo e configuração**: Decidido no modo autônomo (2026-12-14), revisar: opção A, modelo e URL base configuráveis (`GEMINI_MODEL`, padrão `gemini-3.5-flash-lite`, e `GEMINI_BASE_URL` para os testes), chave em `GEMINI_API_KEY` vazia por padrão. Alternativas: B) modelo fixo no código (trocar exige deploy); C) SDK do Google (dependência nova sem necessidade). **Revisado pelo Rafael (2026-12-14), no teste com cupom real:** o padrão inicial `gemini-2.5-flash` responde 404 para contas novas ("no longer available to new users"), e os Flash não-Lite (`gemini-3.5-flash`, `gemini-flash-latest`) levaram de 15 a 50 s para 28 itens, acima do limite de 8 s (Q6). `gemini-3.5-flash-lite`, indicado pelo próprio Google no erro, respondeu em cerca de 2 s. O nome sugerido passa a vir com a primeira letra maiúscula, como no catálogo.
- **Q10 - Segurança do texto do cupom**: Decidido no modo autônomo (2026-12-14), revisar: opção A, as descrições vão como dados numa lista JSON, com instrução de sistema separada; a saída é validada e só nome e categoria são usados, então instrução embutida na descrição não tem efeito além de um nome ruim, revisado pela pessoa. Alternativas: B) filtrar palavras da descrição (falsa segurança).
- **Q11 - Cobertura de testes**: Decidido no modo autônomo (2026-12-14), revisar: opção A, servidor HTTP falso local nos testes Java e rota simulada no Playwright; nenhum teste chama o Google. Alternativas: B) teste manual com a chave real (não repetível).

## Riscos

- **K1 - Important**: Free tier pode mudar ou o Google pode usar as entradas; já aceito pelo Rafael. Mitigação: desligar removendo a chave.
- **K2 - Important**: A IA devolve nome ruim ou marca. Mitigação: validação, selo, revisão e lote (035); nunca grava sem confirmar.
- **K3 - Important**: Latência soma até 8 s ao rascunho quando a IA demora. Mitigação: limite de 8 s e fallback.
- **K4 - Minor**: Uso repetido do mesmo cupom gasta cota; a conta é autenticada e o cupom já importado é sinalizado (017). Sem controle extra.

## Itens para Solutions

- Contrato do rascunho e do cliente de IA, regras de validação.
- Configuração e logs.
- Aplicação na revisão do frontend.

## Recommendation

**Ready for Solutions**

Sem pontos em aberto nem bloqueio. Q1 a Q11 decididas no modo autônomo, para revisão do Rafael.
