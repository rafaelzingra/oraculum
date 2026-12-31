# Fluxo de uma feature

```text
Visão do produto → Spec → Grill → Solutions → Plan → Tasks → Código → Revisão → PR → Merge
```

Toda feature nasce de um bloco no roadmap (`docs/visao-do-produto.md`). Se o pedido ainda não tem bloco, o primeiro passo é escrevê-lo e o dono aprovar.

## Quando o fluxo completo não é necessário

| Mudança | Caminho |
|---|---|
| Comportamento novo ou diferente para quem usa | Fluxo completo |
| Correção de defeito (o esperado já está escrito) | Branch `fix/`, teste que pega o defeito, PR |
| Documentação, dependência, CI, ajuste sem efeito para quem usa | Branch `docs/` ou `chore/`, PR |

Na dúvida entre defeito e comportamento novo, pergunte ao dono em uma linha.

### Defeito levado ao PM

O PM não corrige (`papeis.md`). Ele abre um PR `docs/` com um bloco e a linha ⬜ no roadmap, no mesmo formato e na mesma numeração das features. Em **Problema** vai o que acontece, onde e como repetir; em **Resultado esperado**, o certo. Depois do merge desse PR, o item está na fila: o modo autônomo o pega como qualquer feature, ou o dono pede ao Dev, que segue a tabela acima e conclui o item no roadmap no próprio PR.

## O bloco da feature no roadmap

Cinco campos, que a spec respeita:

- **Problema:** a situação real que incomoda.
- **Resultado esperado:** o que a pessoa consegue fazer no fim.
- **Fora de escopo:** o que não entra.
- **Depende de:** só features já concluídas ou anteriores na ordem. Se precisar de uma posterior, a ordem do roadmap muda antes.
- **Decisões tomadas:** escolhas do dono, que nenhum agente refaz. O que mudar o produto e não estiver aqui vira pergunta no Grill.

Se houver tela, também **Interface**, com o protótipo ou "sem protótipo".

A ordem dos blocos é a ordem do roadmap. Uma spec aprovada tem de poder ser implementada logo em seguida.

## Paradas para revisão

1. **Spec.**
2. **Grill.** O dono responde às perguntas de produto.
3. **Solutions, Plan e Tasks**, juntos, se o Grill fechou sem pendência. Com pendência, um de cada vez.
4. **Código.**

Em cada parada, o agente faz commit e push na branch da feature e informa só a branch e o commit. As correções seguem o mesmo caminho. As regras de revisão e dos recados estão em `revisao.md`.

## Branches

`branch_principal` e `branch_integracao` estão no `metodo.config.json` e podem ser a mesma. Se forem diferentes, a principal só recebe PR vindo da integração: é o lançamento para produção.

| Branch | Para quê |
|---|---|
| `spec/<id>-<nome>` | Só os documentos da feature. Nenhum código. |
| `feat/<id>-<nome>` | Código e testes. Sai da integração depois que a spec foi aprovada e mergeada. |
| `fix/`, `docs/`, `chore/` | Mudanças fora do fluxo de feature |

O `<id>` tem três dígitos, em sequência. O `<nome>` é o título do bloco em minúsculas, sem acento e com hífens.

Pediram código numa branch `spec/`? Explique que a spec precisa ser aprovada antes e ofereça criar a `feat/`. A exceção é o modo autônomo, que faz docs e código num PR só.

Antes de abrir o PR, traga a integração para a branch e rode os testes de novo. Outra feature pode ter entrado no meio.

Depois do merge, a branch é apagada. Nunca apague a principal nem a integração.

## Status

Fica só na tabela da visão do produto: ⬜ Planejada, 🚧 Em andamento, ✅ Concluída, ⛔ Cancelada, ♻️ Substituída. Ao concluir, a linha vira ✅ e o bloco vai para `docs/visao-concluidas.md`, no próprio PR da feature. O histórico não é reescrito: evolução entra como feature nova.
