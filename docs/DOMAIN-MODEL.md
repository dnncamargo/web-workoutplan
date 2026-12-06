# WorkoutPlan — modelo de domínio aprovado

Este documento organiza as decisões de produto aprovadas para orientar contratos futuros. Não descreve implementação existente e não autoriza funcionalidades além do escopo aprovado. As decisões estão consolidadas em [DOMAIN-DECISIONS.md](DOMAIN-DECISIONS.md).

## Entidades e responsabilidades

### Exercício

Exercício é uma identidade da biblioteca, com exercício-base e variações. A mesma identidade pode ser referenciada em fichas distintas. Dados anatômicos e biomecânicos são opcionais, extensíveis e revisáveis; os contratos não devem exigir um catálogo fechado.

### Ficha

Ficha é uma prescrição editável e reutilizável. Ela é composta por circuitos, e cada circuito contém exercícios ordenados. A prescrição pode indicar séries quando aplicáveis, carga, repetições, duração, falha genérica e drop set.

### Ocorrência

Ocorrência representa a seleção de uma ficha para treinar. É criada no momento da seleção e guarda snapshot do conteúdo da ficha naquele instante. Pode ser ativa, marcada individualmente como realizada/parcialmente realizada nos exercícios e concluída separadamente dessas marcações. Só pode haver uma ocorrência ativa por vez. Substituí-la requer confirmação e não conclui a ocorrência substituída.

A conclusão pode ser manual ou reconciliada na virada da data civil. A reconciliação no cliente deve ser idempotente. Como não há tarefa de servidor, se o navegador estiver fechado ou suspenso, a persistência acontece quando o app for retomado.

### Histórico

Histórico é a consulta das ocorrências e de seus estados/conclusões preservados. A ficha atual pode mudar sem alterar o snapshot ou os dados históricos. Não se modelam registros obrigatórios de séries efetivamente executadas nem métricas que dependam deles.

## Acesso e publicação

Fichas publicadas e circuitos podem ser lidos publicamente. Seleção, marcação, conclusão e edição são operações privadas do proprietário autenticado; histórico e informações pessoais também são privados. Os limites devem ser aplicáveis por Firebase Security Rules. A autorização não pode depender apenas de lógica de interface ou de configuração cliente.

## Experiência

O fluxo é mobile-first. Em Hoje, sem ocorrência ativa, são apresentados treinos disponíveis. Com ocorrência ativa, são exibidos seus circuitos até a conclusão. Desktop adapta a mesma hierarquia, sem fluxo de produto separado. Calendário consulta histórico e não cria agendamentos futuros no modelo inicial.

## Limites dos contratos

Os contratos devem preservar a distinção entre identidade do exercício, prescrição da ficha, ocorrência com snapshot e histórico. Não incluir cronômetro obrigatório, alteração individual de carga por série, avaliação de qualidade, critérios específicos de falha, protocolo detalhado de drop set, controle de rodadas/descanso, agendamento futuro ou indicadores dependentes de séries realizadas. Não acrescentar catálogos, unidades, limites ou regras de cálculo que não tenham sido aprovados.

As fronteiras de código propostas anteriormente são apenas possibilidades sujeitas à auditoria do Incremento 2; não são arquivos nem tipos existentes. Reutilizar contratos presentes se forem encontrados e manter a solução mínima necessária.
