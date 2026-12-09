# Solutions: Feature 013 - Store Foundation

**Feature Branch**: `spec/013-store-foundation`

**Inputs**: `spec.md`, `grill.md` e questões Q1-Q6 resolvidas no Grill.

## Objetivo

Implementar cadastro e consulta dos estabelecimentos da família atual, respeitando o escopo e os resultados definidos na Spec.

## Decisões Técnicas

### Identidade, segurança e persistência

- Reutilizar JWT em cookie HttpOnly, a autenticação existente e a consulta de família pela conta autenticada. Não aceitar identificador de família ou usuário como proprietário fornecido pelo cliente.
- Adicionar `/families/me/stores` às rotas autenticadas de `backend/src/main/java/com/oraculum/backend/auth/SecurityConfig.java`; não autorizar caminhos adicionais inexistentes. Resolver a família no backend antes de consultar ou inserir e restringir os resultados à família resolvida.
- Criar tabela de estabelecimentos no PostgreSQL com UUID, referência obrigatória à família e nome obrigatório; manter chave estrangeira e limites de tamanho. Não criar unicidade para nome.
- Evoluir `backend/src/main/resources/schema.sql` de forma idempotente para bancos novos e existentes, sem alterar dados familiares. Uma inserção deve ser atômica e o sucesso somente pode ser retornado após confirmação da persistência.
- Validar nome no backend e na interface conforme FR-002 da Spec. Em ambas as camadas, remover somente nas extremidades os pontos `U+0009–U+000D`, `U+0020`, `U+0085`, `U+00A0`, `U+1680`, `U+2000–U+200A`, `U+2028`, `U+2029`, `U+202F`, `U+205F`, `U+3000` e `U+FEFF`, usando classe explícita equivalente; não usar funções de trim com conjunto diferente. Contar pontos de código no backend antes da inserção e na interface; o backend é a autoridade final.
- Usar PostgreSQL com codificação UTF-8 e validar esse pressuposto nos bancos de teste novo e existente; a restrição de tamanho em banco complementa a validação do backend.

### Contrato mínimo

- `POST /families/me/stores`: recebe apenas `{ "name": "..." }` e retorna `201` com `id` e `name` confirmados.
- `GET /families/me/stores`: retorna `id` e `name` de cada estabelecimento da família, inclusive homônimos; retorna lista vazia quando não houver registros.
- Rejeitar campos adicionais e parâmetros de consulta não previstos, inclusive identificadores de família ou usuário, sem divulgar dados externos. Reutilizar o formato reconhecível de rejeição `MUTATION_REJECTED` para validação e corpo inválido.
- Autenticação inválida e família ausente seguem os estados existentes; falhas inesperadas não são apresentadas como rejeições de negócio confirmadas nem expõem detalhes internos. Não criar rotas de edição ou exclusão.

### Interface e resultados

- Reutilizar layout, navegação e componentes existentes. Ativar o destino Markets e apresentar uma página própria, com formulário de nome, cancelamento e lista de estabelecimentos. Família e Shopping continuam em suas páginas; ao entrar em Markets, a página abre no topo.
- Exibir nome e UUID completo de cada registro como identificação estável, inclusive quando houver nomes iguais. Não acrescentar campos de endereço, compra ou histórico.
- Distinguir carregamento, consulta vazia, falha, autenticação expirada e ausência de família. Não apresentar falha como lista vazia.
- Reutilizar o tratamento de mutação existente, validando status `201`, identificador e nome normalizado antes de confirmar sucesso. Respostas perdidas, inválidas ou sem garantia de rejeição são resultado desconhecido.
- Após resultado desconhecido, informar incerteza e consultar novamente sem repetir a mutação. Mostrar o estado observado sem inferir o resultado; se a consulta falhar, indicar que permanece desconhecido e solicitar autenticação quando aplicável. Um novo envio manual é permitido com aviso de possível registro adicional.
- Impedir sobreposição de cadastro e consulta inicial ou de recuperação na mesma interface; evitar respostas antigas sobrescrevendo resultados posteriores. Não presumir que a consulta após resposta perdida prova que a operação anterior terminou.

### Validação

- Cobrir validação de Unicode e espaços externos em ambas as camadas com casos equivalentes, incluindo `U+0085`, `U+00A0`, `U+2007`, `U+202F`, `U+FEFF`, `U+3000` e caracteres suplementares; cobrir limites, duplicatas, identificação estável e rejeição de campos adicionais.
- Cobrir em testes de integração com PostgreSQL isolado banco novo e existente, autenticação, ausência de família, isolamento, persistência e falha sem registro parcial.
- Cobrir em Playwright cadastro, cancelamento, consulta, vazio, falha, nomes repetidos, resultado desconhecido, reconsulta, aviso de novo envio e autenticação expirada.
- Executar os quality gates aplicáveis do AI Handbook. A ordem de criação dos testes segue a estratégia adequada ao trabalho, sem requisito de TDD.

## Alternativas

- Cadastros separados de mercado e estabelecimento foram rejeitados: uma única entidade atende à Spec sem classificação antecipada.
- Deduplicação por nome foi rejeitada porque contraria FR-005 e não identifica estabelecimentos físicos.
- Criar um novo mecanismo de sessão ou serviço de cadastro genérico foi rejeitado em favor da reutilização das fundações existentes.

## Fora do Escopo

Edição, exclusão, endereço, localização, identificação fiscal, contatos, filiais, compras, preços, histórico e despensa permanecem fora desta feature.
