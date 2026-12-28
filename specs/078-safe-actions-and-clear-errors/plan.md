# Plan: 078 - Safe Actions and Clear Errors

- **Ordem:** (1) textos de i18n e `LoadError`/`Field` com `error` (base); (2) confirmação de remover membro; (3) "Tentar de novo" nas telas; (4) validação por campo na compra manual e na edição; (5) testes de tela, prints e gates. Os passos 2, 3 e 4 só dependem do 1.
- **Integração:** tudo no frontend; as telas passam a usar `LoadError` e `PurchaseFormFields` com `errors`. Desenho em [Solutions](solutions.md).
- **Riscos técnicos:** (1) testes existentes presos aos textos antigos (Grill K1). (2) Tela com sessão vencida: sem botão, só o pedido de entrar (Grill K2, spec US2.4). (3) Foco no primeiro campo inválido com o `ProductSearchBox` (campo composto): o foco precisa ir para o `input` dentro dele. (4) Repetir só a carga que falhou onde há duas cargas na mesma tela (lojas e compras).
- **Validação:** à mão, no celular de 360 px: tentar remover um membro e cancelar, depois confirmar; derrubar o sinal (modo avião) ao abrir Despensa, Receitas e Análises e tocar em "Tentar de novo" com o sinal de volta; enviar a compra manual vazia e ver cada campo marcado e o foco no primeiro.
