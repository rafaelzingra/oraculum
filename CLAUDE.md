# Oraculum

Leia primeiro `docs/ai-handbook.md`: os documentos de `docs/` são a única fonte de verdade e este arquivo só aponta para eles. Depois, leia só o necessário para o pedido (`docs/context-policy.md`, Rule 5).

Lembretes (se divergirem dos documentos, vale o documento):

- Em branch `spec/*`, não implemente (`docs/workflow.md`).
- Roadmap e status das features ficam só em `docs/product-vision.md`.

## Modo autônomo (opcional)

Desligado por padrão. Quando o Rafael pedir em texto, rode o comando correspondente e mostre a saída:

- "liga o modo autônomo" (ou `/autonomo-liga`): `node scripts/agents/modo.mjs liga`
- "desliga o modo autônomo" (ou `/autonomo-desliga`): `node scripts/agents/modo.mjs desliga` e mostre o relatório, começando por "Precisa de você". "Desliga agora" usa `--agora`.
- "status do modo autônomo" (ou `/autonomo-status`): `node scripts/agents/modo.mjs status`

Regras do modo em `docs/workflow.md`, seção "Modo autônomo (opcional)". Uma sessão que já é o orquestrador ou um agente do modo autônomo ignora esta seção.
