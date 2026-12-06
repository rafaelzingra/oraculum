# Implementation Plan: Frontend Design Foundation

**Branch**: `spec/006-frontend-design-foundation` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: `spec.md`, `grill.md`, `solutions.md` e Decisions 001-010 registradas no Grill.

## Summary

Aplicar uma fundação visual mínima ao frontend existente sem alterar APIs ou regras de negócio. Os fluxos de Authentication, Family e Family Members serão apresentados por dois layouts distintos: Layout Público para login e registro e Layout de Aplicação para telas autenticadas.

O plano prioriza componentes genéricos e reutilizáveis, navegação responsiva adaptada por largura e integração visual aos serviços existentes.

## Technical Context

**Language/Version**: React 19, TypeScript e Vite já existentes no frontend.

**Primary Dependencies**: React, React DOM e o sistema de build Vite; Playwright para cenários de interface.

**Storage**: Nenhum armazenamento novo nesta feature. Dados continuam fornecidos pelos serviços existentes.

**Testing**: Playwright para fluxos críticos existentes e testes de responsividade, teclado e estados visuais aplicáveis.

**Target Platform**: Navegadores desktop e móveis comuns consumindo o frontend React existente.

**Project Type**: Aplicação web frontend integrada aos serviços de autenticação, família e membros já existentes.

**Performance Goals**: Sem novos requisitos de throughput ou latência. O layout deve evitar deslocamento confuso e controlar estados visuais durante carregamento e mensagens.

**Constraints**:

- Somente React, TypeScript e Vite.
- Apenas Authentication, Family e Family Members são contemplados.
- Layout Público e Layout de Aplicação devem ser separados conceitualmente.
- Não implementar busca, notificações, abas ou módulos futuros.
- Não criar rotas, páginas placeholder ou itens de menu para módulos futuros.
- Não alterar backend, banco ou contratos HTTP.
- Usar componentes genéricos suficientes ao escopo atual.

**Scale/Scope**: Frontend existente com telas de autenticação, família e membros; uma fundação visual e navegação responsiva mínima.

## Constitution Check

*Gate avaliado contra `docs/ai-handbook.md`, `docs/context-policy.md`, `docs/project-constitution.md`, `docs/workflow.md`, `docs/architecture-vision.md` e `docs/adr/ADR-001-initial-architecture.md`.*

- **Simplicidade**: PASS. Apenas layouts, componentes e estilos necessários aos três fluxos existentes serão usados.
- **Reutilização**: PASS. Os componentes visuais reutilizarão os serviços e tipos já existentes.
- **Evitar funcionalidade futura**: PASS. Busca, notificações, abas, módulos futuros e novas APIs permanecem fora.
- **Arquitetura existente**: PASS. Não altera Java, Spring, PostgreSQL ou contratos de autenticação.
- **Acessibilidade**: PASS. Foco, rótulos, ordem de teclado e estados textuais são requisitos explícitos.
- **Responsividade**: PASS. Desktop usa navegação persistente; mobile usa drawer colapsável.
- **Fonte de verdade**: PASS. Spec, Grill e Solutions determinam o escopo.
- **Governança de branch**: PASS. Este planejamento permanece em branch `spec/*`.
- **Testes obrigatórios**: PASS. Playwright cobrirá os fluxos existentes e estados responsivos críticos.

## Research Summary (Phase 0)

Nenhuma decisão técnica aberta exige pesquisa externa. O contexto já foi resolvido pela Spec, Grill e Solutions.

- O Layout Público será usado por login e registro.
- O Layout de Aplicação será usado pelos fluxos autenticados.
- A sidebar persistente será adaptada para drawer em larguras pequenas.
- O cabeçalho autenticado não incluirá busca ou notificações nesta feature.
- Componentes específicos de módulos futuros não serão criados.
- O frontend reutilizará os serviços existentes de auth, federated auth, family e member.

Alternativas consideradas:

- Um único layout para todas as telas foi rejeitado por misturar navegação autenticada com login e registro.
- Implementar busca ou notificações foi rejeitado por estar fora do escopo atual.
- Criar páginas e menus para módulos futuros foi rejeitado por gerar navegação antecipada e feature creep.
- Criar componentes específicos por domínio foi rejeitado em favor de componentes genéricos reutilizáveis.

## Phase 1 Design

### Data Model

Não há novo modelo de dados persistido. A interface continuará utilizando:

- Estado de usuário autenticado já fornecido pelos serviços existentes.
- Estado de família já fornecido pelo serviço de família.
- Lista de membros já fornecida pelo serviço de membros.
- Estado responsável existente em cada membro.
- Estado de carregamento, sucesso, erro e vazio mantido pelo frontend.

Nenhum componente visual persistirá dados ou calculará autorização.

### Interface Contract

Não serão criados novos endpoints. Os componentes visuais continuarão consumindo:

- Operações existentes de autenticação local e Google.
- Operações existentes de consulta e criação de família.
- Operações existentes de consulta, criação, atualização de responsável e remoção de membros.

Contratos visuais mínimos:

- Layout Público aceita conteúdo de autenticação e estado público.
- Layout de Aplicação aceita contexto da página, identificação da sessão e área de conteúdo.
- Navegação responsiva aceita somente os contextos já implementados.
- Componente de botão aceita rótulo, ação e variante visual.
- Campo aceita rótulo, valor, mudança e estado inválido.
- Painel aceita título, conteúdo e estado.
- Mensagem aceita tipo visual e texto explícito.
- Estado vazio aceita título e orientação curta.
- Lista aceita itens e representação de estado vazio.
- Controle binário aceita estado atual e alteração.

### Quickstart Validation

1. Iniciar frontend e backend existentes.
2. Abrir login e confirmar o Layout Público em largura ampla.
3. Abrir registro e confirmar os mesmos padrões visuais sem sidebar autenticada.
4. Fazer login local ou Google existente e confirmar acesso ao Layout de Aplicação.
5. Confirmar que o menu contém somente contextos implementados.
6. Consultar, criar ou visualizar família usando o layout autenticado.
7. Consultar, adicionar, marcar responsável e remover membro usando componentes visuais consistentes.
8. Repetir os fluxos em largura móvel e confirmar drawer, conteúdo em coluna única e ações acessíveis.
9. Percorrer os principais fluxos apenas por teclado.
10. Confirmar estados vazios, carregamento, sucesso e erro por texto e padrão visual.
11. Executar build, lint e Playwright existentes.

## Project Structure

### Documentation (this feature)

```text
specs/006-frontend-design-foundation/
├── spec.md
├── grill.md
├── solutions.md
└── plan.md
```

### Source Code (repository root)

```text
frontend/
├── src/
│   ├── components/
│   ├── layout/
│   ├── services/
│   ├── styles/
│   ├── types/
│   ├── App.tsx
│   └── App.css
└── tests/
```

**Structure Decision**: O frontend existente será organizado apenas o necessário para layouts públicos e autenticados, componentes reutilizáveis e estilos globais. Não serão adicionados módulos de backend ou bancos de dados.

## Implementation Sequence

1. Estabelecer tokens visuais e estilos globais mínimos.
2. Criar componentes genéricos necessários aos três fluxos.
3. Criar Layout Público e Layout de Aplicação.
4. Adaptar autenticação ao Layout Público.
5. Adaptar família e membros ao Layout de Aplicação.
6. Implementar navegação responsiva com drawer em mobile.
7. Validar estados vazios, sucesso, erro e carregamento.
8. Executar validação visual básica, teclado, build, lint e Playwright.

## Constitution Re-check (Post-Design)

- **Simplicidade**: PASS.
- **Arquitetura existente**: PASS.
- **Escopo incremental**: PASS.
- **Acessibilidade**: PASS.
- **Responsividade**: PASS.
- **Testes**: PASS.
- **Governança**: PASS.

## Complexity Tracking

Não há violações da constituição que exijam justificativa. A separação em Layout Público e Layout de Aplicação, componentes genéricos e adaptação responsiva são necessárias para a fundação visual sem alterar contratos existentes.
