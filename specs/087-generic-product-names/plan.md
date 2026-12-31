# Plan: 087 - Generic Product Names

- **Ordem:** primeiro a classe pura `GenericName` com testes (tudo depende dela); depois o backend (rascunho, matcher, instrução); depois o frontend (leitura do campo, nome e valores). Os testes de tela e os prints fecham.
- **Integração:** o backend entrega `genericName` e o `aiSuggestion` já corrigido; o frontend só escolhe `ai?.name ?? genericName ?? descrição`. O contrato está no [Solutions](solutions.md#contrato-de-api).
- **Riscos técnicos:** palavra ambígua ou lista incompleta (testes por tabela e exclusões, Grill K1 e K2); testes antigos da 037 e 080 com nomes específicos (ajustar a expectativa); total do item com preço por quilo impreciso (aviso existente, Grill K3).
- **Validação:** testes Java e frontend; Playwright com mocks a 360 px; com o backend local sem chave de IA, importar uma nota com cortes de frango e uma embalagem e conferir nomes, ligação única e valores preenchidos.
