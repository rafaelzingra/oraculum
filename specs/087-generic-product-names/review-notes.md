# Review notes: 087 - Generic Product Names

Recados entre revisor e dev. Regras em `metodo/revisao.md`. Dê `git pull` antes de escrever.

## 2026-12-30 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: ba6eb42

1. solutions.md (Contrato de API): `genericName` ausente deve ser lido como `null`, como `gtin`/`matchSource`/`aiSuggestion` em `isDraftItem`; invalidar só tipo errado ou tamanho fora de 2 a 50. Senão listar a atualização de todos os mocks nas tasks.
2. solutions.md (`stripPackaging`) e spec.md (R3): limitar a remoção a quantidade de embalagem (`12X350ML`, `C/6`, `NxM`); manter "1L", "1KG", "tipo 1" (034 e teste `suggestProductName('AÇÚCAR REFINADO 1KG')`). Listar casos em `GenericNameTest`.
3. solutions.md (grupos e exclusões) e spec.md (R2): fechar a lista de exclusão com pratos prontos (pizza, lasanha, pastel, torta, empada, coxinha, salgado); tirar COXINHA da lista de Frango; trocar "e afins" por lista exata testada por tabela.
4. solutions.md (`nameFor`, `genericName`) e spec.md (C2): definir a caixa (1ª maiúscula, resto minúsculo) em `stripPackaging` e `nameFor`; definir se `genericName` vem só de grupo ou também com embalagem retirada; testar C2 com texto exato.
5. solutions.md (Backend e Frontend): categoria `meat_seafood` no `newAuto` — mandar `genericCategory` no contrato ou documentar a regra do frontend; declarar `isExcluded(description)` em `GenericName`.
