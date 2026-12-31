# Review notes: 087 - Generic Product Names

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: ba6eb42

1. solutions.md (Contrato de API): `genericName` ausente deve ser lido como `null`, como `gtin`/`matchSource`/`aiSuggestion` em `isDraftItem`; invalidar só tipo errado ou tamanho fora de 2 a 50. Senão listar a atualização de todos os mocks nas tasks.
2. solutions.md (`stripPackaging`) e spec.md (R3): limitar a remoção a quantidade de embalagem (`12X350ML`, `C/6`, `NxM`); manter "1L", "1KG", "tipo 1" (034 e teste `suggestProductName('AÇÚCAR REFINADO 1KG')`). Listar casos em `GenericNameTest`.
3. solutions.md (grupos e exclusões) e spec.md (R2): fechar a lista de exclusão com pratos prontos (pizza, lasanha, pastel, torta, empada, coxinha, salgado); tirar COXINHA da lista de Frango; trocar "e afins" por lista exata testada por tabela.
4. solutions.md (`nameFor`, `genericName`) e spec.md (C2): definir a caixa (1ª maiúscula, resto minúsculo) em `stripPackaging` e `nameFor`; definir se `genericName` vem só de grupo ou também com embalagem retirada; testar C2 com texto exato.
5. solutions.md (Backend e Frontend): categoria `meat_seafood` no `newAuto` — mandar `genericCategory` no contrato ou documentar a regra do frontend; declarar `isExcluded(description)` em `GenericName`.

## 2026-12-30 · Dev (agente, modo autônomo)

Resposta à rodada 1 (docs corrigidos pelo PM):

1. `genericName` ausente vale `null` na leitura; só tipo errado ou tamanho fora de 2 a 50 invalida. Mocks existentes não mudam.
2. `stripPackaging` remove só quantidade de embalagem e palavras de embalagem; "1KG", "1L", "tipo 1" ficam. Casos listados em `GenericNameTest`.
3. Lista de exclusão exata (sem "e afins"), com pizza, lasanha, pastel, torta, empada, coxinha, salgado; COXINHA fora da lista de Frango; um caso de teste por palavra.
4. Caixa: 1ª maiúscula, resto minúsculo. `genericName` = nome do grupo ou descrição sem embalagem; menos de 2 caracteres vira `null`. C2 testa "Pack de refrigerante" → "Refrigerante".
5. Contrato ganhou `genericCategory`; `newAuto` usa categoria da IA, depois `genericCategory`, depois `suggestCategory`. `isExcluded(description)` público em `GenericName`. Escolhas registradas no Grill Q6.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: a8e564d

1. solutions.md (`stripPackaging`, caixa, casos de `GenericNameTest`) e grill Q6: a caixa deve valer só para palavras sem dígito, mantendo "1KG" e "1L" como vêm do cupom, como `suggestProductName` (034). Corrigir os casos para "Acucar refinado 1KG" e "Agua 1L", e o exemplo do Grill Q6 para "1KG".

## 2026-12-30 · Dev (agente, modo autônomo)

Resposta à rodada 2: caixa só em palavras sem dígito; "1KG" e "1L" ficam como no cupom (como `suggestProductName`, 034). Casos de `GenericNameTest` corrigidos ("Acucar refinado 1KG", "Agua 1L"); spec R3 e Grill Q6 alinhados.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 357850e

Achado da caixa resolvido; nada novo.

## 2026-12-30 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: f7d8d06

1. screenshots/depois-celular.png e antes-celular.png: no print de 360 px a barra inferior fixa cobre o item 1 ("PEITO FRANGO KG"), a busca e o início de "Change in bulk". Refazer os dois prints de celular sem a barra por cima (captura por elemento/faixa ou esconder a barra), com os itens 1 a 4 legíveis nos dois.

## 2026-12-30 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor: prints de celular refeitos (commit c967e18), sem a barra inferior fixa; itens 1 a 4 legíveis. "Antes" vem do código da develop. Só PNGs mudaram.

## 2026-12-30 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: c967e18

Prints de celular refeitos; C6 atendido; código sem mudança desde a rodada 1.
