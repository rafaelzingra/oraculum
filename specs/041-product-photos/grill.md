# Grill: Feature 041 - Product Photos

**Feature Branch**: `spec/041-product-photos`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 041, Guardrails), `ProductService`/`ProductRepository`, `application.properties` e `compose.yaml` (chave da 037), ADR-002 e `CategorySelect.tsx`.

> **Provedor trocado para o Open Food Facts (2026-12-16).** Fotos reais das embalagens, sem chave, teto de 8 buscas por minuto, higiene/pet/limpeza nos projetos irmãos (Beauty, Pet Food, Products) e V15/V16. Onde este Grill diz Pexels ou Pixabay, vale o Open Food Facts. O contrato atual está no [Solutions](solutions.md) e na seção "Mudança de provedor" da [Spec](spec.md).
>
> **Provedor trocado para o Pixabay (2026-12-15).** O Pexels parou de emitir chaves. Onde este Grill (decisões D1, D2, D4, Q3, Q5, Q7 e K3) diz Pexels, vale o Pixabay; o teto passou a 90 buscas por minuto, com cache de 24 h por termo, e a miniatura escolhida é baixada e guardada (V12). O contrato atual está no [Solutions](solutions.md) e na seção "Mudança de provedor" da [Spec](spec.md).

## Perguntas obrigatórias

- **Dependências reais**: 019 (catálogo e categorias) e 037 (normalização, padrão de chave externa) concluídas. Implementável agora; não depende da 042.
- **Insumos externos (sem BLOQUEIO)**: só o Rafael pode criar a chave gratuita do Pexels (`PEXELS_API_KEY`) e colocá-la no `.env` local; em produção, no SSM Parameter Store pela 023. Sem ela a feature é implementada e testada com Pexels simulado, e tudo funciona com ícones (decisão do Product Vision); a validação real (foto de verdade, limite, crédito) fica como aceite do Rafael (T009).

## Limites Já Documentados

- **D1 - Critical**: Fonte só o Pexels; nada de IA para URL, código de barras, upload ou cópia da imagem (Product Vision).
- **D2 - Critical**: Só o nome do produto sai para o Pexels.
- **D3 - Important**: Lambda sem estado e sem processo em segundo plano garantido (ADR-002): nada de fila em memória nem thread de fundo.
- **D4 - Important**: Limite do Pexels: 200 por hora; 20.000 por mês.

## Questões Resolvidas

- **Q1 - Quando e como buscar (Lambda)**: Decidido no modo autônomo (2026-12-14), revisar: opção A, a criação só grava uma linha "pendente" em `product_photo`; a busca roda em lotes pequenos por um endpoint que o frontend chama ao abrir uma tela de produtos quando há pendentes (até 5 por chamada, sequenciais). A cota por hora é contada no banco. Alternativas: B) thread assíncrona após a criação (a Lambda congela depois da resposta e perde o trabalho); C) job agendado (EventBridge, serviço novo da 023, fora desta feature).
- **Q2 - Quando nunca refazer**: Decidido no modo autônomo (2026-12-14), revisar: opção A, só `PENDING` é buscado; "sem foto", "removida" e "escolhida" são finais. Refazer a busca de "sem foto" fica manual: a pessoa abre "Photo" e escolhe entre as opções. Alternativas: B) tentar de novo "sem foto" depois de N dias (volume e regra novos); C) refazer ao renomear (contraria a decisão do Rafael).
- **Q3 - Teto de buscas**: Decidido no modo autônomo (2026-12-14), revisar: opção A, 150 por hora (margem sobre 200), contadas na tabela `photo_search_attempt`, somando todas as tentativas (automáticas, opções pedidas e falhas); acima do teto o lote devolve 0 processados e o produto fica pendente. Alternativas: B) 200 exatos (sem margem para outras instâncias); C) contador só em memória (quebra na Lambda).
- **Q4 - Escolha qual resultado**: Decidido no modo autônomo (2026-12-14), revisar: opção A, o primeiro resultado da busca com `locale=pt-BR`, `per_page=8`, orientação quadrada (`orientation=square`). Alternativas: B) pontuar relevância por palavras (complexidade sem ganho); C) deixar tudo pendente para a pessoa escolher (volta ao trabalho manual).
- **Q5 - Tamanho e URL**: Decidido no modo autônomo (2026-12-14), revisar: opção A, guardar `src.small` do Pexels (miniatura ~130 px) e exibir a 40 px (80 px em telas de alta densidade pelo próprio tamanho). Alternativas: B) `tiny` (borra em tela densa); C) `medium` (peso maior sem ganho em miniatura).
- **Q6 - Segurança da escolha**: Decidido no modo autônomo (2026-12-14), revisar: opção A, `PUT` aceita só URL analisada (não prefixo de texto) com `https`, host exato `images.pexels.com` e links de crédito de `www.pexels.com`, sem userinfo e sem porta diferente de 443; qualquer outra vira 400. Alternativas: B) aceitar o id e rebuscar no Pexels (gasta cota); C) aceitar qualquer URL (abre imagem arbitrária nas telas).
- **Q7 - Crédito**: Decidido no modo autônomo (2026-12-14), revisar: opção A, um rodapé fixo "Photos: Pexels" (link para `https://www.pexels.com`) nas telas com fotos; o fotógrafo é guardado e mostrado no diálogo "Photo". Alternativas: B) crédito por miniatura (poluição visual); C) só numa página de créditos (não é "visível").
- **Q8 - Ícones**: Decidido no modo autônomo (2026-12-14), revisar: opção A, um emoji por categoria da 019, mapeado no frontend (sem dependência de ícones). Alternativas: B) biblioteca de ícones (dependência nova); C) imagens próprias (arte a produzir).
- **Q9 - Produtos existentes**: Decidido no modo autônomo (2026-12-14), revisar: opção A, a migration insere uma linha pendente para cada produto existente; a carga acontece pelo mesmo endpoint de lotes, respeitando o teto. Alternativas: B) script manual (passo fora do deploy); C) busca na leitura da lista (lenta e sem teto).

- **Q10 - Nova tentativa após erro**: Decidido no modo autônomo (2026-12-14), revisar: opção A, erro ou chave ausente mantém `PENDING`, conta como tentativa na cota e só é repetido após 5 minutos (`claimed_until`). Alternativas: B) repetir a cada `sync` (consome a cota com o Pexels fora do ar); C) marcar `NOT_FOUND` no erro (perde produtos por falha passageira); D) número máximo de tentativas por produto (coluna e regra novas sem ganho claro).

## Riscos

- **K1 - Important**: Foto genérica pode não combinar com o produto (ex.: "Doce de leite"). Mitigado: a pessoa troca ou remove. Aceito.
- **K2 - Important**: O endpoint de lotes é chamado pelo navegador; vários usuários ao mesmo tempo podem pegar o mesmo produto pendente. Tratado: o lote reserva as linhas com `FOR UPDATE SKIP LOCKED` numa transação curta que grava `claimed_until`; a reserva sobrevive à chamada de rede.
- **K3 - Minor**: Pexels pode mudar o formato da URL. Mitigado: imagem que falha cai para o ícone.

## Itens para Solutions

- Tabela, contrato dos endpoints, cliente atrás de interface, teto por hora e reserva do lote.
- Onde as quatro telas pegam `photoUrl`.

## Recommendation

**Ready for Solutions**

Q1 a Q10 decididas no modo autônomo para revisão do Rafael. Sem BLOQUEIO: a chave do Pexels só vem do Rafael, mas a implementação usa Pexels simulado e a validação real é o aceite T009, depois do merge (decisão do Rafael, 2026-12-14).
