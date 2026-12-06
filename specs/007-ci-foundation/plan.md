# Implementation Plan: CI Foundation

**Branch**: `spec/007-ci-foundation` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: [spec.md](spec.md), [grill.md](grill.md) e [solutions.md](solutions.md).

## Summary

Criar uma CI versionada no GitHub Actions que execute builds, testes e quality gates, com resultados e diagnósticos associados à revisão. A execução de PR inclui todos os gates obrigatórios; a atualização de `develop` executa builds e testes. A Feature 008 permanece responsável por checks obrigatórios e bloqueios de merge.

## Technical Context

- **Tecnologias**: React, TypeScript, Vite, Java 21, Spring Boot e PostgreSQL, conforme a arquitetura oficial. Node 24 é utilizado no Dockerfile atual do frontend.
- **Execução**: GitHub Actions em runner Linux, Maven Wrapper para o backend e npm com lockfile para o frontend.
- **Testes**: testes Java unitários e de integração existentes; Playwright com Chromium para os cenários existentes, inclusive o fluxo real de Family Members.
- **Armazenamento**: PostgreSQL temporário para testes; nenhum novo armazenamento de produto.
- **Análises**: ESLint, Checkstyle, Spotless, OWASP Dependency Check e GitHub CodeQL. Dependabot permanece habilitado como serviço independente.
- **Restrições**: sem deploy, proteção de branches, alteração de permissões globais, regras de negócio ou políticas de bloqueio da Feature 008. Sem credenciais pessoais ou dados de desenvolvimento e produção nos testes.
- **Pré-condições externas**: Actions está habilitado; consulta de 05/12/2026 informou Code Scanning não habilitado e alertas Dependabot desativados. Elegibilidade, ativação e permissões efetivas do CodeQL em repositório privado, inclusive para PRs de forks e Dependabot, devem ser confirmadas antes da implementação e da aceitação. Um administrador deve habilitar os alertas Dependabot e confirmar a configuração exigida. Não alterar assinatura, visibilidade ou permissões do repositório automaticamente.

## Constitution Check

- **Simplicidade e reutilização**: PASS no desenho. Reutilizar ferramentas, testes e configurações existentes; adicionar apenas os gates ausentes.
- **Arquitetura e segurança**: PASS no desenho. GitHub Actions segue ADR-001; autenticação, JWT e isolamento por Family não mudam.
- **Escopo do roadmap**: PASS no desenho. A 007 executa e publica validações; a 008 definirá os bloqueios de merge.
- **Governança**: PASS para o planejamento em `spec/*`. A implementação ocorrerá em `feat/*` depois da aprovação e merge dos artefatos da feature.
- **TDD e qualidade**: PASS como compromisso do plano; Red → Green → Refactor e todos os gates devem ser verificados durante a implementação.
- **Disponibilidade de CodeQL e Dependabot**: PENDENTE. A conclusão da feature depende da confirmação e habilitação efetiva; ausência não pode ser tratada como sucesso.

## Research Summary (Phase 0)

- O frontend já tem build, testes Playwright e Oxlint, mas não ESLint. Adicionar ESLint sem substituir nem remover o lint existente.
- O backend tem Maven Wrapper, testes existentes e não declara Checkstyle, Spotless ou OWASP Dependency Check. Disponibilizar as ferramentas e suas configurações versionadas.
- O proxy Vite atual usa o nome de serviço do Compose. Permitir configuração do destino para o runner e manter o destino atual como padrão, preservando o desenvolvimento local.
- A configuração Playwright inicia o frontend, mas o cenário integrado também exige backend e PostgreSQL. Providenciar esses serviços isoladamente e verificar prontidão antes da execução.
- CodeQL é obrigatório e não pode ser substituído por outra análise; o estado atual do GitHub não comprova sua elegibilidade para o repositório privado. A eventual indisponibilidade é impedimento, não exceção automática.
- Dependabot não é um check de PR; alertas estão desativados na consulta registrada. Não presumir que alertas, atualizações de segurança e atualizações de versão sejam equivalentes.

Alternativas rejeitadas: substituir ESLint por Oxlint, simular o cenário integrado, usar dados locais persistentes, apresentar validações ausentes como sucesso ou antecipar proteção de branches.

## Phase 1 Design

### Fluxo e Contrato de Resultados

- Configurar execução em PR aberto, atualizado ou reaberto, sem filtro por caminhos ou branch de destino, e execução distinta em `push` para `develop`. PRs apenas de documentação também executam todos os gates.
- Disponibilizar resultados identificáveis para frontend build, backend build, testes unitários, testes de integração, Playwright, ESLint, Checkstyle, Spotless, OWASP e CodeQL. PRs registram a revisão de origem e a revisão efetivamente testada quando distintas.
- Executar validações independentes mesmo se outra falhar. Se um pré-requisito impedir uma validação, identificar a falha e a validação não executada; logs e relatórios disponíveis devem informar a etapa e a causa sem expor segredos.
- Consolidar os resultados obrigatórios por evento: falha de qualquer validação executada implica falha geral; validação ausente ou não executada impede sucesso. Cancelamento permanece distinto de aprovação. Gates não exigidos em `develop` não contam como ausentes.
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
- **OWASP Dependency Check**: executar análise das dependências do backend e do frontend, disponibilizando relatórios separados. Configurar analisadores e acesso às bases de vulnerabilidades; comprovar que as análises cobrem as dependências esperadas. Falha de atualização, análise ou geração de relatório deve falhar o gate. A seleção de plugins, CLI e versões compatíveis será registrada nas tasks antes da implementação; não usar conta pessoal como requisito.
- **CodeQL**: após confirmar disponibilidade, configurar análise versionada de Java e JavaScript/TypeScript, com build do backend quando necessário e publicação dos resultados no Code Scanning. Usar permissões mínimas no workflow e verificar restrições de PRs; não executar código não confiável com privilégios elevados ou expor segredos.
- **Dependabot**: verificar estado com administrador e confirmar habilitação, independentemente dos workflows. Não criar aprovação substituta para a configuração ausente.
- Achados de segurança são publicados; critérios de bloqueio por severidade e aprovação de exceções pertencem à Feature 008. Falhas das próprias ferramentas nunca são ignoradas.

### Modelo e Interfaces

Não há novo modelo de dados persistente, endpoint ou contrato de negócio. Os resultados de CI têm evento, revisão, validação, estado e diagnóstico; seus estados devem distinguir sucesso, falha, não execução e cancelamento.

### Quickstart Validation

1. Confirmar disponibilidade de CodeQL e Dependabot com o administrador; registrar impedimentos sem declarar a feature concluída.
2. Executar localmente os builds, testes e verificações disponíveis com ambiente de teste isolado; verificar que o Compose existente continua funcional.
3. Em PR de aceitação, inclusive PR apenas de documentação, conferir todos os gates, revisão, logs e relatórios de frontend e backend.
4. Atualizar `develop` em ambiente autorizado e conferir builds, testes unitários, integração e todos os cenários Playwright.
5. Induzir falhas controladas em build, teste e análise; simular dependência indisponível e cancelamento. Verificar resultado geral, etapa afetada e ausência de aprovação indevida.
6. Confirmar que CodeQL publica resultados para as duas linguagens e que não há segredos ou dados reais em logs e relatórios.

## Project Structure

- `specs/007-ci-foundation/`: artefatos da feature; este plano incorpora pesquisa, modelo e roteiro de validação, sem criar arquivos adicionais fora do workflow oficial.
- `.github/workflows/`: workflows de CI e CodeQL a serem criados na implementação.
- `frontend/package.json`, lockfile e configuração ESLint: build e validação frontend.
- `frontend/vite.config.ts`, `frontend/playwright.config.ts` e `frontend/tests/`: conectividade e testes existentes.
- `backend/pom.xml` e `backend/src/test/`: configuração dos gates Java e testes existentes.
- Documentação operacional existente: atualizar apenas instruções diretamente afetadas.

## Implementation Sequence

1. Confirmar com administrador pré-condições CodeQL e Dependabot; documentar bloqueios se indisponíveis.
2. Na branch de implementação, escrever primeiro testes de comportamento aplicáveis à configuração e aos fluxos de CI; observar falha antes de implementar.
3. Preparar builds e separação verificável dos testes existentes, mantendo ambiente e contratos locais.
4. Preparar banco, backend, frontend e navegador isolados; executar Playwright integrado real e testes existentes.
5. Disponibilizar ESLint, Checkstyle, Spotless e OWASP, preservando Oxlint e publicando diagnósticos.
6. Configurar CodeQL e a execução dos gates por evento; consolidar estados sem sucesso aparente em falhas ou ausências.
7. Validar TDD, testes locais e execuções reais no GitHub, incluindo falhas controladas, PR documental e atualização de `develop`; refatorar mantendo resultados verdes.

## Constitution Re-check (Post-Design)

O desenho preserva arquitetura, escopo, isolamento, TDD e governança. A aceitação integral continua condicionada à disponibilidade efetiva dos serviços e à execução bem-sucedida dos gates obrigatórios.

## Complexity Tracking

Nenhuma violação arquitetural planejada. A execução distinta por evento e a consolidação de resultados são necessárias para distinguir validações obrigatórias, falhas e ausências.
