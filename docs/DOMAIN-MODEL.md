# WorkoutPlan — arquitetura de domínio proposta

Este documento registra uma proposta para os contratos do Incremento 2. Descreve requisitos confirmados pela especificação e fronteiras sugeridas para implementação; não significa que os tipos, schemas ou validadores já existam.

## Princípios

- Os contratos de domínio devem ser independentes de Firebase, Firestore e interface.
- Tipos e validação de runtime devem representar as mesmas combinações válidas.
- Não definir catálogos anatômicos, unidades, escalas de qualidade, limites ou regras de cálculo sem decisão de produto.
- Distinguir prescrição, programação e execução. O histórico representa o que aconteceu, não uma leitura posterior da ficha atual.
- Reaproveitar a organização por feature do projeto e manter cada contrato próximo do domínio correspondente.

## Fronteiras propostas

### Exercícios e anatomia

Um contrato de exercício poderá reunir nome, variações, descrição, equipamento, instruções, respiração, erros comuns, cuidados, limitações e observações. Deve também representar a região/grupos musculares e os músculos envolvidos com papéis distintos: principal, secundário e estabilizador.

As relações anatômicas devem apontar para identificadores coerentes, em vez de espalhar nomes livres sem uma taxonomia acordada. A forma do catálogo — fechado, extensível ou misto — permanece pendente. Variações fazem parte do domínio do exercício, mas a decisão sobre serem incorporadas ou independentes e sobre herança de atributos está em [DOMAIN-DECISIONS.md](DOMAIN-DECISIONS.md).

### Articulações e características biomecânicas

O exercício poderá associar articulações às funções e movimentos envolvidos. O contrato também deve acomodar amplitude de movimento (ROM), perfil de resistência, tipo de contração e características relacionadas ao comprimento muscular. A especificação confirma essas dimensões, mas não define listas de valores, relações, cardinalidades ou regras de preenchimento.

### Proveniência, revisão e mídia

O domínio deve preservar separadamente a origem e a revisão do conteúdo: informação fornecida pelo usuário, sugestão gerada por IA, informação apoiada por fontes/referências e conteúdo revisado. Revisão não apaga a origem, e ter uma fonte não significa por si só que o conteúdo foi revisado. Também deve comportar limitações, data e estado de validação. Essa é uma exigência de proveniência dos dados, não autorização para integrar IA no Incremento 2. Imagens e vídeos devem ser representados sem acoplar o domínio a um fornecedor; o provedor e a origem definitiva da mídia ainda não foram decididos. Este contrato não implica integração com IA, Storage ou biblioteca de mídia.

### Prescrições, falha e qualidade

A especificação define três modos de execução: quantidade definida de repetições, repetições até a falha e duração em segundos. Os critérios de falha técnica e falha concêntrica momentânea devem permanecer distinguíveis. Uma união discriminada pode expressar esses modos, mas quantidade ou intervalo de repetições, obrigatoriedade do critério de falha e limites ainda precisam de decisão.

O acompanhamento da qualidade é opcional. Quando usado, deve permitir uma classificação e uma observação escrita sem representar diagnóstico. A escala e seu local de configuração não estão definidos.

### Cargas, drop sets e técnicas avançadas

O contrato precisa representar carga fixa e drop set. O drop set contém carga inicial e uma ou mais reduções, por percentual ou valor absoluto; cada etapa pode ter prescrição e descanso próprios. A unidade da carga, a base de cálculo percentual e o arredondamento não estão aprovados.

O catálogo inicialmente previsto de técnicas inclui drop set, rest-pause, myo-reps, cluster sets, repetições parciais, sobrecarga excêntrica e tempo controlado/time under tension. As técnicas exigem explicação curta, detalhes de execução e cuidados. O modelo deve distinguir métodos de organização de séries de parâmetros de execução, sem fazer todas as técnicas caberem em um único campo intercambiável. Os parâmetros próprios e a relação do drop set com o protocolo de carga permanecem pendentes.

### Blocos e fichas reutilizáveis

Uma ficha é uma prescrição editável composta por blocos. Os tipos iniciais são exercício individual, bi-set (dois exercícios) e tri-set (três exercícios). Cada exercício dentro do bloco mantém sua própria prescrição, carga e técnica. Um bloco pode definir rodadas, descanso entre exercícios e descanso após a rodada. Não há requisito atual para circuitos ou outros tipos de bloco.

Uma união discriminada por tipo de bloco, com a cardinalidade correspondente, é uma proposta de contrato. Regras para rodadas e descansos dependem das decisões abertas; não devem ser inferidas apenas da estrutura visual.

### Treinos programados

Treino programado registra intenção de treinar em uma data e é distinto da ficha e da sessão realizada. A especificação permite marcar um treino como realizado, parcial ou não realizado. Não define o que acontece à programação quando a ficha vinculada é alterada, nem se “não realizado” cria uma sessão.

### Sessões executadas e registros de séries

Uma sessão é o registro factual da execução. O histórico deve poder acompanhar cargas, repetições, duração, qualidade e observações. Os registros de série precisam separar o que foi prescrito do que foi realizado; os campos exatos, comportamento para sessão parcial e edição após conclusão ainda precisam ser acordados.

### Snapshots históricos e versão

Uma sessão deve preservar snapshot dos exercícios, séries, repetições, cargas e técnicas conforme executados. Alterar ou excluir uma ficha no futuro não pode reescrever o histórico. A integridade histórica também precisa ser considerada quando um exercício referenciado pela sessão for editado ou excluído; o comportamento exato da referência ainda precisa de decisão. A proposta é manter no próprio registro da sessão os dados históricos necessários e referências de origem quando aplicável, em vez de depender de carregar a ficha ou o exercício vigentes.

O roteiro exige que regras de snapshot/versionamento sejam definidas. Um identificador de versão do formato do snapshot é uma opção de projeto, mas sua forma, escopo, política de migração e conjunto completo de dados copiados precisam de decisão antes de implementar.

## Módulos de código propostos

Como o código atual organiza funcionalidades em `src/features` e não tem modelos de domínio reutilizáveis, a proposta mínima é:

- `src/features/exercises/domain.ts`: exercício, variação, anatomia, biomecânica, proveniência e revisão;
- `src/features/workouts/domain.ts`: prescrições, critérios, qualidade planejada, carga, técnicas, blocos e fichas;
- `src/features/training/domain.ts`: programação, sessão executada, registros e snapshot.

Validadores runtime pequenos podem ficar no mesmo módulo ou em arquivo adjacente quando a separação melhorar a clareza. Não há validador instalado no projeto. A escolha de abordagem e executor de testes permanece sujeita à auditoria da implementação; não se propõe uma dependência ou framework neste documento.

Os módulos acima são fronteiras propostas, não arquivos existentes. Consulte [DOMAIN-DECISIONS.md](DOMAIN-DECISIONS.md) para as decisões que condicionam os contratos.
