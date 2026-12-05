# Grill: Feature 004 - Family Members Foundation

**Feature Branch**: `spec/004-family-members-foundation`

**Status**: Ready for Solutions

**Base da análise**: `spec.md`, governança atual em `docs/ai-handbook.md`, `docs/project-constitution.md`, `docs/architecture-vision.md` e `docs/product-vision.md`.

## Decisões Confirmadas

- **Decision 001 - Critical**: A Feature 004 gerencia apenas os membros da família criada pela Feature 003.
- **Decision 002 - Critical**: Somente o usuário autenticado associado à família pode adicionar, consultar, alterar responsabilidade ou remover seus membros.
- **Decision 003 - Critical**: Cada membro pertence à família atual nesta feature e não receberá conta autenticada.
- **Decision 004 - Critical**: Cada membro terá somente dados mínimos definidos pela fundação; a spec não cria perfis completos.
- **Decision 005 - Important**: Responsabilidade será uma propriedade mínima persistida do membro, não role, cargo ou autorização de acesso.
- **Decision 006 - Critical**: Não haverá convites, login individual de membro, troca de família ou múltiplas famílias nesta feature.
- **Decision 007 - Critical**: A remoção de membro será direta e removerá o registro da família atual sem remoção lógica ou histórico nesta fundação.
- **Decision 008 - Critical**: Operações concorrentes não podem criar duplicidade ambígua ou permitir acesso a membro de outra família.

## 1. Ambiguidades Identificadas

- **A1 - Critical - Resolved by Decision 001**: “Gerenciar membros da família” significa operar os membros da família atual somente.
- **A2 - Critical - Resolved by Decision 002**: Identidade do usuário vem do JWT existente da Feature 002.
- **A3 - Critical - Resolved by Decision 003**: O modelo não cria contas ou credenciais para membros.
- **A4 - Critical - Resolved by Decision 004**: Campos além do nome e da responsabilidade não foram definidos no roadmap e não entram nesta fundação.
- **A5 - Important - Resolved by Decision 005**: Responsável não representa role, perfil administrativo ou permissão.
- **A6 - Critical - Resolved by Decision 006**: Convites e autenticação individual ficam fora desta feature.
- **A7 - Important - Resolved by Decision 007**: A remoção será direta, sem soft delete ou histórico.
- **A8 - Important**: Limite mínimo e máximo do nome do membro precisa ser definido em Solutions.
- **A9 - Important**: A permissividade de nomes repetidos entre membros da mesma família precisa ser definida em Solutions.
- **A10 - Critical**: Quantos membros responsáveis podem existir simultaneamente precisa ser definido em Solutions.
- **A11 - Important**: Contrato HTTP concreto e estados públicos das operações precisam ser definidos em Solutions.
- **A12 - Important**: Representação relacional de `family_member` precisa ser definida em Solutions.

## 2. Perguntas e Status das Respostas

- **Q1 - Critical - Resolved by Decision 001**: O membro pertence a qual família? À família atual do usuário autenticado.
- **Q2 - Critical - Resolved by Decision 002**: Quem pode gerenciar membros? Somente o usuário associado à família atual.
- **Q3 - Critical - Resolved by Decision 003**: O membro possui conta ou login próprio? Não.
- **Q4 - Critical - Resolved by Decision 004**: Quais dados mínimos existem? Somente dados necessários à fundação de identificação e responsabilidade; campos adicionais ficam fora.
- **Q5 - Important - Resolved by Decision 005**: Responsável concede permissões? Não.
- **Q6 - Critical - Resolved by Decision 006**: Há convite ou múltiplas famílias? Não.
- **Q7 - Important - Resolved by Decision 007**: Remoção é lógica ou direta? Direta nesta fundação.
- **Q8 - Important**: Qual limite do nome do membro? Será resolvido em Solutions.
- **Q9 - Important**: Nomes podem se repetir na mesma família? Será resolvido em Solutions.
- **Q10 - Critical**: Quantos responsáveis existem simultaneamente? Será resolvido em Solutions.
- **Q11 - Important**: Qual contrato HTTP será usado? Será resolvido em Solutions.
- **Q12 - Important**: Como garantir isolamento entre famílias? Será resolvido em Solutions com identidade JWT e chave de família.

## 3. Premissas Ocultas

- **P1 - Critical**: O usuário possui família criada pela Feature 003 antes de gerenciar membros.
- **P2 - Critical**: A identidade JWT da Feature 002 fornece o usuário e permite localizar sua família.
- **P3 - Critical**: Um membro não é uma pessoa autenticada ou usuária da conta.
- **P4 - Important**: Dados mínimos podem ser ampliados somente em features futuras.
- **P5 - Important**: Interface mínima deve distinguir família inexistente, lista vazia, validação e falha temporária.
- **P6 - Important**: Nomes repetidos não devem impedir persistência se forem permitidos; unicidade técnica continua prevalecendo.

## 4. Dependências Não Explicitadas

- **D1 - Critical - Resolved by Feature 002**: JWT válido e identidade mínima do usuário autenticado.
- **D2 - Critical - Resolved by Feature 003**: Existência de família associada ao usuário.
- **D3 - Critical**: Modelo relacional que vincula membro à família sem criar conta.
- **D4 - Critical**: Restrição ou regra que impede operação sobre membro de outra família.
- **D5 - Important**: Contrato HTTP mínimo para adicionar, listar, atualizar responsabilidade e remover.
- **D6 - Important**: Validação pública do nome e da responsabilidade.
- **D7 - Important**: Resposta explícita para família sem membros e família inexistente.

## 5. Riscos de Implementação

- **R1 - Critical**: API pode aceitar identificador de família enviado pelo cliente e permitir operação fora da família atual.
- **R2 - Critical**: Falta de validação pelo banco pode permitir membro associado a família ou usuário incorreto.
- **R3 - Critical**: A responsabilidade pode ser modelada como role ou permissão indevidamente.
- **R4 - Important**: O nome pode ter regras divergentes entre frontend e backend.
- **R5 - Important**: Remover um membro pode excluir dados futuros associados a ele, por isso deve permanecer fora desta fundação.
- **R6 - Important**: Uma API pode expor identificadores ou dados internos além do necessário.

## 6. Itens Vagos ou Sujeitos a Interpretações Diferentes

- **V1 - Critical**: Dados mínimos do membro não estão enumerados na spec além de nome e responsabilidade.
- **V2 - Critical**: Quantidade de responsáveis não foi definida na spec.
- **V3 - Important**: Limite do nome do membro não foi definido.
- **V4 - Important**: Nomes repetidos não foram definidos.
- **V5 - Important**: Mensagens públicas para validação e família sem membros podem ser definidas em Solutions.
- **V6 - Critical**: “Gerenciar membros” não distingue explicitamente criação, leitura, alteração e remoção no roadmap, mas a spec define essas operações e precisa ser preservada.

## 7. Questões de Developer Experience

- **DX1 - Critical - Resolved**: Interface deve distinguir família inexistente, lista vazia e falha de validação.
- **DX2 - Critical - Resolved**: Operação de responsável deve ser clara sem introduzir conceitos de role ou permissão.
- **DX3 - Important**: Interface deve consumir somente o estado e identificadores públicos retornados pela API.
- **DX4 - Important**: Remoção deve exigir ação explícita do usuário.

## Itens Postergáveis para Solutions

- **Critical**: D3-D4 devem definir modelagem relacional e isolamento de operações por família.
- **Critical**: A10, Q10 e V2 devem definir o número de responsáveis.
- **Important**: A8-A9, Q8-Q9 e V3-V4 devem definir limite e repetição de nomes.
- **Important**: D5-D7, A11 e DX1-DX4 devem definir contrato HTTP, estados públicos e fluxo de interface.

## Recommendation

**Ready for Solutions**

O núcleo está definido: membros pertencem à família atual, não possuem conta, responsabilidade é apenas propriedade mínima, e operações são restritas ao usuário autenticado da família. Os itens restantes são dados mínimos do membro, limite do nome, nomes repetidos, quantidade de responsáveis e contrato HTTP, que devem ser resolvidos na fase de Solutions sem antecipar contas, convites ou roles.
