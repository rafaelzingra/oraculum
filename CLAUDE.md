# Oraculum

Leia primeiro `metodo/README.md`, que diz como trabalhar e aponta para o resto. Depois, só o que o pedido precisar. Os dados do projeto estão em `metodo.config.json` e em `docs/`.

Lembretes (se divergirem dos documentos, vale o documento):

- Em branch `spec/*`, não implemente.
- Roadmap e status das features ficam só em `docs/visao-do-produto.md`.
- Não edite `metodo/` para resolver algo deste projeto. Se uma regra do método precisar mudar, siga `metodo/atualizacao.md` e abra o PR no repositório modelo.

## Modo autônomo (opcional)

Desligado por padrão. Quando o Rafael pedir em texto, rode o comando e mostre a saída:

- "liga o modo autônomo": `node metodo/scripts/autonomo.mjs liga`
- "desliga o modo autônomo": `node metodo/scripts/autonomo.mjs desliga` e mostre o relatório, começando por "Precisa de você". "Desliga agora" usa `--agora`.
- "status do modo autônomo": `node metodo/scripts/autonomo.mjs status`

Sessão que já é o orquestrador ou um agente do modo autônomo ignora esta seção.
