# WorkoutPlan — modelo de domínio aprovado

Este documento organiza as decisões de produto aprovadas para orientar contratos futuros. Não descreve implementação existente e não autoriza funcionalidades além do escopo aprovado. As decisões estão em [DOMAIN-DECISIONS.md](DOMAIN-DECISIONS.md); contratos conceituais e TypeScript mínimos estão em [INCREMENT-2-CONTRACTS.md](INCREMENT-2-CONTRACTS.md).

## Entidades e responsabilidades

### Exercício

Exercício tem identidade própria, separada de qualquer uso em ficha. O nome é o único campo de conteúdo obrigatório; dados técnicos, anatômicos e biomecânicos são opcionais. Um exercício pode ser base ou variação de uma identidade-base, e a mesma identidade pode ser usada em várias fichas.

A anatomia combina referências a catálogos controlados pelo sistema e elementos customizados pelo usuário. As duas origens usam identidades distintas. Grupo muscular e músculo específico são tipos distintos; associações de músculos específicos admitem os papéis principal, secundário e estabilizador. Dados biomecânicos são extensíveis, sem catálogo fechado aprovado.

### Ficha

Ficha é uma prescrição editável e reutilizável. Ela é composta por circuitos, e cada circuito contém posições de exercício ordenadas. A posição referencia a identidade do exercício e contém sua prescrição: séries quando aplicáveis, carga em quilogramas, repetições, duração, falha genérica e marcador de drop set. Assim, a prescrição não altera a identidade reutilizável do exercício.

Para exercícios bilaterais, uma única carga em kg representa os dois lados de forma simétrica (exemplo visual: 10/10 kg); não há execução ou carga independente por lado. Em drop set, a carga registrada é a de referência/máxima e há marcador da técnica; reduções individuais não são armazenadas.

### Ocorrência

Ocorrência representa a seleção de uma ficha para treinar. É criada no momento da seleção e guarda snapshot do conteúdo da ficha naquele instante. Cada ocorrência possui identidade estável. Pode ser ativa, marcada individualmente como realizada/parcialmente realizada nos exercícios e concluída separadamente dessas marcações. Só pode haver uma ocorrência ativa por proprietário. Selecionar novamente a ficha que já está ativa reabre a mesma ocorrência. Selecionar ficha diferente exige confirmação, encerra a ocorrência anterior como substituída (sem conclusão) e cria uma nova.

A conclusão pode ser manual ou reconciliada na virada da data civil. A data é a data local do dispositivo, representada semanticamente por `YYYY-MM-DD`, sem conversão UTC que mude o dia. A reconciliação no cliente deve ser idempotente: uma ocorrência ativa cuja data seja anterior à data local atual passa a concluída com origem automática, uma só vez. Como não há tarefa de servidor, se o navegador estiver fechado ou suspenso, a persistência acontece quando o app for retomado. Podem existir várias ocorrências concluídas no mesmo dia.

### Histórico

Histórico é a consulta das ocorrências concluídas preservadas; uma ocorrência concluída também é seu registro histórico, sem criar identidade duplicada. A ficha atual pode mudar sem alterar o snapshot ou os dados históricos. O histórico não depende exclusivamente de documentos atuais da ficha ou do exercício. Não se modelam registros obrigatórios de séries efetivamente executadas nem métricas que dependam deles.

## Acesso e publicação

Não há estado ou fluxo separado de rascunho/publicação no modelo inicial. Fichas disponíveis e circuitos podem ser lidos publicamente; edição de ficha, seleção, conclusão e marcações pessoais são privadas ao proprietário autenticado. Histórico e dados pessoais não são incorporados à leitura pública.

## Experiência

O fluxo é mobile-first. Em Hoje, sem ocorrência ativa, são apresentados treinos disponíveis. Com ocorrência ativa, são exibidos seus circuitos até a conclusão. Desktop adapta a mesma hierarquia, sem fluxo de produto separado. Calendário consulta histórico e não cria agendamentos futuros no modelo inicial.

## Limites dos contratos

Os contratos devem preservar a distinção entre identidade do exercício, prescrição da ficha, ocorrência com snapshot e histórico. Não incluir cronômetro obrigatório, alteração individual de carga por série, avaliação de qualidade, critérios específicos de falha, protocolo detalhado de drop set, controle de rodadas/descanso, agendamento futuro ou indicadores dependentes de séries realizadas. Não acrescentar catálogos, unidades, limites ou regras de cálculo que não tenham sido aprovados.

As fronteiras de código propostas anteriormente são apenas possibilidades sujeitas à auditoria do Incremento 2; não são arquivos nem tipos existentes. Reutilizar contratos presentes se forem encontrados e manter a solução mínima necessária.
