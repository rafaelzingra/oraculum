# Grill: Feature 013 - Store Foundation

**Feature Branch**: `spec/013-store-foundation`

**Status**: Ready for Solutions

**Base da análise**: `spec.md`, AI Handbook, Project Constitution, Workflow, Product Vision, Architecture Vision e ADR-001.

## Questões Resolvidas

- **Q1 - Escopo do cadastro**: Mercados e outros estabelecimentos usam um único tipo de registro com nome; somente cadastro e consulta estão incluídos. Resolvida nas decisões de escopo e FR-001 e FR-012 da Spec.
- **Q2 - Identidade e nomes repetidos**: Cada registro tem identificação própria e estável; nomes iguais não são deduplicados. Resolvida por FR-005 da Spec.
- **Q3 - Validação do nome**: A Spec define limite, unidade e remoção de espaços externos, preservando espaços internos e capitalização. Resolvida pelas decisões de escopo e FR-002.
- **Q4 - Isolamento**: A família decorre da sessão autenticada e uma solicitação que informe família de destino é rejeitada. Resolvida por FR-006 e FR-007.
- **Q5 - Resultado desconhecido**: O cadastro não é repetido automaticamente; a interface consulta o estado e alerta sobre possível registro adicional em novo envio manual. Resolvida por FR-009 a FR-011 e FR-013.
- **Q6 - Consulta vazia ou indisponível**: A interface distingue cadastro vazio de falha. Resolvida por FR-008.

## Dependências

- Features 002 e 003 fornecem autenticação e família atual.
- Feature 006 fornece o layout e padrões visuais; Feature 011 fornece padrões existentes de cadastro e recuperação de resultado.
- Compras e histórico por mercado permanecem nas Features 014 e 016.

## Riscos

- **R1 - Critical**: Confiar em uma família informada pela pessoa cliente pode violar o boundary de família.
- **R2 - Critical**: Tratar resposta perdida ou inválida como falha confirmada pode induzir novo cadastro e duplicação não intencional.
- **R3 - Important**: Nomes repetidos e respostas tardias podem confundir o estado exibido se a identidade dos registros e a ordem das operações não forem preservadas.
- **R4 - Important**: Validação divergente de Unicode entre interface, backend e persistência pode rejeitar nomes válidos ou aceitar nomes inválidos.
- **R5 - Important**: Tratar falha de consulta como estado vazio pode induzir uma pessoa a repetir o cadastro.

## Itens para Solutions

- Definir o contrato mínimo, a persistência e o isolamento por família, reutilizando os mecanismos existentes.
- Definir validação equivalente para o nome, identificação estável e apresentação de homônimos.
- Definir confirmação de cadastro, recuperação de resultado desconhecido e prevenção de sobreposição de operações.
- Definir testes de isolamento, validação, nomes repetidos e resultados incertos, incluindo os fluxos de interface.

## Recommendation

**Ready for Solutions**

As decisões de produto permanecem na Spec; mecanismos técnicos e estratégia de validação pertencem às próximas etapas.
