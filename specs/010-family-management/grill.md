# Grill: Feature 010 - Family Management

**Feature Branch**: `spec/010-family-management`

**Status**: Ready for Solutions

**Base da análise**: `spec.md`, AI Handbook, Project Constitution, Workflow, Product Vision, ADR-001, Architecture Vision e decisões das Features 003, 004 e 006.

## 1. Limites e Regras Já Documentados

As regras abaixo refletem os documentos existentes e a Spec 010 revisada; sua presença aqui não representa aprovação independente da Spec.

- **D1 - Critical**: A administração é limitada à família associada à conta autenticada. Membros não possuem conta própria nem recebem permissões.
- **D2 - Critical**: O nome da família e o nome do membro são os dados editáveis previstos. Nomes têm de 2 a 50 caracteres após remoção de espaços externos e podem se repetir.
- **D3 - Critical**: A Feature 004 permite múltiplos responsáveis. A Feature 010 inclui uma designação de principal opcional, única por família e restrita a membros responsáveis, sem alterar permissões.
- **D4 - Critical**: Substituir o principal preserva a responsabilidade do anterior; desmarcá-lo como responsável ou removê-lo elimina sua designação principal.
- **D5 - Critical**: Os fluxos existentes de criação e consulta de família e de adição, consulta, responsabilidade e remoção de membros devem continuar funcionando.
- **D6 - Important**: Convites, múltiplas famílias, exclusão de família, dados adicionais de perfil e funcionalidades de calendário não estão no escopo da Spec.
- **D7 - Critical**: A implementação futura deve seguir TDD e os quality gates aplicáveis; fluxos de interface exigem validação Playwright.

## 2. Questões Resolvidas

- **Q1 - Critical - Responsável principal**: A designação é opcional, limitada a um membro já responsável por família e não concede permissões. Outros membros podem continuar responsáveis. Resolvida na Spec, FR-005 e FR-006.
- **Q2 - Important - Famílias existentes**: Responsáveis podem existir sem principal; a introdução da feature não designa principal automaticamente. Resolvida na Spec, FR-015 e cenário 7 da User Story 3.
- **Q3 - Important - Edição de nome**: A edição preserva identidade, associação à família, estado de responsabilidade e eventual designação principal. Resolvida na Spec, FR-002.
- **Q4 - Critical - Resultado desconhecido**: A interface distingue sucesso confirmado, falha confirmada e resultado desconhecido. No último caso, informa a incerteza e consulta novamente o estado; se a consulta falhar, mantém a indicação de estado desconhecido. O estado consultado não comprova, por si só, o resultado da operação original. Resolvida na Spec, FR-011 e FR-012.
- **Q5 - Critical - Concorrência**: No máximo um principal pode existir e, quando existir, deve ser membro existente e responsável da própria família. Os invariantes valem também para operações concorrentes de seleção, remoção e alteração de responsabilidade. Resolvida na Spec, FR-006 e cenário 8 da User Story 3.

## 3. Dependências e Premissas

- **P1 - Critical**: A autenticação existente identifica a conta e a família atual. A autorização não decorre de um membro ser responsável ou principal.
- **P2 - Critical**: As Features 003 e 004 permitem nomes repetidos; a operação deve atingir a família ou o membro correto, não todos os registros com o mesmo nome.
- **P3 - Critical**: A Feature 004 já oferece alteração de responsabilidade e remoção. A evolução da administração deve preservar esses comportamentos e suas validações.
- **P4 - Important**: Famílias existentes podem não ter membros ou responsáveis; a interface deve distinguir esses estados da ausência de família e de falhas de consulta.
- **P5 - Important**: A Feature 006 fornece padrões de interface existentes, sem exigir novos módulos ou funções de negócio.

## 4. Riscos de Implementação e Aceitação

- **R1 - Critical**: Permitir que a seleção ou edição atravesse o limite da família pode expor ou alterar dados de terceiros.
- **R2 - Critical**: Tratar principal como papel de acesso ou exigir um único responsável contradiz as regras existentes.
- **R3 - Critical**: Concorrência entre seleção, desmarcação e remoção pode deixar principal duplicado, inexistente ou não responsável.
- **R4 - Critical**: Atualizar nome, responsabilidade ou designação sem preservar os demais dados pode alterar indevidamente um membro existente.
- **R5 - Important**: Membros de mesmo nome e com o mesmo estado de responsabilidade podem ser visualmente indistinguíveis, aumentando o risco de editar ou remover o membro errado.
- **R6 - Important**: Confundir falha confirmada com resposta perdida após persistência pode induzir uma pessoa a repetir uma ação ou acreditar que os dados não foram alterados.
- **R7 - Important**: Garantir isolamento apenas na interface, ou confirmar sucesso antes da persistência, deixa os requisitos de segurança e integridade sem proteção efetiva.
- **R8 - Important**: Introduzir data de nascimento, observações, convites ou exclusão de família ampliaria o escopo definido.

## 5. Itens para Solutions

- Definir o menor contrato de consulta e alteração que preserve os fluxos existentes, incluindo a atualização de responsabilidade da Feature 004.
- Definir como localizar a família autenticada e restringir as operações aos seus próprios dados, sem confiar na identificação de outra família fornecida pela pessoa cliente.
- Definir persistência e tratamento concorrente que mantenham as regras aprovadas para principal, inclusive nas operações já existentes de desmarcação e remoção.
- Definir a apresentação dos estados de edição, cancelamento, validação, família ausente, lista vazia e erro, de acordo com a Spec e a fundação visual.
- Tratar membros de nomes repetidos sem presumir unicidade nem introduzir dados pessoais adicionais; esclarecer como evitar associação da ação ao registro errado.
- Definir tratamento de falhas e confirmação de estado conforme a resolução de Q4, sem apresentar sucesso que não possa ser comprovado.
- Planejar testes de isolamento, preservação de dados, concorrência e fluxos existentes sem antecipar funcionalidades de outras features.

## Recommendation

**Ready for Solutions**

Q1 a Q5 foram resolvidas na Spec. Os mecanismos de implementação e os estados da interface permanecem para Solutions, sem ampliar o escopo.
