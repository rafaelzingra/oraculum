# Grill: Feature 044 - Language Selection

**Feature Branch**: `spec/044-language-selection`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 044, Guardrails), `docs/ui-guidelines.md` (regra de idioma), `AuthController`, `UserRepository`, `App.tsx`, `Layouts.tsx`, `services/*.ts`, `BrazilianHolidays`, `SpecialDatesService`, `types/product.ts`, e as exceções e handlers dos controllers do backend.

## Perguntas obrigatórias

- **Dependências reais**: nenhuma pendente. Reaproveita `app_user` (migrations da 022), a 019 (categorias), a 029 (feriados e aniversários) e todas as telas existentes.
- **Insumos externos**: nenhum. Sem biblioteca, serviço ou credencial nova. Sem BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: Português é o padrão, inclusive no primeiro acesso e no login; a escolha é de cada pessoa (Product Vision).
- **D2 - Critical**: Não traduzir dados digitados ou importados nem o catálogo de receitas; sem outros idiomas, sem tradução automática, sem detecção pelo navegador (Product Vision).
- **D3 - Important**: Valores seguem em R$ nos dois idiomas; só datas, horas e separadores mudam.
- **D4 - Important**: Backend sem estado, schema só por migration versionada (022, ADR-002).
- **D5 - Important**: `docs/ui-guidelines.md` já exige que texto novo de tela entre nos dois idiomas depois da 044.

## Questões Resolvidas

- **Q1 - Onde guardar a escolha**: Decidido no modo autônomo (2026-12-15), revisar: opção A, coluna `language` (`pt` ou `en`, padrão `pt`) em `app_user`, lida em `GET /auth/me` e gravada por um endpoint novo; vale em qualquer aparelho. Alternativas: B) só `localStorage` (sem migration, mas a escolha não acompanha a pessoa em outro aparelho, contra "guardada para a pessoa").
- **Q2 - Onde fica o seletor**: Decidido no modo autônomo (2026-12-15), revisar: opção A, controle "PT | EN" no cabeçalho do app logado e também na tela de login. Antes do login a escolha vale só no aparelho (`localStorage`); depois do login o valor da conta prevalece quando a resposta o traz (a coluna nasce `pt`); sem `language` na resposta, vale o idioma local. Alternativas: B) só dentro do app (quem só lê inglês não consegue sair do login em português); C) página de configurações (tela nova, fora do escopo).
- **Q3 - Mensagens vindas do backend**: Decidido no modo autônomo (2026-12-15), revisar: opção A, o frontend envia `Accept-Language: pt` ou `en` em toda chamada à API e o backend escolhe o texto em pacotes de mensagens (`messages_pt`, `messages_en`); sem cabeçalho ou com outro valor, `pt`. Funciona antes do login e não lê o banco. Alternativas: B) códigos de erro traduzidos só no frontend (há mensagens sem `code`, como as de autenticação e família, e exigiria mudar todos os contratos); C) ler o idioma da conta em cada requisição (consulta extra e não serve ao login).
- **Q4 - Mecanismo no frontend**: Decidido no modo autônomo (2026-12-15), revisar: opção A, dicionários tipados `pt` e `en` com chaves iguais (o build falha se faltar chave), um provedor React e a função `t(chave, params)`; sem biblioteca nova. Alternativas: B) `react-i18next` (dependência nova sem necessidade para dois idiomas).
- **Q5 - Feriados e aniversários**: Decidido no modo autônomo (2026-12-15), revisar: opção A, o backend devolve o título no idioma da requisição (mesmo pacote de mensagens da Q3, incluindo "Aniversário de <nome>" e o nome do membro como digitado); o contrato não muda. Ao trocar o idioma a tela relê os meses carregados. Alternativas: B) campo `key` novo no contrato e tradução no frontend (muda a 029).
- **Q6 - Avisos já na tela ao trocar**: Decidido no modo autônomo (2026-12-15), revisar: opção A, a troca é imediata para todo texto fixo; avisos e mensagens de resultado já exibidos (texto pronto vindo de uma chamada anterior) são descartados, e erros de carregamento são recarregados. Formulários, filtros, seleção e rolagem são mantidos. Alternativas: B) guardar chave de mensagem em todo estado de aviso (reescreve todos os serviços para pouco ganho).
- **Q7 - Datas e números**: Decidido no modo autônomo (2026-12-15), revisar: opção A, `pt-BR` e `en-US` no `Intl`, em um único módulo de formatação (data, hora, mês, dia da semana, número e moeda); R$ nos dois idiomas, com separadores do idioma ("R$ 1.234,50" e "R$ 1,234.50"). Datas em campos `<input type="date">` seguem o navegador, sem controle do app. Alternativas: B) manter o formato de hoje, o que viola o resultado esperado.
- **Q8 - Testes existentes**: Decidido no modo autônomo (2026-12-15), revisar: opção A, os testes Playwright atuais verificam textos em inglês; um helper compartilhado grava `en` no `localStorage` antes de cada teste, mantendo-os válidos (os mocks de `/auth/me` sem `language` não sobrescrevem o idioma local), e testes novos cobrem o padrão `pt` e a troca. Alternativas: B) reescrever todas as expectativas para português (ruído grande, sem ganho).
- **Q9 - Idioma da sessão sem escolha**: Decidido no modo autônomo (2026-12-15), revisar: opção A, `<html lang>` acompanha o idioma ativo (hoje fixo em `en`). Alternativas: B) manter fixo (acessibilidade pior).

## Riscos

- **K1 - Important**: Muitos textos fixos espalhados (cerca de 4,4 mil linhas de componentes e serviços); ficar texto de fora é o risco principal. Mitigação: varredura por lint/teste de texto literal restante e telas dos dois idiomas no Playwright (Solutions, Validação).
- **K2 - Minor**: Nomes do catálogo padronizado de produtos e unidades (kg, un) seguem como estão: são dados, não texto de tela. Categorias da 019 são traduzidas.
- **K3 - Minor**: Mensagem de erro de lib de terceiros (Google, SEFAZ) nunca é repassada hoje; continua assim.

## Itens para Solutions

- Migration, endpoint de idioma e `GET /auth/me`.
- Resolução do idioma no backend e pacote de mensagens.
- Provedor, dicionários, formatação e seletor no frontend.
- Divisão por telas para a implementação.

## Recommendation

**Ready for Solutions**

Q1 a Q9 decididas no modo autônomo para revisão do Rafael. Sem BLOQUEIO.
