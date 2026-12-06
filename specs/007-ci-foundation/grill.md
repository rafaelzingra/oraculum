# Grill: Feature 007 - CI Foundation

**Feature Branch**: `spec/007-ci-foundation`

**Status**: Aguardando revisão

**Base da análise**: `spec.md`, AI Handbook, Project Constitution, Workflow, Product Vision, Architecture Vision, ADR-001 e validações existentes no repositório.

**Governança pendente**: A exceção proposta para documentação depende de atualização prévia dos documentos de governança de precedência superior. Esta revisão não autoriza implementar ou aceitar a exceção antes desse alinhamento.

## Decisões Confirmadas

- **Decision 001 - Critical**: A Feature 007 executa as validações e apresenta seus resultados; a Feature 008 trata checks obrigatórios, proteção de branches e bloqueios de merge.
- **Decision 002 - Critical**: Somente PR comprovadamente exclusivo de documentação reconhecida usa validações documentais reduzidas; PR misto, não documental ou de classificação incerta não usa validação reduzida.
- **Decision 003 - Critical**: Atualizações de `develop` têm execução distinta, com builds e testes de FR-002 e FR-003.
- **Decision 004 - Critical**: Falhas não são apresentadas como sucesso; validações ausentes, interrompidas ou não executadas também não são apresentadas como aprovadas.
- **Decision 005 - Critical**: Testes usam ambiente e dados isolados, sem dados de desenvolvimento ou produção nem contas pessoais reais para autenticação federada.
- **Decision 006 - Critical**: Cenários Playwright integrados existentes continuam usando serviços reais; simulações permanecem permitidas nos demais cenários conforme a Spec.
- **Decision 007 - Critical**: Deploy, provisionamento de infraestrutura e alteração das regras de negócio estão fora do escopo.
- **Decision 008 - Important**: Dependabot deve permanecer habilitado, mas não é uma validação executada em cada pull request.
- **Decision 009 - Critical**: Classificar toda a alteração da revisão, incluindo origem e destino de renomeações; reclassificar atualizações e não presumir documentação diante de falhas ou dados incompletos.

## FR-003.1 - Dependências dos cenários Playwright integrados

**Conclusão**: Manter o requisito inalterado.

O cenário existente de criação e gerenciamento de membros em `frontend/tests/family-members.spec.ts` utiliza o frontend e os fluxos reais de autenticação, família e membros. A configuração existente em `frontend/playwright.config.ts` inicia o frontend, enquanto `frontend/vite.config.ts` encaminha as chamadas ao backend; o ambiente atual também utiliza PostgreSQL.

Portanto, disponibilizar navegador e serviços necessários, prontos para o teste, e não substituir esse cenário integrado por simulações são requisitos reais para executar o teste existente na CI. O requisito define a capacidade necessária, sem prescrever como iniciar, conectar ou verificar esses recursos.

Essas escolhas de implementação pertencem à fase Solutions. O uso de simulações em outros cenários continua permitido conforme as premissas da Spec.

## 1. Ambiguidades e Perguntas

- **Q1 - Critical - Resolvida por Decision 001**: A CI deve bloquear merge? Não nesta feature: ela executa e publica os resultados; a configuração do bloqueio pertence à Feature 008.
- **Q2 - Critical - Resolvida por Decision 002 e Decision 003**: Pull requests e atualizações de `develop` são o mesmo contexto? Não. PRs não exclusivamente documentais executam todos os quality gates de PR; PRs exclusivamente documentais usam validações reduzidas; `develop` executa os builds e testes previstos na Spec.
- **Q3 - Critical - Resolvida por Decision 004**: Uma falha ou ausência pode aparecer como aprovação? Não. Uma falha de validação obrigatória executada também deve resultar em falha geral.
- **Q4 - Critical - Resolvida por Decision 006**: FR-003.1 é uma solução técnica antecipada? Não. É uma capacidade necessária para executar os cenários integrados existentes; o mecanismo fica para Solutions.
- **Q5 - Important - Para Solutions**: Como representar de forma identificável cada validação e o resultado geral, inclusive quando uma dependência impede outra etapa? A Spec define o comportamento, não o mecanismo.
- **Q6 - Critical - Verificação pendente**: Os recursos necessários aos gates estão disponíveis para este repositório privado e seus contextos de pull request? Uma limitação não dispensa um gate obrigatório nem permite reportá-lo como aprovado.
- **Q7 - Critical - Resolvida por Decision 009**: Como evitar que mudanças de código, renomeações ou falha na classificação recebam o fluxo documental? Somente uma classificação completa e inequívoca autoriza o conjunto reduzido.
- **Q8 - Critical - Pendente**: A governança de precedência superior ainda não prevê a exceção documental; seu alinhamento é pré-condição para implementação e aceitação.

## 2. Premissas e Dependências

- **P1 - Critical**: GitHub Actions é a plataforma de CI prevista pela arquitetura e ADR-001.
- **P2 - Critical**: A execução depende de acesso às ferramentas, dependências e recursos de segurança necessários. Disponibilidade ou permissões insuficientes devem ser identificadas, não presumidas.
- **P3 - Critical**: O cenário integrado de Family Members depende de navegador, frontend, backend e PostgreSQL de teste prontos e acessíveis.
- **P4 - Important**: Existem testes unitários e de integração no backend e cenários Playwright no frontend; sua execução na CI deve preservar os fluxos existentes.
- **P5 - Important**: O frontend possui script de lint com Oxlint; isso não comprova a existência do ESLint exigido pelo AI Handbook.
- **P6 - Important**: O `backend/pom.xml` não declara plugins de Checkstyle ou Spotless; a forma de disponibilizar esses gates deve ser avaliada em Solutions.

## 3. Riscos de Implementação

- **R1 - Critical**: Um gate indisponível, ignorado ou bloqueado por outra etapa pode parecer aprovado, contrariando FR-007 e FR-007.1.
- **R2 - Critical**: A falta de recursos ou permissões no repositório privado pode impedir a execução de uma validação obrigatória.
- **R3 - Critical**: Substituir o cenário Playwright integrado por simulações ou executá-lo antes da prontidão dos serviços reduziria a validação exigida.
- **R4 - Critical**: Dados persistentes de desenvolvimento ou produção, contas pessoais ou credenciais expostas em logs comprometeriam o isolamento.
- **R5 - Important**: O resultado de uma execução anterior pode ser confundido com o da revisão atual se a associação à revisão não estiver clara.
- **R6 - Important**: Uma falha inicial pode ocultar o estado de validações subsequentes se os resultados não distinguirem falha de não execução.
- **R7 - Important**: Confundir execução de validações com proteção de branches pode antecipar a Feature 008 ou omitir gates exigidos nesta feature.
- **R8 - Critical**: Uma lista incompleta, renomeação de código para documentação ou classificação desatualizada pode permitir validação reduzida para código.

## 4. Questões de Developer Experience

- **DX1 - Critical**: A pessoa desenvolvedora deve localizar o resultado de cada validação e identificar a revisão correspondente.
- **DX2 - Critical**: A pessoa revisora deve distinguir sucesso, falha, ausência, interrupção e não execução sem interpretar ausência de resultado como aprovação.
- **DX3 - Important**: Os diagnósticos disponíveis devem identificar a etapa afetada e a causa informada, sem divulgar credenciais.

## Itens para Solutions

- Definir a organização das execuções, a identificação dos resultados e o tratamento de dependências entre validações, preservando os estados exigidos.
- Definir a preparação e a prontidão dos serviços de teste e do navegador, sem alterar os cenários integrados reais.
- Avaliar a disponibilização de ESLint, Checkstyle e Spotless, e verificar recursos e permissões efetivamente disponíveis.
- Definir como manter o isolamento e validar autenticação federada sem contas pessoais reais ou exposição de credenciais.
- Tratar eventual indisponibilidade como impedimento explícito à conclusão dos gates, sem antecipar regras de bloqueio da Feature 008.
- Definir o reconhecimento conservador de documentação, tratamento de falhas e as validações documentais, preservando a execução completa em qualquer dúvida.

## Recommendation

**Aguardando revisão**

A Spec define o escopo e os resultados esperados. FR-003.1 permanece inalterado; a exceção documental depende do alinhamento de governança antes da implementação.
