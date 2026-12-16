# Grill: Feature 045 - Header Cleanup

**Feature Branch**: `spec/045-header-cleanup`

**Status**: Ready for Solutions

**Base da análise**: Product Vision (Feature 045, Guardrails), `docs/ui-guidelines.md`, `Layouts.tsx`, `App.tsx`, `services/auth.ts`, `AuthController`, `PurchaseList.tsx`, `App.css` e as chaves `nav.*` dos dicionários da 044.

## Perguntas obrigatórias

- **Dependências reais**: nenhuma pendente. 020 (compras), 031 (Dashboard) e 044 (dicionários) estão concluídas.
- **Insumos externos**: nenhum. Sem credencial, serviço ou biblioteca. Sem BLOQUEIO.

## Limites Já Documentados

- **D1 - Critical**: sem tela de configurações; preferências ficam no cabeçalho ou no menu do avatar (Product Vision).
- **D2 - Critical**: "Sair" substitui "Expire cookie"; compras começam recolhidas (Product Vision).
- **D3 - Important**: sem foto enviada, troca de conta, sino (047) nem tema (046).
- **D4 - Important**: texto novo entra nos dois idiomas (044).

## Questões Resolvidas

- **Q1 - Avatar com foto ou iniciais**: Decidido no modo autônomo (2026-12-15), revisar: opção A, iniciais (primeira letra do e-mail, maiúscula) sobre fundo da cor da marca. O app não guarda a foto da conta Google; trazê-la exigiria coluna, migration, nova dependência do login federado e tratamento de foto sumida. Alternativas: B) foto do Google quando houver, iniciais senão (mudança de backend e de privacidade, sem ganho real para a família).
- **Q2 - Conteúdo do menu do avatar**: Decidido no modo autônomo (2026-12-15), revisar: opção A, o e-mail (a conta não tem nome) e "Sair". Alternativas: B) pedir nome no cadastro (muda o modelo de conta, fora de escopo).
- **Q3 - Destino do logo sem família**: Decidido no modo autônomo (2026-12-15), revisar: opção A, o logo vai para `#dashboard` e, sem família, para `#family`, que é onde o Dashboard já cai hoje. Alternativas: B) logo inerte sem família (volta ao problema do logo que não leva a lugar nenhum).
- **Q4 - Compras recolhidas**: Decidido no modo autônomo (2026-12-15), revisar: opção A, estado de abertura por compra no componente (nenhum persistido); abre ao tocar, ao editar e ao pedir exclusão; várias podem ficar abertas. Alternativas: B) só uma aberta por vez (esconde itens ao comparar compras); C) lembrar a abertura entre visitas (estado sem valor para o uso).
- **Q5 - Como o "Sair" encerra a sessão**: Decidido no modo autônomo (2026-12-15), revisar: opção A, reaproveitar `POST /auth/expire-cookie`, que já limpa o cookie; só o nome e o texto no frontend mudam (`signOut`), sem endpoint novo. Alternativas: B) criar `/auth/logout` (mesma ação, contrato duplicado).
- **Q6 - Fechar o menu do avatar**: Decidido no modo autônomo (2026-12-15), revisar: opção A, fecha com toque fora, Esc ou ao escolher "Sair"; o elemento `details` atual continua. Alternativas: B) só fechar ao tocar de novo no avatar (menu preso aberto no celular).

## Riscos

- **K1 - Minor**: Testes Playwright atuais procuram "Expire cookie", a busca desativada, Settings e itens de compra visíveis; precisam ser ajustados (tasks).
- **K2 - Minor**: Sem a linha de busca, o grid do cabeçalho no celular muda; revalidar 360 px.

## Itens para Solutions

- Mudanças no cabeçalho, menu e logo.
- Componente do avatar e "Sair".
- Compra recolhível no `PurchaseList`.
- Chaves de texto removidas e novas.

## Recommendation

**Ready for Solutions**

Q1 a Q6 decididas no modo autônomo para revisão do Rafael. Sem BLOQUEIO.
