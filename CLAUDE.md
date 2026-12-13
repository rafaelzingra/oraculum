# Oraculum

Leia primeiro `docs/ai-handbook.md` e siga `.github/copilot-instructions.md`: os documentos de `docs/` são a única fonte de verdade. Este arquivo só aponta para eles.

## Modo autônomo (opcional)

Desligado por padrão. Quando o Rafael pedir em texto, rode o comando correspondente e mostre a saída:

- "liga o modo autônomo" (ou `/autonomo-liga`): `node scripts/agents/modo.mjs liga`
- "desliga o modo autônomo" (ou `/autonomo-desliga`): `node scripts/agents/modo.mjs desliga` e mostre o relatório, começando por "Precisa de você". "Desliga agora" usa `--agora`.
- "status do modo autônomo" (ou `/autonomo-status`): `node scripts/agents/modo.mjs status`

Regras do modo em `docs/workflow.md`, seção "Modo autônomo (opcional)". Uma sessão que já é o orquestrador ou um agente do modo autônomo ignora esta seção.
