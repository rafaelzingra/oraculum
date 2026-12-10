# Solutions: Feature 001 - Local Development Environment

**Feature Branch**: `spec/001-local-development-environment`

**Status**: Draft

**Inputs**: `spec.md`, `grill.md` e Decisions 001-004 registradas no Grill.

## Objetivo

Definir a abordagem de desenvolvimento local que atende ao onboarding, à inicialização com um comando após a preparação da máquina e à validação da comunicação entre frontend, backend e PostgreSQL, sem incluir funcionalidades de produto ou infraestrutura remota.

## Decisões de Arquitetura

### 1. Ambiente local containerizado

- Docker Compose orquestrará exatamente três serviços: frontend, backend e PostgreSQL, conforme Decision 003.
- Cada serviço executará em seu próprio container e os serviços se comunicarão pela rede interna do Compose.
- O frontend e o backend executarão em modo de desenvolvimento. Os diretórios de código-fonte serão montados nos respectivos serviços para refletir alterações sem reconstruir as imagens a cada edição.
- O PostgreSQL não terá uma porta publicada no host por padrão; frontend e backend não precisam acessá-lo fora da rede do Compose.
- Não serão adicionados serviços auxiliares, ferramentas administrativas de banco ou dependências de nuvem nesta feature.

### 2. Plataforma e pré-requisitos

- **Plataforma oficialmente suportada**: Windows 11 de 64 bits. Linux e macOS permanecem fora do escopo, conforme Decision 001.
- **Pré-requisitos instalados no host**: Git for Windows, Docker Desktop para Windows com backend WSL 2 e Docker Compose V2, além de um navegador web atualizado.
- Node.js, Java e Maven não serão pré-requisitos instalados diretamente no host; as ferramentas de runtime e build serão fornecidas pelos ambientes dos respectivos serviços.
- As linhas de runtime serão Node.js 24 LTS para o frontend, Java 21 LTS para o backend e PostgreSQL 17 para o banco. As imagens e dependências deverão ser fixadas em versões explícitas e atualizadas por mudanças deliberadas no repositório, não por tags flutuantes.
- O backend usará Maven Wrapper versionado no repositório, evitando exigir uma instalação global de Maven.
- O primeiro build exige acesso à internet para obtenção das imagens e dependências. Contas externas e credenciais de nuvem não são necessárias.
- As instruções de instalação apontarão para as fontes oficiais: [Git for Windows](https://git-scm.com/download/win) e [Docker Desktop para Windows](https://docs.docker.com/desktop/setup/install/windows-install/).

### 3. Estrutura e configuração

- O repositório terá diretórios separados para `frontend/` e `backend/`, e um arquivo `compose.yaml` na raiz como ponto de configuração do ambiente local.
- A configuração local do banco será declarada para uso exclusivo no desenvolvimento e não conterá credenciais de produção.
- O estado do PostgreSQL será mantido em um volume nomeado do Docker. Parar e iniciar novamente os serviços preservará os dados locais; remover o volume será uma ação explícita de reset documentada no runbook.
- O frontend estará disponível em `http://localhost:5173` e o backend em `http://localhost:8080`. O PostgreSQL permanecerá acessível apenas aos serviços na rede do Compose.
- O frontend usará o proxy de desenvolvimento já oferecido pelo servidor Vite para encaminhar chamadas de API ao serviço backend. Isso mantém as chamadas do navegador na origem local do frontend e evita configurar CORS para este ambiente.
- O código-fonte de frontend e backend será disponibilizado aos respectivos containers por volumes de desenvolvimento montados a partir do checkout. Esses mounts de código são distintos do volume nomeado usado para persistir os dados do PostgreSQL.
- No frontend, o Vite detectará alterações nos arquivos montados e aplicará HMR no navegador. Alterações comuns de interface serão refletidas sem reiniciar o serviço ou executar novamente o Compose.
- No backend, o serviço de desenvolvimento observará alterações nas fontes Java, recompilará a aplicação e o Spring Boot DevTools reiniciará o contexto da aplicação ao detectar as classes atualizadas. Isso é um reinício automático da aplicação, não hot-swap de classes sem interrupção; o container continuará em execução.

### 4. Inicialização e encerramento

- A instalação e configuração inicial do Windows, Git for Windows, Docker Desktop e WSL 2 pertencem à etapa de preparação da máquina, não ao comando único, conforme Decision 002.
- Após cumprir os pré-requisitos e iniciar o Docker Desktop, a pessoa desenvolvedora executará, na raiz do repositório, `docker compose up --build`.
- O Compose construirá ou atualizará as imagens necessárias e iniciará os três serviços. O backend aguardará o PostgreSQL indicar disponibilidade antes de iniciar sua verificação de saúde.
- Alterações normais em arquivos de frontend ou backend serão refletidas pelos processos de desenvolvimento e mounts descritos acima; não será necessário executar novamente `docker compose up` após cada edição.
- Alterações na configuração do Compose, nas imagens base ou nos manifests de dependências exigirão reconstruir ou recriar os serviços afetados antes de serem refletidas.
- Para encerrar a execução, a pessoa poderá interromper o processo ativo e executar `docker compose down`. Esse encerramento não removerá o volume nomeado do banco.
- `docker compose down --volumes` será documentado somente como ação explícita para remover os dados locais e recriar o estado do banco; não será usado pelo fluxo normal de parada.

### 5. Health check e comunicação

- O backend exporá `GET /actuator/health` usando Spring Boot Actuator e o indicador de saúde de banco de dados do Spring Boot.
- O estado será saudável somente quando o processo backend estiver disponível, o PostgreSQL estiver disponível e o backend conseguir abrir uma conexão com o banco, conforme Decision 004.
- A resposta pública do health check apresentará o estado geral, sem expor detalhes de conexão ou credenciais.
- O health check não dependerá do frontend. A disponibilidade do frontend será observada separadamente ao acessar a interface.
- O frontend consultará o endpoint por meio do proxy local e apresentará o estado retornado pela API. Se não conseguir consultar a API, apresentará estado não confirmado/indisponível, nunca um estado saudável.
- A interface não calculará nem substituirá a condição de saúde definida pelo backend.

### 6. Documentação e onboarding

- Um runbook dedicado será mantido em `docs/local-development.md`, com link a partir do README principal.
- O runbook será a fonte de instrução para a primeira preparação no Windows: sistema suportado, pré-requisitos e versões mínimas, referências oficiais de instalação e verificação dos pré-requisitos.
- O runbook também descreverá a preparação do checkout, o comando único de inicialização, endereços locais, validação do frontend/backend/banco, parada normal, preservação e reset explícito dos dados locais, consulta de logs e troubleshooting básico.
- O troubleshooting cobrirá ao menos pré-requisito ausente ou incompatível, Docker Desktop/WSL 2 indisponível, porta local ocupada, falha ao obter imagens/dependências, PostgreSQL indisponível, backend incapaz de conectar ao PostgreSQL e frontend incapaz de consultar a API.
- Os requisitos de versão serão mantidos no runbook e alinhados às versões fixadas na configuração do repositório. A atualização de qualquer requisito deverá atualizar ambos na mesma mudança.

## Fluxo de Validação da Solução

1. Em Windows 11 de 64 bits com os pré-requisitos instalados, obter um checkout limpo do repositório.
2. Seguir o runbook e iniciar os serviços com o comando único indicado.
3. Confirmar que frontend, backend e PostgreSQL ficam disponíveis e que o endpoint de saúde só indica sucesso quando backend e conexão com PostgreSQL estão saudáveis.
4. Confirmar que o frontend apresenta o estado obtido da API e indica indisponibilidade quando a API não pode ser consultada.
5. Parar e iniciar novamente os serviços, confirmar que os dados locais do banco são preservados e consultar o runbook para o reset explícito.
6. Repetir o fluxo com uma segunda pessoa desenvolvedora seguindo exclusivamente as instruções do repositório.

## Decisões do Grill Atendidas

- **Decision 001**: Windows 11 de 64 bits é a plataforma suportada; Linux e macOS ficam fora do escopo.
- **Decision 002**: O comando único pressupõe que a preparação inicial e a instalação dos pré-requisitos já foram concluídas.
- **Decision 003**: Docker Compose orquestra frontend, backend e PostgreSQL.
- **Decision 004**: A saúde depende do backend, do PostgreSQL e da conexão entre ambos; o frontend somente consome e apresenta o estado retornado.
- **Q5-Q9, P1-P5, D2-D6, R4-R6, V4-V7 e DX2-DX6**: As pendências não críticas foram refinadas nesta solução nos limites necessários para onboarding, configuração local, persistência de dados, diagnóstico e validação reproduzível.

## Fora do Escopo

- Autenticação, autorização, JWT ou regras de negócio.
- AWS, Terraform, deploy remoto, CI/CD ou pipelines.
- Suporte oficial a Linux ou macOS nesta feature.
- Persistência de dados de produto ou configuração de um ambiente de produção.