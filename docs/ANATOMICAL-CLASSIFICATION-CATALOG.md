# Catálogo anatômico de classificações musculares

Status: catálogo controlado aprovado; 45 classificações vigentes. A especificação para produção dos assets está em [ANATOMICAL-PRODUCTION-MATRIX.md](ANATOMICAL-PRODUCTION-MATRIX.md), que define recortes, vistas, camadas, dependências e estado das licenças.

Este documento define o catálogo controlado de classificações musculares do WorkoutPlan. A classificação é destinada ao mapeamento visual de exercícios, não à descrição exaustiva de toda a musculatura recrutada.

## Princípios

- O catálogo contém unidades anatômicas visualmente representáveis e úteis para mapear exercícios.
- Uma entrada pode representar um músculo individual ou um grupo muscular/funcional anatomicamente justificável.
- Grupos e músculos individuais ocupam o mesmo nível; não há hierarquia obrigatória entre eles.
- O nome canônico pode ser técnico. Termos populares e nomes fitness são sinônimos de busca, não necessariamente o nome exibido como cânone.
- Cada classificação deverá ter componentes anatômicos documentados e uma ou mais vistas de referência para destaque visual.
- Músculos secundários, estabilizadores e estruturas identificadas no enriquecimento podem permanecer no detalhamento anatômico sem criar novas classificações.
- O catálogo pode crescer ou ser subdividido quando uma estrutura tiver representação visual própria, clara e útil. A quantidade total de entradas não é limitada a 22.
- Um exercício pode ter de zero a oito classificações, ordenadas qualitativamente por predominância. Não são percentuais e não é obrigatório preencher oito posições.
- A ausência de classificação é permitida quando não há finalidade muscular predominante relevante. Uma classificação pendente por insuficiência do catálogo deve ser distinguida internamente de um exercício sem classificação anatômica.

## Catálogo aprovado

| # | Região | Classificação |
|---:|---|---|
| 1 | Peitoral | Peitoral maior |
| 2 | Tórax lateral | Serrátil anterior |
| 3 | Abdômen | Reto abdominal |
| 4 | Abdômen | Oblíquo externo do abdome |
| 5 | Abdômen | Oblíquo interno do abdome |
| 6 | Abdômen | Transverso do abdome |
| 7 | Costas | Latíssimo do dorso |
| 8 | Costas | Trapézio |
| 9 | Costas | Romboides |
| 10 | Costas | Músculos eretores da espinha |
| 11 | Costas | Redondo maior |
| 12 | Ombros | Músculo deltoide |
| 13 | Ombros | Supraespinal |
| 14 | Ombros | Infraespinal |
| 15 | Ombros | Redondo menor |
| 16 | Ombros | Subescapular |
| 17 | Braços | Bíceps braquial |
| 18 | Braços | Músculo braquial |
| 19 | Braços | Braquiorradial |
| 20 | Braços | Tríceps braquial |
| 21 | Antebraços | Flexores do punho e dos dedos |
| 22 | Antebraços | Extensores do punho e dos dedos |
| 23 | Antebraços | Pronadores do antebraço |
| 24 | Quadril | Glúteo máximo |
| 25 | Quadril | Glúteo médio |
| 26 | Quadril | Glúteo mínimo |
| 27 | Quadril | Tensor da fáscia lata |
| 28 | Quadril | Adutores do quadril |
| 29 | Quadril | Iliopsoas |
| 30 | Coxas | Reto femoral |
| 31 | Coxas | Vasto lateral |
| 32 | Coxas | Vasto medial |
| 33 | Coxas | Vasto intermédio |
| 34 | Coxas | Bíceps femoral |
| 35 | Coxas | Semitendíneo |
| 36 | Coxas | Semimembranáceo |
| 37 | Pernas | Gastrocnêmio |
| 38 | Pernas | Sóleo |
| 39 | Pernas | Dorsiflexores do tornozelo |
| 40 | Pernas | Fibulares |
| 41 | Tronco lateral | Quadrado lombar |
| 42 | Perna posterior profunda | Tibial posterior |
| 43 | Pescoço | Esternocleidomastoideo |
| 44 | Antebraços | Supinador |
| 45 | Quadril | Rotadores laterais profundos do quadril |

## Limite de associações por exercício

Um exercício pode ter **até oito classificações** do catálogo, ordenadas qualitativamente por predominância. O intervalo válido é de zero a oito; não existe obrigação de preencher todas as posições.

A ampliação de quatro para oito atende exercícios compostos e movimentos em que várias regiões têm participação relevante, sem transformar a lista em inventário fisiológico de todos os músculos recrutados. A IA deve selecionar apenas classificações com relevância informativa demonstrável para a execução concreta; estabilizadores incidentais e participantes de baixa relevância permanecem no detalhamento anatômico complementar.

A ordem representa predominância qualitativa, não percentual, medição de ativação ou hierarquia de importância universal. Não se deve preencher posições artificiais para atingir o limite. O limite de oito não determina a quantidade de elementos que a interface precisa exibir simultaneamente.

## Apresentação visual das associações

O limite de oito é um limite de dados, não um limite de composição da tela. Para evitar poluição visual:

- O mapa anatômico destaca **uma classificação por vez**. A seleção de outra classificação troca o destaque, em vez de acumular oito cores sobrepostas.
- Abaixo do mapa, as **três primeiras associações** podem aparecer como resumo compacto, preservando a ordem de predominância.
- As associações restantes ficam atrás de uma ação discreta, como “Ver todas (N)”, em lista recolhida. Ao expandir, aparecem como itens da mesma lista e com a mesma nomenclatura e identidade visual.
- Selecionar qualquer item da lista destaca sua região no mapa. A posição na lista comunica predominância; cor, tamanho, saturação ou posição espacial não devem codificar rank.
- Não criar categorias artificiais como “músculos principais” e “músculos extras” no catálogo, nem mover entradas para outro catálogo por causa da posição 4–8. Todas continuam sendo associações do mesmo tipo e do mesmo catálogo.
- Não colorir simultaneamente todas as associações no corpo. Se houver comparação simultânea no futuro, deverá ser uma visualização explicitamente solicitada e controlada, não o estado padrão.

Essa apresentação preserva a informação completa sem exigir que o mapa corporal represente todas as associações ao mesmo tempo. O número de associações não altera a ordem nem a identidade das classificações no catálogo.

## Inventário anatômico visual — cobertura atual e manutenção

O catálogo vigente contém **45 classificações**. A matriz definitiva de produção visual documenta individualmente as 45 entradas e organiza sua produção em famílias regionais compartilhadas. Cada classificação deverá manter uma ficha anatômica com:
- definição e escopo da unidade representada;
- músculos componentes (quando for um grupo);
- estruturas incluídas e excluídas para evitar sobreposição com outras entradas;
- sinônimos e termos alternativos de busca;
- região corporal e posição anatômica;
- vistas necessárias (anterior, posterior, lateral e/ou profunda);
- referência anatômica/visual confiável;
- critérios de destaque e limites da área visual;
- exercícios de referência para testar a utilidade do mapeamento.

A revisão deve prestar atenção especial a agrupamentos funcionais e possíveis sobreposições, incluindo flexores/extensores do punho e dedos, Iliopsoas, dorsiflexores do tornozelo e fibulares. Os componentes definitivos não devem ser inferidos apenas pelo nome da classificação.

## Limites

Este catálogo não é um inventário anatômico completo. Não inclui automaticamente todos os músculos identificados no enriquecimento por IA, nem determina como o usuário deve organizar circuitos ou fichas. Circuitos continuam sendo agrupamentos livres, independentes das classificações anatômicas.

A aprovação do catálogo não autoriza atribuir automaticamente classificações aos exercícios já cadastrados, modificar dados de produção ou executar migrações. Essas ações exigem revisão e autorização próprias.

## Finalidade do catálogo e relação com os exercícios

O catálogo anatômico é uma **lista predefinida e controlada de musculaturas/regiões musculares** para as quais o aplicativo oferece representação visual própria no mapa anatômico. Sua finalidade é facilitar a identificação da musculatura e informar o usuário sobre as regiões relacionadas ao exercício. Não é um inventário completo de todos os músculos do corpo nem uma lista criada livremente a cada enriquecimento.

Os exercícios são cadastrados como entidades independentes. No enriquecimento, a IA analisa cada exercício e propõe associações com uma ou mais entradas já existentes no catálogo, considerando a execução concreta do exercício e a predominância muscular. A IA pode descrever músculos secundários, estabilizadores e detalhes biomecânicos como informação complementar, sem que isso obrigue a criação de novas entradas no catálogo.

A criação ou subdivisão de entradas do catálogo é uma decisão de produto/curadoria, orientada pela utilidade informativa e pela possibilidade de representação visual clara. A IA não amplia o catálogo automaticamente apenas por identificar outra estrutura anatômica.

## Limite de associações por exercício

Cada exercício pode ter de zero a **oito associações** do catálogo, ordenadas qualitativamente por predominância. O limite não é uma meta, não representa percentuais e não exige preencher todas as posições. A interface apresenta as três primeiras como resumo e mantém as demais recolhidas em “Ver todas (N)”; o mapa destaca uma classificação por vez.


## Autorização de ampliação do catálogo

Está autorizada a ampliação do cadastro de classificações anatômicas sempre que a análise do mapa demonstrar que uma musculatura ou subdivisão merece representação própria. A inclusão deve ser fundamentada em dois critérios: **distinção visual clara** na representação regional/camada apropriada e **utilidade informativa** para identificar a musculatura e mapear exercícios.

Essa autorização permite acrescentar novas entradas durante a construção e revisão da matriz, sem exigir uma aprovação individual prévia para cada candidata que atenda aos critérios. Cada inclusão deve ser documentada com escopo anatômico, vistas/camadas, limites em relação às classificações existentes e justificativa visual/funcional. A autorização não transforma toda estrutura identificável em entrada obrigatória nem autoriza atribuições automáticas a exercícios existentes.


## Ampliação aprovada — braço e antebraço

A revisão visual regional acrescenta três entradas ao catálogo, totalizando **25 classificações**:

- **Músculo braquial:** músculo individual do compartimento anterior do braço, profundo ao bíceps braquial. Tem ventre e posição próprios, pode ser mostrado em camada profunda e possui relevância direta em exercícios de flexão do cotovelo.
- **Braquiorradial:** músculo individual superficial na região lateral do antebraço proximal, com contorno visual identificável e relevância em movimentos de flexão do cotovelo, especialmente em pegadas neutras.
- **Pronadores do antebraço:** grupo funcional formado pelo pronador redondo e pronador quadrado. O pronador redondo é visível na camada superficial anterior; o pronador quadrado exige vista profunda distal. O grupo é útil para informar movimentos de pronação e exercícios específicos de antebraço.

### Escopo corrigido dos grupos existentes

- **Flexores do punho e dos dedos:** inclui os flexores extrínsecos do punho e dos dedos; não inclui pronador redondo, pronador quadrado, braquial ou braquiorradial.
- **Extensores do punho e dos dedos:** inclui os extensores extrínsecos do punho e dos dedos; não inclui braquiorradial, supinador, ancôneo ou abdutor longo do polegar.
- O pronador redondo não deve ser incluído entre os flexores do punho/dedos apenas por compartilhar o compartimento anterior.
- O braquiorradial não deve ser classificado como extensor do punho: sua ação relevante é a flexão do cotovelo.

O braquial, braquiorradial e pronadores passam a ser entradas do catálogo por terem identidade anatômica própria, representação visual viável e utilidade informativa. Não se criam entradas separadas para coracobraquial, ancôneo ou supinador nesta revisão; permanecem como estruturas complementares, sujeitas a reavaliação se a cobertura futura justificar.


## Ampliação aprovada — tórax e costas

A matriz visual de tórax e costas acrescenta duas entradas ao catálogo, totalizando **27 classificações**:

- **Serrátil anterior:** músculo individual da parede torácica lateral, com digitizações costais visualmente reconhecíveis e inserção na face costal da borda medial da escápula. Tem função relevante na protração, rotação superior e estabilização da escápula; justifica destaque próprio.
- **Redondo maior:** músculo individual da região posterior da axila, inferior ao redondo menor e distinto do manguito rotador. Tem ventre e trajeto identificáveis em camada posterior profunda e participa de extensão, adução e rotação medial do braço; justifica associação própria em exercícios de puxada/remada quando predominante.

O **peitoral menor** permanece como estrutura complementar nesta revisão: é anatomicamente distinto e pode ser mostrado em camada profunda, mas sua utilidade como alvo predominante de exercícios do catálogo geral ainda não justifica uma entrada separada. O subclávio e os músculos intercostais também permanecem fora do catálogo de mapeamento de exercícios nesta etapa.

As porções clavicular e esternocostal do peitoral maior continuam como sub-regiões visuais de uma única classificação. O catálogo não cria entradas distintas apenas para separar cabeças ou porções de um mesmo músculo quando a associação ao exercício pode ser explicada pelo detalhe visual.


## Revisão aprovada — abdômen e tronco profundo

A classificação genérica **Musculatura abdominal** foi substituída por quatro entradas anatomicamente distinguíveis, totalizando **30 classificações** no catálogo:

- **Reto abdominal:** músculo vertical anterior, com interseções tendíneas que podem ser mostradas como detalhes visuais, não como músculos separados.
- **Oblíquo externo do abdome:** camada lateral superficial, com fibras orientadas inferomedialmente.
- **Oblíquo interno do abdome:** camada lateral intermediária, profunda ao oblíquo externo, com orientação de fibras diferente.
- **Transverso do abdome:** camada lateral mais profunda, com fibras predominantemente transversais; exige recorte profundo.

O **quadrado lombar** já possui entrada própria no catálogo e permanece distinto dos eretores da espinha. O **psoas maior** permanece contemplado na classificação Iliopsoas, sem duplicação nesta etapa. Multífidos, piramidal do abdome e diafragma permanecem como estruturas complementares: apesar de anatomicamente identificáveis em referências especializadas, não justificam neste momento entradas próprias para o mapa geral de exercícios.


## Revisão aprovada — quadril e glúteos

A classificação **Glúteo médio e mínimo** foi dividida em duas entradas, pois os músculos podem ser mostrados em camadas distintas: o glúteo médio é mais superficial e o glúteo mínimo fica profundo a ele. Foi acrescentado **Tensor da fáscia lata**, músculo superficial anterolateral do quadril, com ventre e trajeto próprios até o trato iliotibial.

Registro histórico da etapa: o catálogo passou de 30 para **32 classificações**. Na auditoria transversal posterior, Adutores do quadril foi mantido como grupo e Flexores do quadril foi renomeado para Iliopsoas, com escopo restrito a psoas maior e ilíaco. Os rotadores laterais profundos do quadril permanecem complementares nesta etapa: são estruturas pequenas, em camada profunda e com utilidade visual mais específica. Nenhuma associação é aplicada automaticamente aos exercícios existentes.


## Revisão aprovada — coxas e pernas

As classificações coletivas **Quadríceps femoral**, **Isquiotibiais** e **Tríceps sural** foram substituídas por classificações dos ventres musculares que têm identidade e camada visual próprias:

- Quadríceps: **Reto femoral**, **Vasto lateral**, **Vasto medial** e **Vasto intermédio**.
- Isquiotibiais: **Bíceps femoral**, **Semitendíneo** e **Semimembranáceo**.
- Tríceps sural: **Gastrocnêmio** e **Sóleo**.

O catálogo passa de 32 para **38 classificações**. As cabeças do gastrocnêmio podem ser mostradas como sub-regiões do mesmo músculo, sem criar entradas separadas. O plantar permanece complementar. Sartório, grácil, poplíteo e músculos profundos do compartimento posterior também permanecem complementares nesta revisão, por não terem utilidade suficiente como alvos primários do mapa geral. Dorsiflexores do tornozelo e fibulares permanecem como grupos funcionais, com seus componentes detalhados na ilustração. Nenhuma associação é aplicada automaticamente aos exercícios existentes.


## Revisão aprovada — pé e tornozelo

Foi acrescentado **Tibial posterior** como classificação própria. É um músculo extrínseco profundo do compartimento posterior da perna, com tendão que passa atrás do maléolo medial e inserções no mediopé; tem papel relevante na inversão e no suporte dinâmico do arco medial. Sua anatomia é representável em recorte medial profundo e sua função é útil para mapear exercícios específicos de inversão e controle do arco.

A classificação **Dorsiflexores do tornozelo** permanece como grupo funcional, incluindo tibial anterior, extensor longo do hálux, extensor longo dos dedos e fibular terceiro. **Fibulares** permanece como grupo, com fibular longo e curto. O catálogo passa de 38 para **39 classificações**.

A musculatura intrínseca do pé, embora visualmente organizada em quatro camadas plantares e uma região dorsal própria, permanece como detalhamento anatômico complementar nesta etapa, sem classificação primária coletiva. A grande quantidade de músculos pequenos e a baixa especificidade de muitos exercícios gerais não justificam uma entrada adicional neste momento. Extensores curtos, interósseos, lumbricais, abdutores e flexores curtos dos dedos podem ser mostrados como estruturas contextuais quando o exercício exigir. Nenhuma associação é aplicada automaticamente aos exercícios existentes.


## Escopos anatômicos aprovados — auditoria transversal

As decisões abaixo fecham as pendências de composição e nomenclatura. Elas refinam o escopo das entradas existentes; não criam associações automáticas para exercícios.

### Adutores do quadril

Composição canônica do grupo para o mapa: **adutor longo, adutor curto, adutor magno, grácil e pectíneo**. O pectíneo tem ações combinadas de flexão e adução, mas permanece incluído no grupo por sua posição e contribuição adutora. O obturador externo permanece como estrutura complementar dos rotadores laterais profundos; sua ação adutora secundária não o torna componente do destaque coletivo nesta taxonomia.

### Iliopsoas

A antiga classificação **Flexores do quadril** passa a se chamar **Iliopsoas**. Seu escopo é o músculo psoas maior e o músculo ilíaco. O psoas menor, quando presente, não integra o destaque principal. Reto femoral e tensor da fáscia lata permanecem nas próprias classificações; sartório, pectíneo, adutores e outros auxiliares podem ser descritos como participantes secundários conforme a execução, sem serem agregados ao Iliopsoas.

### Dorsiflexores e fibulares

- **Dorsiflexores do tornozelo:** tibial anterior, extensor longo do hálux, extensor longo dos dedos e fibular terceiro.
- **Fibulares:** fibular longo e fibular curto.
- O fibular terceiro pertence somente ao grupo Dorsiflexores nesta taxonomia.

### Flexores do punho e dos dedos

Componentes do grupo: **flexor radial do carpo, palmar longo, flexor ulnar do carpo, flexor superficial dos dedos, flexor profundo dos dedos e flexor longo do polegar**. O pronador redondo e o pronador quadrado pertencem a Pronadores do antebraço. Braquiorradial é flexor do cotovelo, não componente deste grupo.

### Extensores do punho e dos dedos

Componentes do grupo: **extensor radial longo do carpo, extensor radial curto do carpo, extensor ulnar do carpo, extensor dos dedos, extensor do dedo mínimo, extensor longo do polegar, extensor curto do polegar e extensor do indicador**. Braquiorradial, supinador e ancôneo não integram o grupo. O abdutor longo do polegar também não integra a classificação, pois sua ação principal é abdução do polegar.

### Grupos e músculos individuais

Não associar simultaneamente uma classificação coletiva e um músculo que já seja componente dela para representar a mesma participação no mesmo exercício. A exceção exige justificativa explícita de que a associação representa uma função/região distinta, e não duplicação do mesmo tecido. Exemplos: não combinar Iliopsoas com uma descrição duplicada de psoas maior; não combinar Adutores do quadril com adutor longo como duas associações equivalentes.

### Outros grupos mantidos

- **Manguito rotador:** conjunto anatômico de supraespinal, infraespinal, redondo menor e subescapular; essas quatro estruturas são classificações individuais. O redondo maior permanece independente.
- **Romboides:** romboide maior e romboide menor; não inclui trapézio nem levantador da escápula.
- **Músculos eretores da espinha:** iliocostal, longuíssimo e espinal; não inclui multífidos nem quadrado lombar.
- **Pronadores do antebraço:** pronador redondo e pronador quadrado; não inclui supinador.
- **Dorsiflexores/Fibulares:** respeitar a separação explícita acima para evitar duplicação do fibular terceiro.

A documentação dos grupos define o que o mapa destaca. Não impede que o enriquecimento descreva músculos sinergistas, estabilizadores ou ações secundárias em texto complementar.


## Auditoria de cobertura visual — ombro e pescoço

A auditoria identificou que o grupo **Manguito rotador** era visualmente heterogêneo para o mapa: seus quatro componentes ocupam faces/camadas distintas e têm funções que correspondem a exercícios diferentes. A entrada coletiva foi substituída por quatro classificações individuais:

- **Supraespinal:** fossa supraespinal, vista posterior superior, parcialmente coberto pelo trapézio/deltoide e arco coracoacromial.
- **Infraespinal:** fossa infraespinal, vista posterior profunda da escápula.
- **Redondo menor:** margem lateral posterior da escápula, inferior ao infraespinal e superior ao redondo maior.
- **Subescapular:** face costal/anterior da escápula, vista anterior profunda.

O conjunto continua podendo aparecer como contexto anatômico chamado “manguito rotador”, mas esse nome não é mais uma classificação associável ao exercício. A seleção de exercício deve indicar o músculo específico quando houver evidência suficiente; a estabilização coletiva pode permanecer no texto complementar.

Foi acrescentado **Esternocleidomastoideo** como classificação própria. É um músculo superficial do pescoço, com ventre e limites reconhecíveis em vista anterolateral, e tem utilidade informativa para exercícios de flexão, inclinação lateral e rotação cervical. A inclusão não cria classificações genéricas para toda a musculatura cervical profunda.

O catálogo passa de 39 para **43 classificações**: a substituição de uma entrada coletiva por quatro individuais acrescenta três, e o esternocleidomastoideo acrescenta uma.


## Ampliação aprovada — auditoria por exercícios sentinela

A auditoria de cobertura por exercícios sentinela identificou duas lacunas com utilidade própria e representação visual viável. O catálogo passa de 43 para **45 classificações**:

- **Supinador (#44):** músculo individual do compartimento posterior profundo do antebraço proximal, com trajeto oblíquo em torno do terço proximal do rádio. Exige vista lateral/posterolateral profunda, com referências ao rádio, ulna e cotovelo. A supinação resistida é um padrão sentinela específico; a contribuição do bíceps varia com a posição do cotovelo. Não integra os extensores do punho e dos dedos.
- **Rotadores laterais profundos do quadril (#45):** grupo funcional formado por piriforme, obturador interno, obturador externo, gêmeo superior, gêmeo inferior e quadrado femoral. Exige vista posterior profunda do quadril, após afastar glúteo máximo, médio e mínimo conforme necessário. O grupo é útil para exercícios específicos de rotação lateral resistida e deve permanecer distinto das classificações glúteas superficiais.

O obturador externo integra este grupo funcional para fins de representação dos rotadores laterais profundos; isso não altera a decisão de não incluí-lo em Adutores do quadril. A associação simultânea de um músculo componente e do grupo não deve ocorrer para representar a mesma participação no mesmo exercício.

A inclusão não autoriza atribuições automáticas a exercícios existentes. A IA só poderá propor essas classificações após análise da execução concreta e revisão humana, conforme as regras gerais do enriquecimento.
