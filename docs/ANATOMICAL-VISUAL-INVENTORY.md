# Inventário anatômico visual — primeira revisão aprovada

Status: decisões de granularidade aprovadas; inventário de componentes e limites visuais em refinamento.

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

## Inventário preliminar das 22 classificações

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
| 16 | Flexores do quadril | Grupo funcional com iliopsoas (psoas maior e ilíaco) como componentes centrais; reto femoral, sartório, tensor da fáscia lata, pectíneo e outros podem atuar como auxiliares. A classificação visual deve delimitar o grupo principal sem sugerir que todos os auxiliares são componentes equivalentes. | Anterior e profunda |
| 17 | Quadríceps femoral | Reto femoral, vasto lateral, vasto medial e vasto intermédio. | Anterior e profunda |
| 18 | Isquiotibiais | Bíceps femoral (cabeças longa e curta), semitendíneo e semimembranáceo. | Posterior |
| 19 | Tríceps sural | Gastrocnêmio (cabeças medial e lateral) e sóleo. | Posterior e profunda |
| 20 | Dorsiflexores do tornozelo | Tibial anterior, extensor longo dos dedos e extensor longo do hálux. O fibular terceiro requer decisão explícita por também pertencer ao compartimento lateral/fibular. | Anterior |
| 21 | Fibulares | Fibular longo e fibular curto. A inclusão do fibular terceiro deve ser decidida em conjunto com a classificação de dorsiflexores para evitar dupla representação confusa. | Lateral |
| 22 | Quadrado lombar | Quadrado lombar, na parede posterior do abdome, lateral à coluna lombar. | Posterior, lateral e profunda |

## Pontos anatômicos para especificação visual

### 1. Nomes dos grupos do antebraço

Os nomes atuais “Flexores do antebraço” e “Extensores do antebraço” são ambíguos em português, porque podem ser interpretados como músculos que flexionam/estendem o antebraço no cotovelo. A intenção do catálogo é mapear flexores e extensores do punho e dos dedos.

Nomes aprovados:
- **Flexores do punho e dos dedos**
- **Extensores do punho e dos dedos**

A nomenclatura explicita a unidade representada e evita confusão com flexão/extensão do cotovelo.

### 2. Flexores do quadril

É um grupo funcional, não um compartimento muscular isolado. O iliopsoas é o núcleo mais característico; outros músculos podem auxiliar a flexão conforme a posição e a tarefa. A representação deve evitar pintar todos os auxiliares como se fossem um grupo anatômico discreto.

### 3. Dorsiflexores e fibulares

O fibular terceiro pode participar da dorsiflexão e está relacionado ao compartimento lateral/fibular. Para evitar sobreposição visual, recomenda-se que “Fibulares” represente fibular longo e curto; o fibular terceiro deve ser tratado como detalhe complementar dos dorsiflexores ou ter uma decisão explícita sobre sua inclusão.

### 4. Adutores do quadril

O grupo funcional é geralmente composto por adutor longo, curto e magno, grácil e pectíneo, embora a participação e a organização anatômica variem. A ficha definitiva deve registrar quais músculos serão efetivamente destacados.

### 5. Glúteo médio e mínimo

A classificação combinada é a base aprovada. Se a representação em camadas não permitir reconhecer as duas estruturas com clareza, ou se a separação trouxer utilidade própria para mapear exercícios, glúteo médio e mínimo podem virar classificações separadas.

### 6. Manguito rotador

É um grupo de quatro músculos com inserções e posições diferentes. A representação exige vista posterior e uma camada anterior profunda para o subescapular.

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

Para cada exercício sentinela, validar se as classificações relevantes cabem em até quatro associações, sem usar músculos secundários apenas para preencher posições.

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
