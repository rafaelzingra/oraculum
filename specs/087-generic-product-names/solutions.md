# Solutions: 087 - Generic Product Names

## Decisão

Uma classe pura `GenericName` (pacote `receipt`, backend) concentra a regra: grupo de carne, exclusões e limpeza de embalagem. O `ReceiptImportService.draft` a usa em três pontos, só para itens sem produto: (1) calcula `genericName` do item; (2) limpa e corrige o nome da IA; (3) protege a ligação por semelhança. O frontend usa `genericName` quando não há `aiSuggestion`. Reaproveita 036 (matcher), 037 (normalizador) e a revisão da 080. Sem dependência nova. Alternativa descartada: regra duplicada no frontend (Grill Q4).

## Contrato de API

Só `POST /families/me/receipt-imports` (rascunho). Corpo, erros e confirmação sem mudança. Cada elemento de `items` ganha um campo, sempre presente:

| Campo | Tipo | Regra |
|---|---|---|
| `genericName` | string ou `null` | nome da regra local (2 a 50 caracteres) para item sem `suggestedProduct`: o nome do grupo ou, sem grupo, a descrição com a embalagem retirada; `null` quando ligado a produto ou quando o resultado fica com menos de 2 caracteres |
| `genericCategory` | `"meat_seafood"` ou `null` | `meat_seafood` quando `genericName` é de grupo; senão `null` |

`aiSuggestion` mantém a forma da 037. Seu `name` agora passa pela regra: se a descrição tem grupo, vale o nome do grupo e, quando a IA traz `category` nula, `meat_seafood`. Senão, a embalagem é retirada; nome com menos de 2 caracteres depois disso vira `aiSuggestion = null`.

Leitura no frontend (`isDraftItem`): `genericName` e `genericCategory` ausentes valem `null`, como `gtin`, `matchSource` e `aiSuggestion`, então os mocks existentes não mudam. Só tipo errado, `genericName` fora de 2 a 50 caracteres ou `genericCategory` diferente de `meat_seafood` tornam o rascunho inválido.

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
| Frango | FRANGO, GALINHA, ASINHA, ASA, SOBRECOXA, COXA, SASSAMI, MOELA (só com FRANGO ou GALINHA ou palavra exclusiva: ASINHA, SOBRECOXA, SASSAMI; "PEITO" nunca conta sozinho) |
| Carne de porco | PORCO, SUIN*, LOMBO, PERNIL, BISTECA, COSTELINHA, PANCETA |
| Peixe | PEIXE, TILAPIA, SALMAO, MERLUZA, PESCADA, CORVINA, BACALHAU, TAINHA |
| Carne | CARNE, BOVIN*, PATINHO, ACEM, ALCATRA, PICANHA, FRALDINHA, COXAO, LAGARTO, MAMINHA, CONTRAFILE, MUSCULO, PALETA, COSTELA, CUPIM, BIFE, MOIDA |

  `COXA` e `ASA` contam só junto de FRANGO, GALINHA ou palavra exclusiva, para não ligar "coxa" solta.
- **Exclusão (lista exata, palavras inteiras exceto `NUGGET*`):** CALDO, TEMPERO, SABOR, RACAO, PETISCO, SOPA, MOLHO, EXTRATO, PATE, EMPANADO, ALMONDEGA, HAMBURGUER, NUGGET*, SALSICHA, LINGUICA, LATA, CONSERVA, SARDINHA, ATUM, BACON, PIZZA, LASANHA, PASTEL, TORTA, EMPADA, COXINHA, SALGADO. Constantes da classe, testadas por tabela (cada palavra com uma descrição).
- **`isExcluded(description)`:** verdadeiro se a descrição tem alguma palavra de exclusão. Público em `GenericName`; usado por `group`, pelo descarte da IA e pelo `ProductMatcher`.
- **`stripPackaging(text)`:** quebra em palavras; remove PACK(S), FARDO, CAIXA, CX, BANDEJA, BDJ, PACOTE, PCT, EMB, EMBALAGEM, DISPLAY e só as palavras de quantidade de embalagem: `NxM...` ("12X350ML"), `NX`, `XN`, `C/N` e `N` seguido de UN, UND ou UNID ("12UN"). Medidas simples ("1L", "1KG", "500G") e números ("tipo 1") ficam, como na 034. Depois remove conectores soltos nas pontas (DE, DA, DO, DAS, DOS, COM, C, X). Une com um espaço e aplica a caixa como `suggestProductName`: palavras sem dígito em minúsculas (pt-BR), palavras com dígito ("1KG", "1L") como vêm do cupom, e a primeira letra do nome em maiúscula. Pode devolver vazio.
- **`nameFor(description)`:** `group(description)`, senão `stripPackaging(description)` com 2 a 50 caracteres (corta na última palavra inteira), senão vazio. É o valor de `genericName`.
- **`isGeneric(name)`:** o `NameKey` do nome é de um dos quatro grupos.
- **Casos de `GenericNameTest` para a limpeza:** "PACK REFRIGERANTE 12X350ML" -> "Refrigerante"; "Pack de refrigerante" -> "Refrigerante"; "ACUCAR REFINADO 1KG" -> "Acucar refinado 1KG"; "AGUA 1L C/6" -> "Agua 1L"; "CAIXA 12UN OVOS" -> "Ovos"; "FARDO" -> vazio; "ARROZ TIPO 1" -> "Arroz tipo 1".

### Backend

- `ItemDraft` ganha `genericName` e `genericCategory`. Em `draft`, para item sem `suggestedProduct`: `GenericName.nameFor(descrição)` ou `null`; `genericCategory = "meat_seafood"` se `group(descrição)` existe, senão `null`.
- Item com IA: `name = group.orElse(stripPackaging(ai.name))`; descrição excluída e `isGeneric(ai.name)` descarta a sugestão (Q3); depois, a ligação por `NameKey` com produto existente (`matchSource = "ai"`) usa o nome já corrigido.
- `ProductMatcher.match(description, products)`: se a descrição tem palavra de exclusão (`GenericName.isExcluded`), ignora produtos cujo nome é genérico (`isGeneric`).
- `GeminiDescriptionNormalizer.INSTRUCTION` ganha: cortes de frango, carne bovina, suína e peixe viram "Frango", "Carne", "Carne de porco" e "Peixe"; embalagem e quantidade nunca entram no nome. É reforço; a regra local é a garantia.

### Frontend

- `types/receipt.ts` e `services/receipt.ts`: `genericName` e `genericCategory` no item, lidos como `null` se ausentes (contrato).
- `startReview` (`ReceiptImport.tsx`): o nome do grupo vira `ai?.name ?? item.genericName ?? suggestProductName(description)`, tanto no `nameKey` da ligação quanto em `newAuto`; a categoria de `newAuto` usa a da IA e, sem ela, `genericCategory` (sem regra de categoria no frontend), e só então `suggestCategory`. O selo "Suggested by AI" só aparece com `aiSuggestion`. A ligação por nome igual (036/US2) já junta itens de mesmo nome num produto; sem mudança.
- `withProduct`: quando `equivalentUnit(line.unit)` difere da unidade do produto e `quantity` e `unitPrice` do cupom são números válidos, `quantityInput = "1"` e `priceInput` = `quantity x unitPrice` com 2 casas, vírgula decimal (função pura `receiptItemTotalInput` em `services/receipt.ts`). `pendingReason` mantém `receipt.reason_unit`, não bloqueante.
- Textos pt e en: `receipt.unit_differs` passa a dizer que quantidade 1 e o total do item foram preenchidos e podem ser corrigidos (mesma chave, texto novo). Sem componente novo.

## Testes

- **Unitários Java:** `GenericNameTest` (tabela dos quatro grupos, ordem, palavras inteiras, "peito" sozinho, exclusões, `stripPackaging`, corte em 50, nome vazio); `ProductMatcherTest` (caldo e ração não ligam a "Frango" e "Carne"; "PEITO FRANGO" liga); `GeminiDescriptionNormalizerTest` (instrução enviada traz as regras; sem mudança de corpo além do texto).
- **Integração Java** (`ReceiptImportIntegrationTest`, IA simulada): IA devolvendo exatamente "Pack de refrigerante" chega "Refrigerante" (C2); peito e asa de frango com IA vazia viram `genericName = "Frango"`; IA devolvendo "Asinha de frango" chega "Frango"; "Caldo de frango" com IA devolvendo "Frango" é descartada; item ligado tem `genericName = null`; sem chave o rascunho segue completo.
- **Unitários frontend:** leitura do rascunho com e sem `genericName` e `genericCategory` (ausente vale `null`; tamanho e tipo inválidos recusados); `receiptItemTotalInput` (casas, vírgula, valores inválidos).
- **Playwright com mocks** (360 px), `frontend/tests/receipt-generic-names.spec.ts`: cortes de frango numa nota viram um produto "Frango" com quantidades e preços próprios; produto "Frango" existente liga os itens; item em unidade com produto em quilo vem preenchido e confirma; nome editável; sem rolagem lateral. Ajuste dos specs da 037 e 080 que esperam nomes específicos.
- **Playwright com backend real:** sem mudança; sem chave de IA, a regra local aparece no rascunho.
