# Implementation Plan: CI Foundation

**Branch**: `spec/007-ci-foundation` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Manter uma CI versionada no GitHub Actions com resultados e diagnósticos associados à revisão. PR comprovadamente exclusivo de documentação usa validações reduzidas; PR misto ou não documental executa todos os gates; a atualização de `develop` executa builds e testes. A Feature 008 permanece responsável por checks obrigatórios e bloqueios de merge.

## Technical Context

- **Tecnologias**: React, TypeScript, Vite, Java 21, Spring Boot e PostgreSQL, conforme a arquitetura oficial. Node 24 é utilizado no Dockerfile atual do frontend.
- **Execução**: GitHub Actions em runner Linux, Maven Wrapper para o backend e npm com lockfile para o frontend.
- **Testes**: testes Java unitários e de integração existentes; Playwright com Chromium para os cenários existentes, inclusive o fluxo real de Family Members.
- **Armazenamento**: PostgreSQL temporário para testes; nenhum novo armazenamento de produto.
- **Análises**: ESLint, Checkstyle e Spotless. Dependabot permanece habilitado como serviço independente.
- **Restrições**: sem deploy, proteção de branches, alteração de permissões globais, regras de negócio ou políticas de bloqueio da Feature 008. Sem credenciais pessoais ou dados de desenvolvimento e produção nos testes.
- **Pré-condições externas**: consulta de 05/12/2026 confirmou Actions e alertas Dependabot habilitados; confirmar com administrador a configuração aplicável do Dependabot. Não alterar assinatura, visibilidade ou permissões do repositório automaticamente.
- **Governança**: a exceção documental proposta depende de alinhamento prévio dos documentos de precedência superior; não implementar nem aceitar a revisão antes desse alinhamento.

## Constitution Check

- **Simplicidade e reutilização**: PASS no desenho. Reutilizar ferramentas, testes e configurações existentes; adicionar apenas os gates ausentes.
- **Arquitetura e segurança**: PASS no desenho. GitHub Actions segue ADR-001; autenticação, JWT e isolamento por Family não mudam.
- **Escopo do roadmap**: PASS no desenho. A 007 executa e publica validações; a 008 definirá os bloqueios de merge.
- **Governança**: PENDENTE para a exceção documental até o alinhamento dos documentos de precedência superior. A implementação ocorrerá em `feat/*` depois da aprovação e merge dos artefatos da feature.
- **TDD e qualidade**: PASS como compromisso do plano; Red → Green → Refactor e os gates aplicáveis devem ser verificados durante a implementação.
- **Disponibilidade de Dependabot**: PENDENTE. A conclusão da feature depende da confirmação da configuração aplicável e da habilitação efetiva; ausência não pode ser tratada como sucesso.

## Research Summary (Phase 0)

Este levantamento registra o estado anterior à implementação parcial; o progresso atual está em [tasks.md](tasks.md).

- O frontend já tem build, testes Playwright e Oxlint, mas não ESLint. Adicionar ESLint sem substituir nem remover o lint existente.
- O backend tem Maven Wrapper, testes existentes e não declara Checkstyle ou Spotless. Disponibilizar as ferramentas e suas configurações versionadas.
- O proxy Vite atual usa o nome de serviço do Compose. Permitir configuração do destino para o runner e manter o destino atual como padrão, preservando o desenvolvimento local.
- A configuração Playwright inicia o frontend, mas o cenário integrado também exige backend e PostgreSQL. Providenciar esses serviços isoladamente e verificar prontidão antes da execução.
- Dependabot não é um check de PR; alertas estão habilitados na consulta mais recente. Não presumir que alertas, atualizações de segurança e atualizações de versão sejam equivalentes.

Alternativas rejeitadas: substituir ESLint por Oxlint, simular o cenário integrado, usar dados locais persistentes, apresentar validações ausentes como sucesso ou antecipar proteção de branches.

## Phase 1 Design

### Fluxo e Contrato de Resultados

- Configurar execução em PR aberto, atualizado ou reaberto, sem filtro de evento por caminhos ou branch de destino, e execução distinta em `push` para `develop`.
- Classificar toda a alteração da revisão por lista explícita de caminhos documentais não executáveis; verificar origem e destino em renomeações e reclassificar cada atualização. Caminhos desconhecidos, mudanças de tipo, links simbólicos, submódulos, dados incompletos ou erro não autorizam validação reduzida.
- Para PR exclusivamente documental comprovado, executar verificação de integridade do diff com `git diff --check`, registrar classificação e revisão, e identificar os demais gates como não aplicáveis. Para qualquer outro PR, executar todos os gates.
- Disponibilizar resultados identificáveis para frontend build, backend build, testes unitários, testes de integração, Playwright, ESLint, Checkstyle e Spotless. PRs registram a revisão de origem e a revisão efetivamente testada quando distintas.
- Executar validações independentes mesmo se outra falhar. Se um pré-requisito impedir uma validação, identificar a falha e a validação não executada; logs e relatórios disponíveis devem informar a etapa e a causa sem expor segredos.
- Consolidar os resultados obrigatórios por evento e classificação comprovada: falha de qualquer validação obrigatória implica falha geral; validação obrigatória ausente ou não executada impede sucesso. Cancelamento permanece distinto de aprovação. Gates não aplicáveis não contam como ausentes nem são apresentados como executados.
- A implementação pode usar jobs separados e um agregador condicionado a coletar resultados mesmo após falhas. O agregador deve considerar explicitamente os resultados esperados para cada evento, inclusive `skipped` e `cancelled`; não usar `continue-on-error` para transformar falhas em aprovação. Nenhuma configuração torna esses checks obrigatórios para merge.

### Builds e Testes

- Instalar Node compatível com o projeto, Java 21 e dependências a partir do lockfile e Maven Wrapper. Executar `npm ci` e `npm run build` no frontend e o build Maven no backend, mantendo os resultados dos testes separados do build.
- Executar todas as classes de teste Java existentes, identificando unitários e integração. As classes de serviço existentes são unitárias; as classes de integração e o teste de contexto são integração. Definir seleção verificável e convenção para novos testes, detectando seleção vazia e testes não classificados; build com testes omitidos não substitui execução dos testes.
- Executar todos os cenários Playwright existentes com Chromium, inclusive simulações já existentes e o cenário integrado real. Não substituir o cenário integrado por simulações.

### Ambiente de Teste Isolado

- Para integração e Playwright, iniciar PostgreSQL efêmero por execução, com credenciais e dados de teste, inicialização do esquema existente e verificação de prontidão.
- Para Playwright, iniciar backend com variáveis de teste, aguardar saúde e disponibilizar frontend e navegador. Configurar o proxy Vite para alcançar o backend no runner, preservando o padrão atual do Compose. Confirmar comunicação antes do cenário integrado.
- Usar valores descartáveis para JWT e banco; não exigir conta Google nem credenciais reais. Não registrar tokens, cookies ou segredos. Simulações existentes do provedor externo continuam permitidas.

### Gates e Segurança

- **ESLint**: adicionar dependências e configuração versionadas para React/TypeScript, com execução local e em CI; preservar Oxlint. Aplicar regras mínimas compatíveis e não desabilitar análise para obter aprovação.
- **Checkstyle e Spotless**: integrar plugins e configurações versionadas ao Maven para fontes Java de produção e teste. Executar verificações separadas, sem aplicar formatação automaticamente na CI; corrigir somente o necessário e preservar comportamento.
- **Dependabot**: verificar estado com administrador e confirmar habilitação, independentemente dos workflows. Não criar aprovação substituta para a configuração ausente.
- Achados de segurança são publicados; critérios de bloqueio por severidade e aprovação de exceções pertencem à Feature 008. Falhas das próprias ferramentas nunca são ignoradas.

### Modelo e Interfaces

Não há novo modelo de dados persistente, endpoint ou contrato de negócio. Os resultados de CI têm evento, revisão, validação, estado e diagnóstico; seus estados devem distinguir sucesso, falha, não execução e cancelamento.

### Quickstart Validation

1. Registrar a disponibilidade de Dependabot; confirmar com o administrador as condições necessárias antes da aceitação, sem declarar a feature concluída enquanto houver impedimentos.
2. Executar localmente os builds, testes e verificações disponíveis com ambiente de teste isolado; verificar que o Compose existente continua funcional.
3. Em PR documental, conferir classificação e validação reduzida; em PR de código e PR misto, conferir todos os gates, revisão, logs e relatórios. Validar também atualização de escopo, renomeação, exclusão, caminho desconhecido e falhas ou dados incompletos de classificação.
4. Atualizar `develop` em ambiente autorizado e conferir builds, testes unitários, integração e todos os cenários Playwright.
5. Induzir falhas controladas em build, teste e análise; simular dependência indisponível e cancelamento. Verificar resultado geral, etapa afetada e ausência de aprovação indevida.
6. Confirmar que não há segredos ou dados reais em logs e relatórios.

## Project Structure

- `specs/007-ci-foundation/`: artefatos da feature; este plano incorpora pesquisa, modelo e roteiro de validação, sem criar arquivos adicionais fora do workflow oficial.
- `.github/workflows/`: workflow de CI.
- `frontend/package.json`, lockfile e configuração ESLint: build e validação frontend.
- `frontend/vite.config.ts`, `frontend/playwright.config.ts` e `frontend/tests/`: conectividade e testes existentes.
- `backend/pom.xml` e `backend/src/test/`: configuração dos gates Java e testes existentes.
- Documentação operacional existente: atualizar apenas instruções diretamente afetadas.

## Implementation Sequence

1. Registrar o estado de Dependabot e confirmar sua configuração aplicável.
2. Na branch de implementação, escrever primeiro testes de comportamento aplicáveis à configuração e aos fluxos de CI; observar falha antes de implementar.
3. Preparar builds e separação verificável dos testes existentes, mantendo ambiente e contratos locais.
4. Preparar banco, backend, frontend e navegador isolados; executar Playwright integrado real e testes existentes.
5. Disponibilizar ESLint, Checkstyle e Spotless, preservando Oxlint e publicando diagnósticos.
6. Após o alinhamento de governança, aplicar TDD à classificação e à execução dos gates por evento e escopo, consolidando estados sem sucesso aparente em falhas ou ausências.
7. Validar TDD, testes locais e execuções reais no GitHub, incluindo falhas controladas, PR documental e atualização de `develop`; refatorar mantendo resultados verdes.

## Constitution Re-check (Post-Design)

O desenho preserva arquitetura, escopo, isolamento e TDD. A conformidade de governança da exceção documental permanece pendente de alinhamento prévio; a aceitação integral também depende da disponibilidade dos serviços e dos gates aplicáveis.

## Complexity Tracking

Nenhuma violação arquitetural planejada. A execução distinta por evento e a consolidação de resultados são necessárias para distinguir validações obrigatórias, falhas e ausências.
