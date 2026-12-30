# Inventário anatômico visual — primeira revisão aprovada

Status: inventário regional e decisões de granularidade preservados como registro de evolução. Para a produção visual vigente, a especificação normativa é [ANATOMICAL-PRODUCTION-MATRIX.md](ANATOMICAL-PRODUCTION-MATRIX.md), que cobre as 45 classificações em 20 famílias regionais e 44 configurações de vista/camada. Quando um quadro histórico abaixo divergir da matriz definitiva ou das decisões consolidadas do catálogo, prevalece a matriz definitiva.

Catálogo de referência: [ANATOMICAL-CLASSIFICATION-CATALOG.md](ANATOMICAL-CLASSIFICATION-CATALOG.md).

## Critérios de mapeamento

Cada classificação deve ter uma região de destaque visual coerente. A representação não precisa mostrar fibras, inserções ou profundidade em escala clínica; precisa permitir ao usuário reconhecer a região muscular que o exercício está mapeando.

- **Anterior:** face frontal do tronco e membros.
- **Posterior:** face posterior do tronco e membros.
- **Lateral:** perfil e regiões laterais.
- **Profunda:** camada profunda quando a estrutura não puder ser distinguida na vista superficial.
- Uma classificação pode exigir mais de uma vista.
- Estruturas secundárias identificadas pela IA não precisam ser destacadas como classificações do catálogo.
- Quando duas classificações ocuparem áreas próximas, a seleção visual deve diferenciá-las sem sugerir que são músculos isolados quando representam grupos.

## Inventário inicial — referência histórica de 22 classificações

> Esta tabela registra o primeiro inventário visual e não representa mais a composição atual do catálogo. As matrizes regionais e o catálogo controlado mais recente prevalecem quando houver divergência. Na época deste primeiro inventário, o catálogo continha 43 classificações.

| # | Classificação aprovada | Componentes anatômicos preliminares | Vistas necessárias |
|---:|---|---|---|
| 1 | Peitoral maior | Porções clavicular, esternocostal e abdominal do peitoral maior. | Anterior |
| 2 | Musculatura abdominal | Reto abdominal, oblíquo externo, oblíquo interno e transverso do abdome. O transverso exige camada profunda. | Anterior, lateral e profunda |
| 3 | Latíssimo do dorso | Latíssimo do dorso. Não incluir automaticamente redondo maior. | Posterior e lateral |
| 4 | Trapézio | Porções superior, média e inferior do trapézio. | Posterior |
| 5 | Romboides | Romboide maior e romboide menor. Profundos ao trapézio. | Posterior e profunda |
| 6 | Músculos eretores da espinha | Iliocostal, longuíssimo e espinal, com delimitação por região da coluna na representação. Multífidos não devem ser incorporados automaticamente ao grupo. | Posterior e profunda |
| 7 | Músculo deltoide | Porções anterior, média/lateral e posterior do deltoide, mantidas em uma única classificação. | Anterior, lateral e posterior |
| 8 | Manguito rotador | Supraespinal, infraespinal, redondo menor e subescapular. | Posterior e anterior profunda |
| 9 | Bíceps braquial | Cabeças longa e curta do bíceps braquial. Braquial e braquiorradial permanecem como estruturas complementares, salvo revisão futura. | Anterior |
| 10 | Tríceps braquial | Cabeças longa, lateral e medial do tríceps braquial. | Posterior |
| 11 | Flexores do punho e dos dedos | Pretende representar os músculos extrínsecos flexores do punho e dos dedos, nos compartimentos anterior superficial e profundo. Não inclui bíceps, braquial ou outros flexores do cotovelo. | Anterior e profunda |
| 12 | Extensores do punho e dos dedos | Pretende representar os músculos extrínsecos extensores do punho e dos dedos, no compartimento posterior. | Posterior e profunda |
| 13 | Glúteo máximo | Glúteo máximo. | Posterior e lateral |
| 14 | Glúteo médio e mínimo | Glúteo médio e glúteo mínimo. Tensor da fáscia lata não é incluído automaticamente. | Lateral e profunda |
| 15 | Adutores do quadril | Adutor longo, curto e magno; grácil e pectíneo conforme o escopo funcional adotado. A composição visual deve explicitar os músculos efetivamente destacados. A inclusão de componentes deve depender de sua identidade anatômica e possibilidade de destaque, não apenas de participação funcional indireta. | Anterior medial, medial e profunda |
| 16 | Iliopsoas | Psoas maior e ilíaco; psoas menor não integra o destaque canônico. | Anterior profunda e posterior abdominal |
| 17 | Quadríceps femoral | Reto femoral, vasto lateral, vasto medial e vasto intermédio. | Anterior e profunda |
| 18 | Isquiotibiais | Bíceps femoral (cabeças longa e curta), semitendíneo e semimembranáceo. | Posterior |
| 19 | Tríceps sural | Gastrocnêmio (cabeças medial e lateral) e sóleo. | Posterior e profunda |
| 20 | Dorsiflexores do tornozelo | Tibial anterior, extensor longo dos dedos e extensor longo do hálux. O fibular terceiro requer decisão explícita por também pertencer ao compartimento lateral/fibular. | Anterior |
| 21 | Fibulares | Fibular longo e fibular curto. Fibular terceiro excluído; pertence a Dorsiflexores do tornozelo. | Lateral |
| 22 | Quadrado lombar | Quadrado lombar, na parede posterior do abdome, lateral à coluna lombar. | Posterior, lateral e profunda |

## Pontos anatômicos para especificação visual

### 1. Nomes dos grupos do antebraço

Os nomes atuais “Flexores do antebraço” e “Extensores do antebraço” são ambíguos em português, porque podem ser interpretados como músculos que flexionam/estendem o antebraço no cotovelo. A intenção do catálogo é mapear flexores e extensores do punho e dos dedos.

Nomes aprovados:
- **Flexores do punho e dos dedos**
- **Extensores do punho e dos dedos**

A nomenclatura explicita a unidade representada e evita confusão com flexão/extensão do cotovelo.

### 2. Iliopsoas

Classificação restrita a psoas maior e ilíaco. Reto femoral, tensor da fáscia lata, sartório, pectíneo e adutores não são componentes desta entrada; podem ser descritos como participantes auxiliares conforme a execução.

### 3. Dorsiflexores e fibulares

O fibular terceiro pode participar da dorsiflexão e está relacionado ao compartimento lateral/fibular. Para evitar sobreposição visual, recomenda-se que “Fibulares” represente fibular longo e curto; o fibular terceiro deve ser tratado como detalhe complementar dos dorsiflexores ou ter uma decisão explícita sobre sua inclusão.

### 4. Adutores do quadril

O grupo funcional é geralmente composto por adutor longo, curto e magno, grácil e pectíneo, embora a participação e a organização anatômica variem. A ficha definitiva deve registrar quais músculos serão efetivamente destacados.

### 5. Glúteo médio e mínimo

A classificação combinada é a base aprovada. Se a representação em camadas não permitir reconhecer as duas estruturas com clareza, ou se a separação trouxer utilidade própria para mapear exercícios, glúteo médio e mínimo podem virar classificações separadas.

### 6. Manguito rotador — conjunto anatômico, não classificação associável

O conjunto é composto por supraespinal, infraespinal, redondo menor e subescapular, agora representados como quatro classificações individuais. A representação exige vista posterior profunda para os três primeiros e vista anterior profunda para o subescapular.

## Exercícios sentinela para testar cobertura

A validação do inventário deve usar exercícios de diferentes padrões, não apenas exercícios de musculação isolados:

- Lunge/avanço e agachamento;
- Corrida, bicicleta e subida de escadas;
- Crunch, sit-up, elevação de pernas e prancha;
- Cadeira abdutora e adutora;
- Flexão e extensão de punho;
- Rosca de punho e exercícios de pegada;
- Remada, puxada, face pull e encolhimento;
- Desenvolvimento de ombros;
- Back extension na cadeira romana;
- Elevação de panturrilha e tibial raise;
- Exercícios de rotação externa do ombro.

Para cada exercício sentinela, validar se as classificações relevantes cabem em até oito associações, sem usar músculos secundários apenas para preencher posições.

## Referências anatômicas iniciais

As referências abaixo apoiam a revisão dos grupos e componentes; não substituem a conferência de atlas anatômico para definir os polígonos/áreas de destaque do mapa.

- [OpenStax — Muscles of the Pectoral Girdle and Upper Limbs](https://openstax.org/books/anatomy-and-physiology/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs) — compartimentos do antebraço, flexores e extensores de punho/dedos e musculatura do membro superior.
- [NCBI Bookshelf — Forearm Muscles](https://www.ncbi.nlm.nih.gov/books/NBK536975/) — compartimentos anterior e posterior do antebraço.
- [NCBI Bookshelf — Hip](https://www.ncbi.nlm.nih.gov/books/NBK526019/) — grupos musculares do quadril, adutores e abdutores.
- [NCBI Bookshelf — Pelvic Joints](https://www.ncbi.nlm.nih.gov/books/NBK538523/) — grupos funcionais do quadril e músculos relacionados à coluna.
- [NCBI Bookshelf — Quadratus Lumborum](https://www.ncbi.nlm.nih.gov/books/NBK535407/) — localização e relações anatômicas do quadrado lombar.
- [Kenhub — Hip and Thigh Muscles](https://www.kenhub.com/en/library/anatomy/hip-and-thigh-muscles) — grupos glúteos, adutores e flexores do quadril.

## Próxima etapa

A próxima etapa é construir uma matriz de representação visual para cada classificação, usando atlas anatômico ou ilustrações de referência consistentes. A matriz deverá determinar quais estruturas podem ser destacadas separadamente, quais vistas/camadas são necessárias e onde existem sobreposições. A granularidade poderá ser ampliada sempre que a representação visual justificar.

Não implementar ainda polígonos, IDs finais de catálogo, atribuições automáticas aos exercícios existentes ou migrações de dados.

## Padrão visual aprovado para o mapa anatômico

**Decisão aprovada:** as representações do mapa anatômico serão coloridas, com músculos individualizados e destaque visual identificável.

A referência estética e editorial indicada é [TeachMeAnatomy — V](https://teachmeanatomy.info/encyclopaedia/v/). O projeto pode utilizar representações regionais e ampliadas; não há exigência de um modelo corporal completo.

Diretrizes:
- **Representação regional:** mostrar apenas a região anatômica necessária para dar legibilidade e detalhe.
- **Ilustração colorida:** utilizar cores para distinguir músculos ou grupos musculares e permitir realçar a classificação selecionada.
- **Identificação individual:** cada estrutura destacada deve ter limites visuais suficientemente claros para não confundir músculos adjacentes.
- **Camadas:** quando necessário, apresentar vistas superficiais e profundas da mesma região.
- **Vistas complementares:** selecionar vistas anterior, posterior, lateral, medial ou oblíqua conforme a anatomia da região.
- **Consistência gráfica:** manter linguagem de ilustração, tratamento de cores, escala e comportamento de destaque coerentes entre regiões.
- **Granularidade orientada pela representação:** uma estrutura pode receber classificação própria quando puder ser destacada com clareza e a distinção for útil ao mapa. Se a ilustração não sustentar a distinção, manter o agrupamento ou buscar outra vista/camada.

TeachMeAnatomy é uma referência de estilo, organização regional e apresentação didática. Isso **não autoriza reutilizar diretamente suas imagens**: antes de incorporar qualquer asset ao produto, verificar licença, atribuição e condições específicas de uso. A matriz deve registrar separadamente a referência anatômica consultada e a fonte/licença de cada asset candidato.

### Consequência para a matriz

A matriz deixa de pressupor pranchas de corpo inteiro. Para cada classificação, deverá registrar:
1. região e recorte visual;
2. vista necessária;
3. camada anatômica (superficial, intermediária ou profunda);
4. estruturas que precisam aparecer juntas para dar contexto;
5. possibilidade de destaque individual e eventuais sobreposições;
6. decisão de manter agrupado, subdividir ou buscar referência adicional;
7. referência anatômica e situação de licença do material candidato.

A matriz deve ser construída por região, podendo usar mais de uma ilustração para a mesma classificação quando isso melhorar a clareza.

## Matriz visual — ombros e cintura escapular

**Escopo desta etapa:** deltoide, trapézio, quatro músculos do antigo manguito rotador, romboides e esternocleidomastoideo. A matriz considera recortes regionais ampliados, ilustração colorida e camadas superficiais/profundas. Estruturas adicionais identificadas durante a análise são registradas como candidatas, não como entradas aprovadas automaticamente.

### Visão geral da região

A região deve ser representada por recortes complementares, sem exigir uma única prancha que reúna todas as camadas:

1. **Ombro anterior e lateral:** deltoide anterior e médio, contorno do ombro e transição para o braço.
2. **Ombro posterior e escápula superficial:** deltoide posterior e trapézio, com contexto da escápula.
3. **Ombro posterior profundo / escápula exposta:** remoção visual seletiva de camadas superficiais para mostrar manguito rotador e romboides.
4. **Ombro anterior profundo:** vista específica para o subescapular na face anterior da escápula. Pode ser um recorte separado, sem necessidade de representar todo o tórax.
5. **Pescoço anterolateral superficial:** esternocleidomastoideo bilateral, com esterno, clavícula e processo mastoide como referências discretas.

### Matriz por classificação

| Classificação atual | Componentes e subdivisões visualmente relevantes | Recorte, vista e camada | Clareza e sobreposição | Recomendação para o catálogo |
|---|---|---|---|---|
| Músculo deltoide | Porções anterior, média/lateral e posterior. As três porções pertencem ao mesmo músculo, mas ocupam faces distintas e podem ser coloridas separadamente. | Ombro ampliado; vistas anterior, lateral e posterior; camada superficial. | Boa distinção entre as porções em vistas combinadas. Uma única vista não mostra todas com a mesma clareza. O deltoide cobre parte dos músculos profundos do ombro. | Manter a entrada atual como grupo por enquanto; representar as três porções como sub-regiões visuais selecionáveis. Reavaliar entradas separadas se a experiência de mapa e os exercícios sentinela demonstrarem utilidade própria. |
| Trapézio | Porções superior, média e inferior. | Recorte posterior da nuca, cintura escapular e dorso superior; camada superficial. | As porções podem ser diferenciadas por orientação e localização, embora sejam contínuas e formem um único músculo. Cobre os romboides e parte da musculatura profunda escapular. | Manter uma entrada de catálogo com três sub-regiões visuais. Não criar três classificações apenas porque as porções podem ser coloridas separadamente; exigir utilidade real para distinguir exercícios. |
| Supraespinal | Músculo supraespinal. | Ombro posterior superior, vista posterior profunda; fossa supraespinal. | Ventre próprio, parcialmente coberto por trapézio/deltoide; tendão passa sob o arco coracoacromial. | Classificação individual; destacar sem incluir os demais músculos do manguito. |
| Infraespinal | Músculo infraespinal. | Ombro posterior, vista posterior profunda; fossa infraespinal. | Grande ventre triangular abaixo da espinha da escápula; distinto do redondo menor, embora seus tendões se aproximem distalmente. | Classificação individual; destacar sem incluir os demais músculos do manguito. |
| Redondo menor | Músculo redondo menor. | Ombro posterior lateral, vista posterior profunda; margem lateral da escápula. | Faixa estreita inferior ao infraespinal e superior ao redondo maior. | Classificação individual; manter separação clara do redondo maior. |
| Subescapular | Músculo subescapular. | Ombro anterior profundo; face costal da escápula, vista anterior com remoção/afastamento do plano anterior. | Amplo ventre em leque na face anterior da escápula; não pode ser representado corretamente na vista posterior. | Classificação individual; exige recorte anterior profundo. |
| Romboides | Romboide menor e romboide maior. | Recorte posterior da escápula; camada profunda, após afastar/remover o trapézio. | Podem ser diferenciados pela posição superior/inferior e pelas inserções na borda medial da escápula. Não são adequadamente identificáveis na vista superficial intacta. | Manter a classificação coletiva; representar os dois componentes em camada profunda. Subdividir apenas se houver utilidade demonstrável no mapeamento de exercícios. |

### Estruturas adjacentes identificadas — candidatas para avaliação

Estas estruturas aparecem na região e podem ter valor informativo, mas não passam a integrar o catálogo automaticamente:

| Estrutura | Possibilidade visual | Tratamento nesta etapa |
|---|---|---|
| Serrátil anterior | Pode ser mostrado em vista lateral/anterior, com digitizações sobre as costelas e relação com a borda medial da escápula. | Classificação própria já aprovada; retirar da lista de candidatas. |
| Levantador da escápula | Visível em recorte posterior profundo, entre região cervical e ângulo superior da escápula. | Manter como detalhe anatômico complementar por enquanto; avaliar utilidade independente antes de incluir no catálogo. |
| Redondo maior | Estrutura distinta, inferior ao redondo menor e próxima ao latíssimo do dorso. | Classificação própria já aprovada; não confundir com redondo menor. |
| Peitoral menor | Músculo anterior profundo, relacionado ao processo coracoide e às costelas. | Candidato complementar; não confundir com peitoral maior. Avaliar necessidade de classificação própria em exercícios específicos. |
| Coracobraquial | Estrutura anterior do braço proximal, próxima à axila. | Fora do escopo principal do mapa de ombro nesta etapa; pode aparecer como contexto anatômico sem classificação própria. |
| Esternocleidomastoideo | Músculo superficial anterolateral do pescoço, com cabeças esternal e clavicular que convergem superiormente. | Classificação própria; mostrar em vista anterolateral, com as duas cabeças como sub-regiões do mesmo músculo. |

### Regras de composição das ilustrações

- O esternocleidomastoideo deve ser mostrado em recorte próprio do pescoço, sem colorir automaticamente o trapézio ou músculos cervicais profundos.
- A ilustração superficial não deve pintar estruturas profundas como se estivessem expostas. A camada profunda deve indicar visualmente a remoção ou transparência seletiva da estrutura sobreposta.
- O deltoide deve poder ser destacado sem ocultar a relação espacial com o manguito rotador; a camada profunda deve mostrar o que fica sob ele.
- O trapézio deve ser removível/ocultável na vista posterior profunda para revelar os romboides e estruturas escapulares adjacentes.
- Os músculos supraespinal, infraespinal e redondo menor devem ter destaque individual na vista posterior profunda; o subescapular exige vista anterior profunda. Não reunir os quatro como um único alvo selecionável.
- As porções do deltoide e do trapézio podem ser coloridas em tons distinguíveis, preservando uma cor-base coerente por músculo/classificação e uma cor de seleção para o estado ativo do mapa.
- As ilustrações devem manter referências ósseas discretas (clavícula, acrômio, espinha e borda da escápula, cabeça do úmero) para orientar o usuário, sem competir visualmente com os músculos.

### Exercícios sentinela para validar esta região

| Exercício/padrão | Associações a testar | O que a representação precisa demonstrar |
|---|---|---|
| Elevação lateral | Deltoide, com predominância da porção média/lateral | Possibilidade de destacar a porção média sem criar obrigatoriamente uma nova entrada de catálogo. |
| Elevação frontal | Deltoide, com predominância da porção anterior | Distinção da porção anterior em relação à porção média. |
| Crucifixo inverso / reverse fly | Deltoide posterior; romboides e trapézio podem ser complementares conforme execução | Separar a musculatura posterior do ombro dos retratores escapulares. |
| Encolhimento | Trapézio, com ênfase superior | Mostrar a porção superior sem sugerir que todo o trapézio é igualmente predominante. |
| Remada com retração escapular | Romboides e trapézio, conforme execução | Diferenciar romboides profundos do trapézio superficial. |
| Rotação externa do ombro | Infraespinal e redondo menor, conforme execução | Diferenciar os dois rotadores laterais profundos e não destacar o subescapular. |
| Rotação interna do ombro | Subescapular, além de outros motores conforme execução | Validar a vista anterior profunda e não destacar automaticamente os músculos posteriores do manguito. |
| Desenvolvimento de ombros | Deltoide; tríceps e outras estruturas podem aparecer como complementares conforme execução | Verificar se a associação principal permanece compreensível e visualmente limpa. |

A ordem final das associações de cada exercício deve ser definida pelo enriquecimento considerando a execução concreta; a tabela acima lista alvos de validação, não atribuições finais nem percentuais.

### Referências consultadas para esta matriz

- [NCBI — Sternocleidomastoid Muscle](https://www.ncbi.nlm.nih.gov/books/NBK532881/): posição superficial, cabeças de origem e ações cervicais do esternocleidomastoideo.
- [TeachMeAnatomy — Intrinsic Muscles of the Shoulder](https://teachmeanatomy.info/upper-limb/muscles/shoulder/intrinsic./): organização dos músculos intrínsecos do ombro, deltoide e quatro componentes do manguito rotador.
- [OpenStax — Muscles of the Pectoral Girdle and Upper Limbs](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs): grupos musculares da cintura escapular e relação do manguito rotador com a articulação do ombro.
- [Kenhub — Shoulder Muscles](https://www.kenhub.com/en/library/anatomy/shoulder-muscles): distinção entre camadas superficiais e profundas e localização dos romboides profundos ao trapézio.
- [StatPearls / NCBI — Anatomy, Shoulder and Upper Limb, Shoulder](https://www.ncbi.nlm.nih.gov/books/NBK536933/): componentes e funções dos músculos intrínsecos do ombro.
- [Hospital for Special Surgery — Shoulder Muscle Anatomy](https://www.hss.edu/health-library/move-better/shoulder-muscle-anatomy): visão geral clínica dos músculos do manguito rotador, deltoide e estabilizadores escapulares.

As fontes acima fundamentam a identificação e as relações anatômicas. Não definem licença para reutilização de imagens. A seleção de assets e seus direitos de uso será verificada separadamente antes de qualquer incorporação ao produto.

### Resultado desta etapa

- As classificações aprovadas nesta revisão permanecem no catálogo-base; o limite por exercício é tratado separadamente.
- Deltoide e trapézio terão sub-regiões visuais, sem subdivisão imediata das entradas do catálogo.
- Supraespinal, infraespinal, redondo menor, subescapular e romboides terão destaques individuais nas camadas profundas.
- Serrátil anterior e redondo maior já são classificações próprias; não permanecem como candidatas.
- Nenhuma associação é aplicada automaticamente a exercícios existentes; nenhum polígono, ID definitivo ou migração é implementado nesta etapa.

## Autorização para ampliar o catálogo durante a matriz

A ampliação do cadastro está autorizada quando a análise regional demonstrar que uma musculatura ou subdivisão:
- pode ser destacada com clareza em uma vista/camada adequada;
- oferece informação útil e identificável ao usuário;
- não duplica de forma ambígua uma classificação existente.

Quando esses critérios forem atendidos, a matriz pode propor e registrar a nova entrada sem interromper o trabalho para pedir autorização individual. Documentar nome canônico, componentes, recorte, vistas/camadas, limites e justificativa. A autorização não significa criar uma entrada para todo músculo identificado e não aplica associações automaticamente aos exercícios existentes.

## Matriz visual — braço e antebraço

**Escopo:** braço anterior/posterior e antebraço anterior/posterior, com recortes regionais ampliados, ilustração colorida e camadas superficiais, intermediárias e profundas.

### Organização dos recortes

1. **Braço anterior superficial:** bíceps braquial e contorno do compartimento anterior.
2. **Braço anterior profundo:** braquial e coracobraquial, com o bíceps refletido/removido.
3. **Braço posterior superficial:** cabeças longa e lateral do tríceps braquial.
4. **Braço posterior profundo:** cabeça medial do tríceps, após afastar as cabeças superficiais; incluir ancôneo como contexto anatômico.
5. **Antebraço anterior superficial:** flexores superficiais e pronador redondo.
6. **Antebraço anterior intermediário/profundo:** flexor superficial dos dedos, flexor profundo dos dedos, flexor longo do polegar e pronador quadrado.
7. **Antebraço posterior superficial:** extensores superficiais e braquiorradial na margem lateral.
8. **Antebraço posterior profundo:** extensores profundos do polegar/indicador e supinador.
9. **Vista lateral do cotovelo e antebraço proximal:** braquiorradial em relação ao bíceps, braquial e músculos extensores radiais.

### Matriz por classificação

| Classificação | Componentes anatômicos | Recorte, vista e camada | Clareza e sobreposição | Decisão |
|---|---|---|---|---|
| Bíceps braquial | Cabeças longa e curta. | Braço anterior; superficial. Vista anterior e oblíqua. | Muito evidente superficialmente; as duas cabeças podem ser diferenciadas proximalmente, mas convergem no ventre distal/tendão. | Manter uma entrada; porções podem ser destacadas como sub-regiões, sem separar o catálogo por cabeça. |
| Músculo braquial | Braquial. | Braço anterior profundo, principalmente distal ao bíceps; mostrar bíceps refletido ou removido. | Delimitação própria e relevante; oculto em boa parte pela massa do bíceps na vista superficial. | **Nova entrada de catálogo.** É um flexor do cotovelo com identidade visual e funcional própria; relevante para curls e informação anatômica. |
| Tríceps braquial | Cabeças longa, lateral e medial. | Braço posterior; superficial para longa/lateral e profunda para medial. | Cabeça medial fica em grande parte coberta pelas cabeças longa e lateral; a vista profunda é necessária. | Manter uma entrada; representar as três cabeças em camadas, sem subdividir o catálogo neste momento. |
| Braquiorradial | Braquiorradial. | Face lateral do antebraço proximal, vista lateral e anterior oblíqua; camada superficial. | Ventre superficial e contorno característico entre braço distal e antebraço. Não é extensor do punho/dedos; atua principalmente na flexão do cotovelo. | **Nova entrada de catálogo.** A distinção visual e a utilidade em exercícios com pegada neutra justificam destaque próprio. |
| Flexores do punho e dos dedos | Flexor radial do carpo, palmar longo (quando presente), flexor ulnar do carpo, flexor superficial dos dedos, flexor profundo dos dedos e flexor longo do polegar. | Antebraço anterior superficial, intermediário e profundo. Vistas anterior e profunda. | Grupo amplo; músculos individuais têm trajetos distinguíveis em atlas, mas há sobreposição de ventres e tendões. | Manter como grupo visual. Não incluir pronador redondo/quadrado, braquial ou braquiorradial. |
| Extensores do punho e dos dedos | Extensor radial longo do carpo, extensor radial curto do carpo, extensor ulnar do carpo, extensor dos dedos, extensor do dedo mínimo, extensor longo do polegar, extensor curto do polegar e extensor do indicador. | Antebraço posterior superficial e profundo. Vistas posterior, lateral e profunda. | Os extensores superficiais formam o relevo posterior; os músculos profundos são mais visíveis após remoção da camada superficial. | Manter como grupo visual. Não incluir braquiorradial, supinador, ancôneo ou abdutor longo do polegar. |
| Pronadores do antebraço | Pronador redondo e pronador quadrado. | Vista anterior superficial para o pronador redondo; vista anterior profunda distal para o pronador quadrado. | São músculos separados, em níveis e regiões diferentes, mas compartilham a função de pronação. O pronador quadrado não é visível na superfície. | Grupo funcional aprovado; a seleção do grupo alcança os dois componentes em suas respectivas vistas. |
| **Supinador** | Músculo supinador. | Antebraço proximal posterolateral; vista lateral/posterolateral profunda. | Músculo profundo que envolve o rádio proximal; exige afastar os planos extensores superficiais e mostrar rádio, ulna e cotovelo como referências. | **Classificação própria nº 44**, aprovada após a auditoria por exercícios sentinela. Não integra os extensores do punho/dedos. |

### Estruturas complementares — não classificadas separadamente nesta revisão

| Estrutura | Localização e possibilidade visual | Decisão |
|---|---|---|
| Coracobraquial | Braço anterior proximal, profundo ao bíceps; pode ser exposto na vista profunda. | Manter como informação complementar. Sua utilidade para o mapa de exercícios é menos distinta que a do braquial. |
| Ancôneo | Pequeno músculo posterior do cotovelo, adjacente ao tríceps. | Mostrar como contexto em camada posterior profunda, sem entrada própria nesta etapa. |

| Abdutor longo do polegar | Compartimento posterior profundo, com tendão direcionado ao polegar. | Não incluir no grupo de extensores; manter complementar até haver utilidade para uma classificação própria ou grupo funcional de polegar. |
| Músculos intrínsecos da mão | Eminências tenar/hipotenar e regiões interósseas/lumbricais. | Fora do escopo desta matriz do antebraço; podem ser avaliados em etapa própria da mão se houver exercícios relevantes. |

### Correção anatômica do escopo dos compartimentos

A divisão em compartimentos não equivale diretamente à divisão do catálogo por ação:
- O compartimento anterior do antebraço contém flexores e pronadores.
- O compartimento posterior contém extensores, supinador e músculos relacionados ao polegar.
- O braquiorradial situa-se na região lateral do antebraço e participa da flexão do cotovelo.
- Portanto, pronador redondo não deve ser incluído em “Flexores do punho e dos dedos”, e braquiorradial não deve ser incluído em “Extensores do punho e dos dedos”.

### Exercícios sentinela para validar braço e antebraço

| Exercício/padrão | Associações a testar | Questão visual |
|---|---|---|
| Rosca direta com barra | Bíceps braquial; braquial como participação complementar | Distinguir o ventre superficial do bíceps do braquial profundo sem pintar a camada oculta. |
| Rosca Scott / preacher curl | Bíceps braquial e braquial, conforme execução | A camada profunda do braquial precisa ser identificável sem sugerir que ele é parte do bíceps. |
| Rosca martelo | Braquiorradial e braquial; bíceps também participa | Demonstrar o relevo lateral do braquiorradial e o braquial profundo. |
| Rosca inversa | Braquiorradial e extensores do punho como estabilizadores, conforme execução | Não classificar o movimento como exercício de extensores do punho apenas pela pegada pronada. |
| Tríceps na polia / extensão de cotovelo | Tríceps braquial | Mostrar as cabeças longa, lateral e medial em camadas. |
| Flexão de punho | Flexores do punho e dos dedos | Diferenciar a massa flexora anterior sem incluir pronadores como alvo principal. |
| Flexão dos dedos / pegada | Flexores do punho e dos dedos | Mostrar os trajetos dos flexores extrínsecos até os dedos. |
| Extensão de punho | Extensores do punho e dos dedos | Mostrar o compartimento posterior superficial. |
| Extensão dos dedos | Extensores do punho e dos dedos | Incluir os tendões extensores que chegam aos dedos. |
| Pronação com halter/alavanca | Pronadores do antebraço | Explicar a contribuição do pronador redondo superficial e do quadrado profundo. |
| Supinação resistida | Supinador (#44); bíceps braquial pode participar conforme a posição do cotovelo | Validar o recorte profundo posterolateral do Supinador e sua distinção dos extensores superficiais. |

As associações listadas são alvos para validação do enriquecimento, não atribuições automáticas. A predominância depende da execução concreta, da pegada, da posição articular e do objetivo do exercício.

### Referências anatômicas consultadas

- [TeachMeAnatomy — Muscles of the Upper Arm](https://teachmeanatomy.info/upper-limb/muscles/upper-arm/): compartimentos anterior/posterior, bíceps, braquial, coracobraquial e tríceps; descreve o braquial profundo ao bíceps e a cabeça medial do tríceps em plano profundo.
- [TeachMeAnatomy — Anterior Forearm](https://teachmeanatomy.info/upper-limb/muscles/anterior-forearm/): camadas superficial, intermediária e profunda do compartimento anterior; separa flexores e pronadores.
- [TeachMeAnatomy — Posterior Forearm](https://teachmeanatomy.info/upper-limb/muscles/posterior-forearm/): camadas superficial e profunda do compartimento posterior.
- [OpenStax — Muscles of the Pectoral Girdle and Upper Limbs](https://openstax.org/books/anatomy-and-physiology/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs): distinção entre músculos que movem o antebraço e músculos extrínsecos que movem punho, mão e dedos; lista os compartimentos anterior e posterior.
- [NCBI Bookshelf — Forearm Muscles](https://www.ncbi.nlm.nih.gov/books/NBK536975/): organização dos músculos do antebraço em compartimentos anterior/posterior e camadas superficiais/profundas.

As fontes sustentam a organização anatômica e as relações entre camadas. A licença de imagens específicas deve ser verificada separadamente; nenhuma imagem dessas fontes é presumida como liberada para incorporação no aplicativo.

### Resultado desta etapa

- Catálogo ampliado de 22 para **25 classificações**: músculo braquial, braquiorradial e pronadores do antebraço.
- Bíceps e tríceps permanecem como entradas únicas, com cabeças representadas em sub-regiões/camadas.
- Flexores e extensores de punho/dedos permanecem como grupos, com escopo corrigido para não confundir músculos por compartimento.
- Pronador redondo e pronador quadrado passam a compor uma classificação funcional própria.
- Coracobraquial, ancôneo e músculos intrínsecos da mão permanecem complementares. O Supinador foi posteriormente aprovado como classificação própria nº 44 na auditoria por exercícios sentinela.
- Nenhuma associação foi aplicada automaticamente a exercícios existentes; nenhum código, polígono, ID definitivo ou dado de produção foi alterado.

## Matriz visual — tórax e costas

**Escopo:** parede anterior do tórax, parede lateral torácica, região posterior escapular e dorsal, e musculatura paravertebral. A representação será regional e colorida, com camadas superficiais e profundas; não se exige uma única prancha de tronco completo.

### Organização dos recortes

1. **Peitoral anterior superficial:** peitoral maior em vista anterior, com porções clavicular e esternocostal diferenciadas como sub-regiões.
2. **Peitoral anterior profundo:** peitoral menor e estruturas da parede torácica profunda, após remoção seletiva do peitoral maior.
3. **Parede torácica lateral:** serrátil anterior em vista lateral/anterolateral, com digitizações costais e relação com escápula, peitoral maior e latíssimo do dorso.
4. **Costas superficiais:** trapézio e latíssimo do dorso em vista posterior, com deltoide e braço como referências de contexto.
5. **Costas posteriores intermediárias:** redondo maior, romboides e levantador da escápula após remoção seletiva de trapézio e/ou latíssimo do dorso.
6. **Região axilar posterior profunda:** redondo maior em relação ao redondo menor, infraespinal, cabeça longa do tríceps e úmero.
7. **Coluna posterior profunda:** eretores da espinha e, em camada ainda mais profunda, multífidos e músculos segmentares; não fundir automaticamente todos esses grupos.

### Matriz por classificação

| Classificação | Componentes anatômicos | Recorte, vista e camada | Clareza e sobreposição | Decisão |
|---|---|---|---|---|
| Peitoral maior | Porções clavicular e esternocostal; a transição inferior pode ser descrita como parte esternocostal/abdominal conforme a referência anatômica adotada, sem impor uma terceira entrada. | Tórax anterior ampliado; superficial. Vistas anterior e oblíqua. | Muito bem delimitado superficialmente; a porção clavicular e a esternocostal podem ser diferenciadas pela direção das fibras e origem. Cobre o peitoral menor. | Manter uma classificação, com sub-regiões visuais selecionáveis. |
| Serrátil anterior | Digitizações do músculo nas faces laterais das costelas, com fibras convergindo para a face costal da borda medial da escápula. | Tórax lateral/anterolateral, vista oblíqua; camada superficial lateral, com escápula em posição que não esconda toda a inserção. | Contorno em “serrilha” é visualmente reconhecível entre peitoral maior e latíssimo do dorso. Parte do músculo passa profundamente à escápula e ao peitoral. | **Nova entrada de catálogo.** Tem identidade visual própria, função informativa clara e relação com exercícios de protração/controle escapular. |
| Latíssimo do dorso | Latíssimo do dorso; não incluir redondo maior como se fosse parte do mesmo músculo. | Costas posterior e lateral; camada superficial. Vista posterior e oblíqua. | Grande superfície contínua, com limite superior próximo ao redondo maior e limite lateral próximo à região axilar. | Manter entrada própria, com limite visual separado do redondo maior na camada profunda/axilar. |
| Redondo maior | Redondo maior. Não confundir com redondo menor, que pertence ao manguito rotador. | Região posterior da axila, vista posterior oblíqua/lateral; camada intermediária após afastar deltoide/latíssimo conforme necessário. | Ventre muscular distinto, inferior ao redondo menor e com trajeto para o úmero. Pode ser encoberto pelo latíssimo do dorso e pela cabeça longa do tríceps em algumas vistas. | **Nova entrada de catálogo.** É anatomicamente distinto e visualmente representável; possui utilidade em exercícios de puxada e extensão/adução do braço. |
| Trapézio | Porções superior, média e inferior. | Costas posterior; superficial. | Já descrito na matriz de ombros. Cobre romboides e parte da região escapular profunda. | Manter uma entrada; usar porções como sub-regiões visuais. |
| Romboides | Romboide maior e menor. | Região interescapular posterior; camada profunda ao trapézio. | Os dois músculos podem ser diferenciados pela posição superior/inferior, mas não são expostos com trapézio intacto. | Manter a entrada coletiva, com componentes separados na camada profunda. |
| Músculos eretores da espinha | Iliocostal, longuíssimo e espinal. | Região paravertebral posterior, vista posterior e oblíqua; camada profunda aos músculos extrínsecos superficiais. | As três colunas podem ser distinguidas em ilustração anatômica detalhada; a separação longitudinal é clara, mas a área de cada coluna varia ao longo da coluna. | Manter a classificação coletiva por enquanto; representar as três colunas como sub-regiões. Não incluir multífidos automaticamente. |

### Estruturas complementares — não classificadas separadamente nesta revisão

| Estrutura | Possibilidade visual e utilidade | Decisão |
|---|---|---|
| Peitoral menor | Músculo distinto, profundo ao peitoral maior, indo das costelas ao processo coracoide; pode ser destacado em vista anterior profunda. Atua sobre a escápula, mas raramente é o alvo isolado em exercícios gerais. | Manter complementar; reavaliar se exercícios específicos de controle escapular justificarem classificação própria. |
| Subclávio | Pequeno músculo sob a clavícula, difícil de destacar em escala de mapa de exercícios. | Não incluir no catálogo geral. |
| Intercostais | Músculos múltiplos entre as costelas, com camadas e ações respiratórias; a representação exigiria outra finalidade de mapa. | Não incluir no catálogo de musculaturas de exercício nesta etapa. |
| Levantador da escápula | Músculo posterior do pescoço até o ângulo superior da escápula, distinguível em camada profunda. | Manter complementar; avaliar na matriz de pescoço/cintura escapular se houver utilidade própria. |
| Redondo menor | Músculo do manguito rotador, superior ao redondo maior. | Permanece no manguito rotador; não criar duplicação. |
| Serrátil posterior superior/inferior | Músculos respiratórios profundos, distintos do serrátil anterior. | Não incluir no catálogo de exercícios gerais nesta etapa. |
| Multífidos | Grupo profundo transversoespinal, situado abaixo dos eretores da espinha e visível em camada profunda. | Manter como informação complementar; não incorporar ao grupo eretor da espinha. Reavaliar na matriz de tronco profundo. |

### Exercícios sentinela para validar tórax e costas

| Exercício/padrão | Associações a testar | Questão visual |
|---|---|---|
| Supino reto | Peitoral maior; deltoide anterior e tríceps podem ser complementares ou associações conforme predominância/execução | Distinguir a porção clavicular da esternocostal sem multiplicar classificações. |
| Supino inclinado | Peitoral maior, com ênfase clavicular; deltoide anterior como participação adicional | Mostrar a sub-região clavicular no mapa sem exigir uma entrada separada. |
| Crucifixo | Peitoral maior | Mostrar a superfície e o trajeto das fibras peitorais. |
| Flexão com protração final / push-up plus | Serrátil anterior, além de peitoral/tríceps conforme fase e execução | Demonstrar a região lateral e a função escapular sem confundir com oblíquos. |
| Soco / protração escapular resistida | Serrátil anterior | Validar utilidade informativa da nova classificação. |
| Puxada alta / pulldown | Latíssimo do dorso; redondo maior e bíceps podem ser complementares ou associações conforme execução | Separar a grande superfície do latíssimo do ventre do redondo maior. |
| Remada | Latíssimo, romboides, trapézio e redondo maior podem participar conforme trajetória e cotovelo | Confirmar que o enriquecimento seleciona no máximo oito classificações relevantes, sem pintar toda a musculatura das costas. |
| Pullover | Latíssimo do dorso; peitoral maior e redondo maior podem participar conforme execução | Diferenciar latíssimo de redondo maior e peitoral. |
| Encolhimento | Trapézio, sobretudo porção superior | Reutiliza a matriz da região escapular. |
| Extensão de tronco / cadeira romana | Eretores da espinha; glúteo máximo e isquiotibiais podem participar conforme execução | Mostrar colunas paravertebrais sem incluir automaticamente multífidos. |

As associações são alvos de teste, não atribuições finais. A ordem depende da execução concreta, amplitude, trajetória, posição do braço e objetivo do exercício.

### Referências anatômicas consultadas

- [TeachMeAnatomy — Muscles of the Pectoral Region](https://teachmeanatomy.info/upper-limb/muscles/pectoral-region/): peitoral maior, peitoral menor e serrátil anterior; localização, camadas e função escapular.
- [TeachMeAnatomy — Back Muscles](https://teachmeanatomy.info/back/muscles/): organização dos músculos superficiais, intermediários e profundos do dorso.
- [UAMS — Muscles of the Back Region](https://medicine.uams.edu/neuroscience/education/medical-school-courses/human-structure-module/anatomy-tables/muscle-tables/muscles-of-the-back-region/): distinção entre latíssimo, romboides, levantador da escápula e colunas do eretor da espinha.
- [StatPearls / NCBI — Anatomy, Thorax, Serratus Anterior Muscles](https://www.ncbi.nlm.nih.gov/books/NBK531457/): digitizações costais, partes superior/intermediária/inferior e funções de protração e rotação da escápula.
- [StatPearls / NCBI — Anatomy, Back, Extrinsic Muscles](https://www.ncbi.nlm.nih.gov/books/NBK537216/): camadas extrínsecas do dorso, trapézio, latíssimo e romboides.
- [FACS — Chest Wall Best Practices Guidelines, anatomical considerations](https://www.facs.org/media/qdgliayt/2025_tr_bestpracticesguidelines_chest-wall.pdf): ilustração das camadas posteriores do tórax e relações entre trapézio, redondos, latíssimo e eretores da espinha.

As fontes fundamentam anatomia e organização regional. A licença de cada imagem candidata deve ser verificada separadamente antes de incorporação ao aplicativo.

### Resultado desta etapa

- Catálogo ampliado de 25 para **27 classificações**: serrátil anterior e redondo maior.
- Peitoral maior permanece uma entrada, com porções clavicular e esternocostal destacáveis.
- Peitoral menor, subclávio, intercostais, levantador da escápula, serráteis posteriores e multífidos permanecem complementares nesta revisão.
- Redondo maior é separado do redondo menor/manguito rotador e do latíssimo do dorso.
- Nenhuma associação foi aplicada automaticamente a exercícios existentes; nenhum código, polígono, ID definitivo ou dado de produção foi alterado.

## Matriz visual — abdômen e tronco profundo

**Escopo:** parede abdominal anterolateral, parede posterior do abdome e região paravertebral lombar. A representação será feita em recortes regionais ampliados, coloridos e em camadas; não é necessário mostrar o tronco inteiro.

### Organização dos recortes

1. **Parede abdominal anterior superficial:** reto abdominal, linha alba e interseções tendíneas como referências visuais.
2. **Parede abdominal lateral superficial:** oblíquo externo, com fibras inferomediais.
3. **Parede abdominal lateral intermediária:** oblíquo interno, após afastar o oblíquo externo.
4. **Parede abdominal lateral profunda:** transverso do abdome, após afastar as camadas superficiais.
5. **Parede posterior do abdome:** quadrado lombar e psoas maior, com coluna lombar, crista ilíaca e 12ª costela como referências.
6. **Região paravertebral posterior profunda:** eretores da espinha; camada ainda mais profunda pode mostrar multífidos como informação anatômica complementar.

### Matriz por classificação

| Classificação | Componentes anatômicos | Recorte, vista e camada | Clareza e sobreposição | Decisão |
|---|---|---|---|---|
| Reto abdominal | Par de músculos retos do abdome; interseções tendíneas transversais. | Parede anterior, vista frontal; camada superficial. | Muito bem delimitado pela bainha do reto e linha alba. Interseções tendíneas criam segmentos visuais, mas não são ventres musculares independentes. | **Entrada própria.** Representar o ventre como uma unidade por lado; não criar classificações para os “gomos”. |
| Oblíquo externo do abdome | Músculo oblíquo externo direito e esquerdo. | Parede anterolateral, vista oblíqua/lateral; camada superficial. | É a camada mais superficial dos músculos planos laterais; fibras inferomediais permitem distingui-lo do oblíquo interno. Sua aponeurose participa da bainha do reto. | **Entrada própria.** Destacar em camada superficial e permitir ocultá-lo para revelar o oblíquo interno. |
| Oblíquo interno do abdome | Músculo oblíquo interno direito e esquerdo. | Parede anterolateral, vista lateral/oblíqua; camada intermediária. | Fica profundo ao oblíquo externo e superficial ao transverso. A direção das fibras é diferente, permitindo distinção visual clara. | **Entrada própria.** Destacar em camada intermediária, sem confundir a aponeurose com ventre muscular. |
| Transverso do abdome | Músculo transverso do abdome direito e esquerdo. | Parede lateral profunda, vista lateral/oblíqua; camada mais profunda dos músculos planos. | Fibras predominantemente transversais; não é visível na superfície. Exige remoção das camadas externa e interna. | **Entrada própria.** A profundidade e a orientação própria das fibras justificam classificação independente. |
| Quadrado lombar | Quadrado lombar bilateral. | Parede posterior do abdome, vista posterior e lateral profunda; entre crista ilíaca, 12ª costela e processos transversos lombares. | Músculo distinto e bem delimitado, profundo ao plano abdominal posterior e lateral aos corpos vertebrais. | Manter a classificação existente. Mostrar em recorte próprio, não fundir com eretores da espinha. |
| Músculos eretores da espinha | Iliocostal, longuíssimo e espinal. | Região paravertebral posterior, vista posterior; camada profunda aos músculos superficiais do dorso. | Colunas longitudinais podem ser diferenciadas em atlas detalhado; multífidos ficam em plano mais profundo e medial. | Manter classificação coletiva; mostrar colunas como sub-regiões. Não incluir multífidos automaticamente. |
| Iliopsoas (relação posterior/anterior profunda) | Psoas maior e ilíaco como iliopsoas; psoas maior também forma parte da parede posterior abdominal. | Recorte posterior abdominal e anterior profundo do quadril, com continuidade até o trocânter menor. | O psoas maior é visível junto às vértebras lombares, mas sua continuidade funcional com o ilíaco exige outro recorte. | Manter na classificação Iliopsoas; não criar entrada duplicada para psoas maior. |

### Estruturas complementares — sem classificação própria nesta revisão

| Estrutura | Possibilidade visual e utilidade | Decisão |
|---|---|---|
| Multífidos | Músculos profundos transversoespinhais, visíveis após afastar/remover eretores da espinha. Relevantes para estabilidade segmentar, mas a representação exige camada posterior profunda específica. | Manter como detalhe complementar nesta etapa; reavaliar quando houver uma região própria de estabilizadores profundos da coluna. Não agrupar com eretores da espinha. |
| Piramidal do abdome | Pequeno músculo variável, anterior e inferior ao reto abdominal. | Não criar classificação: tamanho, variabilidade e utilidade para o mapa geral são insuficientes. |
| Diafragma | Grande músculo respiratório, em cúpula, separando tórax e abdome. | Não incluir no catálogo geral de musculaturas associadas a exercícios; pode ser informação complementar em contexto respiratório específico. |
| Psoas menor | Músculo variável, ausente em parcela da população e sem papel principal comparável ao iliopsoas. | Não criar classificação. |
| Intercostais | Camadas musculares entre costelas, com função respiratória. | Permanecem fora do mapa geral de exercícios nesta etapa. |

### Exercícios sentinela para validar abdômen e tronco profundo

| Exercício/padrão | Associações a testar | Questão visual |
|---|---|---|
| Crunch abdominal | Reto abdominal | Destacar o reto sem transformar interseções tendíneas em músculos separados. |
| Sit-up | Reto abdominal; flexores do quadril podem participar conforme amplitude e técnica | Diferenciar flexão do tronco da participação do quadril. |
| Elevação de pernas | Flexores do quadril; musculatura abdominal pode atuar na estabilização/retroversão pélvica conforme execução | Evitar assumir que todo exercício com pernas elevadas tem reto abdominal como predominante. |
| Abdominal oblíquo / rotação do tronco | Oblíquo externo e interno | Demonstrar camadas e orientação de fibras; a predominância depende do sentido da rotação. |
| Prancha | Reto abdominal, oblíquos e transverso como estabilizadores, conforme critério de mapeamento | Validar se o mapa comunica estabilização sem atribuir artificialmente todas as oito entradas. |
| Pallof press | Oblíquos e transverso do abdome, conforme execução | Mostrar a função anti-rotação e a camada profunda. |
| Vacuum abdominal | Transverso do abdome | Validar a utilidade de uma classificação profunda específica. |
| Inclinação lateral de tronco | Quadrado lombar e oblíquos, conforme lado e execução | Diferenciar parede lateral abdominal do quadrado lombar posterior. |
| Extensão lombar | Eretores da espinha; quadrado lombar e multífidos podem aparecer como complementares | Mostrar coluna paravertebral sem confundir camadas profundas. |

As associações são alvos de validação, não atribuições automáticas. A ordem deve refletir predominância na execução específica e não apenas participação muscular.

### Referências anatômicas consultadas

- [TeachMeAnatomy — Anterolateral Abdominal Wall](https://teachmeanatomy.info/abdomen/muscles/abdominal-wall/): camadas dos músculos planos, orientação das fibras, reto abdominal, bainha do reto e piramidal.
- [TeachMeAnatomy — Posterior Abdominal Wall](https://teachmeanatomy.info/abdomen/muscles/posterior-wall/): quadrado lombar, psoas maior, iliaco e relações da parede posterior.
- [OpenStax — Axial Muscles of the Abdominal Wall and Thorax](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-4-axial-muscles-of-the-abdominal-wall-and-thorax): quatro grupos da parede anterolateral e distinção entre camadas superficial, intermediária e profunda.
- [NCBI Bookshelf — Anatomy, Abdomen and Pelvis: Anterolateral Abdominal Wall](https://www.ncbi.nlm.nih.gov/books/NBK525975/): anatomia da parede abdominal e bainha do reto.
- [Kenhub — Abdominal Wall](https://www.kenhub.com/en/library/anatomy/anterolateral-abdominal-wall): disposição em camadas e orientação das fibras musculares.

As referências sustentam a anatomia e a organização das camadas. A licença de cada imagem candidata deve ser verificada separadamente antes de incorporação ao aplicativo.

### Resultado desta etapa

- A classificação genérica “Musculatura abdominal” foi substituída por quatro entradas: reto abdominal, oblíquo externo, oblíquo interno e transverso do abdome.
- Catálogo ampliado de 27 para **30 classificações**.
- Quadrado lombar permanece independente dos eretores da espinha.
- Psoas maior permanece contemplado em Iliopsoas, sem duplicação.
- Multífidos, piramidal do abdome, diafragma, psoas menor e intercostais permanecem complementares nesta revisão.
- Nenhuma associação foi aplicada automaticamente a exercícios existentes; nenhum código, polígono, ID definitivo ou dado de produção foi alterado.

## Matriz visual — quadril e glúteos

**Escopo:** região glútea superficial e profunda, face anterolateral do quadril, parede medial da coxa e flexores profundos do quadril. Usar recortes regionais coloridos, com vistas posterior, lateral, anterior e medial, além de camadas sobrepostas quando necessário.

### Organização dos recortes

1. **Glúteo posterior superficial:** glúteo máximo, com sacro, ílio, fêmur proximal e trato iliotibial como referências.
2. **Glúteo posterior/lateral intermediário:** glúteo médio após afastar o máximo; vista lateral pode mostrar parte do médio sem remoção completa.
3. **Glúteo lateral profundo:** glúteo mínimo após afastar o glúteo médio.
4. **Quadril anterolateral superficial:** tensor da fáscia lata, desde a crista ilíaca/espinha ilíaca anterossuperior até sua continuidade no trato iliotibial.
5. **Coxa medial:** grupo adutor em vista anterior-medial, com adutor longo, curto, magno, grácil e pectíneo identificáveis como componentes; obturador externo fica no contexto profundo dos rotadores laterais.
6. **Quadril anterior profundo:** iliopsoas, com psoas maior e ilíaco convergindo para o tendão comum; manter a referência ao compartimento lombar e à fossa ilíaca.
7. **Quadril posterior profundo:** rotadores laterais profundos como classificação própria nº 45; afastar glúteo máximo, médio e mínimo para a vista posterior. Acrescentar recorte anterior/medial profundo para o obturador externo, que integra o grupo funcional aprovado.

### Matriz por classificação

| Classificação | Componentes anatômicos | Recorte, vista e camada | Clareza e sobreposição | Decisão |
|---|---|---|---|---|
| Glúteo máximo | Glúteo máximo bilateral. | Região glútea posterior, vista posterior; camada superficial. | Grande ventre superficial que forma o contorno da nádega; cobre parte do glúteo médio e os rotadores profundos. | Manter entrada própria; não fundir com os abdutores profundos. |
| Glúteo médio | Glúteo médio bilateral, com porções/fibras anterior, média e posterior como detalhes visuais. | Vista lateral e posterior; camada intermediária, após afastar parcialmente o máximo. | Músculo em leque, superficial ao mínimo; parte anterior pode ser vista lateralmente sem remover todo o máximo. | **Entrada própria**, separada do mínimo pela camada e pela possibilidade de destaque individual. |
| Glúteo mínimo | Glúteo mínimo bilateral. | Vista lateral/posterior oblíqua; camada profunda, após afastar o médio. | Menor e profundo ao médio, com ventre e inserção próprios no trocânter maior. | **Entrada própria**, separada do médio; não exigir subdivisão por porções nesta etapa. |
| Tensor da fáscia lata | Tensor da fáscia lata bilateral. | Vista anterior-lateral do quadril e coxa proximal; camada superficial. | Pequeno ventre muscular anterolateral, próximo à espinha ilíaca anterossuperior, continuando no trato iliotibial. É distinguível do glúteo médio e do máximo. | **Nova entrada própria.** O trato iliotibial é estrutura fascial, não parte muscular a colorir como ventre. |
| Adutores do quadril | Adutor longo, curto, magno, grácil e pectíneo. | Vista medial/anterior-medial da coxa; camadas superficial e profunda. | Componentes individualizáveis em atlas por dissecção/camadas; o grupo mantém boa utilidade para o mapa geral de adução. | Manter grupo; não incluir obturador externo. |
| Iliopsoas | Psoas maior e ilíaco; outros músculos podem auxiliar a flexão sem integrar esta classificação. | Vista anterior profunda do quadril, com extensão para parede posterior abdominal. | Psoas maior e ilíaco são músculos separados que convergem em tendão comum; reto femoral e sartório são distintos. | Manter como Iliopsoas, restrito a psoas maior e ilíaco. |
| **Rotadores laterais profundos do quadril** | Piriforme, obturador interno, obturador externo, gêmeo superior, gêmeo inferior e quadrado femoral. | Vista posterior profunda para os músculos posteriores, abaixo dos planos glúteos; vista anterior/medial profunda adicional para o obturador externo. | Grupo funcional pequeno e profundo. A vista posterior não deve simular o obturador externo como se estivesse no mesmo plano dos músculos posteriores; sua posição exige um recorte complementar. | **Classificação própria nº 45**, aprovada na auditoria por exercícios sentinela. Uma seleção destaca os componentes do grupo nas vistas pertinentes; obturador externo permanece excluído de Adutores do quadril. |

### Exercícios sentinela para validar quadril e glúteos

| Exercício/padrão | Associações a testar | Questão visual |
|---|---|---|
| Hip thrust / extensão de quadril | Glúteo máximo | Destacar o máximo sem sugerir que médio/mínimo são os principais motores. |
| Agachamento | Glúteo máximo, adutores e quadríceps conforme profundidade, postura e execução | Evitar atribuição fixa a partir apenas do nome do exercício. |
| Abdução de quadril em pé/deitado | Glúteo médio, mínimo e tensor da fáscia lata | Demonstrar proximidade e distinção das três estruturas; predominância depende da posição e trajetória. |
| Abdução de quadril na polia | Glúteo médio/mínimo e tensor da fáscia lata | A vista lateral permite diferenciar ventre do TFL e glúteos. |
| Caminhada lateral com faixa | Glúteo médio/mínimo e tensor da fáscia lata | Representar estabilização pélvica e abdução sem tratar o trato iliotibial como músculo. |
| Adução de quadril na máquina/polia | Adutores do quadril | Mostrar o compartimento medial como grupo, com músculos superficiais e profundos. |
| Cadeira adutora | Adutores do quadril | Manter a classificação coletiva e não criar uma entrada por músculo adutor. |
| Elevação de joelhos / flexão de quadril | Iliopsoas e/ou reto femoral conforme execução | Diferenciar o iliopsoas profundo do reto femoral anterior. |
| Rotação externa resistida do quadril | Rotadores laterais profundos do quadril (#45), quando a execução justificar | A matriz precisa permitir inspecionar o grupo na vista posterior profunda e o obturador externo na vista anterior/medial; a associação continua dependendo da execução concreta e de revisão humana. |

As associações são hipóteses de validação visual, não prescrições nem atribuições finais. A ordem deve considerar a execução concreta, amplitude, posição da pelve, rotação e trajetória do membro.

### Referências anatômicas consultadas

- [TeachMeAnatomy — Muscles of the Gluteal Region](https://teachmeanatomy.info/Lower-limb/Muscles/Gluteal-region/): glúteos superficiais, tensor da fáscia lata e rotadores laterais profundos; camadas e funções.
- [NCBI Bookshelf — Anatomy, Bony Pelvis and Lower Limb: Gluteus Medius Muscle](https://www.ncbi.nlm.nih.gov/books/NBK557509/): relações em camadas entre glúteo máximo, médio e mínimo e estabilização pélvica.
- [NCBI Bookshelf — Anatomy, Bony Pelvis and Lower Limb: Gluteus Minimus Muscle](https://www.ncbi.nlm.nih.gov/books/NBK556144/): posição profunda do mínimo, ação abdutora e estabilizadora.
- [NCBI Bookshelf — Anatomy, Bony Pelvis and Lower Limb: Tensor Fasciae Latae Muscle](https://www.ncbi.nlm.nih.gov/books/NBK499870/): localização anterolateral, continuidade no trato iliotibial e funções do tensor.
- [TeachMeAnatomy — Muscles in the Medial Compartment of the Thigh](https://teachmeanatomy.info/lower-limb/muscles/thigh/medial-compartment/): componentes do grupo adutor e organização do compartimento medial.
- [TeachMeAnatomy — Muscles in the Anterior Compartment of the Thigh](https://teachmeanatomy.info/lower-limb/muscles/thigh/anterior-compartment/): iliopsoas, psoas maior e ilíaco na região anterior do quadril.
- [NCBI Bookshelf — Anatomy, Bony Pelvis and Lower Limb: Piriformis Muscle](https://www.ncbi.nlm.nih.gov/books/NBK519497/): posição profunda do piriforme e relações anatômicas.

As referências sustentam anatomia, relações e camadas. A licença de cada imagem candidata deve ser verificada separadamente antes de incorporação ao aplicativo.

### Resultado desta etapa

- Glúteo médio e glúteo mínimo passam a ser classificações separadas.
- Tensor da fáscia lata é acrescentado como classificação própria.
- Catálogo ampliado de 30 para **32 classificações**.
- Adutores do quadril permanece grupo; Iliopsoas é restrito a psoas maior e ilíaco. Os rotadores laterais profundos foram aprovados posteriormente como classificação própria nº 45, com vistas posterior profunda e anterior/medial complementar.
- Nenhuma associação foi aplicada automaticamente a exercícios existentes; nenhum código, polígono, ID definitivo ou dado de produção foi alterado.

## Matriz visual — coxas e pernas

**Escopo:** coxa anterior, posterior e medial; perna anterior, lateral e posterior superficial/profunda. Usar recortes regionais ampliados, vistas anterior, posterior, lateral e medial, e camadas removíveis para distinguir músculos sobrepostos.

### Organização dos recortes

1. **Coxa anterior superficial:** reto femoral, vasto lateral e vasto medial; sartório como estrutura de contexto.
2. **Coxa anterior profunda:** vasto intermédio, sob o reto femoral, com o fêmur como referência.
3. **Coxa posterior superficial:** bíceps femoral e semitendíneo.
4. **Coxa posterior profunda:** semimembranáceo, profundo ao semitendíneo em parte de sua extensão; distinguir cabeça longa e curta do bíceps femoral como detalhes da mesma classificação.
5. **Coxa medial:** adutores em planos superficial e profundo; grácil e sartório como referências superficiais.
6. **Perna posterior superficial:** gastrocnêmio, com cabeças medial e lateral, e sóleo profundo/proximalmente coberto pelo gastrocnêmio.
7. **Perna posterior profunda:** poplíteo, flexor longo dos dedos e flexor longo do hálux como estruturas complementares; tibial posterior tem classificação própria e deve ser destacado separadamente.
8. **Perna anterior:** tibial anterior, extensores longos dos dedos e do hálux e fibular terceiro.
9. **Perna lateral:** fibular longo e curto, com seus trajetos atrás do maléolo lateral.

### Matriz por classificação

| Classificação | Componentes anatômicos | Recorte, vista e camada | Clareza e sobreposição | Decisão |
|---|---|---|---|---|
| Reto femoral | Reto femoral. | Coxa anterior, vista frontal; camada superficial e central. | Superficial ao vasto intermédio e entre os vastos lateral e medial; cruza quadril e joelho. | **Entrada própria**, separada dos vastos. |
| Vasto lateral | Vasto lateral. | Coxa anterior-lateral; superficial/lateral. | Grande massa lateral, contorna o fêmur e pode ser distinguida do reto femoral. | **Entrada própria.** |
| Vasto medial | Vasto medial. | Coxa anterior-medial, vista frontal/oblíqua. | Ventre medial com porção distal reconhecível junto à patela; parcialmente cruzado pelo sartório. | **Entrada própria.** |
| Vasto intermédio | Vasto intermédio. | Coxa anterior profunda, vista frontal após afastar reto femoral. | Profundo ao reto femoral e entre vastos lateral e medial; não aparece na vista superficial. | **Entrada própria**, pois a camada profunda é representável e anatomicamente distinta. |
| Bíceps femoral | Cabeças longa e curta do bíceps femoral. | Coxa posterior-lateral; superficial, com cabeça curta em plano mais profundo/distal. | Massa lateral posterior; tendão distal dirige-se à cabeça da fíbula. As duas cabeças são componentes do mesmo músculo para este catálogo. | **Entrada própria.** Mostrar as cabeças como sub-regiões. |
| Semitendíneo | Semitendíneo. | Coxa posterior-medial, superficial. | Tendão distal longo e fino; superficial ao semimembranáceo. | **Entrada própria.** |
| Semimembranáceo | Semimembranáceo. | Coxa posterior-medial, camada profunda. | Mais largo e profundo ao semitendíneo; contorno próprio em vista posterior após afastar a camada superficial. | **Entrada própria.** |
| Gastrocnêmio | Cabeças medial e lateral do gastrocnêmio. | Perna posterior, vista posterior; camada superficial. | Forma o contorno superficial da panturrilha; cabeças distinguíveis, mas convergem no tendão calcâneo. | **Entrada própria.** Cabeças são sub-regiões, não classificações separadas. |
| Sóleo | Sóleo. | Perna posterior, camada profunda ao gastrocnêmio; vista posterior/lateral após afastar gastrocnêmio. | Ventre largo e profundo, com porções laterais visíveis em vistas oblíquas; participa do tendão calcâneo. | **Entrada própria**, separado do gastrocnêmio. |
| Dorsiflexores do tornozelo | Tibial anterior, extensor longo dos dedos, extensor longo do hálux e fibular terceiro. | Perna anterior, vista anterior/lateral; compartimento anterior. | Músculos distinguíveis em atlas e em camadas, mas o grupo funcional é útil para o mapa geral; tendões podem ser mostrados separadamente como contexto. | Manter grupo nesta revisão; identificar componentes no desenho. |
| Fibulares | Fibular longo e fibular curto. | Perna lateral, vista lateral; compartimento lateral. | Dois músculos com trajetos próprios, parcialmente sobrepostos; tendões passam posteriormente ao maléolo lateral. | Manter grupo nesta revisão; identificar longo e curto como sub-regiões. |
| Adutores do quadril | Adutor longo, curto, magno, grácil e pectíneo. | Coxa medial, vistas anterior-medial e profunda. | Camadas distinguíveis; o grupo mantém boa utilidade para o mapa geral. | Manter grupo; obturador externo fica fora. |
| Iliopsoas | Psoas maior e ilíaco; outros flexores são auxiliares e não integram esta entrada. | Quadril anterior profundo. | Estruturas profundas, em continuidade funcional. | Manter classificação própria. |

### Estruturas complementares — sem classificação própria nesta revisão

| Estrutura | Possibilidade visual e utilidade | Decisão |
|---|---|---|
| Sartório | Músculo longo e superficial que cruza obliquamente a coxa, facilmente reconhecível. Entretanto, raramente é alvo primário isolado nos exercícios gerais do catálogo. | Mostrar como referência anatômica, sem classificação própria. |

| Poplíteo | Pequeno músculo profundo na região posterior do joelho, com papel funcional específico na mecânica do joelho. | Complementar; escala e utilidade no mapa geral insuficientes nesta revisão. |
| Plantar | Pequeno ventre e tendão longo, variável, entre gastrocnêmio e sóleo. | Complementar; não criar classificação própria. |

| Flexor longo do hálux e flexor longo dos dedos | Músculos profundos posteriores, com tendões que seguem ao pé. | Complementares nesta revisão. |
| Extensores longos dos dedos e do hálux | Músculos do compartimento anterior com tendões individualizados no dorso do pé. | Componentes dos dorsiflexores; não criar classificações individuais nesta etapa. |
| Fibular terceiro | Pequeno músculo anterior, variável, associado à dorsiflexão/eversão. | Componente dos dorsiflexores; não criar entrada própria. |

### Exercícios sentinela para validar coxas e pernas

| Exercício/padrão | Associações a testar | Questão visual |
|---|---|---|
| Cadeira extensora | Reto femoral, vasto lateral, vasto medial e vasto intermédio | Demonstrar os quatro músculos sem sugerir isolamento perfeito por posição dos pés. |
| Agachamento | Quadríceps, glúteo máximo e adutores conforme execução | A associação deve refletir profundidade, postura e amplitude, não o nome isolado. |
| Leg press | Quadríceps, glúteos e adutores conforme amplitude e posicionamento | Não inferir predominância exclusiva por posição dos pés. |
| Mesa flexora | Bíceps femoral, semitendíneo e semimembranáceo | Mostrar os três músculos posteriores e evitar alegações simplistas de isolamento por rotação do pé. |
| Flexora sentada | Isquiotibiais, com participação dependente da posição do quadril | Mostrar diferenças de comprimento/posição sem afirmar isolamento absoluto. |
| Elevação pélvica / flexão nórdica | Isquiotibiais | Representar o grupo posterior sem confundir com glúteo máximo. |
| Panturrilha em pé | Gastrocnêmio e sóleo | Destacar o gastrocnêmio superficial e mostrar o sóleo abaixo. |
| Panturrilha sentada | Sóleo e gastrocnêmio | Não afirmar exclusividade do sóleo; a flexão do joelho altera a contribuição relativa. |
| Dorsiflexão com faixa/máquina | Dorsiflexores do tornozelo | Destacar compartimento anterior e seus músculos componentes. |
| Eversão com faixa | Fibulares | Mostrar fibular longo e curto na face lateral. |

As associações são hipóteses de validação, não atribuições finais. A predominância depende da execução, amplitude, posição articular, resistência e características individuais.

### Referências anatômicas consultadas

- [NCBI Bookshelf — Anatomy, Bony Pelvis and Lower Limb: Thigh Muscles](https://www.ncbi.nlm.nih.gov/sites/books/NBK482445/): quadríceps, músculos anteriores e posteriores da coxa, origens e relações.
- [NCBI Bookshelf — Anatomy, Bony Pelvis and Lower Limb: Thigh Quadriceps Muscle](https://www.ncbi.nlm.nih.gov/books/NBK513334/): componentes do quadríceps e organização em camadas.
- [Cleveland Clinic — Hamstring Muscles](https://my.clevelandclinic.org/health/body/21904-hamstring-muscles): três músculos posteriores da coxa.
- [NCBI / PMC — Sonographic landmarks in hamstring muscles](https://pmc.ncbi.nlm.nih.gov/articles/PMC6776567/): disposição superficial/profunda de bíceps femoral, semitendíneo e semimembranáceo.
- [NCBI Bookshelf — Anatomy, Bony Pelvis and Lower Limb: Leg Anterior Compartment](https://www.ncbi.nlm.nih.gov/sites/books/NBK539725/): compartimento anterior e músculos dorsiflexores.
- [NCBI Bookshelf — Anatomy, Bony Pelvis and Lower Limb: Leg Posterior Compartment](https://www.ncbi.nlm.nih.gov/sites/books/NBK537340/): camadas superficial e profunda do compartimento posterior.
- [Kenhub — Visão geral dos músculos da perna](https://www.kenhub.com/pt/library/anatomia/visao-geral-dos-musculos-da-perna): compartimentos anterior, lateral e posterior e seus componentes.

As fontes sustentam a anatomia, camadas e compartimentos. A licença de cada imagem candidata deve ser verificada separadamente antes de incorporação ao aplicativo.

### Resultado desta etapa

- Quadríceps femoral foi desmembrado em quatro classificações.
- Isquiotibiais foram desmembrados em três classificações.
- Tríceps sural foi desmembrado em gastrocnêmio e sóleo.
- Catálogo ampliado de 32 para **38 classificações**.
- Sartório, poplíteo e plantar permanecem complementares; grácil integra Adutores do quadril.
- Dorsiflexores e fibulares permanecem grupos funcionais, com componentes descritos visualmente.
- Nenhuma associação foi aplicada automaticamente a exercícios existentes; nenhum código, polígono, ID definitivo ou dado de produção foi alterado.

## Matriz visual — pé e tornozelo

**Escopo:** perna distal, tornozelo, dorso do pé e planta do pé. O desenho deve separar músculos extrínsecos (ventres na perna e tendões que chegam ao pé) dos intrínsecos (ventres inteiramente no pé). Usar vistas anterior, posterior, medial, lateral, dorsal e plantar, com camadas profundas quando necessário.

### Organização dos recortes

1. **Perna anterior e dorso do pé:** tibial anterior, extensor longo do hálux, extensor longo dos dedos e fibular terceiro; mostrar continuidade tendínea sobre o tornozelo.
2. **Perna lateral e tornozelo lateral:** fibular longo e curto, com tendões passando posteriormente ao maléolo lateral; o fibular longo cruza a planta até a base do primeiro metatarsal.
3. **Perna posterior profunda e tornozelo medial:** tibial posterior, flexor longo dos dedos e flexor longo do hálux; demonstrar o trajeto atrás do maléolo medial.
4. **Perna posterior superficial:** gastrocnêmio e sóleo já documentados na matriz de coxas e pernas; mostrar a continuidade do tendão calcâneo até o calcâneo.
5. **Dorso do pé — intrínsecos:** extensor curto dos dedos e extensor curto do hálux, em plano profundo aos tendões extensores longos.
6. **Planta do pé — primeira camada:** abdutor do hálux, flexor curto dos dedos e abdutor do dedo mínimo.
7. **Planta do pé — segunda camada:** quadrado plantar e lumbricais, em relação aos tendões do flexor longo dos dedos.
8. **Planta do pé — terceira camada:** flexor curto do hálux, adutor do hálux e flexor curto do dedo mínimo.
9. **Planta do pé — quarta camada:** interósseos plantares e dorsais, com metatarsos como referência.

### Matriz por classificação atual

| Classificação | Componentes anatômicos | Recorte, vista e camada | Clareza e sobreposição | Decisão |
|---|---|---|---|---|
| Tibial posterior | Músculo tibial posterior e seu tendão distal. | Perna posterior profunda; vista medial do tornozelo e mediopé. | Ventre profundo, junto à tíbia/fíbula e membrana interóssea; tendão passa atrás do maléolo medial e alcança o navicular e expansões plantares. Distinguir do flexor longo dos dedos e do hálux pelo trajeto tendíneo. | **Nova classificação própria.** A função de inversão e suporte dinâmico do arco medial torna-o útil para exercícios específicos. |
| Dorsiflexores do tornozelo | Tibial anterior, extensor longo do hálux, extensor longo dos dedos e fibular terceiro. | Compartimento anterior da perna, vista anterior; tendões no dorso do pé. | Os ventres e tendões são separáveis em atlas, mas formam um grupo funcional de dorsiflexão. O tibial anterior também contribui para inversão; extensores longos movimentam os dedos. | Manter grupo. Identificar os componentes e seus tendões, sem criar uma entrada por músculo. |
| Fibulares | Fibular longo e fibular curto. | Compartimento lateral da perna, vista lateral; tendões atrás do maléolo lateral. | Dois ventres distintos, com trajetos tendíneos diferentes; o longo cruza a planta até o primeiro raio, o curto insere-se na base do quinto metatarsal. | Manter grupo. Mostrar longo e curto como sub-regiões visuais. |
| Gastrocnêmio | Cabeças medial e lateral do gastrocnêmio. | Perna posterior superficial; vista posterior. | Já descrito na matriz de coxas e pernas. O tendão calcâneo continua até o calcâneo. | Manter classificação existente; cabeças são sub-regiões. |
| Sóleo | Sóleo. | Perna posterior profunda ao gastrocnêmio; vistas posterior e lateral. | Já descrito na matriz de coxas e pernas. Participa do tendão calcâneo. | Manter classificação existente. |

### Estruturas intrínsecas do pé — complementares nesta revisão

| Estrutura | Organização e possibilidade visual | Decisão |
|---|---|---|
| Extensor curto dos dedos e extensor curto do hálux | Pequenos músculos intrínsecos do dorso, profundos aos tendões extensores longos; podem ser representados juntos no recorte dorsal. | Complementares; não criar classificação primária separada. |
| Abdutor do hálux, flexor curto dos dedos e abdutor do dedo mínimo | Três músculos superficiais da primeira camada plantar, com posições medial, central e lateral claramente distinguíveis. | Detalhar como primeira camada em exercícios específicos, mas sem classificação coletiva própria nesta revisão. |
| Quadrado plantar e lumbricais | Segunda camada; relação estreita com tendões do flexor longo dos dedos. | Complementares; escala pequena e função de controle fino dos dedos. |
| Flexor curto do hálux, adutor do hálux e flexor curto do dedo mínimo | Terceira camada plantar; músculos próximos, com cabeças e trajetos próprios. | Complementares nesta etapa. |
| Interósseos plantares e dorsais | Quarta camada, entre metatarsos; interósseos dorsais também podem ser vistos pelo dorso. | Complementares; grande densidade de estruturas e baixo benefício de classificação primária para exercícios gerais. |
| Fáscia plantar e retináculos | Estruturas fasciais, não músculos. | Podem aparecer como referências anatômicas em camadas, nunca como classificação muscular. |

### Exercícios sentinela para validar pé e tornozelo

| Exercício/padrão | Associações a testar | Questão visual |
|---|---|---|
| Dorsiflexão com faixa/máquina | Dorsiflexores do tornozelo | Mostrar compartimento anterior e continuidade dos tendões extensores. |
| Inversão com faixa | Tibial posterior; tibial anterior pode participar conforme posição | Destacar o tibial posterior profundo e o trajeto atrás do maléolo medial. |
| Eversão com faixa | Fibulares | Mostrar fibulares longo e curto e a passagem posterior ao maléolo lateral. |
| Elevação do arco / short-foot | Tibial posterior e intrínsecos plantares como estabilizadores | Distinguir suporte dinâmico do arco de flexão isolada dos dedos. |
| Flexão dos dedos / towel curl | Intrínsecos plantares e flexores longos dos dedos, conforme técnica | Não atribuir o movimento exclusivamente aos músculos intrínsecos. |
| Extensão dos dedos | Extensores longos e curtos dos dedos | Diferenciar músculos extrínsecos na perna dos intrínsecos no dorso do pé. |
| Abdução/adução dos dedos | Intrínsecos plantares e interósseos | Mostrar as camadas plantares sem exigir que cada músculo vire classificação. |
| Elevação de panturrilha | Gastrocnêmio e sóleo | Manter a distinção superficial/profunda já documentada. |

As associações são hipóteses de validação visual, não atribuições finais. A participação depende da posição do tornozelo, articulações dos dedos, apoio, resistência e técnica.

### Referências anatômicas consultadas

- [TeachMeAnatomy — Muscles of the Foot](https://teachmeanatomy.info/lower-limb/muscles/foot/): distinção entre músculos extrínsecos e intrínsecos; dorso e planta; quatro camadas plantares.
- [NCBI Bookshelf — Anatomy, Bony Pelvis and Lower Limb: Foot Muscles](https://www.ncbi.nlm.nih.gov/books/NBK539705/): compartimentos do pé, músculos extrínsecos, camadas plantares e músculos dorsais intrínsecos.
- [NCBI Bookshelf — Anatomy, Bony Pelvis and Lower Limb: Foot and Ankle](https://www.ncbi.nlm.nih.gov/sites/books/NBK546698/): tendões extrínsecos, compartimentos da perna e funções musculares do pé/tornozelo.
- [PMC — Midfoot and Forefoot Involvement in Lateral Ankle Sprains and Chronic Ankle Instability](https://pmc.ncbi.nlm.nih.gov/articles/PMC5095951/): organização dos intrínsecos plantares em quatro camadas e papel no controle do pé durante a marcha.
- [NCBI Bookshelf — Anatomy, Bony Pelvis and Lower Limb: Arches of the Foot](https://www.ncbi.nlm.nih.gov/books/NBK587361/): contribuição muscular e fascial para suporte dos arcos plantares.

As fontes sustentam a anatomia, compartimentos e camadas. A licença de cada imagem candidata deve ser verificada separadamente antes de incorporação ao aplicativo.

### Resultado desta etapa

- Tibial posterior acrescentado como classificação própria.
- Dorsiflexores do tornozelo e fibulares permanecem grupos funcionais, com componentes e trajetos descritos visualmente.
- Intrínsecos dorsais e plantares permanecem complementares; suas camadas podem ser mostradas sem criar classificações primárias individuais ou coletivas nesta revisão.
- Catálogo regional de perna/pé permaneceu com 39 classificações nesta etapa histórica; a auditoria posterior atualizou o total para 43.
- Nenhuma associação foi aplicada automaticamente a exercícios existentes; nenhum código, polígono, ID definitivo ou dado de produção foi alterado.

## Auditoria de cobertura — estado consolidado

**Registro histórico da auditoria intermediária: 43 classificações.** A consolidação posterior por exercícios sentinela elevou o catálogo vigente para 45; ver a seção seguinte e a matriz definitiva. Esta auditoria distingue entradas associáveis de estruturas que aparecem apenas como contexto anatômico. O inventário não pretende representar todos os músculos humanos.

### Limites e não duplicação

| Região | Escopo associável | Contexto/exclusões |
|---|---|---|
| Ombro | Deltoide; supraespinal; infraespinal; redondo menor; subescapular. | O termo “manguito rotador” descreve o conjunto, não é uma classificação adicional. Redondo maior permanece independente. |
| Cintura escapular/costas | Trapézio; romboides; serrátil anterior; latíssimo do dorso; redondo maior; eretores da espinha. | Levantador da escápula, peitoral menor, serráteis posteriores e multífidos são contextuais nesta revisão. |
| Quadril | Glúteo máximo, médio e mínimo; tensor da fáscia lata; adutores do quadril; Iliopsoas. | Adutores = adutor longo, curto, magno, grácil e pectíneo. Obturador externo fica nos rotadores profundos complementares. Iliopsoas = psoas maior e ilíaco. |
| Coxa | Reto femoral, vasto lateral, vasto medial, vasto intermédio, bíceps femoral, semitendíneo e semimembranáceo. | Não reintroduzir quadríceps ou isquiotibiais como grupos associáveis. Grácil integra Adutores do quadril. |
| Perna/tornozelo | Gastrocnêmio, sóleo, dorsiflexores, fibulares e tibial posterior. | Dorsiflexores = tibial anterior, extensor longo do hálux, extensor longo dos dedos e fibular terceiro. Fibulares = longo e curto. |
| Antebraço | Flexores do punho/dedos, extensores do punho/dedos e pronadores. | Pronadores = pronador redondo e quadrado. Braquiorradial é flexor do cotovelo; supinador, ancôneo e abdutor longo do polegar não entram nos grupos flexor/extensor. |
| Pescoço | Esternocleidomastoideo. | Levantador da escápula e musculatura cervical profunda permanecem complementares. |

Não associar um grupo e um de seus músculos componentes para representar a mesma participação no mesmo exercício. Uma exceção requer justificativa explícita de função/região distinta.

### Apresentação visual e camadas

- O mapa destaca uma classificação por vez; não acumula cores para todas as associações.
- Deltoide permanece uma classificação com três sub-regiões selecionáveis; selecionar uma porção não destaca automaticamente as demais.
- Supraespinal, infraespinal e redondo menor usam vista posterior profunda. Subescapular exige vista anterior profunda.
- O conjunto pode ser nomeado “manguito rotador” em texto explicativo, mas não deve aparecer como uma associação coletiva selecionável.
- Esternocleidomastoideo exige recorte anterolateral cervical; suas cabeças esternal e clavicular são sub-regiões do mesmo músculo.
- Estruturas profundas só podem receber destaque quando a ilustração explicitar a camada ou afastamento das estruturas superficiais.
- A ordem das associações comunica predominância qualitativa; cor, tamanho e saturação não representam ativação ou rank.
- Até três associações aparecem no resumo; as demais ficam recolhidas em “Ver todas (N)”, sem mudar sua identidade ou ordem.

### Itens documentais encerrados

As antigas propostas sobre adutores, Iliopsoas, dorsiflexores/fibulares, componentes dos grupos do antebraço e regra de não duplicação foram aprovadas e não são mais pendências. Trechos históricos anteriores permanecem apenas como registro da evolução, mas não prevalecem sobre as matrizes e decisões consolidadas.

### Limites desta auditoria

Nenhuma associação foi atribuída automaticamente a exercícios existentes. Não foram criados polígonos, IDs definitivos, migrações ou alterações de código/dados de produção. A inclusão de novas classificações não implica que todo exercício tenha de usar todas elas.


## Auditoria de cobertura por exercícios sentinela — consolidação

**Resultado da rodada:** catálogo ampliado de 43 para **45 classificações**. A auditoria percorreu exercícios sentinela de ombro/cintura escapular, tórax/costas, braço/antebraço, abdômen/tronco profundo, quadril/glúteos, coxas/pernas e pé/tornozelo. A análise verifica cobertura visual e informativa; as associações listadas são exemplos de teste, não atribuições a exercícios cadastrados.

### Matriz transversal de cobertura

| Região/padrão | Exercícios sentinela | Cobertura atual | Resultado da auditoria |
|---|---|---|---|
| Peitoral e cintura escapular | Supino reto/inclinado, crucifixo, flexão com protração final, soco/protração escapular, elevação lateral/frontal, crucifixo inverso, desenvolvimento, rotação interna/externa do ombro | Peitoral maior, serrátil anterior, deltoide, supraespinal, infraespinal, redondo menor, subescapular, trapézio | **Suficiente com sub-regiões e camadas.** Deltoide e trapézio permanecem classificações únicas; suas porções devem ser selecionáveis no detalhe visual. Manguito rotador continua sendo conjunto textual, não associação coletiva. |
| Escápula e dorso | Remada, puxada alta, pullover, encolhimento, face pull, elevação/depressão escapular | Latíssimo, redondo maior, romboides, trapézio, eretores da espinha, serrátil anterior | **Suficiente com vista posterior profunda.** Levantador da escápula permanece complementar: participa da elevação/rotação inferior escapular, mas costuma atuar em sinergia e não há evidência suficiente de necessidade como associação independente no mapa geral. |
| Braço e antebraço | Rosca direta, Scott, martelo, inversa, extensão de cotovelo, flexão/extensão de punho e dedos, pronação e supinação resistidas | Bíceps, braquial, braquiorradial, tríceps, flexores, extensores e pronadores | **Uma lacuna corrigida.** Acrescentado Supinador como classificação própria (#44), com vista profunda proximal. Os grupos de flexores/extensores mantêm seus escopos e não absorvem supinador. |
| Mão e pegada | Pinça, oposição do polegar, abdução/adução dos dedos, extensão independente dos dedos, controle intrínseco e pegada | Flexores/extensores extrínsecos do punho e dedos; músculos intrínsecos aparecem apenas como contexto | **Cobertura parcial intencional.** Os intrínsecos da mão são anatomicamente distinguíveis em compartimentos tenar, hipotênar e intermediário, mas não serão promovidos nesta rodada: a utilidade para o conjunto geral de exercícios ainda depende de confirmar que o aplicativo incluirá exercícios específicos de polegar/dedos, além de exercícios de pegada atendidos pelos músculos extrínsecos. OpenStax descreve os compartimentos e seus movimentos finos. |
| Abdômen e tronco profundo | Crunch, sit-up, elevação de pernas, rotação/anti-rotação, prancha, vacuum, inclinação lateral e extensão lombar | Reto abdominal, oblíquos externo/interno, transverso, quadrado lombar, eretores da espinha, Iliopsoas | **Suficiente com camadas.** Multífidos permanecem complementares; não devem ser confundidos com eretores da espinha. Prancha e anti-rotação não devem gerar associações artificiais para preencher o limite de oito. |
| Quadril e glúteos | Hip thrust, agachamento, abdução, caminhada lateral, adução, flexão de quadril, rotação externa resistida | Glúteos máximo/médio/mínimo, tensor da fáscia lata, adutores, Iliopsoas | **Uma lacuna corrigida.** Acrescentado Rotadores laterais profundos do quadril (#45), grupo funcional para exercícios específicos de rotação lateral. O grupo exige vista posterior profunda. |
| Coxas e joelhos | Cadeira extensora, agachamento, leg press, mesa flexora, flexora sentada, flexão nórdica | Reto femoral, vastos, bíceps femoral, semitendíneo, semimembranáceo, adutores, glúteos | **Suficiente.** Manter músculos individuais do quadríceps e isquiotibiais; não reintroduzir os grupos antigos como associações duplicadas. Sartório e poplíteo continuam complementares. |
| Perna, tornozelo e pé | Elevação de panturrilha, tibial raise, dorsiflexão, inversão, eversão, short-foot, flexão/extensão e abdução dos dedos | Gastrocnêmio, sóleo, dorsiflexores, fibulares, tibial posterior | **Suficiente para exercícios gerais, parcial para controle fino do pé.** Intrínsecos plantares/dorsais permanecem contextuais. Não criar uma entrada coletiva apenas para reunir músculos pequenos sem uma necessidade de associação bem definida. |
| Pescoço | Flexão, extensão, inclinação lateral e rotação cervical resistidas/isométricas | Esternocleidomastoideo; musculatura posterior e profunda cervical contextual | **Cobertura parcial deliberada.** Não criar “musculatura cervical” genérica. Escalenos, esplênios, semiespinal da cabeça, longos da cabeça/pescoço e suboccipitais têm planos e funções diferentes; uma eventual expansão exige exercícios cervicais explicitamente presentes no escopo do produto e uma matriz regional própria. |

### Novas classificações e especificação visual

| Classificação | Componentes | Recorte, vista e camada | Limites |
|---|---|---|---|
| Supinador | Músculo supinador. | Antebraço proximal, vista lateral/posterolateral profunda; mostrar o trajeto que envolve o rádio proximal, com rádio, ulna e cotovelo como referências. | Não incluir braquiorradial, bíceps ou extensores. Bíceps pode participar da supinação conforme a posição do cotovelo, mas não compõe a classificação. |
| Rotadores laterais profundos do quadril | Piriforme, obturador interno, obturador externo, gêmeo superior, gêmeo inferior e quadrado femoral. | Quadril posterior profundo; vista posterior oblíqua, com glúteos afastados em camadas e trocânter maior, sacro e tuberosidade isquiática como referências. | Não incluir glúteos médio/mínimo nem tensor da fáscia lata. Obturador externo pertence ao grupo para esta finalidade funcional, não aos Adutores do quadril. |

### Candidatos reavaliados e mantidos como complementares

- **Intrínsecos da mão:** OpenStax descreve grupos tenares, hipotenares e intermediários (lumbricais/interósseos) com funções de oposição, abdução/adução e controle fino. São visualmente distinguíveis, mas sua inclusão fica condicionada à confirmação de exercícios específicos de dedos/polegar no escopo do catálogo. Exercícios gerais de pegada continuam cobertos principalmente pelos flexores extrínsecos. Fonte: [OpenStax — Intrinsic Muscles of the Hand](https://openstax.org/books/anatomy-and-physiology/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs).
- **Levantador da escápula:** é identificável em vista posterior profunda e participa de elevação/rotação inferior da escápula, mas normalmente atua em sinergia com trapézio e romboides. Mantido complementar no mapa geral. Fontes: [Complete Anatomy — Levator Scapulae](https://www.elsevier.com/resources/anatomy/muscular-system/muscles-of-back/levator-scapulae/18540), [ACE — Muscles That Move the Scapulae](https://www.acefitness.org/fitness-certifications/ace-answers/exam-preparation-blog/3516/muscles-that-move-the-scapulae/).
- **Musculatura cervical profunda/posterior:** não criar classificação coletiva indiferenciada. A região contém grupos superficiais, laterais, pré-vertebrais e suboccipitais em camadas distintas. Reavaliar se houver exercícios cervicais explícitos no catálogo. Fonte: [Cleveland Clinic — Neck Muscles](https://my.clevelandclinic.org/health/articles/21670-neck-muscles).
- **Intrínsecos do pé:** manter as quatro camadas plantares e os músculos dorsais como contexto visual; sem classificação primária coletiva nesta rodada.
- **Multífidos:** manter distintos dos eretores da espinha e complementares, sem agrupamento automático.
- **Sartório, poplíteo, plantar, ancôneo, coracobraquial e peitoral menor:** permanecem complementares conforme decisões anteriores.

### Regras de interpretação dos exercícios sentinela

1. O nome do exercício não basta para definir predominância. Técnica, amplitude, posição articular, trajetória, resistência e objetivo podem mudar a seleção.
2. Uma associação deve ser útil para explicar a musculatura ao usuário, não apenas fisiologicamente possível.
3. Não associar simultaneamente um grupo e um componente para representar a mesma participação.
4. Não usar associações para preencher o limite máximo de oito.
5. Músculos profundos exigem uma vista/camada que mostre sua posição real; não podem ser coloridos por cima de músculos superficiais intactos.
6. As associações sentinela não são atribuídas aos exercícios existentes sem revisão humana.

### Fontes anatômicas adicionais consultadas

- [Elsevier Complete Anatomy — Supinator](https://www.elsevier.com/resources/anatomy/muscular-system/muscles-of-upper-limb/supinator/21216): localização profunda no compartimento posterior proximal e ação de supinação.
- [NCBI Bookshelf — Obturator Muscles](https://www.ncbi.nlm.nih.gov/books/NBK589636/): composição funcional dos rotadores laterais profundos do quadril.
- [NCBI Bookshelf — Gemelli Muscles](https://www.ncbi.nlm.nih.gov/books/NBK557420/): localização e relação dos gêmeos com o obturador interno.
- [TeachMeAnatomy — Gluteal Region](https://teachmeanatomy.info/Lower-limb/Muscles/Gluteal-region/): camada profunda glútea e função dos rotadores laterais.
- [OpenStax — Intrinsic Muscles of the Hand](https://openstax.org/books/anatomy-and-physiology/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs): compartimentos intrínsecos da mão e movimentos finos.
- [Cleveland Clinic — Neck Muscles](https://my.clevelandclinic.org/health/articles/21670-neck-muscles): organização regional dos músculos cervicais.

As fontes apoiam anatomia, componentes e relações em camadas. Não constituem licença de reutilização de imagens. A licença de cada asset visual deve ser verificada separadamente.

### Resultado e limites da auditoria

- Catálogo atualizado de 43 para **45 classificações**.
- Incluídos Supinador e Rotadores laterais profundos do quadril.
- Intrínsecos da mão, levantador da escápula e musculatura cervical profunda permanecem complementares/condicionados a evidência de exercícios específicos.
- Deltoide e trapézio permanecem classificações únicas com sub-regiões visuais selecionáveis.
- Nenhuma associação foi atribuída automaticamente a exercícios cadastrados.
- Nenhum código, ID definitivo, polígono, migração ou dado de produção foi alterado.
