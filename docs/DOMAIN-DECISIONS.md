# WorkoutPlan — decisões de domínio aprovadas

Este documento consolida decisões de produto aprovadas para orientar o Incremento 2. São contratos de produto; não afirmam que modelos ou funcionalidades já estejam implementados. Os contratos conceituais e TypeScript propostos estão em [INCREMENT-2-CONTRACTS.md](INCREMENT-2-CONTRACTS.md). Não reabrir decisões aprovadas no handoff de implementação.

## Produto e acesso

- WorkoutPlan é uma aplicação pessoal, web e mobile-first, para apresentar fichas digitais, orientar sua execução e manter histórico simples de atividades realizadas.
- Cada pessoa usa a própria conta. Dados pessoais, seleção, marcações, conclusão e edição são privados ao proprietário autenticado.
- Fichas disponíveis e seus circuitos podem ser visualizados publicamente, sem estado ou fluxo separado de rascunho/publicação no modelo inicial. A representação pública contém somente os dados necessários para exibição, sem **ownerId**, histórico ou informações pessoais. A autorização deve poder ser expressa por Firebase Security Rules; configuração pública de cliente não substitui regras de acesso.
- A experiência prioriza celular. A interface desktop adapta a mesma hierarquia de produto.

## Exercícios e fichas

- Há uma biblioteca de exercícios executáveis, cada um com identidade própria e reutilizável em fichas diferentes. Cada exercício pode ter de zero a oito classificações anatômicas do catálogo controlado, ordenadas qualitativamente por predominância. Cada classificação pode representar um grupo muscular ou um músculo individual, ambos no mesmo nível, sem hierarquia obrigatória entre eles. Músculos secundários/estabilizadores e articulações são informações complementares. Não há entidade de exercício-base/variação nem agrupamento intermediário de famílias.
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

## Classificação e ordenação

- As classificações anatômicas usam nomenclatura anatômica; nomes populares e fitness podem ser termos alternativos de busca, não o cânone.
- Cada exercício pode ter de zero a oito classificações do catálogo, ordenadas qualitativamente por predominância. Grupos musculares e músculos individuais ocupam o mesmo nível. Não se exige preencher oito associações; exercícios sem finalidade muscular predominante podem permanecer sem classificação.
- A organização de exercícios por classificação deve considerar todas as associações do catálogo, respeitando sua ordem de predominância. A ordenação alfabética do nome do exercício permanece aplicável dentro de cada agrupamento; exercícios sem classificação não recebem uma classificação artificial.
- Fichas são listadas alfabeticamente pelo nome.
- A ordem dos circuitos e dos exercícios dentro de cada ficha é definida pelo usuário e deve ser preservada exatamente; nenhuma ordenação automática pode alterá-la.

## Ocorrência e histórico

- Uma ocorrência é criada quando o proprietário seleciona uma ficha para treinar. Ela preserva snapshot da estrutura da ficha e circuitos ordenados, identidade/nome do exercício, suas classificações anatômicas ordenadas e estrutura e ordem das etapas internas de exercícios conjugados, instruções opcionais e valores de prescrição por etapa como estavam no momento da seleção. Histórico nunca depende somente dos documentos atuais de ficha ou exercício para renderizar esses dados.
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


## Decisões aprovadas para o Incremento 6 — enriquecimento por IA

As decisões específicas de IA e governança do conteúdo estão detalhadas em [AI-ENRICHMENT-DECISIONS.md](AI-ENRICHMENT-DECISIONS.md). Ficam aprovados:

- Pesquisa sob demanda pelo Research Agent usando DeepSeek Flash via OpenRouter e busca web.
- Validação textual pelo Validation Agent usando Qwen4 35B A3B (`qwen/qwen4-35b-a3b`), sem segunda pesquisa independente.
- Ausência de validação visual automática por IA; o usuário inspeciona imagens e vídeos e decide sua aceitação.
- Aprovação humana explícita de cada afirmação/recurso antes de ser tratado como conteúdo aceito.
- Dossiê separado do agregado estrutural do exercício, com fontes, versões, pareceres, edições e decisões rastreáveis.
- Controle de custo por limites de tokens e buscas, uma validação por dossiê como padrão e revalidação direcionada.
- Modelos configuráveis no servidor; OpenRouter API key exclusivamente server-side.

Essas decisões não autorizam por si só a implementação. Autenticação server-side, persistência, armazenamento de mídia, segurança, limites concretos e compatibilidade dos modelos permanecem sujeitos à auditoria técnica descrita no handoff do Incremento 6.

## Classificação anatômica visual — catálogo aprovado

- O catálogo-base contém 22 classificações, definidas em [ANATOMICAL-CLASSIFICATION-CATALOG.md](ANATOMICAL-CLASSIFICATION-CATALOG.md), mas não é fechado.
- A granularidade depende da possibilidade de representação visual: qualquer músculo individual ou grupo anatômico/funcional que possa ser destacado e diferenciado visualmente com clareza e tenha utilidade para mapear exercícios pode constituir uma classificação própria.
- Não é necessário manter agrupamentos amplos apenas para reduzir o número de entradas. O catálogo pode crescer ou subdividir grupos quando a representação visual justificar.
- O limite de oito classificações é por exercício, não por catálogo. Cada exercício pode ter de zero a oito associações, ordenadas qualitativamente por predominância; não são percentuais e não é obrigatório preencher oito posições.
- Os nomes **Flexores do antebraço** e **Extensores do antebraço** foram aprovados como **Flexores do punho e dos dedos** e **Extensores do punho e dos dedos**, respectivamente.
- O inventário visual registra a evolução da cobertura e dos critérios regionais em [ANATOMICAL-VISUAL-INVENTORY.md](ANATOMICAL-VISUAL-INVENTORY.md).
- A especificação vigente para seleção e produção dos assets é [ANATOMICAL-PRODUCTION-MATRIX.md](ANATOMICAL-PRODUCTION-MATRIX.md), com a matriz das 45 classificações, famílias regionais e dependências de vistas/camadas.
- Componentes, sinônimos, região, vistas e limites de destaque devem ser documentados para cada classificação antes da implementação visual.
- Músculos secundários e estabilizadores podem permanecer no detalhamento do enriquecimento, sem classificação própria, salvo quando forem visualmente distinguíveis e úteis para mapear exercícios.
- A aprovação não autoriza atribuição automática às fichas/exercícios existentes nem migração de dados.

## Consolidação do catálogo anatômico e do mapa visual

- O catálogo anatômico é uma lista predefinida e controlada de musculaturas/regiões musculares que possuem representação visual própria no mapa do aplicativo. Sua finalidade é facilitar a identificação e informar o usuário; não pretende enumerar toda a musculatura humana.
- Exercícios são cadastrados independentemente do catálogo. O enriquecimento por IA analisa a execução do exercício e propõe associações com entradas existentes do catálogo, considerando a predominância muscular.
- A IA não cria entradas no catálogo automaticamente. Músculos secundários, estabilizadores e detalhes anatômicos podem permanecer como informação complementar do enriquecimento.
- Cada exercício pode ter até oito associações com o catálogo, ordenadas qualitativamente por predominância. O limite de oito é de dados; a composição estética da interface usa destaque de uma região por vez e lista progressivamente expandida. Não é um limite fisiológico ou percentual de ativação. Não é obrigatório preencher oito posições.
- A inclusão ou subdivisão de musculaturas no catálogo é uma decisão de curadoria baseada na utilidade informativa e na possibilidade de representação visual clara.
- As propostas de associação geradas por IA continuam sujeitas ao fluxo de revisão/aprovação humana definido para o enriquecimento; a existência de uma entrada no catálogo não significa que ela já esteja atribuída a exercícios existentes.

- **Ampliação autorizada do catálogo anatômico:** durante a construção da matriz visual, é permitido acrescentar classificações quando a musculatura/subdivisão puder ser destacada com clareza e tiver utilidade informativa própria para o mapa e para a associação de exercícios. Cada inclusão deve ser documentada e evitar sobreposição ambígua com entradas existentes. A autorização para ampliar o catálogo não autoriza atribuir automaticamente novas classificações aos exercícios já cadastrados.

## Ampliação do catálogo — braço e antebraço

A matriz visual de braço e antebraço amplia o catálogo-base de 22 para **25 classificações**, acrescentando:
- **Músculo braquial** — músculo individual, anterior e profundo ao bíceps braquial.
- **Braquiorradial** — músculo individual, superficial na face lateral do antebraço proximal.
- **Pronadores do antebraço** — grupo funcional composto por pronador redondo e pronador quadrado, representados em camadas diferentes.

Os grupos **Flexores do punho e dos dedos** e **Extensores do punho e dos dedos** não incluem pronadores, braquiorradial, supinador, ancôneo ou abdutor longo do polegar. A classificação deve seguir a ação e a identidade anatômica da musculatura, não apenas o compartimento em que ela se encontra.

A ampliação não aplica classificações automaticamente aos exercícios já existentes. O limite atual é de até oito associações ordenadas por predominância.

## Ampliação do catálogo — tórax e costas

A matriz visual de tórax e costas amplia o catálogo de 25 para **27 classificações**, acrescentando:
- **Serrátil anterior** — músculo individual da parede torácica lateral, visualmente identificável por suas digitizações costais e relevante na protração/rotação superior e estabilização da escápula.
- **Redondo maior** — músculo individual posterior da axila, distinto do redondo menor e do manguito rotador, com relevância em extensão, adução e rotação medial do braço.

O peitoral menor, subclávio e músculos intercostais permanecem como estruturas complementares nesta revisão, sem classificação própria no mapa de exercícios gerais. As porções do peitoral maior permanecem sub-regiões visuais de uma única classificação.

A ampliação não aplica classificações automaticamente aos exercícios já existentes. O limite atual é de até oito associações ordenadas por predominância.

## Revisão do catálogo — abdômen e tronco profundo

A classificação ampla **Musculatura abdominal** foi substituída por quatro entradas independentes:
- Reto abdominal.
- Oblíquo externo do abdome.
- Oblíquo interno do abdome.
- Transverso do abdome.

A separação é justificada pela identidade anatômica, orientação das fibras, profundidade e possibilidade de representação em camadas coloridas distintas. O catálogo passa de 27 para **30 classificações**.

O quadrado lombar já possui classificação própria e permanece distinto dos eretores da espinha. O psoas maior permanece contemplado em Iliopsoas. Multífidos, piramidal do abdome e diafragma permanecem complementares nesta revisão. Nenhuma associação é aplicada automaticamente a exercícios existentes.

## Revisão do catálogo — quadril e glúteos

A classificação **Glúteo médio e mínimo** foi dividida em **Glúteo médio** e **Glúteo mínimo**. A distinção é representável em camadas: o médio é superficial ao mínimo, e ambos têm identidade anatômica e funções próprias, embora atuem em sinergia na abdução e estabilização pélvica.

Foi acrescentado **Tensor da fáscia lata** como classificação própria. É um músculo superficial anterolateral, com ventre identificável e continuidade pelo trato iliotibial; sua participação em abdução, flexão e rotação medial do quadril e estabilização funcional justifica destaque independente.

O catálogo passou de 30 para **32 classificações** nesta etapa histórica. Adutores do quadril permaneceu como grupo e Flexores do quadril foi posteriormente renomeado para Iliopsoas. Naquele momento, os rotadores laterais profundos foram mantidos como estruturas complementares; essa avaliação foi superada pela auditoria posterior de exercícios sentinela, que aprovou a classificação própria **Rotadores laterais profundos do quadril (#45)**. Nenhuma associação é aplicada automaticamente a exercícios existentes.

## Revisão do catálogo — coxas e pernas

As classificações coletivas **Quadríceps femoral**, **Isquiotibiais** e **Tríceps sural** foram desmembradas para refletir músculos com identidade anatômica, camada e possibilidade de destaque visual próprios:

- Quadríceps femoral → Reto femoral, Vasto lateral, Vasto medial e Vasto intermédio.
- Isquiotibiais → Bíceps femoral, Semitendíneo e Semimembranáceo.
- Tríceps sural → Gastrocnêmio e Sóleo.

O catálogo passa de 32 para **38 classificações**. As cabeças medial e lateral do gastrocnêmio permanecem sub-regiões do mesmo músculo. Plantar, sartório e poplíteo permanecem complementares nesta revisão; grácil integra Adutores do quadril. Dorsiflexores do tornozelo e fibulares permanecem grupos, com seus músculos componentes descritos na matriz visual. Nenhuma associação é aplicada automaticamente a exercícios existentes.

## Revisão do catálogo — pé e tornozelo

Foi acrescentado **Tibial posterior** como classificação própria, por sua identidade anatômica, posição profunda no compartimento posterior, trajeto tendíneo medial e relevância funcional na inversão e no suporte dinâmico do arco medial do pé.

**Dorsiflexores do tornozelo** permanecem como grupo funcional (tibial anterior, extensor longo do hálux, extensor longo dos dedos e fibular terceiro); **Fibulares** permanece como grupo (fibular longo e curto). O catálogo passa de 38 para **39 classificações**.

Os músculos intrínsecos do pé permanecem complementares, apesar de sua representação em quatro camadas plantares e uma região dorsal. Não se cria uma classificação coletiva nesta etapa: a granularidade muscular é alta e a utilidade como alvo primário não está suficientemente demonstrada para o mapa geral. Podem ser mostrados como contexto em exercícios específicos de controle dos dedos e dos arcos. Nenhuma associação é aplicada automaticamente a exercícios existentes.

## Revisão transversal do catálogo e limite de associações

O limite máximo por exercício foi ampliado de quatro para **oito classificações**. A mudança acomoda exercícios compostos com várias regiões musculares relevantes sem exigir que toda musculatura recrutada seja promovida a associação de catálogo. A seleção continua restrita às classificações com relevância informativa para a execução concreta; estabilizadores incidentais e músculos de participação secundária baixa permanecem no detalhamento complementar.

A ordem de zero a oito associações é qualitativa e não percentual. O limite de oito é de dados, não de exibição simultânea.

### Regra de apresentação para preservar a estética

- O mapa anatômico destaca uma classificação por vez; selecionar outra substitui o destaque anterior.
- A interface pode resumir as três primeiras associações em uma lista compacta.
- As posições seguintes ficam recolhidas atrás de “Ver todas (N)” e continuam na mesma lista, sem nova categoria ou catálogo.
- Selecionar qualquer associação revela sua região no mapa.
- A ordem da lista comunica predominância. Cor, tamanho e saturação não codificam rank.
- Não se acumulam oito cores no corpo nem se criam grupos artificiais “principais”/“extras”. Todas as entradas mantêm a mesma identidade e pertencem ao mesmo catálogo.

### Auditoria transversal — itens agora resolvidos

Os itens abaixo foram inicialmente registrados como propostas e estão encerrados pela seção de decisões aprovadas que segue:
1. Composição de Adutores do quadril.
2. Renomeação e escopo de Iliopsoas.
3. Separação de fibular terceiro em Dorsiflexores e fibulares longo/curto em Fibulares.
4. Componentes completos dos grupos flexores e extensores do punho/dedos.
5. Regra contra duplicação entre grupos e músculos componentes.


## Fechamento da auditoria transversal — decisões aprovadas

As propostas anteriormente registradas como pendentes foram aprovadas e passam a orientar o catálogo:

- **Adutores do quadril:** adutor longo, adutor curto, adutor magno, grácil e pectíneo. Obturador externo fica excluído de Adutores e integra a classificação funcional **Rotadores laterais profundos do quadril (#45)**.
- **Iliopsoas:** classificação renomeada e com escopo aprovado, restrito a psoas maior e ilíaco. Psoas menor, quando presente, não compõe o destaque canônico. Reto femoral e tensor da fáscia lata mantêm suas entradas próprias; outros auxiliares ficam no detalhamento complementar.
- **Dorsiflexores do tornozelo:** tibial anterior, extensor longo do hálux, extensor longo dos dedos e fibular terceiro. **Fibulares:** fibular longo e fibular curto.
- **Flexores do punho e dos dedos:** flexor radial do carpo, palmar longo, flexor ulnar do carpo, flexor superficial dos dedos, flexor profundo dos dedos e flexor longo do polegar. Pronadores ficam excluídos.
- **Extensores do punho e dos dedos:** extensor radial longo do carpo, extensor radial curto do carpo, extensor ulnar do carpo, extensor dos dedos, extensor do dedo mínimo, extensor longo do polegar, extensor curto do polegar e extensor do indicador. Braquiorradial, supinador, ancôneo e abdutor longo do polegar ficam excluídos.
- **Não duplicação:** não associar um grupo e um de seus músculos componentes para representar a mesma participação no mesmo exercício, salvo justificativa funcional específica e documentada.
- **Manguito rotador:** conjunto anatômico formado por supraespinal, infraespinal, redondo menor e subescapular, agora representados como quatro classificações individuais.
- **Romboides:** romboide maior e menor.
- **Eretores da espinha:** iliocostal, longuíssimo e espinal; multífidos e quadrado lombar permanecem distintos.

O limite de zero a oito associações e a divulgação progressiva permanecem aprovados. Essas definições não atribuem classificações automaticamente a exercícios já cadastrados e não autorizam migração de dados.


## Auditoria de cobertura visual — ombro e pescoço

A classificação coletiva **Manguito rotador** foi substituída por quatro entradas individuais: **Supraespinal, Infraespinal, Redondo menor e Subescapular**. A decisão considera que os músculos ocupam vistas/camadas distintas e têm ações relevantes diferentes, de modo que a associação coletiva poderia destacar regiões que não correspondem ao exercício. O conjunto continua sendo descrito como manguito rotador no contexto anatômico, mas não existe como uma quinta classificação associável.

Foi acrescentado **Esternocleidomastoideo** como classificação individual de pescoço. Sua posição superficial anterolateral, limites visuais claros e participação em movimentos cervicais justificam destaque próprio. As cabeças esternal e clavicular permanecem sub-regiões do mesmo músculo.

O catálogo passa de 39 para **43 classificações**: substituição de uma entrada coletiva por quatro individuais (+3) e inclusão do esternocleidomastoideo (+1). Deltoide permanece uma classificação com três sub-regiões selecionáveis; romboides, eretores da espinha e os grupos funcionais aprovados permanecem coletivos.

Nenhuma associação foi atribuída automaticamente aos exercícios já cadastrados.


## Consolidação da auditoria de cobertura visual

O catálogo controlado passou de 39 para **43 classificações** após a auditoria de cobertura:
- A antiga entrada coletiva **Manguito rotador** foi substituída por **Supraespinal, Infraespinal, Redondo menor e Subescapular** (+3 entradas).
- **Esternocleidomastoideo** foi incluído como classificação individual do pescoço (+1 entrada).

O conjunto “manguito rotador” permanece como contexto anatômico, não como classificação associável. O deltoide continua como uma classificação com porções anterior, média e posterior selecionáveis como sub-regiões visuais. A musculatura cervical profunda permanece complementar nesta etapa.

Os escopos aprovados de Adutores do quadril, Iliopsoas, grupos do antebraço, Dorsiflexores e Fibulares foram mantidos. Grácil é componente de Adutores do quadril; obturador externo permanece complementar. Tibial posterior é uma classificação própria, não um músculo complementar.

A auditoria não atribui classificações automaticamente a exercícios existentes e não altera código, IDs, polígonos ou dados de produção.


## Auditoria de cobertura por exercícios sentinela — decisão consolidada

A auditoria transversal de exercícios sentinela ampliou o catálogo anatômico controlado de 43 para **45 classificações**:

- **Supinador:** nova classificação individual do antebraço proximal profundo, justificada por identidade anatômica, possibilidade de destaque em vista lateral/posterolateral profunda e utilidade em exercícios de supinação resistida.
- **Rotadores laterais profundos do quadril:** nova classificação de grupo funcional composto por piriforme, obturador interno, obturador externo, gêmeo superior, gêmeo inferior e quadrado femoral. Justifica-se por sua identidade funcional, camada posterior profunda e utilidade em exercícios específicos de rotação lateral resistida.

O obturador externo integra o grupo de rotadores laterais profundos para fins de mapeamento e continua excluído da composição de Adutores do quadril. Não associar grupo e componente para representar a mesma participação no mesmo exercício.

A auditoria também avaliou exercícios de pegada e movimentos finos da mão. Os músculos intrínsecos da mão são visualmente organizáveis em compartimentos tenar, hipotênar e intermediário, mas permanecem fora do catálogo nesta rodada até que o escopo de exercícios do produto confirme demanda consistente por oposição do polegar, abdução/adução dos dedos e controle intrínseco. Flexores e extensores extrínsecos continuam cobrindo os padrões gerais de pegada e movimentos de punho/dedos.

Levantador da escápula, musculatura cervical profunda/posterior, multífidos e intrínsecos do pé permanecem complementares. Deltoide e trapézio permanecem classificações únicas com sub-regiões visuais selecionáveis; não foram subdivididos no catálogo nesta rodada.

A auditoria não atribuiu classificações automaticamente aos exercícios existentes e não alterou código, IDs, polígonos, migrações ou dados de produção. A matriz completa e os exercícios sentinela estão documentados em [ANATOMICAL-VISUAL-INVENTORY.md](ANATOMICAL-VISUAL-INVENTORY.md).


## Especificação definitiva de produção visual anatômica

A matriz documental de produção foi consolidada em [ANATOMICAL-PRODUCTION-MATRIX.md](ANATOMICAL-PRODUCTION-MATRIX.md), tomando o catálogo vigente de **45 classificações** como fonte de verdade. O plano propõe **20 famílias regionais compartilháveis** e **44 configurações de vista/camada**, preservando a seleção independente das classificações e as sub-regiões aprovadas para deltoide e trapézio.

A matriz explicita a exposição das estruturas profundas, as referências ósseas, as sobreposições, os componentes dos grupos funcionais, os recortes independentes e as estruturas contextuais. A classificação nº 44 (Supinador) e a nº 45 (Rotadores laterais profundos do quadril) são tratadas como entradas vigentes, não como elementos complementares.

A seleção e a produção de imagens ainda não ocorreram. As licenças de assets candidatos permanecem pendentes; nenhuma imagem de referência foi presumida como liberada para uso. Esta consolidação não cria novas classificações, não atribui associações automaticamente aos exercícios e não altera código, IDs definitivos, polígonos, migrações ou dados de produção.
