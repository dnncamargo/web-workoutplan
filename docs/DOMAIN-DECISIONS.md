# WorkoutPlan — decisões de domínio aprovadas

Este documento consolida decisões de produto aprovadas para orientar o Incremento 2. São contratos de produto; não afirmam que modelos ou funcionalidades já estejam implementados. Os contratos conceituais e TypeScript propostos estão em [INCREMENT-2-CONTRACTS.md](INCREMENT-2-CONTRACTS.md). Não reabrir decisões aprovadas no handoff de implementação.

## Produto e acesso

- WorkoutPlan é uma aplicação pessoal, web e mobile-first, para apresentar fichas digitais, orientar sua execução e manter histórico simples de atividades realizadas.
- Cada pessoa usa a própria conta. Dados pessoais, seleção, marcações, conclusão e edição são privados ao proprietário autenticado.
- Fichas disponíveis e seus circuitos podem ser visualizados publicamente, sem estado ou fluxo separado de rascunho/publicação no modelo inicial. A autorização deve poder ser expressa por Firebase Security Rules; configuração pública de cliente não substitui regras de acesso.
- A experiência prioriza celular. A interface desktop adapta a mesma hierarquia de produto.

## Exercícios e fichas

- Há uma biblioteca de exercícios com identidade de exercício-base e variações. A identidade do exercício pode ser reutilizada em fichas diferentes.
- A anatomia combina catálogos controlados do sistema com elementos customizados pelo usuário. Identidades oficiais e customizadas são distintas. Grupos musculares e músculos específicos são entidades distintas; músculos específicos podem ter papel principal, secundário ou estabilizador.
- O nome é o único campo de conteúdo obrigatório no cadastro do exercício. Informações técnicas, anatômicas e biomecânicas são opcionais. A identidade do exercício não depende de seu uso em uma ficha.
- A prescrição pertence à posição do exercício dentro de um circuito, não à identidade reutilizável do exercício.
- Informações biomecânicas são opcionais, extensíveis e revisáveis; nenhum catálogo científico adicional está aprovado.
- Uma ficha é uma prescrição editável, composta por circuitos; cada circuito contém exercícios ordenados.
- Prescrição simples comporta séries quando aplicáveis, carga em quilogramas, repetições, duração, indicação genérica de falha e drop set. Para exercícios bilaterais, carga é simétrica (por exemplo, 10/10 kg); não há acompanhamento independente por lado.
- Drop set registra a carga de referência/máxima e um marcador de técnica drop set. Não armazena reduções individuais.
- Não se exige registro das séries efetivamente executadas.
- Exercícios da ficha podem ser marcados como realizados ou parcialmente realizados. A conclusão do treino é uma decisão independente dessas marcações.

## Ocorrência e histórico

- Uma ocorrência é criada quando o proprietário seleciona uma ficha para treinar. Ela preserva snapshot da estrutura da ficha e circuitos ordenados, identidade/nome do exercício e variação, e valores de prescrição como estavam no momento da seleção. Histórico nunca depende somente dos documentos atuais de ficha ou exercício para renderizar esses dados.
- Cada ocorrência tem identidade estável. Há somente uma ocorrência ativa por proprietário. Selecionar novamente a ficha que já está ativa reabre a mesma ocorrência, sem criar outra.
- Selecionar uma ficha diferente enquanto há ocorrência ativa exige confirmação e substitui a ocorrência ativa; a substituída não conta como conclusão.
- Podem existir várias ocorrências concluídas na mesma data civil.
- A ocorrência pode ser concluída manualmente ou automaticamente na virada da data civil.
- Histórico é o registro preservado das ocorrências e conclusões. Mudanças posteriores na ficha não reescrevem snapshots nem histórico.
- O calendário serve para consultar o histórico. O modelo inicial não agenda treinos em datas futuras.

## Transição de data civil

- A aplicação permanece no Firebase Spark: não usar Cloud Functions nem Cloud Scheduler para concluir treinos.
- A data civil é a data local do dispositivo, preservada semanticamente como `YYYY-MM-DD`, sem conversão de dia por UTC.
- A reconciliação é idempotente e executada no cliente ao retomar/usar a aplicação, seguindo o padrão de data civil de `web-hubsocial`.
- Se o navegador estiver fechado ou suspenso na virada da data, a persistência da conclusão automática ocorrerá quando a aplicação for retomada.

## Decisões explicitamente substituídas

Não fazem parte do modelo aprovado: cronômetro integrado obrigatório; botão “Change Side”; registro individual de cada série ou alteração de carga; escala de qualidade das repetições; tipos específicos de falha; etapas detalhadas de drop set; rodadas, circuitos automatizados ou descansos com controle de execução; métricas que dependam de dados que o usuário não pretende registrar; agendamento futuro de fichas; e infraestrutura paga de tarefas agendadas.

Esses itens não devem reaparecer como requisito em contratos ou roadmap sem nova decisão explícita do produto.
