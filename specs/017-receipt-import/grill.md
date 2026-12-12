# Grill: Feature 017 - Receipt Import

**Feature Branch**: `spec/017-receipt-import`

**Status**: Ready for Solutions

**Base da análise**: [spec.md](spec.md), AI Handbook, Project Constitution, Workflow, Product Vision (Feature 017, revisão), Architecture Vision, ADR-001 e specs das Features 011, 013 e 014.

## Limites Já Documentados

- **D1 - Critical**: Família é o boundary de segurança; associações de descrição, produtos, estabelecimentos e chaves de acesso de outra família não podem ser usados nem divulgados (Spec FR-012, FR-016).
- **D2 - Critical**: Nenhuma compra, cadastro, associação ou chave de acesso é gravada antes da confirmação (Product Vision, Decisões tomadas; Spec FR-004).
- **D3 - Important**: Origem única dos dados: QR da NFC-e de SP e consulta pública da SEFAZ-SP, sem custo; OCR, outros estados, chave manual, PDF/XML ficam fora (Product Vision; Spec FR-002, FR-013).
- **D4 - Important**: Falha de leitura ou consulta leva ao registro manual da Feature 014, sem dados parciais apresentados como lidos (Spec FR-010).
- **D5 - Important**: A compra confirmada segue as regras da Feature 014, inclusive "Resultado do Registro", sem deduplicação de itens (Spec FR-006).
- **D6 - Important**: Imagem, página consultada e rascunho não são persistidos; dados do consumidor não são lidos para o rascunho (Spec FR-003, FR-011).

## Questões Resolvidas

- **R1 - Origem da imagem**: câmera ou foto da galeria (Spec FR-001, Interface).
- **R2 - Dependências**: a 017 usa as regras de cadastro das Features 011 e 013 e o layout de celular de `docs/ui-guidelines.md`, sem depender da 019 nem da 021 (Spec FR-009, Interface).
- **Q1 - Unidade divergente**: Rafael escolheu A. Unidade equivalente vem preenchida; sem equivalência, campos vazios com o cupom como referência; unidade sugerida ao criar produto; sem conversão (Spec, Decisões de Escopo; US1-8/9; US4-1; FR-014).
- **Q2 - Casas decimais**: Rafael escolheu A. Valor como no cupom, marcado inválido, sem arredondamento (Spec, Decisões de Escopo; US1-10; FR-015).
- **Q3 - Cupom duplicado**: Rafael escolheu B. A compra importada guarda a chave de acesso; aviso na revisão quando a família já tem a mesma chave, sem bloquear (Spec, Decisões de Escopo; US1-11/12; FR-016; Key Entities).
- **Q4 - Desconto por item**: Rafael escolheu A. Preço unitário impresso, sem desconto (Spec, Decisões de Escopo; FR-003).
- **Q5 - Estabelecimento**: Rafael escolheu A. A pessoa sempre escolhe ou cria, sem preenchimento automático (Spec FR-005).
- **Q6 - Associação de descrição**: Rafael escolheu A. Uma por descrição na família, válida para qualquer estabelecimento, última confirmação vale; normalização em Solutions (Spec FR-007, FR-008).

## Riscos

- **K1 - Critical**: SSRF. O QR é um dado externo e o link curto redireciona. A consulta só pode seguir para hosts da SEFAZ-SP, validados a cada redirecionamento (Spec FR-002, SC-004).
- **K2 - Important**: A página da SEFAZ-SP é HTML sem contrato e pode mudar sem aviso. Se a interpretação falhar, deve cair na falha de consulta, nunca num rascunho parcial ou errado (Spec US2-3).
- **K3 - Important**: Disponibilidade da SEFAZ e da nota: indisponibilidade, contingência e nota ainda não publicada são comuns. O registro manual é a saída (D4).
- **K4 - Important**: Uma associação errada se propaga para as próximas importações. Ela continua sujeita à revisão e pode ser trocada (Spec US3), mas a normalização (Q6) não deve juntar descrições diferentes.
- **K5 - Important**: Dados pessoais. A página traz CPF e nome do consumidor quando informados. Esses dados não podem ser lidos para o rascunho, registrados em log nem persistidos (D6).
- **K6 - Minor**: A leitura do QR depende da qualidade da foto. Foto ruim cai em "QR não lido", com nova tentativa ou registro manual.
- **K7 - Important**: Bloqueio vindo da AWS. A SEFAZ pode bloquear acessos de IPs de nuvem ou exigir captcha. Se acontecer, a falha de consulta já leva ao registro manual (Spec US2), e o ajuste é decidido depois, com uso real.

## Dependências

- Features 002, 003: autenticação e família.
- Features 011, 013: produtos e estabelecimentos, inclusive criação no fluxo.
- Feature 014: registro de compra, validação e "Resultado do Registro"; passa a ter chave de acesso opcional na compra (FR-016).

## Itens para Solutions

- Onde o QR é lido (navegador ou backend) e como a imagem chega sem ser persistida.
- Allowlist de hosts e formatos de QR definidos na implementação, a partir da documentação pública da SEFAZ-SP e de um QR real fornecido pelo Rafael. Obtenção da chave de acesso a partir do QR ou da página, validação de host da SEFAZ-SP a cada redirecionamento, timeouts e limite de tamanho da resposta (K1, K3).
- Interpretação da página e detecção de mudança de formato como falha de consulta (K2), com fixtures geradas a partir de uma página real salva do navegador pelo Rafael e anonimizada.
- Modelo e normalização da associação de descrição (Q6); chave de acesso na compra e consulta de duplicidade restrita à família (Q3).
- Mapeamento de unidades equivalentes (Q1) e validação de casas decimais sem arredondamento (Q2).
- Testes: unitários e de integração para leitura, consulta simulada, isolamento e atomicidade; Playwright para a importação completa (câmera e galeria), as três falhas com registro manual, unidade sem equivalência, aviso de cupom já importado, preenchimento na segunda importação e criação no fluxo, com viewport de celular.

## Recommendation

**Ready for Solutions**

Q1 a Q6 foram decididas pelo Rafael e incorporadas à spec, que não tem mais pontos em aberto.
