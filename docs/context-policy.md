# Context Optimization Policy

## Objective

Minimizar consumo de contexto e tokens durante o desenvolvimento do projeto Oraculum.

## Global Rules

### Rule 1 - Reuse Before Create

Antes de criar qualquer artefato novo, verificar se já existe algo equivalente no projeto.

Prioridade:

1. Reutilizar
2. Adaptar
3. Criar

---

### Rule 2 - Small Specifications

As especificações devem ser pequenas.

Cada spec deve representar apenas uma funcionalidade ou capacidade específica.

Evitar épicos extensos.

---

### Rule 3 - Single Responsibility

Cada agente atua só no seu papel, descrito em `docs/agents/README.md`.

---

### Rule 4 - Do Not Anticipate Features

Não implementar funcionalidades futuras.

Não criar abstrações para requisitos inexistentes.

Não adicionar complexidade preventiva.

---

### Rule 5 - Minimal Context Retrieval

Ao analisar o código:

- Ler apenas arquivos relevantes.
- Evitar analisar o projeto inteiro.
- Buscar o menor conjunto de arquivos necessário.
- Product Vision: ler só a seção da feature, os Guardrails e as decisões que ela cita, não o documento inteiro. Blocos de features concluídas ficam em `docs/product-vision-concluidas.md`; abrir só o bloco citado.
- Mocks e imagens de UI: ler só quando a feature tem tela nova.
- Testes: não repetir suítes ou perfis já cobertos por uma execução verde sem mudança de arquivo (exemplo: depois de `mvn test` completo verde, não rodar `-P unit-tests` e `-P integration-tests` de novo).

---

### Rule 6 - Incremental Changes

Preferir mudanças pequenas e incrementais.

Evitar refatorações massivas.

Evitar mudanças de arquitetura sem justificativa.

---

### Rule 7 - Preserve Existing Decisions

Respeitar decisões registradas em:

- Constitution
- ADRs
- Architecture documents
- Specs aprovadas

---

### Rule 8 - Simplicity First

Quando houver mais de uma solução válida:

Escolher a solução mais simples.

## Branch Governance

As regras de branch (`spec/*` só documentação, `feat/*` implementação) ficam em `docs/workflow.md`, Branch Strategy.
