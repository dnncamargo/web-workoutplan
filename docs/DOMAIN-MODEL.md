# WorkoutPlan — modelo de domínio aprovado

Este documento organiza as decisões de produto aprovadas para orientar contratos futuros. Não descreve implementação existente e não autoriza funcionalidades além do escopo aprovado. As decisões estão em [DOMAIN-DECISIONS.md](DOMAIN-DECISIONS.md); contratos conceituais e TypeScript mínimos estão em [INCREMENT-2-CONTRACTS.md](INCREMENT-2-CONTRACTS.md).

## Entidades e responsabilidades

### Exercício

Exercício tem identidade própria, separada de qualquer uso em ficha, e pode ser reutilizado em várias fichas. O nome é o único campo de conteúdo obrigatório; dados técnicos, anatômicos e biomecânicos são opcionais. Pode possuir de zero a quatro classificações anatômicas do catálogo controlado, ordenadas qualitativamente por predominância. Cada classificação representa um músculo individual ou grupo muscular/funcional visualmente representável; ambos ocupam o mesmo nível, sem hierarquia obrigatória. Músculos secundários/estabilizadores e articulações são dados complementares. Não existem relações de exercício-base/variação nem uma entidade intermediária de família.

A execução pode ser simples ou conjugada. Um exercício conjugado continua sendo uma única identidade reutilizável e contém duas ou mais etapas internas, nomeadas e ordenadas, com instruções opcionais. Essas etapas descrevem as execuções/técnicas que compõem o exercício (por exemplo, barra e halteres); não criam exercícios independentes nem posições próprias na ficha.

A anatomia combina referências a catálogos controlados pelo sistema e elementos customizados pelo usuário. As duas origens usam identidades distintas. Grupo muscular e músculo específico são tipos distintos; associações de músculos específicos admitem os papéis principal, secundário e estabilizador. Dados biomecânicos são extensíveis, sem catálogo fechado aprovado.

### Ficha

Ficha é uma prescrição editável e reutilizável. Ela é composta por circuitos, e cada circuito contém posições de exercício ordenadas. A posição referencia a identidade do exercício e contém sua prescrição. Para exercício simples, a prescrição tem séries, carga em quilogramas e um modo de execução opcionais. Para exercício conjugado, cada etapa interna pode receber sua própria quantidade de séries, carga e modo de execução. Em ambos os casos, o modo de cada execução é uma união exclusiva: quantidade definida de repetições, execução até a falha genérica ou duração em segundos. Assim, a prescrição não altera a identidade reutilizável do exercício e não transforma as etapas conjugadas em posições independentes.

Séries e repetições são inteiros positivos quando informados; duração é um inteiro positivo em segundos; cargas são números finitos positivos em kg. Não há limites máximos ou regra de arredondamento aprovados. Para exercícios bilaterais, uma única carga em kg representa os dois lados de forma simétrica (exemplo visual: 10/10 kg); não há execução ou carga independente por lado. Em drop set, a carga registrada é a de referência/máxima e há marcador da técnica; reduções individuais não são armazenadas.

### Ocorrência

Ocorrência representa a seleção de uma ficha para treinar. É criada no momento da seleção e guarda snapshot do conteúdo da ficha naquele instante, incluindo identidade, nome e classificação primária do exercício, estrutura e ordem das etapas internas de cada exercício conjugado, suas instruções e prescrições individuais. Snapshots antigos podem não conter a classificação, mas nunca devem recuperá-la silenciosamente do exercício atual. Cada ocorrência possui identidade estável, **selectedOn** (data civil local da atividade) e **selectedAt** (instante ISO 8601 UTC da seleção). **selectedAt** permite distinguir a ordem temporal de seleções no mesmo dia, mas não fixa a ordenação visual do histórico. Pode ser ativa, marcada individualmente como realizada/parcialmente realizada nos exercícios e concluída separadamente dessas marcações. Só pode haver uma ocorrência ativa por proprietário. Selecionar novamente a ficha que já está ativa reabre a mesma ocorrência. Selecionar ficha diferente exige confirmação, encerra a ocorrência anterior como substituída (sem conclusão) e cria uma nova.

A conclusão manual registra **completedOn** como a data civil local da confirmação. A conclusão automática representa a virada imediatamente posterior a **selectedOn**; portanto **completedOn** é o dia seguinte a **selectedOn**, mesmo se o navegador só persistir a transição ao ser retomado dias depois. O histórico agrupa a atividade pela data **selectedOn**, e não pela data posterior de fechamento automático. A reconciliação no cliente é idempotente: uma ocorrência ativa cuja data local atual seja posterior a **selectedOn** passa a concluída com origem automática, uma só vez. Como não há tarefa de servidor, se o navegador estiver fechado ou suspenso, a persistência acontece quando o app for retomado. Podem existir várias ocorrências concluídas no mesmo dia.

### Histórico

Histórico é a consulta das ocorrências concluídas preservadas; uma ocorrência concluída também é seu registro histórico, sem criar identidade duplicada. A ficha atual pode mudar sem alterar o snapshot ou os dados históricos. O histórico não depende exclusivamente de documentos atuais da ficha ou do exercício. O snapshot estrutural permanece imutável; o proprietário pode corrigir marcações de exercícios em ocorrências concluídas sem reabrir a ocorrência, alterar **completedOn** ou mudar a origem da conclusão. Ocorrências substituídas não recebem novas correções. Não se modelam registros obrigatórios de séries efetivamente executadas nem métricas que dependam deles.

## Acesso e publicação

Não há estado ou fluxo separado de rascunho/publicação no modelo inicial. Fichas disponíveis e circuitos podem ser lidos publicamente; a projeção pública inclui as etapas nomeadas de exercícios conjugados necessárias para exibição, sem dados privados. Edição de ficha, seleção, conclusão e marcações pessoais são privadas ao proprietário autenticado. A leitura pública usa uma representação segura que contém nomes, execuções simples/conjugadas e prescrições necessários para exibir circuitos, mas omite **ownerId**, classificação privada, marcações pessoais, ocorrências, histórico e demais dados pessoais. Como Firebase Security Rules autorizam documentos inteiros e não filtram campos individuais, a representação persistida para leitura pública não pode misturar campos privados no mesmo documento público.

## Classificação e ordenação

Cada exercício pode ter de zero a quatro classificações anatômicas do catálogo, ordenadas qualitativamente por predominância. Grupos musculares e músculos individuais são opções equivalentes no mesmo nível; musculatura secundária/estabilizadora e articulações ficam em campos complementares. A organização por classificação deve considerar todas as associações e sua ordem de predominância. Fichas são ordenadas alfabeticamente pelo nome. A ordem dos circuitos e das posições de exercício dentro de cada ficha é personalizada e imutável por ordenação automática.

## Experiência

O fluxo é mobile-first. Em Hoje, sem ocorrência ativa, são apresentados treinos disponíveis. Com ocorrência ativa, são exibidos seus circuitos até a conclusão. Cada exercício conjugado continua sendo uma única unidade visual e funcional, com uma marcação única que abrange todas as etapas internas. Desktop adapta a mesma hierarquia, sem fluxo de produto separado. Calendário consulta histórico e não cria agendamentos futuros no modelo inicial.

## Limites dos contratos

Os contratos devem preservar a distinção entre identidade do exercício, prescrição da ficha, ocorrência com snapshot e histórico. Não incluir cronômetro obrigatório, alteração individual de carga por série, avaliação de qualidade, critérios específicos de falha, protocolo detalhado de drop set, marcações individuais das etapas conjugadas, automação de suas execuções, bi-sets/tri-sets automatizados, controle de rodadas/descanso, agendamento futuro ou indicadores dependentes de séries realizadas. Não acrescentar catálogos, unidades, limites ou regras de cálculo que não tenham sido aprovados.

As fronteiras de código propostas anteriormente são apenas possibilidades sujeitas à auditoria do Incremento 2; não são arquivos nem tipos existentes. Reutilizar contratos presentes se forem encontrados e manter a solução mínima necessária.
