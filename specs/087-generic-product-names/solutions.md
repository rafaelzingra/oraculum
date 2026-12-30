# Solutions: 087 - Generic Product Names

## Decisão

Uma classe pura `GenericName` (pacote `receipt`, backend) concentra a regra: grupo de carne, exclusões e limpeza de embalagem. O `ReceiptImportService.draft` a usa em três pontos, só para itens sem produto: (1) calcula `genericName` do item; (2) limpa e corrige o nome da IA; (3) protege a ligação por semelhança. O frontend usa `genericName` quando não há `aiSuggestion`. Reaproveita 036 (matcher), 037 (normalizador) e a revisão da 080. Sem dependência nova. Alternativa descartada: regra duplicada no frontend (Grill Q4).

## Contrato de API

Só `POST /families/me/receipt-imports` (rascunho). Corpo, erros e confirmação sem mudança. Cada elemento de `items` ganha um campo, sempre presente:

| Campo | Tipo | Regra |
|---|---|---|
| `genericName` | string ou `null` | nome da regra local (2 a 50 caracteres) para item sem `suggestedProduct`; `null` quando ligado a produto |

`aiSuggestion` mantém a forma da 037. Seu `name` agora passa pela regra: se a descrição tem grupo, vale o nome do grupo e, quando a IA traz `category` nula, `meat_seafood`. Senão, a embalagem é retirada; nome com menos de 2 caracteres depois disso vira `aiSuggestion = null`. Resposta sem `genericName` ou com tipo errado é rascunho inválido no frontend.

## Dados

Sem mudança.

## Segurança

Nenhum dado novo vai à IA (a regra roda localmente depois da resposta). A instrução ganha só texto fixo. Tudo continua no escopo da família do usuário; nada é gravado além do que a 036 já grava.

## Componentes

### Regra de nome

`GenericName` (estática, sem estado). Normalização das palavras igual à de `ProductMatcher.significantWords`, mas mantendo palavras curtas e com dígito para a limpeza.

- **`group(description)`:** devolve `Optional<String>` com `"Frango"`, `"Carne de porco"`, `"Peixe"` ou `"Carne"`. Vazio se a descrição tem palavra de exclusão. Ordem: frango, porco, peixe, carne. Palavras inteiras, exceto `BOVIN*` e `SUIN*` (prefixo).

| Grupo | Palavras |
|---|---|
| Frango | FRANGO, GALINHA, ASINHA, ASA, SOBRECOXA, COXINHA, COXA, SASSAMI, MOELA (só com FRANGO ou GALINHA ou palavra exclusiva: ASINHA, SOBRECOXA, COXINHA, SASSAMI; "PEITO" nunca conta sozinho) |
| Carne de porco | PORCO, SUIN*, LOMBO, PERNIL, BISTECA, COSTELINHA, PANCETA |
| Peixe | PEIXE, TILAPIA, SALMAO, MERLUZA, PESCADA, CORVINA, BACALHAU, TAINHA |
| Carne | CARNE, BOVIN*, PATINHO, ACEM, ALCATRA, PICANHA, FRALDINHA, COXAO, LAGARTO, MAMINHA, CONTRAFILE, MUSCULO, PALETA, COSTELA, CUPIM, BIFE, MOIDA |

  `COXA` e `ASA` contam só junto de FRANGO, GALINHA ou palavra exclusiva, para não ligar "coxa" solta.
- **Exclusão:** CALDO, TEMPERO, SABOR, RACAO, PETISCO, SOPA, MOLHO, EXTRATO, PATE, EMPANADO, ALMONDEGA, HAMBURGUER, NUGGET*, SALSICHA, LINGUICA, LATA, CONSERVA, SARDINHA, ATUM, BACON. As listas são constantes da classe e testadas por tabela.
- **`stripPackaging(text)`:** quebra em palavras; remove PACK(S), FARDO, CAIXA, CX, BANDEJA, BDJ, PACOTE, PCT, EMB, EMBALAGEM, DISPLAY e qualquer palavra com dígito ("12X350ML", "C/6"); depois remove conectores soltos nas pontas (DE, DA, DO, DAS, DOS, COM, C, X). Une com um espaço; pode devolver vazio.
- **`nameFor(description)`:** `group(description)`, senão `stripPackaging(description)` com 2 a 50 caracteres (corta na última palavra inteira), senão vazio.
- **`isGeneric(name)`:** o `NameKey` do nome é de um dos quatro grupos.

### Backend

- `ItemDraft` ganha `genericName`. Em `draft`, para item sem `suggestedProduct`: `GenericName.nameFor(descrição)` ou `null`.
- Item com IA: `name = group.orElse(stripPackaging(ai.name))`; descrição excluída e `isGeneric(ai.name)` descarta a sugestão (Q3); depois, a ligação por `NameKey` com produto existente (`matchSource = "ai"`) usa o nome já corrigido.
- `ProductMatcher.match(description, products)`: se a descrição tem palavra de exclusão (`GenericName.isExcluded`), ignora produtos cujo nome é genérico (`isGeneric`).
- `GeminiDescriptionNormalizer.INSTRUCTION` ganha: cortes de frango, carne bovina, suína e peixe viram "Frango", "Carne", "Carne de porco" e "Peixe"; embalagem e quantidade nunca entram no nome. É reforço; a regra local é a garantia.

### Frontend

- `types/receipt.ts` e `services/receipt.ts`: `genericName` no item, validado na leitura do rascunho.
- `startReview` (`ReceiptImport.tsx`): o nome do grupo vira `ai?.name ?? item.genericName ?? suggestProductName(description)`, tanto no `nameKey` da ligação quanto em `newAuto`; a categoria de `newAuto` usa a da IA e, sem ela, `meat_seafood` quando o nome é de grupo de carne. O selo "Suggested by AI" só aparece com `aiSuggestion`. A ligação por nome igual (036/US2) já junta itens de mesmo nome num produto; sem mudança.
- `withProduct`: quando `equivalentUnit(line.unit)` difere da unidade do produto e `quantity` e `unitPrice` do cupom são números válidos, `quantityInput = "1"` e `priceInput` = `quantity x unitPrice` com 2 casas, vírgula decimal (função pura `receiptItemTotalInput` em `services/receipt.ts`). `pendingReason` mantém `receipt.reason_unit`, não bloqueante.
- Textos pt e en: `receipt.unit_differs` passa a dizer que quantidade 1 e o total do item foram preenchidos e podem ser corrigidos (mesma chave, texto novo). Sem componente novo.

## Testes

- **Unitários Java:** `GenericNameTest` (tabela dos quatro grupos, ordem, palavras inteiras, "peito" sozinho, exclusões, `stripPackaging`, corte em 50, nome vazio); `ProductMatcherTest` (caldo e ração não ligam a "Frango" e "Carne"; "PEITO FRANGO" liga); `GeminiDescriptionNormalizerTest` (instrução enviada traz as regras; sem mudança de corpo além do texto).
- **Integração Java** (`ReceiptImportIntegrationTest`, IA simulada): "Pack de refrigerante" chega "Refrigerante"; peito e asa de frango com IA vazia viram `genericName = "Frango"`; IA devolvendo "Asinha de frango" chega "Frango"; "Caldo de frango" com IA devolvendo "Frango" é descartada; item ligado tem `genericName = null`; sem chave o rascunho segue completo.
- **Unitários frontend:** leitura do rascunho com e sem `genericName`; `receiptItemTotalInput` (casas, vírgula, valores inválidos).
- **Playwright com mocks** (360 px), `frontend/tests/receipt-generic-names.spec.ts`: cortes de frango numa nota viram um produto "Frango" com quantidades e preços próprios; produto "Frango" existente liga os itens; item em unidade com produto em quilo vem preenchido e confirma; nome editável; sem rolagem lateral. Ajuste dos specs da 037 e 080 que esperam nomes específicos.
- **Playwright com backend real:** sem mudança; sem chave de IA, a regra local aparece no rascunho.
