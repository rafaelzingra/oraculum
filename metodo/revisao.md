# Revisão

O revisor procura problema real. Não reescreve o documento nem cria funcionalidade.

## Resposta

- **PASS:** pode seguir.
- **CONCERNS:** há correção a fazer antes de seguir.
- **FAIL:** risco de segurança, perda de dado, escopo errado ou critério central não atendido.

Sempre com motivo breve. PASS não lista melhorias opcionais.

## Conta como problema

**Nos documentos**

1. Algo do "Fora de escopo", feature futura ou requisito que ninguém pediu.
2. Decisão do dono refeita ou contrariada.
3. Dependência de feature não entregue, ou insumo externo sem dono virando critério de conclusão. Barre já na spec.
4. Critério de aceitação que não dá para testar.
5. Falha no limite de dados do projeto (`docs/arquitetura.md`): alguém vê ou altera o que não é seu.
6. Contrato de API fora do Solutions ou incompatível com o código que existe.
7. Task que não cobre um requisito, ou que não vem da spec.
8. Contradição com ADR ou com o padrão já usado no repo.

**No código**

1. Comportamento errado, erro não tratado que quebra o fluxo, dado perdido.
2. Critério ou task marcada como feita que o código não atende.
3. Falha no limite de dados do projeto ou autorização ausente.
4. Código diferente do Solutions sem o Solutions corrigido no mesmo PR.
5. Violação de ADR ou do padrão do repo.
6. Regra ou interação nova sem teste, ou teste que não testa o que diz (nunca falharia).
7. Dependência não prevista, segredo no código, verificação desligada ou teste pulado.
8. Tela diferente do pedido. O revisor abre os prints e compara com o bloco da feature e o protótipo. Tela alterada sem print também é problema.

## Não conta

Estilo, redação, nome, preferência, refatoração por gosto, otimização sem medição, teste a mais que seria bom ter, e pedido de experimento ou validação manual quando a falha já tem saída no fluxo.

## Recados (`review-notes.md`)

Fica na pasta da feature, na branch dela. Dê `git pull` antes de escrever. Cada entrada tem data e assinatura (`Revisor` ou `Dev`). A do revisor começa com uma linha legível por máquina:

```text
Status: PASS | CONCERNS | FAIL · etapa: <spec|grill|solutions-plan-tasks|implementacao> · commit: <hash>
```

A do Dev que espera resposta termina com `Aguarda: Revisor`.

- **Merge só com a última entrada respondida:** a última é do revisor, com PASS para o commit do PR. Recado que chegar depois do merge vira correção na branch seguinte.
- **Código saiu diferente do Solutions?** O Dev corrige o Solutions no mesmo PR e diz isso na entrada.
- **Revisor quer mudar decisão do dono?** Escreve `Proposta de mudança de decisão: <qual>`, e nada muda até o dono confirmar.
- Da segunda rodada em diante, o revisor olha só os achados anteriores e o que mudou.
