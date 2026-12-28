# Spec: 078 - Safe Actions and Clear Errors

**Branch:** `spec/078-safe-actions-and-clear-errors` · **Data:** 2026-12-27 · **Origem:** Feature 078 da visão do produto

## Contexto e limites

Quatro pontos custam caro ou deixam a pessoa sem saída: "Remover" membro apaga no primeiro toque; telas que falham ao carregar não têm "Tentar de novo"; a compra manual não diz qual campo falta; e há mensagens de sistema na tela. Correção só no frontend, sem mudança de banco, de API ou do que o backend valida.

**Fora de escopo:** desfazer ações; confirmar a remoção de item da lista ou de sugestão; mudar o que o backend valida; mudar o comportamento sem sinal da 077 (a linha de aviso e os textos de sem sinal ficam como estão).

**Decisões:** as do roadmap (correção direta; o aviso continua no formato de linha da 058, com `role="alert"`). O [Grill](grill.md) resolveu o resto (ver Regras).

## Histórias

### US1 - Remover membro com confirmação (P1)

Como adulto da família, quero que "Remover" me pergunte antes, para não apagar uma pessoa, o nascimento e o gênero por engano.

1. **Dado** a lista de membros, **quando** toco em "Remover", **então** aparece, na própria linha, a pergunta com o nome da pessoa e dois botões ("Remover" e "Manter"); nada é apagado ainda.
2. **Dado** a confirmação aberta, **quando** toco em "Manter", **então** ela fecha e o membro continua.
3. **Dado** a confirmação aberta, **quando** confirmo, **então** o membro é removido como hoje (mesma chamada, mesma mensagem de sucesso).

### US2 - Tentar de novo em toda carga que falha (P1)

1. **Dado** que a carga de Lista de compras (sem lista guardada), Histórico, Despensa, Análises ou Receitas falhou, **então** a tela mostra a mensagem de erro e o botão "Tentar de novo".
2. **Quando** toco nele, **então** só a carga que falhou é repetida (nada do que já carregou some) e o erro sai enquanto carrega.
3. O mesmo vale para as demais cargas que hoje só mostram o erro: Família (`familyLoadError` e `membersLoadError`), produtos (`ProductCatalog`, `ProductsTab` e o catálogo de `ShoppingPage`) e Compras (`PurchaseRegistration`, com lojas e compras repetidas separadamente). Ficam fora `AdminPage` (já tem `admin.try_again`) e `ReceiptImport` (já tem `receipt.try_again`).
4. **Dado** sessão vencida, **então** não há botão: aparece a mensagem de sessão vencida (entrar de novo). Na Lista de compras com lista guardada (077) também não há botão, pois não há erro de carga.

### US3 - Compra manual diz qual campo falta (P1)

1. **Dado** a compra manual, **então** a data já vem com o dia de hoje.
2. **Dado** campos faltando ou inválidos, **quando** envio, **então** cada campo com problema fica marcado (`aria-invalid`), com a sua mensagem embaixo, e o foco vai para o primeiro deles; a frase única do fim do formulário deixa de existir.
3. **Quando** corrijo um campo, **então** a marca e a mensagem dele saem; os outros continuam até eu corrigir ou enviar de novo.
4. **Dado** o celular (360 px), **então** a mensagem do campo focado e o botão de enviar não ficam cobertos por "Ler cupom" (o botão flutuante só sai da compra manual na 079).

### US4 - Mensagens que dizem o que fazer (P1)

1. **Então** nenhuma mensagem na tela usa "requisição", "API", "resultado desconhecido" (pt) nem "request", "API", "outcome unknown" (en); todas dizem o que aconteceu e o que fazer.
2. **Dado** uma ação em que não dá para saber se foi gravada (resultado desconhecido), **então** a mensagem diz isso e pede para conferir antes de repetir.
3. **Dado** um novo envio de compra, cupom ou mercado depois de um resultado desconhecido (`purchase.uncertain`, `receipt.uncertain`, `store.uncertain`), **então** o aviso diz que enviar de novo pode criar um registro repetido e pede para conferir antes.

### Casos de borda

- Remover membro com a confirmação aberta e outra linha: só uma confirmação por vez; abrir editar fecha a confirmação e vice-versa.
- O membro removido por outra pessoa enquanto a confirmação está aberta: vale o resultado de hoje do servidor, com a mensagem nova.
- Sem sinal (077): a lista de compras guardada continua abrindo; o botão só aparece quando a lista não existe.
- Compra manual sem mercado cadastrado: a mensagem do campo "Mercado" aponta o que fazer ("Escolha um mercado").

## Regras

- **R1:** confirmação de remover membro no padrão de excluir mercado (`delete-confirmation`, pergunta com o nome e botões "Remover" e "Manter", com `aria-label` com o nome); nome mostrado é o mesmo rótulo da linha (`label`).
- **R2:** um bloco de erro de carga único (mensagem mais "Tentar de novo"), usado pelas telas da US2.1 e da US2.3, menos com sessão vencida (sem botão, só "entre de novo", US2.4); o texto do botão é o já usado em Painel e Calendário ("Tentar de novo" / "Try again"). O botão repete só a função de carga que falhou, e fica desligado enquanto ela roda.
- **R3:** a validação da compra manual é só de apresentação: as mesmas regras de `draftToInput` (data, mercado, produto, quantidade, preço), agora devolvendo o motivo por campo. Mensagens: data ("Informe uma data válida"), mercado ("Escolha um mercado"), produto ("Escolha um produto"), quantidade ("Informe uma quantidade maior que zero"), preço ("Informe um preço unitário válido"), todas também em inglês. O backend continua validando por conta própria.
- **R4:** a mesma validação por campo vale na edição de compra (`PurchaseFormFields` é compartilhado); `purchase.invalid` sai.
- **R5:** textos de erro de sistema reescritos nas chaves existentes (pt e en), sem depender de o botão "Tentar de novo" estar na tela; regra de redação: dizer o que aconteceu e o que fazer, sem termo técnico. Resultado desconhecido: "Não sabemos se foi salvo. Confira antes de repetir." (e a versão "Entre de novo e confira antes de repetir." quando a sessão venceu).
- **R6:** aviso permanece uma linha de texto (`Message`, `role="alert"` para erro), sem toast nem diálogo novo.

## Interface

- **Referência:** sem protótipo; padrões existentes: confirmação de excluir mercado (StorePage), "Tentar de novo" do Painel e do Calendário, `Message` da 058.
- **Ações principais:** "Remover" passa a abrir a confirmação; "Tentar de novo" nas telas com erro.
- **Vazio, carregando e erro:** erro de carga sempre com o botão; erro de campo embaixo do campo, em vermelho e com `aria-describedby`.
- **No celular:** vale em 360 px, nos dois temas. O PR traz prints em 360 px: confirmação do membro, compra manual com campos faltando e uma tela com "Tentar de novo".

## Como saber que ficou certo

- **C1:** tocar em "Remover" não chama o servidor; só a confirmação chama. "Manter" fecha sem chamar.
- **C2:** em cada tela da US2.1 e da US2.3, com a carga falhando e depois funcionando, "Tentar de novo" mostra os dados; a chamada repetida é só a que falhou.
- **C3:** compra manual vazia: data de hoje preenchida, e ao enviar cada campo faltante tem mensagem própria e o foco está no primeiro; corrigir um campo limpa a mensagem dele.
- **C4:** em 360 px, "Ler cupom" não cobre a mensagem do campo focado nem o botão de enviar.
- **C5:** um teste confere, só nas chaves de mensagem de sistema listadas no [Solutions](solutions.md#componentes), que pt e en têm as mesmas chaves e que nenhum valor delas tem os termos proibidos da US4; as de resultado desconhecido e as `*.uncertain` (US4.3) pedem conferir antes de repetir.
- **C6:** sem mudança em `backend/`, `infra/` ou contrato de API; a 077 (sem sinal, fila, aviso) continua passando.
