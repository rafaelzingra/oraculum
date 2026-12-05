# Feature Specification: Local Development Environment

**Feature Branch**: `spec/001-local-development-environment`

**Created**: 2026-12-05

**Status**: Draft

**Input**: Criar uma fundação local que permita iniciar a aplicação com um comando e verificar a comunicação entre frontend, backend e banco de dados.

## Contexto

O Oraculum está iniciando sua fundação de projeto. Antes de implementar funcionalidades, as pessoas contribuidoras precisam de um ambiente local consistente e de uma forma simples de confirmar a comunicação entre os componentes. A arquitetura do projeto define React com Vite e TypeScript, Spring Boot e PostgreSQL.

## Objetivo

Permitir que uma pessoa desenvolvedora, com os pré-requisitos documentados, inicie a aplicação local com um comando e verifique se o frontend alcança o backend e se o backend alcança o PostgreSQL.

## Escopo

- Executar localmente o frontend React com Vite.
- Executar localmente o backend Spring Boot.
- Executar PostgreSQL em Docker.
- Usar Docker Compose para orquestrar os serviços necessários ao ambiente local.
- Disponibilizar um endpoint de health check da API cujo resultado reflita a disponibilidade do backend e do banco de dados.
- Fazer com que o frontend consuma o endpoint de health check e apresente o estado da conexão.
- Fornecer instruções concisas sobre pré-requisitos, inicialização, acesso local e encerramento do ambiente.

## Histórias de Usuário e Testes

### História de Usuário 1 - Iniciar o ambiente local (Prioridade: P1)

Como pessoa desenvolvedora, quero iniciar todo o ambiente local com um único comando documentado para começar a trabalhar sem iniciar cada serviço separadamente.

**Motivo da prioridade**: Uma inicialização local repetível é a base para todo o desenvolvimento subsequente.

**Teste independente**: A partir de um checkout limpo e com os pré-requisitos documentados disponíveis, executar o comando de inicialização documentado e verificar se frontend, backend e banco de dados ficam disponíveis localmente.

**Cenários de Aceitação**:

1. **Dado** um checkout limpo e os pré-requisitos instalados, **Quando** a pessoa desenvolvedora executar o comando de inicialização documentado, **Então** o frontend, o backend e o PostgreSQL serão iniciados localmente.
2. **Dado** que o ambiente foi iniciado, **Quando** a pessoa desenvolvedora acessar os endereços locais documentados, **Então** o frontend e o backend estarão acessíveis.

### História de Usuário 2 - Verificar a disponibilidade do backend e do banco (Prioridade: P1)

Como pessoa desenvolvedora, quero consultar o endpoint de health check da API e verificar se o banco está acessível para confirmar a conexão entre backend e banco de dados.

**Motivo da prioridade**: O endpoint oferece uma verificação direta e repetível da conexão entre backend e PostgreSQL.

**Teste independente**: Iniciar o ambiente, consultar o endpoint de health check documentado e verificar se o estado retornado corresponde à disponibilidade do backend e do PostgreSQL.

**Cenários de Aceitação**:

1. **Dado** que o backend e o PostgreSQL estão disponíveis, **Quando** o endpoint de health check for consultado, **Então** ele informará que o ambiente está saudável.
2. **Dado** que o PostgreSQL está indisponível, **Quando** o endpoint de health check for consultado, **Então** ele não informará que o ambiente completo está saudável.

### História de Usuário 3 - Verificar a comunicação entre frontend e backend (Prioridade: P1)

Como pessoa desenvolvedora, quero que o frontend consuma o endpoint de health check e apresente seu estado para verificar a comunicação entre frontend e backend na aplicação em execução.

**Motivo da prioridade**: Isso valida o caminho de comunicação local completo sem introduzir comportamento de domínio.

**Teste independente**: Abrir o frontend local com os serviços em execução e verificar se ele apresenta o estado retornado pela API; tornar a API indisponível e verificar se o frontend deixa de indicar uma conexão saudável.

**Cenários de Aceitação**:

1. **Dado** que a API informa um ambiente saudável, **Quando** o frontend consultar o endpoint, **Então** o frontend apresentará o estado de conexão bem-sucedida.
2. **Dado** que a API não pode ser acessada ou informa um ambiente não saudável, **Quando** o frontend consultar o endpoint, **Então** o frontend apresentará um estado de conexão não saudável.

### História de Usuário 4 - Preparar o ambiente sem conhecimento prévio do projeto (Prioridade: P1)

Como pessoa desenvolvedora nova no Oraculum, quero preparar e executar o ambiente seguindo apenas as informações do repositório para começar a contribuir sem depender de orientação externa ou conhecimento prévio do projeto.

**Motivo da prioridade**: O ambiente local só é útil como fundação se uma nova pessoa conseguir prepará-lo e validá-lo de forma independente e reproduzível.

**Teste independente**: Uma pessoa sem conhecimento prévio do Oraculum parte de um checkout limpo, segue somente a documentação do repositório e verifica a disponibilidade da aplicação e a comunicação entre seus componentes.

**Cenários de Aceitação**:

1. **Dado** um checkout limpo e uma pessoa sem conhecimento prévio do Oraculum, **Quando** ela consultar as instruções de setup, **Então** encontrará os pré-requisitos, versões mínimas suportadas quando aplicável e instruções de instalação ou referências oficiais.
2. **Dado** que os pré-requisitos foram preparados, **Quando** a pessoa seguir o runbook local, **Então** conseguirá iniciar, validar e parar os serviços e consultar orientações básicas de troubleshooting usando somente informações do repositório.
3. **Dado** que outra pessoa desenvolvedora segue as mesmas instruções a partir de um checkout limpo, **Quando** concluir a validação, **Então** conseguirá reproduzir o ambiente local e observar os mesmos resultados de disponibilidade e comunicação.

### Casos de Borda

- Se o banco de dados não estiver disponível, o endpoint de health check não deve indicar que o ambiente completo está saudável.
- Se o frontend não conseguir acessar a API, deve indicar que não foi possível confirmar o estado do ambiente, sem exibir um estado saudável.

## Requisitos Funcionais

- **FR-001**: O ambiente local DEVE incluir um frontend React com Vite, um backend Spring Boot e PostgreSQL em execução no Docker.
- **FR-002**: O Docker Compose DEVE orquestrar os serviços necessários para executar o ambiente local.
- **FR-003**: Uma pessoa desenvolvedora DEVE conseguir iniciar todo o ambiente local com um comando documentado.
- **FR-004**: O backend DEVE disponibilizar um endpoint de health check que informe a disponibilidade do backend e a conectividade com o PostgreSQL.
- **FR-005**: O frontend DEVE consumir o endpoint de health check e apresentar se a aplicação local está saudável ou indisponível.
- **FR-006**: A documentação de setup DEVE identificar os pré-requisitos necessários para desenvolver e suas versões mínimas suportadas quando aplicável, além de instruções de instalação ou referências oficiais.
- **FR-007**: As informações contidas no repositório DEVEM permitir que uma pessoa sem conhecimento prévio do Oraculum prepare o ambiente local sem depender de instruções externas ao projeto.
- **FR-008**: O runbook de desenvolvimento local DEVE descrever a preparação do ambiente, a inicialização, a validação, a parada dos serviços e troubleshooting básico.
- **FR-009**: A documentação DEVE permitir que diferentes pessoas desenvolvedoras reproduzam o ambiente local a partir de um checkout limpo e seguindo as mesmas instruções.

## Regras de Negócio

Não há regras de negócio nesta feature. Seu escopo limita-se à execução e validação técnica do ambiente local.

## Critérios de Aceitação

- **CA-001**: Em um checkout limpo, com os pré-requisitos documentados disponíveis, um único comando documentado inicia os serviços necessários localmente.
- **CA-002**: O PostgreSQL executa via Docker e é orquestrado junto aos demais serviços necessários por Docker Compose.
- **CA-003**: O endpoint de health check informa estado saudável somente quando o backend está disponível e consegue alcançar o PostgreSQL.
- **CA-004**: O frontend consome o endpoint da API e apresenta estados distintos para ambiente saudável e indisponível.
- **CA-005**: Uma pessoa sem conhecimento prévio do Oraculum consegue preparar o ambiente usando somente informações contidas no repositório.
- **CA-006**: O ambiente local pode ser iniciado e validado sem contas ou credenciais externas.
- **CA-007**: A documentação de setup identifica os pré-requisitos, versões mínimas suportadas quando aplicável e instruções de instalação ou referências oficiais.
- **CA-008**: O runbook documenta preparação, inicialização, validação, parada dos serviços e troubleshooting básico.
- **CA-009**: Uma segunda pessoa desenvolvedora reproduz o ambiente a partir de um checkout limpo e obtém os resultados de validação descritos na documentação.

## Requisitos Não Funcionais

- **RNF-001**: O ambiente DEVE iniciar de forma reproduzível a partir de um checkout limpo, seguindo os pré-requisitos documentados.
- **RNF-002**: A execução desta feature DEVE permanecer local e não exigir contas ou credenciais externas.
- **RNF-003**: O processo de preparação e execução DEVE ser reproduzível por diferentes pessoas desenvolvedoras que sigam as instruções mantidas no repositório.

## Critérios de Sucesso

- **SC-001**: Uma pessoa desenvolvedora consegue iniciar todos os componentes necessários do ambiente local com exatamente um comando documentado.
- **SC-002**: A verificação de disponibilidade informa estado saudável quando os serviços necessários estão disponíveis e não informa esse estado quando o banco de dados está indisponível.
- **SC-003**: A interface apresenta corretamente o estado disponível ou indisponível do ambiente, ou informa que não foi possível verificá-lo.
- **SC-004**: Uma pessoa sem conhecimento prévio do Oraculum consegue preparar, iniciar, validar e parar o ambiente seguindo somente as instruções disponíveis no repositório.
- **SC-005**: Uma segunda pessoa desenvolvedora consegue reproduzir o ambiente a partir de um checkout limpo seguindo a mesma documentação.

## Fora do Escopo

- Autenticação, autorização e JWT.
- Regras de negócio e funcionalidades para pessoas usuárias.
- AWS, Terraform, infraestrutura em nuvem ou deploy.
- CI/CD ou pipelines de automação.
- Funcionalidades além da indicação técnica do estado da aplicação.

## Premissas

- A pessoa desenvolvedora dispõe dos pré-requisitos locais que serão identificados na documentação de execução.
- A aplicação e o banco são usados somente no ambiente local nesta feature.
- Não é necessário persistir dados de domínio para validar a conectividade com PostgreSQL.