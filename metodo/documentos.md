# Documentos da feature

Ficam em `specs/<id>-<nome>/`. Cada um tem uma responsabilidade e não assume a de outro. Os modelos estão em `metodo/modelos/`.

| Documento | Responde | Não contém |
|---|---|---|
| `spec.md` | **O que** será construído e como saber que ficou certo | Tecnologia, contrato de API |
| `grill.md` | O que estava ambíguo e o que foi decidido | Funcionalidade nova |
| `solutions.md` | **Como** será construído. Único lugar do contrato de API e do modelo de dados | Regra de negócio copiada da spec |
| `plan.md` | Ordem, integração entre as partes, riscos e validação | Repetição da spec ou do solutions |
| `tasks.md` | Entregas executáveis | Tarefa administrativa ou de mera confirmação |
| `review-notes.md` | Recados entre quem faz e quem revisa | |
| `screenshots/` | Prints das telas novas ou alteradas | |

Teto: cerca de 25 KB somando os cinco primeiros. Feature que não cabe nisso é grande demais e deve ser dividida. Documento que só repetiria outro fica em uma linha com o link.

## Perguntas obrigatórias do Grill

Toda feature responde, mesmo que a resposta seja "nenhuma":

1. **Dependências reais.** Cada dependência citada já está entregue? Se não estiver, a feature tem de funcionar sem ela ou esperar.
2. **Insumos externos** (dado real, conta, credencial, exemplo). Quem fornece e quando? Insumo sem dono não vira critério de conclusão.

As outras perguntas são só as que mudam o produto. Cada uma vai com opções, uma recomendação e o motivo.

## Tasks

Agrupe por capacidade entregue ("cadastro funcionando no servidor", "tela de cadastro"), não por arquivo. Cada task aponta para a história da spec que atende e termina com algo que dá para ver ou testar.
