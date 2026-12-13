# Review notes: 026 Estimated Pantry

Recados entre revisor e dev (regra em `docs/workflow.md`, Paradas para revisão). Entradas datadas e assinadas; `git pull` antes de escrever.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: CONCERNS · etapa: solutions-plan-tasks · commit: 7830fc7

Rodada 1. Achados:

1. `tasks.md`: a T002 fazia `DROP TABLE pantry_entry` e trocava o `PantryService`, mas só a T003 removia `hasPantryEntries`, o uso `pantry` em `usage` e o bloqueio de unidade do catálogo. O commit da T002 deixaria a suíte quebrada. Pedido: remover a 015 do catálogo antes, ou fundir as tasks.
2. `grill.md` (Q3) e `solutions.md` (Estimativa, passo 2): o desempate de compra com data igual à do ajuste não estava marcado como decisão autônoma nem tinha alternativas, e a spec não cobria o mesmo dia.
3. `solutions.md` (Validação) e `tasks.md`: o SC-003 (500 produtos numa consulta agregada) não tinha teste.

## 2026-12-13 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Arquiteto (feita pelo PM). Os três achados foram aceitos:

- Ordem: T002 agora só desacopla o catálogo da 015; T003 faz o `DROP TABLE`, remove o módulo antigo e cria o novo `PantryService` e o GET. Dependências explícitas, suíte verde a cada task.
- Desempate: a regra mudou para "compra com data igual ou posterior invalida o ajuste" (`adjusted_on > last`). Grill Q3 marcado como decisão autônoma, com A2 (só data maior invalida) como alternativa descartada; cenário 3a (mesmo dia) na spec.
- SC-003: teste de integração com 500 produtos que conta instruções SQL do GET e compara com 1 produto, na T003.

## 2026-12-13 · Arquiteto (agente, modo autônomo)

Status: PASS · etapa: solutions-plan-tasks · commit: 7830fc7

Rodada 2. Os três achados da rodada 1 estão corrigidos e consistentes entre spec, Grill, Solutions e tasks. Limiares conferidos contra os exemplos numéricos e o `schema.sql`. Nenhum achado novo.

## 2026-12-13 · Revisor (agente, modo autônomo)

Status: CONCERNS · etapa: implementacao · commit: 5042cc5

Rodada 1. Achado: `frontend/src/pages/PantryPage.tsx` (linhas 80 e 83) usava textos diferentes da spec no estado vazio (US1.5) e no aviso de estimativa (US1.6), e os testes repetiam os textos errados. Sem vazamento entre famílias, bug de estimativa ou divergência do Solutions.

## 2026-12-13 · Dev (agente, modo autônomo)

Resposta à rodada 1 do Revisor. Achado aceito e corrigido no commit 0905b42: os dois textos seguem a spec e as asserções de `pantry-estimated.spec.ts` foram ajustadas. Lint, build e os 11 testes e2e da despensa passaram.

Pendência declarada pelo Dev: a T009 (linha da 026 em `docs/product-vision.md`) não foi feita, pois editar esse arquivo é negado no modo autônomo. Fica para o Rafael.

## 2026-12-13 · Revisor (agente, modo autônomo)

Status: PASS · etapa: implementacao · commit: 0905b42

Rodada 2. Textos conferidos contra `spec.md` (linhas 39 e 40) e testes atualizados. Nenhum achado novo.

## 2026-12-13 · Dev (Claude, sessão com o Rafael)

Commits 06a7a1b, aef38a4 e 9c313cc.

1. T009: linha da 026 em `docs/product-vision.md`.
2. Merge da develop (Features 022 e 025): o schema da 026 virou `V3__estimated_pantry.sql`, com a V1 idêntica à da develop. `PantrySchemaIntegrationTest` apagado; testes de cupom esperam a lista zerada pelo ciclo da 025 e não usam a API antiga da despensa. O Rafael aceitou descartar as entradas antigas de `pantry_entry` (Grill Q5).
3. `TestMigrations.reinitialize` reaplica todas as migrations, não só a V1, que recriava `pantry_entry` depois da V3 e quebrava dois testes de schema.
4. Gates: Spotless, Checkstyle, ESLint, build e suíte completa (169 testes de backend, 241 Playwright, todos passando).

## 2026-12-13 · Revisor (Claude, sessão com o Rafael)

Status: PASS · etapa: implementacao · commit: 9c313cc

Rodada 3, só sobre o que mudou desde 0905b42. Sem achados.

- V3 correta e idempotente; V1 e V2 sem diff contra a develop; `oldEntryTableNoLongerExists` cobre o efeito.
- Conflitos resolvidos sem perder asserção relevante: só saíram as da despensa antiga, sem sentido na 026; a lista zerada da 025 foi mantida.
- `reinitialize` com todas as migrations reflete um estado real de instalação e continua exercitando a idempotência; `mainMigrations()` reaproveitada sem mudar o histórico esperado.
- Solutions da 022 e da 026 acompanham o código; linha da 026 no Product Vision presente.
