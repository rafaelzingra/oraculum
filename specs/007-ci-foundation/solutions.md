# Solutions: Feature 007 - CI Foundation

**Feature Branch**: `spec/007-ci-foundation`

**Status**: Draft

**Inputs**: `spec.md`, `grill.md`, AI Handbook, Product Vision e ADR-001.

## Objetivo

Disponibilizar no GitHub Actions uma CI versionada que execute os builds, testes e análises exigidos, apresente seus resultados por revisão e preserve o isolamento dos testes. A solução não configura condições de merge nem realiza deploy.

## Estado Atual e Pré-condições

O estado das ferramentas abaixo foi registrado durante a elaboração da solução; a implementação parcial posterior está registrada em [tasks.md](tasks.md).

**Revisão proposta**: A CI existente executa os gates completos também em PR documental. A implementação e aceitação da exceção documental dependem de alinhamento prévio da governança de precedência superior.

- Não há workflows versionados em `.github/workflows`.
- O frontend já possui build, Playwright e lint com Oxlint; ESLint ainda precisa ser disponibilizado.
- O backend ainda não configura Checkstyle ou Spotless.
- A configuração atual do frontend é orientada ao Compose. O cenário integrado de Family Members também precisa do backend e PostgreSQL acessíveis na CI.
- Consulta somente de leitura ao GitHub em 05/12/2026 confirmou Actions e alertas Dependabot habilitados.
- Os alertas Dependabot estão habilitados; confirmar com o administrador a configuração aplicável. Não se presume que alertas, atualizações de segurança e atualizações de versão sejam a mesma configuração. Dependabot não é um job por PR.
- Se Dependabot ou outra dependência obrigatória não puder ser disponibilizada, registrar o impedimento e não declarar a feature concluída nem a validação ausente aprovada. Não alterar visibilidade, assinatura, permissões do repositório ou proteção de branches como alternativa automática.

## Decisões de Arquitetura

### 1. Eventos e resultados

- Usar GitHub Actions com configuração versionada para iniciar CI em cada PR aberto, atualizado ou reaberto, sem filtros de evento por caminhos. PR comprovadamente exclusivo de documentação reconhecida executa as validações documentais; qualquer outro PR executa todos os gates.
- Classificar a lista completa de alterações entre a base e a revisão do PR por uma lista explícita de caminhos documentais não executáveis: arquivos Markdown em `docs/` e `specs/`, `README.md` na raiz, `frontend/README.md` e `backend/HELP.md`. Considerar os dois caminhos em renomeações ou movimentações. Arquivo fora da lista, mudança de tipo, link simbólico, submódulo, lista vazia ou incompleta e erro de classificação não autorizam o fluxo reduzido; executar o conjunto completo ou falhar explicitamente.
- Validar a integridade do diff documental com `git diff --check` e registrar classificação, revisão e resultado. Não apresentar builds ou testes dispensados como aprovados; identificá-los como não aplicáveis.
- Reclassificar a cada atualização do PR e evitar resultados de revisão anterior. Mudanças em workflow, scripts de CI, configuração, dependências ou código sempre exigem o conjunto completo, mesmo que acompanhadas de documentação.
- Uma execução distinta para atualizações de `develop` executa os builds e testes de FR-002 e FR-003. Os demais gates são obrigatórios em PR não exclusivamente documental.
- Apresentar resultados identificáveis para builds, testes e análises, associados ao evento e à revisão efetivamente validada. Quando houver revisão de integração distinta da revisão do PR, ambas devem ser identificáveis.
- Executar validações independentes mesmo se outra falhar. Para dependências reais, apresentar explicitamente a etapa que falhou e a validação impedida; nunca converter não execução, falha ou cancelamento em sucesso.
- Consolidar o resultado geral considerando as validações obrigatórias do evento e da classificação comprovada: só haverá sucesso se todas forem bem-sucedidas. Falha ou não execução obrigatória impede sucesso; cancelamento geral continua identificável como cancelado. Validações não aplicáveis não contam como ausentes, mas nunca são apresentadas como executadas.
- Logs e relatórios de diagnóstico identificam a etapa e a causa informada; relatórios disponíveis são publicados mesmo após falha, sem mascarar a conclusão original. Nenhum resultado configura, por si só, um check obrigatório de merge.

### 2. Builds e testes

- Preparar ambientes compatíveis com a arquitetura oficial e com as dependências versionadas do projeto, para builds reproduzíveis de frontend e backend.
- Executar e identificar testes unitários e de integração, cobrindo os testes existentes sem exclusões silenciosas. Build sem execução de testes não substitui esses resultados; uma categoria obrigatória sem testes executados não é apresentada como aprovada.
- Executar todos os cenários Playwright existentes, incluindo o cenário integrado real e os cenários que já usam simulações. Não substituir o cenário integrado por mocks nem executar apenas uma seleção parcial.

### 3. Ambiente isolado para testes

- Disponibilizar PostgreSQL isolado e efêmero por execução, com dados e credenciais exclusivos de teste; nunca conectar aos dados de desenvolvimento ou produção. Inicializar o esquema e verificar a prontidão do banco antes dos testes que dele dependem.
- Disponibilizar navegador, frontend e backend acessíveis e prontos antes dos cenários Playwright integrados. Garantir a comunicação entre frontend e backend no ambiente de CI; indisponibilidade impede a aprovação do cenário.
- Usar apenas valores de teste para JWT e banco. Os testes federados existentes usam respostas simuladas ou callbacks de teste; não exigir conta Google pessoal ou credenciais reais. Não imprimir segredos, cookies, tokens ou dados sensíveis nos logs e relatórios.
- A configuração existente de desenvolvimento e os contratos de autenticação, sessão e Family permanecem inalterados.

### 4. ESLint — P5

- Disponibilizar e configurar ESLint para o código React/TypeScript existente, com execução na CI e localmente. Manter o lint existente com Oxlint, sem apresentá-lo como substituto do gate ESLint.
- Escolher regras mínimas compatíveis com o código atual; corrigir violações necessárias sem alterar comportamento ou desabilitar a análise para obter sucesso aparente.

### 5. Checkstyle e Spotless — P6

- Disponibilizar e configurar Checkstyle e Spotless como validações identificáveis, cobrindo fontes Java de produção e teste. A CI verifica formatação, sem aplicar mudanças automaticamente.
- Utilizar regras e formatador compatíveis entre si e com o projeto, corrigindo apenas o necessário para adotar os gates. Violações ou falhas de configuração devem falhar a validação, não ser ignoradas.
- Critérios de bloqueio por severidade e aprovação de exceções permanecem na Feature 008.

### 6. Dependabot — Q6

- Dependabot é serviço contínuo independente do workflow: verificar alertas e configuração aplicável com o administrador e mantê-los habilitados.

## Validação da Solução

- Em PR exclusivamente documental, conferir classificação, validação documental e ausência dos builds, integração e Playwright. Em PRs de código e mistos, conferir todos os gates e a revisão correta.
- Testar mudança de documentação para código na atualização do PR, renomeações, exclusões, arquivos desconhecidos, lista incompleta e falha de classificação; nenhum desses cenários pode autorizar indevidamente a validação reduzida.
- Em atualização de `develop`, confirmar builds, testes unitários, integração e todos os cenários Playwright com resultados identificáveis.
- Introduzir falhas controladas em build, teste e análise; confirmar resultados por etapa, diagnóstico e falha geral. Simular dependência indisponível e execução cancelada, verificando que nenhuma validação ausente aparece aprovada.
- Conferir o estado de Dependabot. A indisponibilidade de qualquer pré-condição obrigatória impede a aceitação completa.
- Verificar isolamento do banco e ausência de credenciais pessoais ou de produção; confirmar que o cenário integrado usa os serviços reais e que o ambiente de desenvolvimento existente continua funcionando.
- Aplicar TDD às mudanças e validações automatizáveis da feature; validar os workflows efetivamente no GitHub, pois verificações locais não provam seus eventos e permissões.

## Detalhes para Fases Posteriores

O Plan e a implementação definirão versões de ferramentas compatíveis com a arquitetura, comandos, configuração de execução dos testes, plugins, endereços, preparação dos serviços e mecanismos específicos do GitHub Actions, respeitando as decisões e os resultados acima.

## Fora do Escopo

- Checks obrigatórios, proteção de branches, permissões globais e bloqueios de merge da Feature 008.
- Política de severidade, aprovação de exceções e remediação contínua de vulnerabilidades.
- Deploy, provisionamento de infraestrutura e alteração de regras de negócio.
- Mudança de visibilidade do repositório, contratação de produtos ou alteração automática de configurações administrativas.
