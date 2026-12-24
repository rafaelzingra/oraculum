# Feature Specification: Member Gender Avatar

**Feature Branch**: `spec/055-member-gender-avatar`

**Created**: 2026-12-19

**Status**: Approved (decisões do Grill incorporadas no modo autônomo, a revisar pelo Rafael)

**Input**: Feature 055 do Product Vision: informar o gênero do membro para o bonequinho (053) acompanhar.

## Contexto e Limites

O bonequinho de cada membro é sorteado pelo id e pode errar o gênero. Esta feature adiciona o campo opcional "gênero" ao membro (masculino, feminino, não informado) e faz o bonequinho respeitá-lo. Fora de escopo, como no Product Vision: escolher o emoji à mão, foto, bonequinho por idade, outros usos do gênero (textos, saudação, relatórios).

### Decisões de Escopo (Grill)

- Grupos de emoji: masculino só homens, feminino só mulheres, não informado mantém o sorteio atual (Q1).
- Cor pastel não muda com o gênero (Q2). Cadastro e edição pelo formulário de membro (Q3).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Informar o gênero do membro (Priority: P1)

Como pessoa da família, quero dizer se um membro é homem ou mulher ao cadastrar ou editar.

**Independent Test**: Cadastrar um membro com gênero, editar outro, recarregar a página.

**Acceptance Scenarios**:

1. **Given** o formulário de novo membro, **Then** há o campo "Gênero" com "Não informado" (padrão), "Masculino" e "Feminino".
2. **Given** a edição de um membro, **Then** o campo mostra o valor atual e salvar grava o novo valor junto com nome e nascimento.
3. **Given** membros já cadastrados antes da feature, **Then** aparecem como "Não informado" e nada muda neles até alguém editar.
4. **Given** uma falha ao gravar o gênero, **Then** a mensagem de erro aparece e o valor anterior continua.

### User Story 2 - Bonequinho acompanha o gênero (Priority: P1)

Como pessoa da família, quero ver o bonequinho certo para cada pessoa.

**Acceptance Scenarios**:

1. **Given** um membro masculino, **Then** o bonequinho é um homem; feminino, uma mulher; não informado, o sorteio de hoje (053).
2. **Given** o mesmo membro em acessos e telas diferentes, **Then** emoji e cor são sempre os mesmos.
3. **Given** a troca do gênero, **Then** o emoji muda para o novo grupo e a cor pastel continua a mesma.
4. **Given** claro e escuro, pt e en, **Then** a fileira do Dashboard e o formulário funcionam nos dois, sem rolagem horizontal a 360 px.

### Edge Cases

- Requisição com gênero fora dos três valores: rejeitada com erro claro, nada é gravado.
- Cliente que não envia gênero ao cadastrar: fica "Não informado".
- Membro de outra família: não encontrado, como nas demais edições.
- Emoji nunca é a única informação: o nome continua embaixo do bonequinho.

## Interface

- **Tela de referência**: sem mock; o campo (lista de seleção com rótulo visível) entra no formulário de membro da página Família, seguindo `docs/ui-guidelines.md`.
- **Estados**: carregando, erro e vazio da Família e da fileira do Dashboard não mudam.
- **Celular** (021): 360 px, alvo de 44 px; temas (046) e idiomas (044) com texto novo nos dois dicionários.
- **PR**: prints de celular do cadastro de membro e do Dashboard com os bonequinhos, nos dois temas.

## Requirements *(mandatory)*

- **FR-001**: O membro tem gênero `MALE`, `FEMALE` ou `UNSPECIFIED` (padrão); contrato no [Solutions](solutions.md).
- **FR-002**: Cadastro e edição aceitam o gênero; valor inválido é rejeitado sem gravar.
- **FR-003**: Toda leitura de membro devolve o gênero.
- **FR-004**: O bonequinho deriva do id e do gênero, sem guardar emoji.
- **FR-005**: Membros existentes ficam `UNSPECIFIED` e mantêm o bonequinho atual.

## Success Criteria

- **SC-001**: Nenhum membro masculino aparece como mulher, nem o inverso, em nenhuma tela.
- **SC-002**: Mesmo membro, mesmo bonequinho em 100% dos acessos enquanto o gênero não muda.
