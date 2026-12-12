# Instruções para agentes no Oraculum

Os documentos do repositório são a única fonte de verdade. Este arquivo não define regras próprias: ele aponta para os documentos oficiais. Em caso de divergência, vale o documento oficial.

## Ponto de entrada

Leia primeiro `docs/ai-handbook.md`. Ele define a precedência documental, a arquitetura oficial, as decisões oficiais, a estratégia de testes, os quality gates e o padrão de PR e commits.

Depois, leia apenas o necessário para a solicitação (`docs/context-policy.md`):

- `docs/project-constitution.md`
- `docs/workflow.md`: processo oficial e governança de branches (`spec/*` só documentação; `feat/*` para implementação).
- `docs/product-vision.md`: visão, módulos, roadmap oficial e status das features.
- `docs/architecture-vision.md` e `docs/adr/**`
- `docs/agents/**`: responsabilidades dos agentes.
- `specs/<feature-atual>/**`: somente os documentos da feature em trabalho e, quando necessário, os de features relacionadas.

## Lembretes

Resumo do que os documentos acima já determinam. Se algo aqui divergir deles, siga o documento oficial.

- Se a branch atual for `spec/*`, não gere implementação (`docs/workflow.md`).
- Testes automatizados são obrigatórios a partir da Feature 004; a ordem de criação dos testes (antes ou depois da implementação) não é critério de aceitação (`docs/ai-handbook.md`, Testing Strategy).
- O roadmap e o status das features ficam somente em `docs/product-vision.md`.

Antes de responder qualquer solicitação relacionada ao projeto:

1. Consulte primeiro os documentos oficiais.
2. Verifique aderência ao Product Vision.
3. Verifique aderência aos ADRs.
4. Evite feature creep.
5. Preserve consistência entre Product Vision, Spec, Grill, Solutions, Plan e Tasks.
6. Escolha sempre a solução mais simples compatível com os requisitos.
7. Não proponha funcionalidades fora da feature atual.
