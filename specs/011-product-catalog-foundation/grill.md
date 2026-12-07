# Grill: Feature 011 - Product Catalog Foundation

**Feature Branch**: `spec/011-product-catalog-foundation`

**Status**: Ready for Solutions

**Base da análise**: `spec.md`, AI Handbook, Project Constitution, Workflow, Product Vision, ADR-001, Architecture Vision e fundações existentes de autenticação e família.

## 1. Limites e Regras Já Documentados

As regras abaixo refletem os documentos existentes e a Spec 011; sua presença aqui não representa aprovação independente das premissas da Spec.

- **D1 - Critical**: Produtos pertencem à família atual. Consulta e cadastro exigem autenticação e família associada; não podem expor ou alterar dados de outra família.
- **D2 - Critical**: A fundação contempla cadastro e consulta de produtos. Correção após cadastro, edição e exclusão estão intencionalmente fora do escopo.
- **D3 - Important**: A categoria é texto informado no produto, sem catálogo ou entidade própria. Agrupamento, normalização além da remoção de espaços externos, deduplicação e seleção de categorias existentes ficam fora do escopo.
- **D4 - Important**: As unidades previstas são unidade, grama, quilograma, mililitro e litro. Cadastro de unidades, conversões e tipos de embalagem ou agrupamento estão fora do escopo.
- **D5 - Critical**: Produtos com nome, categoria e unidade iguais podem coexistir como registros distintos. A consulta não presume unicidade nem deduplica registros; famílias diferentes não compartilham produtos.
- **D6 - Critical**: A interface distingue sucesso confirmado, rejeição confirmada e resultado desconhecido. Após resultado desconhecido, consulta o catálogo sem repetir automaticamente o cadastro nem inferir o resultado original.
- **D7 - Critical**: Lista de compras, mercados, compras, preços, estoque, OCR e integrações não fazem parte desta feature.
- **D8 - Critical**: A implementação futura deve seguir TDD e os quality gates aplicáveis; fluxos de interface exigem validação Playwright.

## 2. Questões Resolvidas

- **Q1 - Critical - Correção de cadastro**: A fundação permanece limitada a cadastro e consulta; correção após cadastro, edição e exclusão estão intencionalmente fora do escopo. Resolvida nas decisões de escopo da Spec.
- **Q2 - Important - Uso das categorias**: A categoria é texto informado no produto, sem catálogo ou entidade própria. Agrupamento, normalização além da remoção de espaços externos, deduplicação e seleção de categorias existentes não fazem parte da fundação. Resolvida nas decisões de escopo e FR-015 da Spec.
- **Q3 - Important - Unidades disponíveis**: A lista permanece restrita a unidade, grama, quilograma, mililitro e litro. Pacote, caixa, garrafa, lata e dúzia não fazem parte desta feature. Resolvida nas decisões de escopo e FR-003 da Spec.
- **Q4 - Important - Produtos idênticos**: É intencional permitir registros com mesmo nome, categoria e unidade; a consulta apresenta todos, sem presumir unicidade nem deduplicar. A apresentação de registros idênticos permanece para Solutions. Resolvida nas decisões de escopo, FR-005 e FR-006 da Spec.
- **Q5 - Important - Limites de texto**: Permanecem os limites de 2 a 50 caracteres para nome e categoria após a remoção dos espaços externos. Resolvida nas decisões de escopo e FR-002 da Spec.

## 3. Premissas e Dependências

- **P1 - Critical**: A autenticação existente identifica a conta e permite localizar a família atual. Dados enviados por uma pessoa cliente não podem substituir essa associação.
- **P2 - Critical**: Uma conta sem família pode usar o fluxo existente de criação de família, mas não pode cadastrar ou consultar produtos antes de possuí-la.
- **P3 - Important**: O conjunto inicial de unidades é uma escolha da Spec, não uma lista estabelecida pelo Product Vision.
- **P4 - Important**: A categoria informada no produto não pressupõe uma entidade compartilhada, catálogo global ou administração própria.
- **P5 - Important**: As Features 012 e posteriores não fazem parte da aceitação da Feature 011; nenhuma quantidade, preço ou relação com compra deve ser exigida para cadastrar um produto.
- **P6 - Important**: Uma consulta posterior mostra o estado observado naquele momento, mas não prova o resultado de um cadastro cuja resposta foi perdida.

## 4. Riscos de Implementação e Aceitação

- **R1 - Critical**: Confiar em uma família informada pela pessoa cliente pode permitir cadastro ou consulta fora da família autenticada.
- **R2 - Critical**: Confundir falha de consulta com catálogo vazio, ou resposta perdida com rejeição, pode levar a conclusões incorretas sobre os dados.
- **R3 - Important**: Como produtos idênticos são permitidos, consultar o catálogo após resultado desconhecido pode não esclarecer se o cadastro anterior criou um novo registro. A interface não deve apresentar a consulta como prova.
- **R4 - Important**: Sem edição ou exclusão, erros de cadastro e registros indesejados permanecem no catálogo enquanto essas operações estiverem fora do escopo.
- **R5 - Important**: Categorias digitadas com grafias diferentes podem representar a mesma intenção da pessoa usuária; agrupamento e normalização além da remoção de espaços externos estão fora do escopo.
- **R6 - Important**: Uma lista fixa de unidades pode impedir o cadastro de produtos normalmente identificados por embalagem, mesmo sem tratar quantidades.
- **R7 - Important**: Cadastros simultâneos ou respostas fora de ordem podem deixar a lista exibida desatualizada; impedir repetição automática após resultado desconhecido não resolve, por si só, a concorrência da interface.
- **R8 - Critical**: Exigir nome único ou compartilhar produtos entre famílias contrariaria a Spec e o boundary de segurança.
- **R9 - Important**: Antecipar lista de compras, estoque, preços ou administração de mercados ampliaria a feature além do roadmap.

## 5. Itens para Solutions

- Definir o fluxo mínimo de cadastro e consulta, inclusive família ausente, catálogo vazio, validação e falha de consulta, preservando a experiência existente.
- Definir como restringir operações à família autenticada e rejeitar tentativas de cadastro em outra família sem divulgar dados protegidos.
- Definir a representação e apresentação de categoria e unidade conforme as decisões revisadas, sem presumir cadastro separado nem conversões.
- Definir como preservar registros distintos e apresentar produtos repetidos de acordo com a decisão de Q4.
- Tratar confirmação, rejeição e resultado desconhecido sem repetição automática ou conclusão indevida a partir da consulta posterior.
- Tratar operações pendentes e respostas concorrentes para que a interface não apresente uma lista desatualizada como estado confirmado.
- Planejar testes de autenticação, isolamento, validação, duplicatas, persistência, falhas e concorrência, sem antecipar funcionalidades posteriores.

## Recommendation

**Ready for Solutions**

Q1 a Q5 foram resolvidas na Spec. Escolhas de implementação e apresentação permanecem para Solutions, sem ampliar o escopo.
