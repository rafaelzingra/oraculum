# Mudanças do método

Uma entrada por versão, da mais nova para a mais antiga. Se a versão exigir algo do projeto (campo novo na configuração, por exemplo), a entrada tem uma linha `Ação no projeto:`. O PR de atualização copia as entradas que o projeto ainda não tem.

## 1.0.2

Correções achadas no primeiro uso real do modo autônomo: os agentes rodam sem os conectores da conta do dono e sem ferramentas que publicam ou avisam fora do computador; os documentos são commitados antes de cada revisão, para o veredito apontar para o commit certo; o Revisor usa o comando de testes afetados, e não a suíte completa; a data é a do computador, e não UTC; e o status sem PR ou sem CI ficou definido.

## 1.0.1

O guia de início e a página de atualização explicam que, em projeto com branch de integração separada, a configuração só vale depois de chegar à branch principal.

## 1.0.0

Primeira versão: fluxo de especificação, papéis dos agentes, regras de revisão e de teste, modo autônomo e atualização automática entre projetos.
