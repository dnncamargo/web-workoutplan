# WorkoutPlan — decisões de domínio aprovadas

Este documento consolida decisões de produto aprovadas para orientar o Incremento 2. São contratos de produto; não afirmam que modelos ou funcionalidades já estejam implementados. Não reabrir estas decisões no handoff de implementação.

## Produto e acesso

- WorkoutPlan é uma aplicação pessoal, web e mobile-first, para apresentar fichas digitais, orientar sua execução e manter histórico simples de atividades realizadas.
- Cada pessoa usa a própria conta. Dados pessoais, seleção, marcações, conclusão e edição são privados ao proprietário autenticado.
- Fichas publicadas e seus circuitos podem ser visualizados publicamente. A autorização deve poder ser expressa por Firebase Security Rules; configuração pública de cliente não substitui regras de acesso.
- A experiência prioriza celular. A interface desktop adapta a mesma hierarquia de produto.

## Exercícios e fichas

- Há uma biblioteca de exercícios com identidade de exercício-base e variações. A identidade do exercício pode ser reutilizada em fichas diferentes.
- Informações anatômicas e biomecânicas são opcionais, extensíveis e revisáveis. Não há catálogo ou taxonomia fechada aprovada.
- Uma ficha é uma prescrição editável, composta por circuitos; cada circuito contém exercícios ordenados.
- Prescrição simples comporta séries quando aplicáveis, carga, repetições, duração, indicação genérica de falha e drop set. Não se exige registro das séries efetivamente executadas.
- Exercícios da ficha podem ser marcados como realizados ou parcialmente realizados. A conclusão do treino é uma decisão independente dessas marcações.

## Ocorrência e histórico

- Uma ocorrência é criada quando o proprietário seleciona uma ficha para treinar. Ela preserva um snapshot da ficha como estava no momento da seleção.
- Há somente um treino ativo por vez. Selecionar outra ficha enquanto há treino ativo substitui a seleção somente após confirmação; essa substituição não conta como conclusão.
- A ocorrência pode ser concluída manualmente ou automaticamente na virada da data civil.
- Histórico é o registro preservado das ocorrências e conclusões. Mudanças posteriores na ficha não reescrevem snapshots nem histórico.
- O calendário serve para consultar o histórico. O modelo inicial não agenda treinos em datas futuras.

## Transição de data civil

- A aplicação permanece no Firebase Spark: não usar Cloud Functions nem Cloud Scheduler para concluir treinos.
- A reconciliação é idempotente e executada no cliente ao retomar/usar a aplicação, seguindo o padrão de data civil de `web-hubsocial`.
- Se o navegador estiver fechado ou suspenso na virada da data, a persistência da conclusão automática ocorrerá quando a aplicação for retomada.

## Decisões explicitamente substituídas

Não fazem parte do modelo aprovado: cronômetro integrado obrigatório; botão “Change Side”; registro individual de cada série ou alteração de carga; escala de qualidade das repetições; tipos específicos de falha; etapas detalhadas de drop set; rodadas, circuitos automatizados ou descansos com controle de execução; métricas que dependam de dados que o usuário não pretende registrar; agendamento futuro de fichas; e infraestrutura paga de tarefas agendadas.

Esses itens não devem reaparecer como requisito em contratos ou roadmap sem nova decisão explícita do produto.
