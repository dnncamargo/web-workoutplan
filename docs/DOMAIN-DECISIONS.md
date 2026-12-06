# WorkoutPlan — decisões de domínio aprovadas

Este documento consolida decisões de produto aprovadas para orientar o Incremento 2. São contratos de produto; não afirmam que modelos ou funcionalidades já estejam implementados. Os contratos conceituais e TypeScript propostos estão em [INCREMENT-2-CONTRACTS.md](INCREMENT-2-CONTRACTS.md). Não reabrir decisões aprovadas no handoff de implementação.

## Produto e acesso

- WorkoutPlan é uma aplicação pessoal, web e mobile-first, para apresentar fichas digitais, orientar sua execução e manter histórico simples de atividades realizadas.
- Cada pessoa usa a própria conta. Dados pessoais, seleção, marcações, conclusão e edição são privados ao proprietário autenticado.
- Fichas disponíveis e seus circuitos podem ser visualizados publicamente, sem estado ou fluxo separado de rascunho/publicação no modelo inicial. A representação pública contém somente os dados necessários para exibição, sem **ownerId**, histórico ou informações pessoais. A autorização deve poder ser expressa por Firebase Security Rules; configuração pública de cliente não substitui regras de acesso.
- A experiência prioriza celular. A interface desktop adapta a mesma hierarquia de produto.

## Exercícios e fichas

- Há uma biblioteca de exercícios com identidade de exercício-base e variações. A identidade do exercício pode ser reutilizada em fichas diferentes.
- Um exercício pode ter execução simples ou conjugada. Um conjugado é uma única identidade de exercício formada por duas ou mais etapas internas, nomeadas e ordenadas; cada etapa pode ter instrução opcional. As etapas não são cadastradas como exercícios independentes.
- A anatomia combina catálogos controlados do sistema com elementos customizados pelo usuário. Identidades oficiais e customizadas são distintas. Grupos musculares e músculos específicos são entidades distintas; músculos específicos podem ter papel principal, secundário ou estabilizador.
- O nome é o único campo de conteúdo obrigatório no cadastro do exercício. Informações técnicas, anatômicas e biomecânicas são opcionais. A identidade do exercício não depende de seu uso em uma ficha.
- A prescrição pertence à posição do exercício dentro de um circuito, não à identidade reutilizável do exercício.
- Informações biomecânicas são opcionais, extensíveis e revisáveis; nenhum catálogo científico adicional está aprovado.
- Uma ficha é uma prescrição editável, composta por circuitos; cada circuito contém exercícios ordenados.
- A prescrição pertence à posição do exercício na ficha. Para exercício simples, comporta séries, carga em quilogramas e um modo de execução: repetições, duração ou falha genérica. Para exercício conjugado, cada etapa interna pode receber suas próprias séries, carga e alvo de execução. Para exercícios bilaterais, carga é simétrica (por exemplo, 10/10 kg); não há acompanhamento independente por lado.
- Drop set registra a carga de referência/máxima e um marcador de técnica drop set. Não armazena reduções individuais.
- O modo de execução prescrito é uma alternativa: quantidade definida de repetições, execução até a falha genérica ou duração em segundos. Séries e carga são configurações complementares opcionais.
- Séries e repetições, quando informadas, são inteiros positivos; duração em segundos é um inteiro positivo; carga em kg é um número finito positivo. Não há limites máximos ou arredondamento definidos.
- Não se exige registro das séries efetivamente executadas.
- Cada posição de exercício na ficha recebe uma única marcação: não marcada, realizada ou parcialmente realizada. Em exercício conjugado, a marcação abrange todas as etapas internas; não há check individual por etapa. A conclusão do treino é uma decisão independente dessas marcações.
- O proprietário pode corrigir marcações de exercícios enquanto a ocorrência estiver ativa ou depois de concluída. A correção não reabre a ocorrência, não muda sua conclusão e não altera o snapshot da ficha. Ocorrências substituídas não recebem novas correções.

## Ocorrência e histórico

- Uma ocorrência é criada quando o proprietário seleciona uma ficha para treinar. Ela preserva snapshot da estrutura da ficha e circuitos ordenados, identidade/nome do exercício e variação, estrutura e ordem das etapas internas de exercícios conjugados, instruções opcionais e valores de prescrição por etapa como estavam no momento da seleção. Histórico nunca depende somente dos documentos atuais de ficha ou exercício para renderizar esses dados.
- Cada ocorrência registra **selectedOn** como data civil local e **selectedAt** como instante ISO 8601 UTC da seleção. **selectedOn** identifica o dia da atividade; **selectedAt** preserva a ordem temporal de seleções no mesmo dia, sem determinar a apresentação visual do histórico.
- Cada ocorrência tem identidade estável. Há somente uma ocorrência ativa por proprietário. Selecionar novamente a ficha que já está ativa reabre a mesma ocorrência, sem criar outra.
- Selecionar uma ficha diferente enquanto há ocorrência ativa exige confirmação e substitui a ocorrência ativa; a substituída não conta como conclusão.
- Podem existir várias ocorrências concluídas na mesma data civil.
- A ocorrência pode ser concluída manualmente ou automaticamente na virada da data civil. Na conclusão manual, **completedOn** é a data civil local da confirmação. Na conclusão automática, **completedOn** é o dia civil imediatamente seguinte a **selectedOn**, mesmo que o navegador só persista a transição ao ser retomado dias depois. A ocorrência continua pertencendo, para fins de histórico, à data **selectedOn**.
- Histórico é o registro preservado das ocorrências e conclusões. Mudanças posteriores na ficha não reescrevem snapshots nem histórico.
- O calendário serve para consultar o histórico. O modelo inicial não agenda treinos em datas futuras.

## Transição de data civil

- A aplicação permanece no Firebase Spark: não usar Cloud Functions nem Cloud Scheduler para concluir treinos.
- A data civil é a data local do dispositivo, preservada semanticamente como `YYYY-MM-DD`, sem conversão de dia por UTC.
- A reconciliação é idempotente e executada no cliente ao retomar/usar a aplicação, seguindo o padrão de data civil de `web-hubsocial`.
- Se o navegador estiver fechado ou suspenso na virada da data, a persistência da conclusão automática ocorrerá quando a aplicação for retomada.

## Decisões explicitamente substituídas

Não fazem parte do modelo aprovado: cronômetro integrado obrigatório; botão “Change Side”; registro individual de cada série ou alteração de carga; escala de qualidade das repetições; tipos específicos de falha; etapas detalhadas de drop set; marcação individual das etapas de um exercício conjugado; automação da execução das etapas conjugadas; bi-sets/tri-sets como agrupamentos automatizados; rodadas, circuitos automatizados ou descansos com controle de execução; métricas que dependam de dados que o usuário não pretende registrar; agendamento futuro de fichas; e infraestrutura paga de tarefas agendadas.

Esses itens não devem reaparecer como requisito em contratos ou roadmap sem nova decisão explícita do produto.
